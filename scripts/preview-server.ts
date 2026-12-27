/**
 * CloudGlide — local preview server (Vercel mode).
 *
 * Serves the production demo build (`packages/demo/dist`) together with the
 * serverless proxy endpoint from `api/proxy.ts`, exactly like a Vercel
 * deployment would (static output + `/api` function), minus Vercel itself.
 *
 * Build the demo first (`./cv build demo`), then run:
 *
 *   node --experimental-strip-types scripts/preview-server.ts
 *
 * ...and open http://localhost:4141 (override with $PORT). The demo detects
 * the fetch transport via `VITE_CLOUDGLIDE_TRANSPORT=fetch` at build time, or
 * pick "CloudGlide Fetch (Vercel)" in Settings.
 */
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { dirname, extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { handleCloudGlideProxy } from "../api/proxy.ts";

const distRoot = resolve(
	dirname(fileURLToPath(import.meta.url)),
	"../packages/demo/dist",
);
const port = Number(process.env.PORT || 4141);

const MIME: Record<string, string> = {
	".html": "text/html; charset=utf-8",
	".js": "text/javascript; charset=utf-8",
	".mjs": "text/javascript; charset=utf-8",
	".css": "text/css; charset=utf-8",
	".json": "application/json; charset=utf-8",
	".map": "application/json; charset=utf-8",
	".png": "image/png",
	".svg": "image/svg+xml",
	".ico": "image/x-icon",
	".wasm": "application/wasm",
	".txt": "text/plain; charset=utf-8",
};

createServer(async (req, res) => {
	const url = new URL(req.url ?? "/", "http://localhost");

	if (url.pathname === "/api/proxy") {
		await handleCloudGlideProxy(req, res);
		return;
	}

	try {
		const pathname =
			url.pathname === "/" ? "/index.html" : decodeURIComponent(url.pathname);
		let file = join(distRoot, normalize(pathname).replace(/^(\.\.[/\\])+/, ""));
		if (!file.startsWith(distRoot)) {
			res.writeHead(403).end("forbidden");
			return;
		}
		try {
			const st = await stat(file);
			if (st.isDirectory()) file = join(file, "index.html");
		} catch {
			// SPA fallback for extensionless paths
			file = join(distRoot, "index.html");
		}
		const data = await readFile(file);
		res.writeHead(200, {
			"content-type": MIME[extname(file)] ?? "application/octet-stream",
			"cache-control": file.endsWith("sw.js")
				? "no-cache"
				: "public, max-age=3600",
		});
		res.end(data);
	} catch {
		res.writeHead(404, { "content-type": "text/plain" }).end("not found");
	}
}).listen(port, "0.0.0.0", () => {
	console.log(`CloudGlide preview (Vercel mode) at http://localhost:${port}`);
	console.log(`Serving ${distRoot} + /api/proxy`);
});
