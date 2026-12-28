import type {
	ProxyTransport,
	RawHeaders,
	TransferrableResponse,
	WebSocketDataType,
} from "@mercuryworkshop/proxy-transports";

/**
 * CloudGlide Fetch transport — the client half of `api/proxy.ts`.
 *
 * Epoxy and Libcurl tunnel raw TCP over a Wisp WebSocket server, which needs a
 * long-lived server process. Serverless hosting (Vercel) has no such process,
 * so this transport simply sends every request as a same-origin POST to
 * `/api/proxy` and lets the serverless function perform the real fetch.
 *
 * Limitations vs. Epoxy/Libcurl (inherent to serverless):
 * - No WebSocket support (`connect` reports an error).
 * - Request bodies are buffered, so uploads are subject to the platform's
 *   request-body size limit (4.5 MB on Vercel).
 * Responses are streamed through instead of buffered, so a page starts
 * rendering as soon as the first bytes arrive rather than after the
 * largest asset has been downloaded in full.
 */

function base64UrlEncodeBytes(bytes: Uint8Array): string {
	let binary = "";
	const chunkSize = 0x8000;
	for (let i = 0; i < bytes.length; i += chunkSize) {
		binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
	}
	return btoa(binary)
		.replaceAll("+", "-")
		.replaceAll("/", "_")
		.replaceAll("=", "");
}

function base64UrlDecodeToString(value: string): string {
	const b64 = value.replaceAll("-", "+").replaceAll("_", "/");
	const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
	const binary = atob(padded);
	const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
	return new TextDecoder().decode(bytes);
}

async function bodyToBytes(
	body: BodyInit | null | undefined,
): Promise<Uint8Array | null> {
	if (body == null) return null;
	if (typeof body === "string") return new TextEncoder().encode(body);
	if (body instanceof ArrayBuffer) return new Uint8Array(body);
	if (ArrayBuffer.isView(body)) {
		return new Uint8Array(
			body.buffer,
			body.byteOffset,
			body.byteLength,
		).slice();
	}
	// Blob, ReadableStream, FormData, URLSearchParams, ...
	return new Uint8Array(await new Response(body).arrayBuffer());
}

export class CloudGlideFetchTransport implements ProxyTransport {
	ready = true;

	constructor(private endpoint: string = "/api/proxy") {}

	async init(): Promise<void> {}

	async request(
		remote: URL,
		method: string,
		body: BodyInit | null,
		headers: RawHeaders,
		signal?: AbortSignal,
	): Promise<TransferrableResponse> {
		const bytes = await bodyToBytes(body);

		// The headers a request starts from carry no User-Agent (the service
		// worker never exposes that forbidden header), so fill it in from
		// the browser itself -- the same fallback the libcurl transport
		// applies. Without it the destination sees a browserless request
		// and serves its old-browser path, no matter how new this browser
		// actually is.
		const rawHeaders: RawHeaders = [...(headers ?? [])];
		if (
			!rawHeaders.some(
				([name]) => name.toLowerCase() === "user-agent",
			)
		) {
			rawHeaders.push(["User-Agent", navigator.userAgent]);
		}

		const res = await fetch(this.endpoint, {
			method: "POST",
			headers: {
				"x-cloudglide-url": encodeURIComponent(remote.href),
				"x-cloudglide-method": method.toUpperCase(),
				"x-cloudglide-headers": base64UrlEncodeBytes(
					new TextEncoder().encode(JSON.stringify(rawHeaders)),
				),
			},
			body: bytes ? (bytes as BodyInit) : null,
			signal,
			credentials: "omit",
		});

		const statusHeader = res.headers.get("x-cloudglide-status");
		if (!statusHeader) {
			const text = await res.text().catch(() => "");
			throw new Error(
				`CloudGlide proxy request to ${remote.href} failed (HTTP ${res.status}): ${text.slice(0, 200)}`,
			);
		}

		let responseHeaders: RawHeaders = [];
		const headersHeader = res.headers.get("x-cloudglide-headers");
		if (headersHeader) {
			try {
				responseHeaders = JSON.parse(
					base64UrlDecodeToString(headersHeader),
				) as RawHeaders;
			} catch {
				responseHeaders = [];
			}
		}

		return {
			// Stream the body through: the envelope headers above are
			// available immediately, and downstream (the service worker
			// response) can start as soon as the first bytes land.
			body: res.body ?? new ArrayBuffer(0),
			headers: responseHeaders,
			status: parseInt(statusHeader, 10),
			statusText: decodeURIComponent(
				res.headers.get("x-cloudglide-status-text") ?? "",
			),
		};
	}

	connect(
		_url: URL,
		_protocols: string[],
		_requestHeaders: RawHeaders,
		_onopen: (protocol: string, extensions: string) => void,
		_onmessage: (data: WebSocketDataType) => void,
		_onclose: (code: number, reason: string) => void,
		onerror: (error: string) => void,
	): [
		(data: WebSocketDataType) => void,
		(code: number, reason: string) => void,
	] {
		queueMicrotask(() =>
			onerror(
				"CloudGlide Fetch transport does not support WebSockets: serverless hosting cannot proxy raw WebSocket connections. Use the Epoxy or Libcurl transport with a Wisp server for sites that need WebSockets.",
			),
		);
		return [() => {}, () => {}];
	}
}
