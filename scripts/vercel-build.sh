#!/usr/bin/env bash
# CloudGlide — Vercel build script.
#
# Vercel's build image has Node but no Rust toolchain, and the CloudGlide
# JavaScript rewriter is a Rust crate that must be compiled to WebAssembly
# (`./cv build demo` -> `core:wasm`). This script installs that toolchain
# (prebuilt binaries where possible, cargo only for wasm-snip), then builds
# the demo site with the serverless-friendly defaults:
#
#   VITE_CLOUDGLIDE_TRANSPORT=fetch   -> CloudGlide Fetch transport (/api/proxy)
#   (no RELEASE=1)                    -> debug WASM build; `wasm-opt` is only
#                                        checked for, not run, so deploys that
#                                        need the optimized release wasm can
#                                        set RELEASE=1 and reuse this script.
set -euo pipefail
cd "$(dirname "$0")/.."

export PATH="$HOME/.cargo/bin:$HOME/.local/bin:$PATH"
WASM_BINDGEN_VERSION="0.2.105" # keep in sync with packages/core/cv.ts

echo "==> pnpm"
if ! command -v pnpm >/dev/null 2>&1; then
	corepack enable 2>/dev/null || true
fi
if ! command -v pnpm >/dev/null 2>&1; then
	mkdir -p "$HOME/.local/bin"
	npm install -g --prefix "$HOME/.local" pnpm@12.17.0
fi
pnpm --version

echo "==> dependencies"
if [ ! -d node_modules ]; then
	pnpm install --frozen-lockfile
fi

echo "==> Rust toolchain (nightly + wasm32 target come from rewriter/rust-toolchain.toml)"
if ! command -v cargo >/dev/null 2>&1; then
	curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs \
		| sh -s -- -y --profile minimal
fi
export PATH="$HOME/.cargo/bin:$PATH"
# Trigger the pinned nightly toolchain (+ rust-src + wasm32-unknown-unknown)
# from packages/core/rewriter/rust-toolchain.toml now, with visible logs, so
# any toolchain problem fails here instead of deep inside the build. Note
# there must be a default toolchain: `cargo --version` at the repo root (no
# rust-toolchain.toml there) fails with --default-toolchain none.
(cd packages/core/rewriter && cargo --version && rustc --version)

echo "==> wasm-bindgen ${WASM_BINDGEN_VERSION} (prebuilt)"
if ! command -v wasm-bindgen >/dev/null 2>&1 \
	|| ! wasm-bindgen -V 2>/dev/null | grep -q "${WASM_BINDGEN_VERSION}"; then
	tmpdir="$(mktemp -d)"
	trap 'rm -rf "$tmpdir"' EXIT
	curl -sL -o "$tmpdir/wasm-bindgen.tgz" \
		"https://github.com/wasm-bindgen/wasm-bindgen/releases/download/${WASM_BINDGEN_VERSION}/wasm-bindgen-${WASM_BINDGEN_VERSION}-x86_64-unknown-linux-musl.tar.gz"
	tar -xzf "$tmpdir/wasm-bindgen.tgz" -C "$tmpdir"
	mkdir -p "$HOME/.cargo/bin"
	cp "$tmpdir/wasm-bindgen-${WASM_BINDGEN_VERSION}-x86_64-unknown-linux-musl/wasm-bindgen" \
		"$HOME/.cargo/bin/"
	rm -rf "$tmpdir"
	trap - EXIT
fi
wasm-bindgen -V

echo "==> wasm-opt (Binaryen, prebuilt)"
if ! command -v wasm-opt >/dev/null 2>&1; then
	bin_tag="$(curl -s https://api.github.com/repos/WebAssembly/binaryen/releases/latest \
		| sed -n 's/.*"tag_name": *"\([^"]*\)".*/\1/p' | head -n 1)"
	if [ -n "${bin_tag:-}" ]; then
		tmpdir="$(mktemp -d)"
		if curl -sL -o "$tmpdir/binaryen.tgz" \
			"https://github.com/WebAssembly/binaryen/releases/download/${bin_tag}/binaryen-${bin_tag}-x86_64-linux.tar.gz" \
			&& tar -xzf "$tmpdir/binaryen.tgz" -C "$tmpdir"; then
			mkdir -p "$HOME/.cargo/bin"
			cp "$tmpdir/binaryen-${bin_tag}/bin/wasm-opt" "$HOME/.cargo/bin/" || true
		fi
		rm -rf "$tmpdir"
	fi
fi
command -v wasm-opt >/dev/null 2>&1 && wasm-opt --version || echo "wasm-opt not installed (only needed for RELEASE=1 builds)"

echo "==> wasm-snip (optional size optimization)"
if ! command -v wasm-snip >/dev/null 2>&1; then
	(cd packages/core/rewriter && cargo install --git https://github.com/r58Playz/wasm-snip) \
		|| echo "warning: wasm-snip unavailable; building with the un-snipped rewriter wasm"
fi

echo "==> building CloudGlide demo (Vercel mode)"
export VITE_CLOUDGLIDE_TRANSPORT="fetch"
export VITE_WISP_URL="${VITE_WISP_URL:-wss://cloudglide.invalid/}"
./cv build demo --yes --no-install

echo "==> done: packages/demo/dist"
ls packages/demo/dist
