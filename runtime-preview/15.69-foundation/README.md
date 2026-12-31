# GalWeb 15.69 · Browser runtime layer — partial source developer preview

GalWeb is a browser game runtime integration project, not simply a file detector or a plugin list. It provides local resource delivery, browser Worker/renderer integration, input lifecycle, state identity, storage isolation, and a bounded module boundary. This source preview exposes independently reusable runtime-layer code and a working **original authored** playable two-choice text fixture with persistent browser progress.

**Not the full private QLIE runtime or a commercial-game release.** Earlier separate local development had two QLIE installations reach their original title, a route and re-opened progress. The public candidate deliberately omits the commercial archive selection, companion/parameter resolution and raw archive slice bridge. Its patched Rust browser host explicitly refuses QLIE native startup. The original media and game files, third-party binaries, fonts, private settings and proofs are absent. No claim of current commercial compatibility, full-route verification, mobile certification, original save interoperability or official endorsement.

## Quick start: authored browser fixture

On trusted Windows local disks, provide your own Node.js (validated locally with 24.24.0) and Chromium-based browser with cross-origin isolation, Web Locks, IndexedDB, Worker and SharedArrayBuffer. Run:

    node launch.mjs 31979

Open the printed loopback link; choose Blue or Amber, save, choose again and load, close page and reopen to load. All fixture text is original, and its tiny synthetic file is constructed in memory. There is no upload, remote hosting, game directory selector, font requirement, source-code execution, archive decoding, key lookup, or audio pipeline in this fixture. The storage adapter derives an identity from explicit file contents and the version hash; broker commits await IndexedDB transaction completion. Same project locks exclude duplicate active tabs. The source-only fixture uses JavaScript, not the unbuilt WASM.

`node test-fixture.mjs <your-local-Playwright-module-directory> <your-Chromium-executable> [port]` is optional. No dependencies downloaded automatically. This preview's independent local Chrome short test verified choice, save/load, close/reopen progress, duplicate-tab lock refusal and unlisted path 403. No external or media requests or page errors. Port conflicts should be resolved by choosing a separate port; origin changes isolate existing storage. Treat all input directories as trusted and exclusively controlled; file and component hashes do not prove licensing or make an OS sandbox.

## Partial engine source patches

Use a **separate, fresh** official CrySirror checkout at 1f339733bad0c329972fe48f61e6f0ff9c73ca8c. Source and version: https://github.com/xmoezzz/CrySirror/tree/1f339733bad0c329972fe48f61e6f0ff9c73ca8c . The independently checked official source tar SHA-256 is in UPSTREAM.json; use that exact source archive or matching clean Git checkout. No full upstream checkout is in this package.

Patch order:

    git apply --check /path/to/patches/engine-base.patch
    git apply /path/to/patches/engine-base.patch

For the alternate four-file render/scene variant (named main here), additionally:

    git apply --check /path/to/patches/variant-main.patch
    git apply /path/to/patches/variant-main.patch

The independent source-only verification applied the base patch to the 27 selected upstream/new paths, then the main four-file patch, and matched all recorded LF-normalized source SHA-256 values. Git may materialize CRLF on Windows; normalized LF hashes are documented. Historical late-only compat.patch does not recreate the full original differences and is not included. The public base includes 22 modified and five newly authored storage/admission files; local_pack.rs and its lib.rs registration are excluded; browser.rs is deliberately revised to reject QLIE. It is not the private 15.68 build and is not asserted byte-equivalent to prior JS/WASM.

### Two developer build recipes (not clean-built for this candidate)

Read BUILD.md and DEPENDENCIES.json. Supply your own exact Rust 1.101.0/Cargo 1.101.0, matching wasm32-unknown-unknown standard library, wasm-bindgen CLI 0.2.129, and four fixed third-party dependency source revisions in a sibling qlie-deps directory. Do not bundle their archives or the toolchain here. The source checkout and developer-provided dependencies remain separate from the source preview.

- Base variant: run `Build-Web.ps1 -Checkout <absolute patched checkout> -Output <new absolute directory> -Variant more -DependencyArchives <separate local verified tar directory>`.
- Main variant: first apply the four-file patch; use the same command with `-Variant main`.

The script checks exact selected LF file fingerprints and supplied dependency tar hashes; the user must independently assure dependency extraction corresponds to these archives, build environment and complete upstream checkout. No download or automatic installation. `-DryRun` verifies prerequisites without compilation; not executed against a complete clean build environment here. The public archive/host exclusion changes the runtime capability; complete clean compile, linker parity, byte equivalence and browser native engine startup remain unverified. The source lock corresponds to the private development dependency graph with provided path dependencies; Cargo --locked may reject unresolved lock/version or environment differences. Stop rather than silently update dependencies. This is not a ready-to-run QLIE package, and no generated binary is included.

## License

Original GalWeb source files marked GPL-3.0-only retain that license. Modified CrySirror code and borrowed storage source retain MPL-2.0 / original file declarations; no relicensing. Source-only patches preserve copyright and references. Separate public source licenses are included; see NOTICE.md and DEPENDENCIES.json. Any future combined/binary distribution requires a separate full dependency and corresponding-source/license review. Proprietary game resources and authorization remain separate.

