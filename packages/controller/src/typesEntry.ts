import * as Types from "./index";
export * from "./index";

declare global {
	const $cloudglideController: typeof Types;
}
