**English** · [简体中文](README.zh-CN.md)

# Browser engine center

In GalWeb choose 浏览器运行中心. Point each field at your own trusted, unchanged local component directory on a fixed drive. The first parent is the default for Ren’Py, ONS and AGE. ONS and AGE overrides take precedence. KAG uses a separate folder. Defaults are components and components/kag under this directory. Settings last only for this session. Do not use network shares, links or reparse points. Hash checks do not provide sandboxing.

Click 打开运行中心, select a module and choose a local project or try a built-in story. Open 打开运行页 once ready. Stop the current service before switching. Close the game page after saving. Keep your tokenized local URL private. Control uses 127.0.0.1:47665.

| External component | Accepted input and save location |
|---|---|
| Ren’Py 8.5.3 | Put renpy-8.5.3-sdk and web together. 534 SDK entries and 5 Web files are verified. Native story mode uses official Web rendering, generated screens, a single FileSave/FileLoad slot and IDBFS on 47667. Wait for Synced before closing. The existing text mode runs generated flow and displays separate controls. No user Python is imported. |
| OpenMaidEngine | Select the parent of age-wasm, [built separately](../age-build/README.md). Load a local story in the browser. The VM produces native SAVE.DAT bytes in local browser storage on 47666. This adapter takes no original commercial installation, scripts or plugins. AGES 7 is unrelated. |
| ONScripterYuri Web 0.7.7beta | Select a parent containing LiberationMono-Regular.ttf 2.1.0 and a subfolder onsyuri_web with onsyuri.js and onsyuri.wasm. Use the engine's save menu on 47661. Only plain 0.txt and resources allowed by web/ons/project.mjs. |
| Kirikiroid2 Web + KAG3 for Z | Supply the exact deployment files listed in kag/pins.json, including the kag folder. All 35 hashes must match. Bookmarks on 47664 are bound to script and runtime. A build from source matching the deployment has not been confirmed. Supports first.ks in a project, scenario or data/scenario folder and the admitted KS-only XP3 subset. Rejects protected entries, bad checksums, project TJS, media and plugins. |

See [component origins](NOTICE.md) and [file provenance](web/THIRD_PARTY_NOTICES.md). Obtain [Ren’Py 8.5.3](https://www.renpy.org/dl/8.5.3/) SDK and Web kit, [ONScripterYuri](https://github.com/YuriSizuku/OnscripterYuri/releases/tag/v0.7.7beta) Web and matching font or the referenced Kirikiroid2 deployment and KAG3 for Z only for the selected engine. Keep the ONS GPL v2 distribution and its license separate from this GPL-3.0-only tool. No third-party engine is bundled. Storage belongs to the local origin and browser profile. Clearing site data can destroy saves. No migration from older ports, between engines or to the independent GalDeck extension.

## Shared story data

Use [Northern gate](../age-build/story.json) or [Harbor](age/harbor.json). A UTF-8 JSON file up to 64 KiB has format galweb.age/1, title and 2–128 nodes. Each node has text and zero to two choices. Each choice pairs a caption with a strictly later zero-based node index. All nodes must be reachable from node zero. No additional properties. AGE limits are 80/300/64 UTF-16 units for title/body/caption, representable in SYS4443. Ren’Py native mode allows short English text (32/100/25), digits, spaces and punctuation as specified in web/native.mjs. Use New story, Save 01 and Load 01. File content and runtime changes can separate saves.

## Other tools

QLIE / AGES signatures are metadata only. A permitted, already converted text project can be checked via intake.json and a complete, hash-verified stage in a GalWebHub-* temporary directory. Route checks stop at 256. The restricted reader does not launch the original archive. Unity Web v2 never hosts or executes an export. RPG handles only two pinned GalWebLab JSON examples, with bounded dialogue, variables and equipment. No arbitrary plugin, full maps or battles. The builder runs offline tests with original data. Link tests can skip if the system cannot create links.
