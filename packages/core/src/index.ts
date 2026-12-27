// NOTE: this is the entrypoint for cloudglide.bundle.js
// as such it exports everything in cloudglide
// the entry point for cloudglide.all.js (what most sites wil use) is entry.ts

import "./global.d";
import { base64ToBytes } from "@/shared/util";
import { setWasm } from "@rewriters/wasm";
import { pstAvailable } from "@/shared/incumbency";
import { CloudGlideVersionInfo, CloudGlideConfig } from "./types";

declare const VERSION: string;
declare const COMMITHASH: string;
declare const BUILDDATE: string;
export const versionInfo: CloudGlideVersionInfo = {
	version: VERSION,
	build: COMMITHASH,
	date: BUILDDATE,
};

export const defaultConfig: CloudGlideConfig = {
	globals: {
		wrapfn: "$cloudglide$wrap",
		wrappropertybase: "$cloudglide__",
		wrappropertyfn: "$cloudglide$prop",
		callfn: "$cloudglide$call",
		cleanrestfn: "$cloudglide$clean",
		importfn: "$cloudglide$import",
		rewritefn: "$cloudglide$rewrite",
		metafn: "$cloudglide$meta",
		pushsourcemapfn: "$cloudglide$pushsourcemap",
		registerrealmfn: "$cloudglide$registerrealm",
		standinfn: "$cloudglide$standin",
		trysetfn: "$cloudglide$tryset",
		templocid: "$cloudglide$temploc",
		tempreceiverid: "$cloudglide$tempreceiver",
		tempcalleeid: "$cloudglide$tempcallee",
		tempunusedid: "$cloudglide$tempunused",
	},
	flags: {
		syncxhr: false,
		disableComputedWrap: false,
		rewriterLogs: false,
		captureErrors: false,
		cleanErrors: true,
		sourcemaps: true,
		destructureRewrites: true,
		allowInvalidJs: true,
		debugTrampolines: false,
		encapsulateWorkers: true,
		debugSourceURL: false,
		incumbency: pstAvailable ? "pst" : "lazystamp",
	},
	maskedfiles: [],
};

export const defaultConfigDev: CloudGlideConfig = {
	...defaultConfig,
	flags: {
		...defaultConfig.flags,
		rewriterLogs: false,
		captureErrors: true,
		cleanErrors: false,
		debugTrampolines: true,
		debugSourceURL: true,
		allowInvalidJs: false,
	},
};

declare const REWRITERWASM: string | undefined;
// bundled build will have the wasm binary inlined as a base64 string
if (REWRITERWASM) {
	setWasm(base64ToBytes(REWRITERWASM));
}

export * from "./symbols";
export * from "./types";
export * from "./Tap";
export * from "./shared";
export * from "./fetch";
export * from "./client";
