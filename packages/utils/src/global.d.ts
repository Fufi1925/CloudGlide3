import type * as CloudGlideController from "@cloudglide3/cloudglide-controller";

declare global {
	const $cloudglide: typeof import("@cloudglide3/cloudglide");
	const $cloudglideController: typeof CloudGlideController;
}

export {};
