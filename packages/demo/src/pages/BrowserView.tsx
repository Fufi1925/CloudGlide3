import {
	css,
	type Component,
	createState,
} from "dreamland/core";
import {
	CatchEscapedLinksPlugin,
	UrlWatcherPlugin,
} from "@cloudglide3/cloudglide-utils";
import { cachePlugin, controller } from "..";
import { demoSettingsStore, normalizeHomeUrl } from "../store";
import type { Frame } from "@cloudglide3/cloudglide-controller";

/** Where a fresh tab starts: Google, like a brand-new browser window. */
export const DEFAULT_TAB_URL = "https://www.google.com/";

export type BrowserTab = {
	id: string;
	url: string;
};

let tabSeq = 0;

/**
 * The browser's tabs and its single backing frame.
 *
 * There is one iframe/Frame for all tabs (switching tabs navigates it);
 * the sidebar on the left is driven by `tabs`, the omnibox by `url`,
 * which always mirrors the active tab. `frame` is read by the request
 * viewer to attach its capture plugin.
 */
export const browserState = createState({
	url: DEFAULT_TAB_URL as string,
	frame: null! as Frame,
	tabs: [] as BrowserTab[],
	activeId: "" as string,
});

export function activeTab(): BrowserTab | undefined {
	return browserState.tabs.find((tab) => tab.id === browserState.activeId);
}

/** The label a sidebar tab shows for a URL: its host, without `www.`. */
export function tabTitle(url: string): string {
	try {
		const host = new URL(url).hostname.replace(/^www\./, "");
		return host || url;
	} catch {
		return url.length > 28 ? `${url.slice(0, 28)}…` : url;
	}
}

/** The letter shown in a sidebar tab's avatar. */
export function tabInitial(url: string): string {
	return (tabTitle(url)[0] ?? "?").toUpperCase();
}

/** The host part of a tab URL (`discord.com`), without `www.`. */
export function tabHost(url: string): string {
	try {
		return new URL(url).hostname.replace(/^www\./, "");
	} catch {
		return tabTitle(url);
	}
}

/**
 * The path part of a tab URL (`/channels/@me`), or an empty string for a
 * site's root — that is the muted second line under a sidebar tab's host.
 */
export function tabPath(url: string): string {
	try {
		const parsed = new URL(url);
		return parsed.pathname === "/" ? "" : parsed.pathname;
	} catch {
		return "";
	}
}

/** Point the active tab at the URL the frame actually navigated to. */
export function syncActiveTabUrl(url: string): void {
	const id = browserState.activeId;
	if (!id || url === "about:blank") return;
	if (browserState.tabs.some((tab) => tab.id === id && tab.url === url)) {
		return;
	}
	browserState.tabs = browserState.tabs.map((tab) =>
		tab.id === id ? { ...tab, url } : tab,
	);
}

/** Open a tab (Google by default), make it active, and navigate to it. */
export function openTab(url: string = DEFAULT_TAB_URL): BrowserTab {
	const tab: BrowserTab = { id: `tab-${++tabSeq}`, url };
	browserState.tabs = [...browserState.tabs, tab];
	browserState.activeId = tab.id;
	browserState.url = url;
	browserState.frame?.go(url);
	return tab;
}

/** Switch to an existing tab. */
export function selectTab(id: string): void {
	const tab = browserState.tabs.find((candidate) => candidate.id === id);
	if (!tab) return;
	browserState.activeId = tab.id;
	browserState.url = tab.url;
	browserState.frame?.go(tab.url);
}

/**
 * Close a tab. Closing the active one activates its neighbour; closing
 * the last one opens a fresh Google tab, so the browser is never empty.
 */
export function closeTab(id: string): void {
	const index = browserState.tabs.findIndex((tab) => tab.id === id);
	if (index === -1) return;
	const wasActive = browserState.activeId === id;
	const tabs = browserState.tabs.filter((tab) => tab.id !== id);

	if (tabs.length === 0) {
		browserState.tabs = [];
		browserState.activeId = "";
		openTab();
		return;
	}

	browserState.tabs = tabs;
	if (wasActive) {
		const next = tabs[Math.min(index, tabs.length - 1)];
		browserState.activeId = next.id;
		browserState.url = next.url;
		browserState.frame?.go(next.url);
	}
}

export const Omnibox: Component = function (cx) {
	const navigate = () => {
		let url: string;
		try {
			url = normalizeHomeUrl(browserState.url);
		} catch (e) {
			console.error("navigate failed:", e);
			return;
		}
		browserState.url = url;
		syncActiveTabUrl(url);
		demoSettingsStore.homeUrl = browserState.url;
		browserState.frame?.go(browserState.url);
	};
	return (
		<form
			class="url-form"
			on:submit={(e: SubmitEvent) => {
				e.preventDefault();
				navigate();
			}}
		>
			<div class="browser-omnibox-shell">
				<div class="omnibox-nav" aria-hidden="true">
					<button
						type="button"
						class="nav-btn"
						on:click={() => browserState.frame?.back()}
					>
						<span class="material-symbols-outlined">arrow_back</span>
					</button>
					<button
						type="button"
						class="nav-btn"
						on:click={() => browserState.frame?.forward()}
					>
						<span class="material-symbols-outlined">arrow_forward</span>
					</button>
					<button
						type="button"
						class="nav-btn"
						on:click={() => browserState.frame?.reload()}
					>
						<span class="material-symbols-outlined">refresh</span>
					</button>
				</div>
				<input
					id="search"
					class="url-input"
					type="text"
					value={use(browserState.url)}
					spellcheck="false"
					placeholder="Enter URL or search..."
				/>
			</div>
		</form>
	);
};
Omnibox.style = css`
	:scope {
		display: flex;
		align-items: center;
		/*padding: 0.25em 0.45em;*/
		background: #0f0f0f;
		border-bottom: 1px solid #2a2a2a;
		min-width: 0;
		width: 100%;
	}
	.browser-omnibox-shell {
		display: flex;
		width: 100%;
		align-items: center;
		gap: 0.35em;
		min-width: 0;
		border: 0;
		background: transparent;
		padding: 0;
		flex: 1;
	}
	.omnibox-nav {
		display: flex;
		align-items: center;
		gap: 0.15em;
		padding-right: 0.25em;
		border-right: 1px solid #2a2a2a;
	}
	.nav-btn {
		border: 0;
		background: transparent;
		color: #8f8f8f;
		width: 1.5em;
		height: 1.5em;
		padding: 0;
		border-radius: 3px;
		cursor: pointer;
		font-size: 0.9em;
		line-height: 1.5em;
		min-width: 1.5em;
		min-height: 1.5em;
		margin: 0;
		text-align: center;
		display: inline-flex;
		align-items: center;
		justify-content: center;
	}
	.nav-btn:hover {
		background: #1f1f1f;
		color: #d0d0d0;
	}
	.browser-omnibox-shell .material-symbols-outlined {
		font-size: 15px !important;
		line-height: 1 !important;
		font-variation-settings:
			"OPSZ" 20,
			"wght" 300,
			"FILL" 0,
			"GRAD" 0;
	}
	.url-input {
		box-sizing: border-box;
		width: 100%;
		background: #0f0f0f;
		border: 1px solid transparent;
		border-radius: 3px;
		color: #e5e7eb;
		outline: none;
		font-size: 0.9em;
		padding: 0.22em 0.18em;
		min-width: 0;
		flex: 1;
	}
	.url-input::placeholder {
		color: #6f7680;
	}
	.url-input:focus {
		border-color: #38bdf8;
	}
`;

const BrowserView: Component<
	{
		active: boolean;
	},
	{},
	{
		frameel: HTMLIFrameElement;
	}
> = function (cx) {
	cx.mount = async () => {
		await controller.wait();

		let urlWatcher = new UrlWatcherPlugin((url) => {
			if (url === "about:blank") return;
			browserState.url = url;
			syncActiveTabUrl(url);
		});
		let catchEscapedLinks = new CatchEscapedLinksPlugin(
			(url) =>
				new URL(`/?goto=${encodeURIComponent(url.href)}`, location.origin),
		);
		browserState.frame = controller.createFrame(this.frameel, {
			plugins: [cachePlugin, urlWatcher, catchEscapedLinks],
		});

		let goto = new URL(location.href).searchParams.get("goto");
		if (browserState.tabs.length === 0) {
			// a fresh browser starts on Google (unless ?goto= said otherwise)
			openTab(goto ?? DEFAULT_TAB_URL);
		} else {
			const tab = activeTab();
			if (tab) browserState.frame.go(tab.url);
		}
		if (goto) {
			history.replaceState(null, "", location.href.split("?")[0]);
		}
	};

	return (
		<div
			class={use(this.active).map(
				(active) => `tab-panel browser-view ${active ? "active" : ""}`
			)}
		>
			<iframe this={use(this.frameel)}></iframe>
		</div>
	);
};

BrowserView.style = css`
	:scope {
		flex: 1;
		width: 100%;
		min-width: 0;
		min-height: 0;
		display: none;
		flex-direction: column;
	}

	:scope.active {
		display: flex;
	}

	iframe {
		background: white;
		flex: 1;
		min-width: 0;
		min-height: 0;
		border: none;
		width: 100%;
		height: 100%;
	}
`;

export default BrowserView;
