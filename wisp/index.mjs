/**
 * CloudGlide Wisp server — the WebSocket half of the Epoxy transport.
 *
 * The Vercel deploy of CloudGlide proxies HTTP through a serverless
 * function, but serverless functions cannot hold WebSocket connections,
 * so sites that need them (Discord's gateway and QR login, chats, live
 * feeds) stay broken there. This tiny server fills that gap: it speaks
 * the Wisp protocol, which is what the demo's Epoxy transport uses.
 *
 * Run it anywhere Node runs, e.g. free on Render (see README.md in this
 * folder), then point the demo at it:
 *   CloudGlide → Settings → Transport: Epoxy, Wisp server: wss://<host>/
 */
import http from "node:http";
// wisp-js ships no types for the server entry point; this mirrors the
// usage in the repo's devserver.ts. allow_private_ips stays at its safe
// default (off) because this server is meant to be public; set
// ALLOW_PRIVATE_IPS=1 only for local/LAN use, like the devserver does.
import { server as wisp } from "@mercuryworkshop/wisp-js/server";

if (process.env.ALLOW_PRIVATE_IPS === "1") {
	wisp.options.allow_private_ips = true;
	wisp.options.allow_loopback_ips = true;
}

const port = Number(process.env.PORT || 8080);

const httpServer = http.createServer((req, res) => {
	res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
	res.end(
		"CloudGlide Wisp server läuft.\n" +
			"Trage die wss://-URL dieses Servers in CloudGlide unter " +
			"Settings → Wisp server ein (Transport: Epoxy).\n",
	);
});

httpServer.on("upgrade", (req, socket, head) => {
	wisp.routeRequest(req, socket, head);
});

httpServer.listen(port, () => {
	console.log(`CloudGlide Wisp server listening on port ${port}`);
});
