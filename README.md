<h1 align="center">CloudGlide</h1>
<div align="center">
  <img src="assets/cloudglide.png" height="200" />
</div>

<div align="center">
  <a href="https://github.com/Fufi1925/CloudGlide3">Repository</a> |
  <a href="https://vercel.com">Deploy on Vercel</a> |
  <a href="https://www.gnu.org/licenses/agpl-3.0.html">AGPL-3.0</a>
</div>

---

CloudGlide is an experimental interception-based web proxy designed to evade internet censorship and bypass arbitrary browser restrictions.<br><br>
CloudGlide allows you to sandbox arbitrary web content, bypass CORS restrictions on loading websites, and instrument and debug websites inside the browser itself. This is accomplished through a combination of interception (Service Worker), rewriting (HTML/CSS/JS, including a Rust/WASM JavaScript rewriter), and client-side sandboxing/patching of browser APIs. CloudGlide is a renamed fork of MercuryWorkshop's open-source work — see *Credits* below. Proxied URLs live under `/~/cg/…`, the client bundle is served from `/cloudglide/`, and the in-page globals are `$cloudglide$…`.

## Deploy on Vercel (free)

This repository is set up to deploy as-is on [Vercel](https://vercel.com) (Hobby/free plan is enough):

1. Push/fork this repository (`Fufi1925/CloudGlide3`) to your GitHub account.
2. In the Vercel dashboard: **Add New → Project**, import the repository.
3. Leave the settings as detected — `vercel.json` already defines the install command, build command, output directory (`packages/demo/dist`) and the `/api/proxy` function limits. No environment variables are required.
4. Click **Deploy**. The first build takes several minutes: the build script (`scripts/vercel-build.sh`) installs the Rust nightly toolchain, `wasm-bindgen`, Binaryen (`wasm-opt`) and `wasm-snip`, compiles the JS rewriter to WebAssembly, builds all packages with `./cv build demo`, and batches the demo as a purely static site plus one serverless function.

How it works on Vercel:

- The demo/playground UI is static output (`packages/demo/dist`), including `cloudglide.js`/`cloudglide.wasm`, the controller bundles and `sw.js` at the root.
- A Service Worker intercepts proxied navigation under `/~/cg/…` exactly as in local development.
- Because serverless hosting cannot run a long-lived Wisp WebSocket server, the default transport on Vercel is the **CloudGlide Fetch transport** (`packages/demo/src/fetch-transport.ts`): each outbound request is sent to the same-origin serverless function `api/proxy.ts`, which performs the real HTTP/HTTPS request. The build sets `VITE_CLOUDGLIDE_TRANSPORT=fetch`, and `*.vercel.app` deployments auto-detect fetch mode as a fallback.

Free-plan limitations to be aware of:

- **No WebSockets through the fetch transport** (serverless cannot proxy raw WebSocket connections). Sites that require WebSockets need the Epoxy/Libcurl transport against a self-hosted Wisp server — select those in the demo's Settings tab when self-hosting.
- Request bodies are buffered by the platform (4.5 MB limit on Vercel) and serverless functions time out at the configured 60 s, so very large uploads and endless streams are not suited to the free tier.

## Development

### Dependencies

- Recent `node.js` (≥ 22.18) and `pnpm` (pinned via `packageManager`)
- `rustup` (nightly toolchain + `wasm32-unknown-unknown` target and `rust-src`, see `packages/core/rewriter/rust-toolchain.toml`)
- `wasm-bindgen` (version pinned in `packages/core/cv.ts`, currently 0.2.105)
- Binaryen's `wasm-opt`
- [the `wasm-snip` fork](https://github.com/r58Playz/wasm-snip) (optional size optimization; the build falls back gracefully without it)

#### Building

- Build all packages with `./cv build` (`.\cv.ps1` on Windows). This installs dependencies, offers to install the Rust tools above through Cargo, and only rebuilds what changed. `./cv build demo` builds just what the demo/Vercel deployment needs; `./cv build wasm` builds just the rewriter.

### Running CloudGlide locally

Full development server (demo + Wisp + Rspack watch) at the repository root:

```sh
./cv dev
```

The demo should now be running at <http://localhost:4141> (Wisp on 4142) and rebuilds on file changes, excluding the rewriter.

Vercel-mode preview without Vercel (static demo + local `/api/proxy`, fetch transport):

```sh
VITE_CLOUDGLIDE_TRANSPORT=fetch VITE_WISP_URL=wss://cloudglide.invalid/ ./cv build demo
node --experimental-strip-types scripts/preview-server.ts   # http://localhost:4141
```

### Packages

| Package | npm name | Purpose |
| --- | --- | --- |
| `packages/core` | `@cloudglide3/cloudglide` | Client sandbox/patching, fetch handling, HTML/CSS/JS/URL rewriters, Rust/WASM JS rewriter |
| `packages/controller` | `@cloudglide3/cloudglide-controller` | Reference controller connecting pages and the Service Worker |
| `packages/utils` | `@cloudglide3/cloudglide-utils` | Controller plugins (HTTP cache, URL watcher, link/event handling) |
| `packages/bootstrap` | `@cloudglide3/cloudglide-bootstrap` | Runtime bootstrap that downloads the bundles from npm and serves a Wisp endpoint (requires the `@cloudglide3/*` packages to be published first; not used by the Vercel deployment) |
| `packages/create-cloudglide-app` | `create-cloudglide-app` | CLI scaffolding a CloudGlide proxy app |
| `packages/demo` | `@cloudglide3/cloudglide-demo` | Demo/playground website (the Vercel output) |
| `packages/rpc` | `@cloudglide3/rpc` | Minimal MessagePort RPC used between Service Worker, controller and frames |
| `packages/runway` | — | Playwright-based browser test-suite (differential tests vs. a bare harness) |
| `packages/cv` | — | Internal build orchestration (`./cv` commands/tasks) |

## Credits

CloudGlide (this fork) is developed from the open-source work of [MercuryWorkshop](https://github.com/MercuryWorkshop), renamed and packaged for serverless deployment. Original authors retain their copyright; this project remains licensed under the **AGPL-3.0-only** license (`"license": "AGPL-3.0-only"` in each package). Transports (`@mercuryworkshop/proxy-transports`, `@mercuryworkshop/epoxy-transport`, `@mercuryworkshop/libcurl-transport`, `@mercuryworkshop/wisp-js`) remain upstream MercuryWorkshop packages.
