import { createState } from "dreamland/core";

/**
 * Demo sign-in.
 *
 * There is exactly one account for now — a test account, checked entirely
 * on the client. This is not real authentication (anyone can read the
 * credentials in the bundle); it only gates the demo's interface behind
 * the splash → login flow. Replace with a server-backed check before
 * treating it as security.
 */
export const TEST_ACCOUNT = {
	username: "test",
	password: "cloudglide123",
	displayName: "Test",
} as const;

const SESSION_KEY = "cloudglide-demo-user";

export type AuthScreen = "splash" | "login" | "app";

function storedUser(): string | null {
	try {
		return sessionStorage.getItem(SESSION_KEY);
	} catch {
		return null;
	}
}

/**
 * Which screen the demo opens on. Always the CloudGlide splash first; from
 * there it continues either straight into the browser (this tab session
 * already signed in) or to the login form.
 */
export const authState = createState({
	screen: "splash" as AuthScreen,
	user: storedUser(),
});

/** Advance past the splash screen: into the browser, or to the login form. */
export function completeSplash(): void {
	authState.screen = authState.user ? "app" : "login";
}

/**
 * Check credentials against the test account. The username is trimmed and
 * case-insensitive; the password is exact.
 */
export function tryLogin(username: string, password: string): boolean {
	const ok =
		username.trim().toLowerCase() === TEST_ACCOUNT.username &&
		password === TEST_ACCOUNT.password;
	if (!ok) return false;

	authState.user = TEST_ACCOUNT.username;
	try {
		sessionStorage.setItem(SESSION_KEY, TEST_ACCOUNT.username);
	} catch {}
	authState.screen = "app";
	return true;
}

/** Sign out and go back to the login form. */
export function logout(): void {
	authState.user = null;
	try {
		sessionStorage.removeItem(SESSION_KEY);
	} catch {}
	authState.screen = "login";
}
