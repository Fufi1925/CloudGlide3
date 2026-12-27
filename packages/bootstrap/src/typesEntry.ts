import type { Controller } from "@cloudglide3/cloudglide-controller";
declare global {
	function initBootstrap(): Promise<Controller>;
}

export * from "./server";
