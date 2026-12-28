import { css, type Component } from "dreamland/core";
import { TEST_ACCOUNT, completeSplash, tryLogin } from "../auth";

const ICON_FONT_IMPORT =
	'@import url("https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20,400,0,0");';

/**
 * The CloudGlide splash screen: the first thing seen on load. Shows the
 * brand briefly, then continues to the login form (or straight into the
 * browser when this tab session is already signed in). Clicking skips
 * the wait.
 */
export const SplashScreen: Component<{}, {}, {}> = function (cx) {
	cx.mount = () => {
		setTimeout(() => completeSplash(), 1600);
	};

	return (
		<div class="cg-splash" on:click={() => completeSplash()}>
			<img class="cg-splash-logo" src="/icon.png" alt="CloudGlide" />
			<div class="cg-splash-title">
				Cloud<span class="cg-splash-accent">Glide</span>
			</div>
			<div class="cg-splash-tagline">Der Browser im Browser.</div>
			<div class="cg-splash-bar">
				<div class="cg-splash-bar-fill" />
			</div>
			<div class="cg-splash-hint">Wird geladen … tippen zum Überspringen</div>
		</div>
	);
};

SplashScreen.style = css`
	${ICON_FONT_IMPORT}

	.cg-splash {
		position: fixed;
		inset: 0;
		z-index: 100;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.9rem;
		background:
			radial-gradient(60rem 40rem at 50% 30%, #123044 0%, transparent 60%),
			radial-gradient(50rem 35rem at 50% 85%, #0b2a3a 0%, transparent 60%),
			#05070a;
		color: #fff;
		cursor: pointer;
		user-select: none;
	}
	.cg-splash-logo {
		width: 7.5rem;
		height: 7.5rem;
		border-radius: 1.6rem;
		box-shadow:
			0 0 0 1px rgba(56, 189, 248, 0.35),
			0 1.2rem 3.5rem rgba(56, 189, 248, 0.35);
		animation: cg-splash-float 2.4s ease-in-out infinite;
	}
	@keyframes cg-splash-float {
		0%,
		100% {
			transform: translateY(0);
		}
		50% {
			transform: translateY(-0.45rem);
		}
	}
	.cg-splash-title {
		font-size: 3.1rem;
		font-weight: 800;
		letter-spacing: 0.01em;
		line-height: 1;
	}
	.cg-splash-accent {
		background: linear-gradient(90deg, #38bdf8, #22d3ee);
		-webkit-background-clip: text;
		background-clip: text;
		color: transparent;
	}
	.cg-splash-tagline {
		color: #9db4c4;
		font-size: 1.05rem;
	}
	.cg-splash-bar {
		width: 11rem;
		height: 0.3rem;
		border-radius: 999px;
		background: rgba(255, 255, 255, 0.12);
		overflow: hidden;
		margin-top: 0.6rem;
	}
	.cg-splash-bar-fill {
		height: 100%;
		width: 0;
		border-radius: 999px;
		background: linear-gradient(90deg, #38bdf8, #22d3ee);
		animation: cg-splash-load 1.5s ease-out forwards;
	}
	@keyframes cg-splash-load {
		to {
			width: 100%;
		}
	}
	.cg-splash-hint {
		color: #5f7484;
		font-size: 0.8rem;
	}
`;

/**
 * The sign-in form: checks against the test account (see `../auth`).
 * Wrong credentials shake the card and show an error; right ones go
 * straight into the browser.
 */
export const LoginScreen: Component<
	{},
	{},
	{ username: string; password: string; error: string }
> = function () {
	this.username ??= "";
	this.password ??= "";
	this.error ??= "";

	const submit = (e: SubmitEvent) => {
		e.preventDefault();
		if (!tryLogin(this.username, this.password)) {
			this.error = "Benutzername oder Passwort falsch.";
		}
	};

	return (
		<div class="cg-login">
			<form
				class={use(this.error).map(
					(error) => `cg-login-card ${error ? "cg-login-shake" : ""}`,
				)}
				on:submit={submit}
			>
				<img class="cg-login-logo" src="/icon.png" alt="CloudGlide" />
				<div class="cg-login-title">Willkommen bei CloudGlide</div>
				<div class="cg-login-subtitle">Melde dich an, um zu starten.</div>

				{use(this.error).map((error) =>
					error ? <div class="cg-login-error">{error}</div> : null,
				)}

				<label class="cg-login-field">
					<span>Benutzername</span>
					<input
						type="text"
						autocomplete="username"
						placeholder="Benutzername"
						on:input={(e: Event) => {
							this.username = (e.target as HTMLInputElement).value;
						}}
					/>
				</label>
				<label class="cg-login-field">
					<span>Passwort</span>
					<input
						type="password"
						autocomplete="current-password"
						placeholder="Passwort"
						on:input={(e: Event) => {
							this.password = (e.target as HTMLInputElement).value;
						}}
					/>
				</label>

				<button class="cg-login-button" type="submit">
					Anmelden
				</button>

				<div class="cg-login-demo">
					Test-Konto: <b>{TEST_ACCOUNT.username}</b> /{" "}
					<b>{TEST_ACCOUNT.password}</b>
				</div>
			</form>
		</div>
	);
};

LoginScreen.style = css`
	${ICON_FONT_IMPORT}

	.cg-login {
		position: fixed;
		inset: 0;
		z-index: 100;
		display: flex;
		align-items: center;
		justify-content: center;
		background:
			radial-gradient(60rem 40rem at 50% 30%, #123044 0%, transparent 60%),
			radial-gradient(50rem 35rem at 50% 85%, #0b2a3a 0%, transparent 60%),
			#05070a;
		color: #fff;
		padding: 1rem;
		box-sizing: border-box;
	}
	.cg-login-card {
		width: 100%;
		max-width: 24rem;
		display: flex;
		flex-direction: column;
		gap: 0.85rem;
		background: rgba(17, 24, 32, 0.92);
		border: 1px solid #26313d;
		border-radius: 1.25rem;
		padding: 2rem 1.75rem;
		box-shadow: 0 1.5rem 4rem rgba(0, 0, 0, 0.55);
	}
	.cg-login-shake {
		animation: cg-login-shake 0.35s ease-in-out;
	}
	@keyframes cg-login-shake {
		0%,
		100% {
			transform: translateX(0);
		}
		25% {
			transform: translateX(-0.45rem);
		}
		75% {
			transform: translateX(0.45rem);
		}
	}
	.cg-login-logo {
		width: 4rem;
		height: 4rem;
		border-radius: 1rem;
		align-self: center;
		box-shadow: 0 0 0 1px rgba(56, 189, 248, 0.35);
	}
	.cg-login-title {
		font-size: 1.35rem;
		font-weight: 700;
		text-align: center;
	}
	.cg-login-subtitle {
		color: #9db4c4;
		font-size: 0.9rem;
		text-align: center;
		margin-top: -0.45rem;
	}
	.cg-login-error {
		background: rgba(220, 38, 38, 0.14);
		border: 1px solid rgba(220, 38, 38, 0.5);
		color: #fca5a5;
		border-radius: 0.6rem;
		padding: 0.55rem 0.75rem;
		font-size: 0.85rem;
		text-align: center;
	}
	.cg-login-field {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		font-size: 0.85rem;
		color: #c3d2de;
	}
	.cg-login-field input {
		background: #0a0f14;
		border: 1px solid #2b3947;
		border-radius: 0.65rem;
		color: #fff;
		padding: 0.65rem 0.8rem;
		font-size: 0.95rem;
		outline: none;
	}
	.cg-login-field input:focus {
		border-color: #38bdf8;
		box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.25);
	}
	.cg-login-button {
		margin-top: 0.35rem;
		border: 0;
		border-radius: 0.65rem;
		padding: 0.75rem 1rem;
		font-size: 1rem;
		font-weight: 700;
		color: #04121c;
		background: linear-gradient(90deg, #38bdf8, #22d3ee);
		cursor: pointer;
	}
	.cg-login-button:hover {
		filter: brightness(1.08);
	}
	.cg-login-demo {
		color: #71869a;
		font-size: 0.8rem;
		text-align: center;
	}
	.cg-login-demo b {
		color: #a8c3d4;
	}
`;
