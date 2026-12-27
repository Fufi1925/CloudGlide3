import { createStore } from "dreamland/core";

export type AvailableTransports = "fetch" | "libcurl" | "epoxy";

export const AVAILABLE_TRANSPORTS: ReadonlyArray<{
	value: AvailableTransports;
	label: string;
}> = [
	{ value: "fetch", label: "CloudGlide Fetch (Vercel)" },
	{ value: "libcurl", label: "Libcurl" },
	{ value: "epoxy", label: "Epoxy" },
];
const DEFAULT_WISP_URL =
	import.meta.env.VITE_WISP_URL ?? "ws://localhost:4142/";
const DEFAULT_TRANSPORT: AvailableTransports = detectDefaultTransport();

/**
 * Pick the transport used on first load (no saved settings yet).
 *
 * - `VITE_CLOUDGLIDE_TRANSPORT=fetch|libcurl|epoxy` at build time wins
 *   (the Vercel build script sets it to `fetch`).
 * - On a `*.vercel.app` host there is no Wisp server to talk to, so the
 *   serverless fetch transport is the only thing that can work.
 * - Everywhere else (local `./cv dev`) defaults to Libcurl over Wisp.
 */
function detectDefaultTransport(): AvailableTransports {
	const env = import.meta.env.VITE_CLOUDGLIDE_TRANSPORT;
	if (env === "fetch" || env === "libcurl" || env === "epoxy") {
		return env;
	}
	if (
		typeof window !== "undefined" &&
		/(^|\.)vercel\.app$/.test(window.location.hostname)
	) {
		return "fetch";
	}
	return "libcurl";
}

const DEFAULT_HOME_URL = "https://google.com";
const DEFAULT_MAX_REQUESTS = 200;

export const demoSettingsStore = createStore(
	{
		transport: DEFAULT_TRANSPORT as AvailableTransports,
		wispUrl: DEFAULT_WISP_URL,
		homeUrl: DEFAULT_HOME_URL,
		maxRequests: DEFAULT_MAX_REQUESTS,
	},
	{
		ident: "cloudglide-demo-settings",
		backing: "localstorage",
		autosave: "auto",
	}
);

export function normalizeWispUrl(value: string) {
	const trimmed = value.trim();
	if (!trimmed) {
		throw new TypeError("Wisp URL is required.");
	}

	let normalized = trimmed;
	if (!normalized.startsWith("ws://") && !normalized.startsWith("wss://")) {
		normalized = `ws://${normalized}`;
	}

	const parsed = new URL(normalized);
	if (!parsed.pathname || parsed.pathname === "") {
		parsed.pathname = "/";
	}
	if (!parsed.pathname.endsWith("/")) {
		parsed.pathname = `${parsed.pathname}/`;
	}

	return parsed.toString();
}

export function normalizeHomeUrl(value: string) {
	const trimmed = value.trim();
	if (!trimmed) {
		throw new TypeError(`Home page URL is required.`);
	}

	const normalized = /^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(trimmed)
		? trimmed
		: `https://${trimmed}`;

	return new URL(normalized).toString();
}

export function normalizeTransport(value: string): AvailableTransports {
	if (AVAILABLE_TRANSPORTS.some((t) => t.value === value)) {
		return value as AvailableTransports;
	}
	throw new TypeError(`Unknown transport: ${value}`);
}

export function normalizeMaxRequests(value: string | number) {
	const parsed = Number(value);
	if (!Number.isFinite(parsed)) {
		throw new TypeError(`Request log limit must be a number.`);
	}

	const rounded = Math.round(parsed);
	if (rounded < 10 || rounded > 5000) {
		throw new RangeError(`Request log limit must be between 10 and 5000.`);
	}

	return rounded;
}

export const demoSettingsDefaults = {
	wispUrl: normalizeWispUrl(DEFAULT_WISP_URL),
	transport: DEFAULT_TRANSPORT,
	homeUrl: normalizeHomeUrl(DEFAULT_HOME_URL),
	maxRequests: DEFAULT_MAX_REQUESTS,
};
