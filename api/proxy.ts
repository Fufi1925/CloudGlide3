/**
 * CloudGlide — serverless fetch proxy (Vercel).
 *
 * This is the server half of the CloudGlide Fetch transport
 * (`packages/demo/src/fetch-transport.ts`): instead of tunnelling raw TCP over
 * a Wisp WebSocket (which serverless hosting cannot do), the browser sends each
 * outbound request as a POST stream to this same-origin endpoint, and this
 * function performs the real HTTP/HTTPS request with Node's http/https stack.
 *
 * Protocol
 * --------
 * Request  POST /api/proxy
 *   x-cloudglide-url:     encodeURIComponent(target URL)
 *   x-cloudglide-method:  HTTP method (GET, POST, ...)
 *   x-cloudglide-headers: base64url(JSON of [[name, value], ...] raw headers)
 *   body: raw request body bytes (may be empty)
 *
 * Response 200 (the real status is carried in a header so that 4xx/5xx from
 * the target do not look like failures of this endpoint itself):
 *   x-cloudglide-status:      target status code
 *   x-cloudglide-status-text: encodeURIComponent(target status text)
 *   x-cloudglide-headers:     base64url(JSON of target [[name, value], ...])
 *   body: target body, streamed through
 *
 * On Vercel the default export is invoked as a Node.js function. The local
 * preview server (`scripts/preview-server.ts`) imports `handleCloudGlideProxy`
 * directly, so this file intentionally uses no Vercel-specific APIs and only
 * erasable TypeScript syntax. (Function region and duration are configured in
 * `vercel.json`.)
 */
import type { IncomingMessage, ServerResponse } from "node:http";
import * as http from "node:http";
import * as https from "node:https";

/** Vercel function limit (seconds). Hobby plans allow up to 60. */
export const maxDuration = 60;

/**
 * Shared keep-alive agents. A fresh TLS handshake per proxied request is
 * the slowest part of every page load (hundreds of subresources, each a
 * separate function invocation), so reuse sockets across invocations
 * whenever the platform keeps this process warm (Fluid compute does).
 */
const httpAgent = new http.Agent({
	keepAlive: true,
	maxSockets: 128,
	maxFreeSockets: 32,
});
const httpsAgent = new https.Agent({
	keepAlive: true,
	maxSockets: 128,
	maxFreeSockets: 32,
});

/**
 * Hop-by-hop headers describe this one connection only; forwarding them
 * into the synthetic response the service worker builds makes browsers
 * wait for data framed in ways that no longer exist (and can stall a
 * load forever), so they are dropped in both directions.
 */
const HOP_BY_HOP_HEADERS = new Set([
	"connection",
	"keep-alive",
	"proxy-connection",
	"proxy-authenticate",
	"proxy-authorization",
	"te",
	"trailer",
	"trailers",
	"transfer-encoding",
	"upgrade",
]);

type RawHeaders = [string, string][];

function sendError(res: ServerResponse, status: number, message: string): void {
	if (!res.headersSent) {
		res.writeHead(status, { "content-type": "application/json" });
	}
	res.end(JSON.stringify({ error: message }));
}

function readBody(req: IncomingMessage): Promise<Buffer> {
	return new Promise((resolve, reject) => {
		const chunks: Buffer[] = [];
		req.on("data", (chunk: Buffer) => chunks.push(chunk));
		req.on("end", () => resolve(Buffer.concat(chunks)));
		req.on("error", reject);
	});
}

export async function handleCloudGlideProxy(
	req: IncomingMessage,
	res: ServerResponse,
): Promise<void> {
	try {
		if (req.method !== "POST") {
			sendError(res, 405, "CloudGlide proxy expects POST requests");
			return;
		}

		const urlHeader = req.headers["x-cloudglide-url"];
		const methodHeader = req.headers["x-cloudglide-method"];
		const headersHeader = req.headers["x-cloudglide-headers"];
		if (typeof urlHeader !== "string" || !urlHeader) {
			sendError(res, 400, "missing x-cloudglide-url header");
			return;
		}

		const target = new URL(decodeURIComponent(urlHeader));
		if (target.protocol !== "http:" && target.protocol !== "https:") {
			sendError(res, 415, `unsupported target protocol: ${target.protocol}`);
			return;
		}

		let rawHeaders: RawHeaders = [];
		if (typeof headersHeader === "string" && headersHeader) {
			const parsed: unknown = JSON.parse(
				Buffer.from(headersHeader, "base64url").toString("utf8"),
			);
			if (!Array.isArray(parsed)) {
				sendError(res, 400, "x-cloudglide-headers is not a header array");
				return;
			}
			rawHeaders = parsed as RawHeaders;
		}

		const method =
			typeof methodHeader === "string" && methodHeader
				? methodHeader.toUpperCase()
				: "GET";

		const body = await readBody(req);

		// Rebuild the header set for Node's http client. Duplicates (e.g. two
		// Cookie headers) become string arrays, which Node sends as separate
		// header lines. Content-Length is recomputed from the buffered body.
		const headers: Record<string, string | string[]> = {};
		for (const [name, value] of rawHeaders) {
			const lower = name.toLowerCase();
			if (
				lower === "content-length" ||
				HOP_BY_HOP_HEADERS.has(lower) ||
				lower.startsWith("x-cloudglide-")
			) {
				continue;
			}
			const existing = headers[lower];
			if (existing === undefined) {
				headers[lower] = value;
			} else if (Array.isArray(existing)) {
				existing.push(value);
			} else {
				headers[lower] = [existing, value];
			}
		}
		// The browser puts its own User-Agent (and the low-entropy client
		// hints) on this POST to us, and that must not be lost on the hop:
		// the payload headers do not always carry them -- the service
		// worker's request headers have no User-Agent at all. A request
		// with no User-Agent cannot say which browser it is, so the target
		// serves its old-browser path. Fill in only what is missing, and
		// only the hints a browser would send an https target anyway.
		if (!("user-agent" in headers)) {
			const ua = req.headers["user-agent"];
			if (ua) headers["user-agent"] = ua;
		}
		if (target.protocol === "https:") {
			for (const name of [
				"sec-ch-ua",
				"sec-ch-ua-mobile",
				"sec-ch-ua-platform",
			]) {
				if (!(name in headers)) {
					const value = req.headers[name];
					if (value) headers[name] = value;
				}
			}
		}

		if (body.length > 0) {
			headers["content-length"] = String(body.length);
		} else if (method === "POST" || method === "PUT" || method === "PATCH") {
			headers["content-length"] = "0";
		}

		const lib = target.protocol === "https:" ? https : http;
		const upstream = lib.request(
			{
				protocol: target.protocol,
				hostname: target.hostname,
				port: target.port || undefined,
				path: `${target.pathname}${target.search}`,
				method,
				headers,
				agent: target.protocol === "https:" ? httpsAgent : httpAgent,
				timeout: 45000,
			},
			(upRes) => {
				const status = upRes.statusCode ?? 502;
				// Responses that must not carry a body (1xx, 204, 205, 304)
				// often still announce the length of the representation
				// they refer to. Forwarding that Content-Length with an
				// empty body makes clients wait for bytes that never
				// arrive, so drop it for those statuses.
				const bodyless =
					status < 200 || status === 204 || status === 205 || status === 304;
				const pairs: RawHeaders = [];
				const raw = upRes.rawHeaders;
				for (let i = 0; i + 1 < raw.length; i += 2) {
					const name = raw[i];
					const lower = name.toLowerCase();
					if (HOP_BY_HOP_HEADERS.has(lower)) continue;
					if (bodyless && lower === "content-length") continue;
					pairs.push([name, raw[i + 1]]);
				}
				res.writeHead(200, {
					"content-type": "application/octet-stream",
					"cache-control": "no-store",
					"x-cloudglide-status": String(status),
					"x-cloudglide-status-text": encodeURIComponent(
						upRes.statusMessage ?? "",
					),
					"x-cloudglide-headers": Buffer.from(
						JSON.stringify(pairs),
						"utf8",
					).toString("base64url"),
				});
				upRes.on("error", () => res.destroy());
				upRes.pipe(res);
			},
		);

		// If the browser goes away mid-stream, stop fetching.
		res.on("close", () => {
			if (!res.writableEnded) upstream.destroy();
		});

		upstream.on("timeout", () => {
			upstream.destroy(
				new Error(`timed out fetching ${target.href} (method ${method})`),
			);
		});
		upstream.on("error", (err) => {
			if (!res.headersSent) {
				sendError(
					res,
					502,
					`CloudGlide proxy failed to fetch ${target.href}: ${err.message}`,
				);
			} else {
				res.destroy();
			}
		});

		if (body.length > 0) {
			upstream.write(body);
		}
		upstream.end();
	} catch (err) {
		sendError(
			res,
			500,
			err instanceof Error ? err.message : "unknown CloudGlide proxy error",
		);
	}
}

export default function handler(req: IncomingMessage, res: ServerResponse): void {
	void handleCloudGlideProxy(req, res);
}
