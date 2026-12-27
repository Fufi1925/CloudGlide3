importScripts("/controller/controller.sw.js");

addEventListener("fetch", (e) => {
	if ($cloudglideController.shouldRoute(e)) {
		e.respondWith($cloudglideController.route(e));
	}
});
