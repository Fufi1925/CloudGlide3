import { css, type Component } from "dreamland/core";
import { versionInfo } from "@cloudglide3/cloudglide";
import { LoginScreen, SplashScreen } from "./components/AuthScreens";
import BrowserView from "./pages/BrowserView";
import RequestViewer from "./pages/RequestViewer";
import PlaygroundView from "./pages/Playground";
import SettingsView from "./pages/SettingsPage";
import {
	Omnibox,
	browserState,
	closeTab,
	openTab,
	selectTab,
	tabHost,
	tabInitial,
	tabPath,
	type BrowserTab,
} from "./pages/BrowserView";
import { requestsState } from "./pages/RequestViewer";
import { TEST_ACCOUNT, authState, logout } from "./auth";

type ViewTab = "browser" | "requests" | "playground" | "settings";

/** One entry in the sidebar's tab list. */
const SideTab: Component<{
	tab: BrowserTab;
	isActive: boolean;
	viewActive: boolean;
	onOpen: () => void;
}> = function () {
	const host = tabHost(this.tab.url);
	return (
		<div
			class={use(this.isActive, this.viewActive).map(
				([isActive, viewActive]) =>
					`side-tab ${isActive && viewActive ? "active" : ""}`,
			)}
			title={this.tab.url}
			on:click={(e: Event) => {
				// The close button sits inside the clickable row; a click
				// that started on it must close, never (re)select the tab.
				if ((e.target as HTMLElement).closest(".tab-close")) return;
				this.onOpen();
			}}
		>
			<span class="tab-favicon">
				<span class="tab-initial">{tabInitial(this.tab.url)}</span>
				<img
					class="tab-icon"
					src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=64`}
					alt=""
					on:error={(e: Event) => {
						(e.target as HTMLImageElement).style.display = "none";
					}}
				/>
			</span>
			<span class="tab-texts">
				<span class="tab-host">{host}</span>
				<span class="tab-path">{tabPath(this.tab.url)}</span>
			</span>
			<button
				type="button"
				class="tab-close"
				title="Tab schließen"
				on:click={(e: Event) => {
					e.stopPropagation();
					closeTab(this.tab.id);
				}}
			>
				<span class="material-symbols-outlined">close</span>
			</button>
		</div>
	);
};

/**
 * The signed-in shell: a browser inside the browser.
 *
 * Left sidebar with the view navigation (Browser / Requests / Playground /
 * Settings), the open browser tabs, and the signed-in user; the main area
 * holds the omnibox and whichever view is active. A fresh tab always
 * starts on Google.
 */
const Shell: Component<{}, {}, { activeTab: ViewTab }> = function () {
	this.activeTab ??= "browser";

	const viewButton = (
		view: ViewTab,
		icon: string,
		label: string,
		badge?: any,
	) => (
		<button
			type="button"
			class={use(this.activeTab).map(
				(tab) => `view-button ${tab === view ? "active" : ""}`,
			)}
			on:click={() => {
				this.activeTab = view;
			}}
		>
			<span class="material-symbols-outlined">{icon}</span>
			<span class="nav-label">{label}</span>
			{badge}
		</button>
	);

	return (
		<div class="shell">
			<aside class="sidebar">
				<div class="brand">
					<img class="brand-logo" src="/icon.png" alt="" />
					<div class="brand-text">
						<div class="brand-name">
							Cloud<span class="brand-accent">Glide</span>
						</div>
						<div class="brand-version">v{versionInfo.version}</div>
					</div>
				</div>

				<nav class="view-nav">
					{viewButton("browser", "travel_explore", "Browser")}
					{viewButton(
						"requests",
						"receipt_long",
						"Requests",
						<span class="view-badge">
							{use(requestsState.requests).map((requests) =>
								requests.length ? `(${requests.length})` : "",
							)}
						</span>,
					)}
					{viewButton("playground", "science", "Playground")}
					{viewButton("settings", "settings", "Settings")}
				</nav>

				<div class="tabs-head">
					<span class="tabs-title">Tabs</span>
					<button
						type="button"
						class="new-tab-btn"
						title="Neuer Tab"
						on:click={() => {
							this.activeTab = "browser";
							openTab();
						}}
					>
						<span class="material-symbols-outlined">add</span>
					</button>
				</div>

				<div class="tab-list">
					{use(browserState.tabs, browserState.activeId).map(
						([tabs, activeId]) =>
							tabs.length === 0 ? (
								<div class="tabs-empty">Keine Tabs offen</div>
							) : (
								tabs.map((tab) => (
									<SideTab
										tab={tab}
										isActive={tab.id === activeId}
										viewActive={use(this.activeTab).map(
											(view) => view === "browser",
										)}
										onOpen={() => {
											this.activeTab = "browser";
											selectTab(tab.id);
										}}
									/>
								))
							),
					)}
				</div>

				<div class="sidebar-footer">
					<div class="user-chip">
						<span class="user-avatar">
							{TEST_ACCOUNT.displayName[0]}
						</span>
						<span class="user-name">{TEST_ACCOUNT.displayName}</span>
						<button
							type="button"
							class="logout-btn"
							title="Abmelden"
							on:click={() => logout()}
						>
							<span class="material-symbols-outlined">logout</span>
						</button>
					</div>
				</div>
			</aside>

			<main class="main">
				{use(this.activeTab)
					.map((tab) => tab === "browser")
					.andThen(<Omnibox />)}
				<div
					class={use(this.activeTab).map(
						(tab) =>
							`tab-panel browser-panel ${tab === "browser" ? "active" : ""}`,
					)}
				>
					<BrowserView
						active={use(this.activeTab).map((tab) => tab === "browser")}
					/>
				</div>
				<div
					class={use(this.activeTab).map(
						(tab) =>
							`tab-panel requests-panel ${tab === "requests" ? "active" : ""}`,
					)}
				>
					<RequestViewer
						active={use(this.activeTab).map((tab) => tab === "requests")}
					/>
				</div>
				<div
					class={use(this.activeTab).map(
						(tab) =>
							`tab-panel playground-panel ${
								tab === "playground" ? "active" : ""
							}`,
					)}
				>
					<PlaygroundView
						active={use(this.activeTab).map((tab) => tab === "playground")}
					/>
				</div>
				<div
					class={use(this.activeTab).map(
						(tab) =>
							`tab-panel settings-tab ${tab === "settings" ? "active" : ""}`,
					)}
				>
					<SettingsView />
				</div>
			</main>
		</div>
	);
};

Shell.style = css`
	@import url("https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20,400,0,0");

	.material-symbols-outlined {
		font-family: "Material Symbols Outlined";
		font-weight: normal;
		font-style: normal;
		font-size: 11px;
		line-height: 1;
		letter-spacing: normal;
		text-transform: none;
		display: inline-block;
		white-space: nowrap;
		word-wrap: normal;
		direction: ltr;
		-webkit-font-smoothing: antialiased;
	}
	.shell {
		position: fixed;
		inset: 0;
		display: flex;
		margin: 0;
		overflow: hidden;
		background: black;
		color: #e5e7eb;
		font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
	}
	.sidebar {
		width: 16.5rem;
		flex-shrink: 0;
		display: flex;
		flex-direction: column;
		gap: 0.9rem;
		padding: 0.9rem 0.7rem;
		background: #0b0e12;
		border-right: 1px solid #1f2933;
		box-sizing: border-box;
		min-height: 0;
	}
	.brand {
		display: flex;
		align-items: center;
		gap: 0.65rem;
		padding: 0.15rem 0.3rem;
	}
	.brand-logo {
		width: 2.3rem;
		height: 2.3rem;
		border-radius: 0.65rem;
		box-shadow: 0 0 0 1px rgba(56, 189, 248, 0.35);
	}
	.brand-text {
		display: flex;
		flex-direction: column;
		line-height: 1.15;
		min-width: 0;
	}
	.brand-name {
		font-size: 1.12rem;
		font-weight: 800;
		color: #fff;
	}
	.brand-accent {
		background: linear-gradient(90deg, #38bdf8, #22d3ee);
		-webkit-background-clip: text;
		background-clip: text;
		color: transparent;
	}
	.brand-version {
		font-size: 0.68rem;
		color: #71869a;
	}
	.view-nav {
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
	}
	.view-button {
		display: flex;
		align-items: center;
		gap: 0.55rem;
		width: 100%;
		border: 0;
		border-radius: 0.6rem;
		background: transparent;
		color: #9fb0bf;
		padding: 0.52rem 0.6rem;
		font-size: 0.9rem;
		cursor: pointer;
		text-align: left;
	}
	.view-button:hover {
		background: #141d27;
		color: #d7e5f0;
	}
	.view-button.active {
		background: #16283a;
		color: #fff;
	}
	.view-button .material-symbols-outlined {
		font-size: 1.15rem;
	}
	.view-badge {
		color: #71869a;
		font-size: 0.8rem;
	}
	.tabs-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 0 0.35rem;
		margin-top: 0.4rem;
	}
	.tabs-title {
		font-size: 0.72rem;
		font-weight: 700;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: #71869a;
	}
	.new-tab-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 1.6rem;
		height: 1.6rem;
		border: 0;
		border-radius: 0.5rem;
		background: transparent;
		color: #9fb0bf;
		cursor: pointer;
		padding: 0;
	}
	.new-tab-btn:hover {
		background: #16283a;
		color: #fff;
	}
	.new-tab-btn .material-symbols-outlined {
		font-size: 1.15rem;
	}
	.tab-list {
		flex: 1;
		min-height: 0;
		overflow-y: auto;
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
	}
	.side-tab {
		display: flex;
		align-items: center;
		gap: 0.55rem;
		padding: 0.5rem 0.55rem;
		border-radius: 0.65rem;
		color: #c7d3df;
		cursor: pointer;
		user-select: none;
	}
	.side-tab:hover {
		background: #131b24;
	}
	.side-tab.active {
		background: #1b2a3a;
		color: #fff;
		box-shadow: inset 2px 0 0 #38bdf8;
	}
	.tab-favicon {
		position: relative;
		width: 1.9rem;
		height: 1.9rem;
		flex-shrink: 0;
		border-radius: 0.55rem;
		background: #22303f;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		overflow: hidden;
	}
	.tab-initial {
		font-size: 0.85rem;
		font-weight: 800;
		color: #7dd3fc;
	}
	.tab-icon {
		position: absolute;
		inset: 0;
		margin: auto;
		width: 1.15rem;
		height: 1.15rem;
		object-fit: contain;
	}
	.tab-texts {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		line-height: 1.25;
	}
	.tab-host {
		font-size: 0.86rem;
		font-weight: 600;
		color: #e6eef5;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.tab-path {
		font-size: 0.7rem;
		color: #71869a;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		min-height: 0.95rem;
	}
	.tab-close {
		flex-shrink: 0;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 1.9rem;
		height: 1.9rem;
		border: 0;
		border-radius: 0.55rem;
		background: transparent;
		color: inherit;
		cursor: pointer;
		padding: 0;
		opacity: 0;
	}
	.side-tab:hover .tab-close {
		opacity: 1;
	}
	.side-tab.active .tab-close {
		opacity: 0.75;
	}
	.tab-close:hover {
		background: rgba(255, 255, 255, 0.14);
		color: #fff;
		opacity: 1 !important;
	}
	.tab-close .material-symbols-outlined {
		font-size: 1.15rem;
	}
	@media (hover: none) {
		.tab-close {
			opacity: 0.7;
		}
	}
	.tabs-empty {
		color: #5f7484;
		font-size: 0.85rem;
		padding: 0.3rem 0.4rem;
	}
	.sidebar-footer {
		border-top: 1px solid #1f2933;
		padding-top: 0.7rem;
		display: flex;
		flex-direction: column;
		gap: 0.6rem;
	}
	.user-chip {
		display: flex;
		align-items: center;
		gap: 0.55rem;
		padding: 0.2rem 0.3rem;
	}
	.user-avatar {
		width: 1.9rem;
		height: 1.9rem;
		flex-shrink: 0;
		border-radius: 50%;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		background: linear-gradient(135deg, #38bdf8, #22d3ee);
		color: #04121c;
		font-weight: 800;
	}
	.user-name {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 0.9rem;
		color: #d7e5f0;
	}
	.logout-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 1.8rem;
		height: 1.8rem;
		border: 0;
		border-radius: 0.5rem;
		background: transparent;
		color: #9fb0bf;
		cursor: pointer;
		padding: 0;
	}
	.logout-btn:hover {
		background: #16283a;
		color: #fff;
	}
	.logout-btn .material-symbols-outlined {
		font-size: 1.15rem;
	}
	.main {
		flex: 1;
		min-width: 0;
		min-height: 0;
		display: flex;
		flex-direction: column;
	}
	.tab-panel {
		flex: 1;
		width: 100%;
		min-width: 0;
		min-height: 0;
		display: none;
	}
	.tab-panel.active {
		display: flex;
	}
	.requests-panel {
		flex-direction: column;
	}
	.playground-panel {
		width: 100%;
		min-width: 0;
		min-height: 0;
	}
	.settings-tab {
		width: 100%;
		min-width: 0;
		min-height: 0;
	}
	@media (max-width: 720px) {
		.sidebar {
			width: 4.3rem;
			padding: 0.9rem 0.5rem;
		}
		.brand-text,
		.nav-label,
		.view-badge,
		.tabs-title,
		.tab-texts,
		.user-name {
			display: none;
		}
		.view-button,
		.tabs-head {
			justify-content: center;
		}
		.side-tab {
			justify-content: center;
		}
		.tab-close {
			display: none;
		}
	}
`;

/**
 * First the CloudGlide splash, then the sign-in form (unless this tab
 * session is already signed in), then the browser shell.
 */
const App: Component = function () {
	return (
		<div>
			{use(authState.screen).map((screen) =>
				screen === "splash" ? (
					<SplashScreen />
				) : screen === "login" ? (
					<LoginScreen />
				) : (
					<Shell />
				),
			)}
		</div>
	);
};

export default App;
