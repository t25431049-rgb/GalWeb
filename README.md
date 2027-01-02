# GalWeb · Desktop Preview

**English** | [简体中文](README.zh-CN.md)

[GalDeck](https://github.com/t25431049-rgb/GalDeck) is a separate browser extension. GalWeb Desktop runs independently.

**Bringing visual novel engine runtimes to the browser.**

GalWeb aims to build a cross-engine, cross-platform compatibility layer for visual novels, with particular emphasis on users' lawfully acquired Steam libraries. Adapters read scripts and resources, execute story logic, handle interactions and saves, and run supported games in the browser. Browsers provide general computing and rendering technologies such as WebAssembly and WebGPU, but do not natively understand game-specific engines, scripts or archives. Providing those game-specific runtime capabilities is GalWeb's core value.

GalWeb is more than an engine detector or a static text converter. It combines restricted script conversion with ports of real open-source runtimes. For example, development version 15.68 used the CrySirror QLIE WebAssembly interpreter to reach the original title screens and story portions of two real games in Chrome and restore saves after restarting the browser. That module is not yet included in the public Windows download. A shared runtime core for Android, iOS/iPadOS and macOS is a future goal; testing on mobile devices has not yet been performed.

**GalWeb is a standalone application, not a browser plug-in, and requires no browser extension.** The current Windows GUI supports limited script conversion and offline webpages, and provides a unified browser runtime center for specified runtimes that users lawfully obtain themselves. Public support scope and local development test records must be understood separately.

This is an independent experimental project, unaffiliated with other projects of the same or similar name. It is not an official website or product of any original engine. The original core and included examples are licensed under [GPL-3.0-only](LICENSE); also read the [provenance and licensing notice](NOTICE.md) and [third-party notices](THIRD_PARTY_NOTICES.md).

## Download the Windows GUI

**[GalWeb Desktop 0.3.5 Preview (Windows x64, approximately 35.6 MB)](https://github.com/t25431049-rgb/GalWeb/releases/download/v0.3.5-preview/GalWeb-Desktop-0.3.5-preview-win-x64.zip)** · [Release notes, corresponding source package and SHA-256](https://github.com/t25431049-rgb/GalWeb/releases/tag/v0.3.5-preview) · [Desktop documentation and build](desktop/README.md) · [Browser runtime center](desktop/center/README.md) · [GW1 runtime interface](desktop/RUNNERS.md) · [Older 0.3.4 Preview](https://github.com/t25431049-rgb/GalWeb/releases/tag/v0.3.4-preview) · [Older 0.3.3 Preview](https://github.com/t25431049-rgb/GalWeb/releases/tag/v0.3.3-preview) · [Older 0.3.2 Preview](https://github.com/t25431049-rgb/GalWeb/releases/tag/v0.3.2-preview) · [Older 0.3.1 Preview](https://github.com/t25431049-rgb/GalWeb/releases/tag/v0.3.1-preview)

**New in 0.3.5** · Set separate folders for the four external engines. AGE and Ren’Py can run the same short English story JSON, such as [Northern gate](desktop/age-build/story.json). Ren’Py uses native screens and a dedicated save slot. Wait for Synced before closing. Saves do not migrate to the new local ports.

Independent checks covered Windows startup and Chrome branch selection, saving and recovery after restart with AGE and Ren’Py. KAG3 and ONS entry pages responded. The system picker opened, but desktop automation permissions prevented independent verification of the entire selection flow. The 35 development groups include private experiments (17 original entries, 5 assisted, 13 unresolved). This does not establish commercial, mobile or second-PC compatibility.

Extract the complete ZIP and double-click `GalWeb.exe`. Requires Windows 10/11 x64, .NET Framework 4.8 and a modern browser. The package includes pinned Node.js 24.24.0. No browser extension, global Node installation or administrator rights are required. The program is unsigned. The two original examples in the main window work without downloading additional engines.

- **Local Steam library (new in 0.3.4):** Select the Steam client directory, paste an official store link or enter an App ID, locate the selected installed game and build number, then check and convert supported projects in the main window. Installation records are read-only; the optional file-size comparison is not an integrity, license or signature verification. GalWeb does not log in to Steam, start games, modify installations or download content automatically. Steam import does not guarantee every game can be converted.
- **Separate progress:** Progress imported through the Steam entry is scoped by App ID, build number and converted content digest. The selected installation information is rechecked when checking, exporting or starting the local service. Export and retain JSON progress manually. Saves are not guaranteed to work across builds, content versions or projects. Original game or Steam Cloud saves are not read. Each runtime center engine has its own browser save rules; moving installations or copying the portable package does not automatically back up browser profile saves or free their cache.
- **Included functionality:** Restricted plaintext Ren’Py/KAG, standard unprotected single-index script-only XP3 conversion, standalone HTML, local execution and trusted GW1 pairing.
- **Unified runtime center:** Connect user-supplied Ren’Py Web 8.5.3, ONScripterYuri 0.7.7beta, Kirikiroid2 Web + KAG3 for Z and the limited OpenMaidEngine AGE adapter using pinned versions and content manifests. External engines are not bundled; users must obtain them lawfully and pass verification. Only the documented input subsets are accepted. Standard script-only XP3 in the runtime center supports limited continuation indexes and shared segments; unknown syntax, protection flags and checksum failures remain rejected.
- **Other entries:** Authorized plaintext handoff, two original restricted RPG Maker MV/MZ event examples, and static diagnosis of existing Unity Web exports only. Original Unity games are not run. These are not full RPG Maker or Unity engines.

Earlier verified scope: one Windows x64 machine, desktop Chrome and original examples. Independent testing from a clean extraction of the Windows desktop UI covered synthetic Steam records, legitimate store URL/App ID input, original-project page generation, actual browser branching, manual progress restoration after closing and reopening, and rejection of progress from different App IDs, builds or content. Previous functionality and explicit adapter boundaries are retained. Other machines, actual default-browser window opening, SmartScreen, all real file-link negative cases, mobile platforms and complete commercial games have not been verified. See the [desktop documentation](desktop/README.md) for details. Release ZIPs are corresponding source and Windows portable binary packages, not GitHub's automatically generated repository source archives. External components must be obtained under their respective licenses.

## Engine module development preview (15.65, source only)

[Unified runtime center 15.65 source and usage](runtime-preview/15.65/README.md) · [Licensing and external components](runtime-preview/15.65/NOTICE.md) · [Source SHA-256 manifest](runtime-preview/15.65/SHA256SUMS.txt)

This snapshot is an earlier development source version of the runtime center, distinct from the final download package. It adds a unified module interface covering limited Web paths for KiriKiri/KAG3, Ren’Py and ONScripterYuri; lawful plaintext handoff and archive diagnosis for QLIE/AGES; restricted original RPG Maker MV/MZ events; and static diagnosis of Unity Web exports. Users must lawfully obtain and configure specified external runtimes. The snapshot provides no complete runtime, commercial game or new Windows installer and does not increase the number of verified commercial original entrances. See the source documentation for verification scope; it does not establish compatibility with all commercial games.

## Browser runtime foundation preview (15.69, partial source only)

[Source and original runtime examples](runtime-preview/15.69-foundation/README.md) · [Pinned upstream and build instructions](runtime-preview/15.69-foundation/BUILD.md) · [License notice](runtime-preview/15.69-foundation/NOTICE.md) · [SHA-256 manifest](runtime-preview/15.69-foundation/SHA256SUMS.txt)

Reusable foundations include file-content and runtime-version identity, isolated browser saves, same-project concurrency locks and pinned static resources, plus partial CrySirror upstream changes and a build recipe. The original Two signals example supports actual choice selection, saves, loading and restoration after reopening the page, verified in Windows Chrome. This source preview omits the complete commercial QLIE archive-access adapter, WASM binaries, private game data and installer. It cannot directly run the two commercial QLIE games listed below; a clean, complete Rust/WASM rebuild has not yet been certified. It is a different delivery scope from both the current Windows download and the local development test records below.

## Quick start

Use Node.js 24.24.0. There are no external dependencies; no npm packages, Python, server or original engine installation is required. Open a terminal in this directory and run:

```sh
node --version
node test/smoke.mjs
node galweb.mjs check demo/renpy
node galweb.mjs check demo/kag
node galweb.mjs build demo/renpy Renpy.html
node galweb.mjs build demo/kag Kag.html
```

Open Renpy.html and Kag.html separately in the browser, click Continue and choose a route. Both examples are fictional short stories written for this project. Export progress as JSON and reopen it using Import Progress. Loading replays choices and advances, checking project identity, engine, version and source position. A failed validation preserves the existing session. Progress cannot be mixed across projects or engines. Build refuses to overwrite an existing output; choose a new filename.

## Local projects

Replace demo/renpy or demo/kag in the commands above with your own project directory. The default check does not traverse choices. Build embeds parsed text and referenced static images into a new page. Process only projects you have the right to use; generated files must not include content you lack permission to distribute.

### Route checking scope

The basic `check` command verifies engine identification, supported syntax, static jump targets and initial visible state. It may still succeed if later options reference uninitialized variables or enter a loop. `build` performs only the basic check.

Use `node galweb.mjs check demo/renpy --routes` or `node galweb.mjs check demo/kag --routes` to replay supported choice sequences individually from the entry point. Results report completed sequences, distinct end positions and cumulative advances. Errors include one-based option indexes. Limits: 256 sequences, 64 menu levels per sequence and 250,000 cumulative advances; player step limits still apply. Commands exit with a nonzero status on errors or limit overruns. The check covers only converted logic and initial values, not original functionality, visuals or every ending.

Without project.json, the directory must contain a unique standard single-file entry: script.rpy, game/script.rpy, first.ks, scenario/first.ks, or data/scenario/first.ks. This mode reads only that file; project identity changes with text. Multiple modules or images require an explicit project manifest.

See the [Ren’Py configuration](demo/renpy/project.json) and [KAG configuration](demo/kag/project.json). The converter selects adapters by listed extensions and does not accept mixed languages.

| Configuration | Requirement |
| --- | --- |
| id | Starts with a lowercase letter; 2 to 48 lowercase letters, digits, hyphens or underscores. Use distinct IDs per project |
| revision | Positive integer. Increment for script or option-order changes |
| title | Display title of 1 to 100 characters |
| scripts | 1 to 32 UTF-8 plaintext files for the same engine |
| images | Optional local PNG paths, up to 128; only referenced items are embedded |

Paths are relative to the project directory, with / separators. Names start with an English letter, digit, underscore or hyphen and may contain dots and spaces. Parent directories, symbolic links, redirections, absolute paths and duplicate names differing only by case are rejected. Total read budget is 16 MiB; each script up to 2 MiB, each PNG up to 4 MiB and 16,777,216 pixels. Only PNG headers and dimensions are checked; the browser decodes pixels.

## Supported scope

**Ren’Py.** Starts with label start. Uses four-space indentation and double-quoted dialogue. Supports static Character names, boolean default, limited init, if / else, menu, jump, and return. Every route needs an explicit transfer or ending. init python recognizes only boolean assignment and limited logical conditions; it does not execute Python. persistent is not connected to original progress. A manifest may list images/sky.png, with image sky blue = "images/sky.png" declared in the source and scene sky blue displaying it. Some with modifiers are recognized syntactically only.

**KAG.** Starts at the beginning of first.ks. Labels use *name. Plain text shows one page per line and allows end-of-line wait markers. Commands occupy their own lines and use @ or square brackets. Supports consecutive link / endlink ended by s, jump, same-directory call and return, if / else / endif. eval accepts only constant assignments of the form f.name=true or f.name=false. Conditions read only assigned f.name or its logical negation. image accepts only the base layer on the fore page and manifest-listed PNG paths. A standalone s without choices merely indicates a stop point, not a game ending. See the [entry](demo/kag/scenario/first.ks) and [substory](demo/kag/scenario/relay.ks).

Arbitrary original-engine scripts, plug-ins, archives, compiled scripts, dynamic layers, audio, video and specialized interfaces are not implemented. Unknown control statements stop conversion. Do not use this as an isolation tool for untrusted directories.

## Game compatibility test records (development versions)

As of 2026-12-31, GalWeb development versions have **28 game or trial records** tested in a browser or standalone runtime (17 original entrances for full games, 5 auxiliary entrances, 1 separate trial, and 5 AliceSoft archive samples). The compatibility matrix covers 35 visual novel title groups: 17 with original entrance records, 5 with auxiliary entrance records and 13 awaiting adaptation. Auxiliary entrances are chapters or events only and are not equivalent to full-game New Game entrances. Five titles have representative long-route records. Passing an original entrance does not mean core gameplay or a complete game is adapted. The table describes development progress, not a support promise for the current public release. This repository provides the plaintext Ren’Py/KAG core outlined above, the Desktop Preview restricted unprotected XP3/KAG adapter, runtime center, external runtime interface and original demos. Some tests rely on dedicated adapters or standalone runtimes not yet included in the public version. Real game text, images, music, saves and files are not retained in this repository.

| Game | Engine | Observed result | Known limitations |
| --- | --- | --- | --- |
| Walkure Romanze | QLIE / CrySirror WebAssembly | Original title, New Game and story progression; independent save restored after closing Chrome and the local service and reopening | Local development 15.68; silent, WebGPU rendering, full story, audiovisuals and complete playthrough unverified; not distributed in public download |
| Walkure Romanze More & More | QLIE / CrySirror WebAssembly | Original title, one route selected, story progression; independent save restored after closing Chrome and the local service and reopening | Local development 15.68; initial test only, silent, other routes, full audiovisuals and original-save interoperability unverified; not distributed in public download |
| Lust Theory S1 | Ren’Py | Original opening; one main route to credits and return to room, 632 choices and saves/loads at 6 points | Later presentation simplified; not every branch |
| Lust Theory S3E4 | Ren’Py | Original opening; town quest stage 4, 125 choices and 8 save/load points | Ending not reached; some interactions not connected |
| Moniker Smith's Bloodlines | Ren’Py | Original opening; progression across volumes to credits and route menu, continued after load | Missing images and some labels; not every branch |
| Desire Academy (Yuwang Xueyuan) | Ren’Py / RPC2 | Original opening; two text prologue routes, input and save/load | Free exploration and interactive tutorial not connected |
| Once in a Lifetime (1.0.0) | Ren’Py | Original opening; 5 input routes reaching source-script return | Silent, simplified presentation; not every ending |
| Desert Stalker | Ren’Py | Original opening; day 14, 162 choices and 8 loads | Later events unverified; ending not reached |
| meitiaojiao | NScripter | Original title, New Game; 228 ordinary path replays reaching return-to-title position | Images and some presentation missing |
| sistersexfd (FD) | NScripter | Original title; 22 first-round paths and 88 continuation groups replayed to return-to-title position | Additional content and some visuals unverified |
| HENPRI | Artemis / PFS | Original New Game in Simplified Chinese text; cross-script progression and load after closing/reopening. Separate text-conversion experiment advanced 23 Simplified Chinese pages and 2 pages each in two additional languages using a Win32-compatible interpreter in the browser; restored pages 20–23 after restart | Basic readable packages and converted text layer only; not original Artemis rendering, no character-by-character verification; original UI, audio and presentation missing |
| LAMUNATION! -international- | KiriKiri Z / KAG | Original New Game; four-language menu, first-chapter continuation and load after closing/reopening | Text only; route choice and full presentation not connected |
| Madou Koukaku | AGE / OpenMaidEngine | Original title, story, deployment, skills, tutorial battle victory, post-battle story and load after closing/reopening (local .NET bridge); pure browser WebAssembly experiment verified original title, New Game menu and initial system-message glyph rendering, 137,544 original-engine instructions and zero unknown opcodes | Version 4.43B checked; battle and save/load verified only through native bridge; Wasm has not verified full story, battle or real-game saves; silent; not included in public desktop package |
| BALDR SKY Dive 1+2 | NeXAS | Non-Steam edition original title to story, 169 text routes, browser progression and load after closing/reopening; Steam edition auxiliary entrance and save/load | Non-Steam edition uses OpenNeXAS and stops at system menu; Steam edition requires manual condition and battle-result selection; original battle and endings unverified |
| Parfait Remake | NeXAS | Auxiliary title, two choices, save/load and converted graph endpoint | Text only; not original ending |
| BALDR SKY DiveX | NeXAS | Original title to novel section; OpenNeXAS script VM output 10 chapters and 6,186 text lines and returned to title; browser progression and load after closing/reopening | Novel-section text entrance only; not all chapters played through in browser; other title options, battle and audiovisuals unverified |
| BALDR HEART | NeXAS | Auxiliary text-reading entrance, 12 message positions; saved at line 6, restored after closing/reopening and advanced to line 7 | Static script-path conversion; original boot/VM, battles, presentation and endings unverified |
| WHITE ALBUM (first game, Chinese and English editions) | SDAT | Bilingual auxiliary text graph: 19 events, 973 dialogue segments, 3 choice points and 8 options; both editions selected, saved, reopened, loaded and advanced separately in Chrome | Schedule logic and original New Game entrance unverified; auxiliary text graph only, not complete routes or original visual/audiovisual presentation |
| Yulian Zhi Jian | Unity | Three original stage menu entrances advanced 5, 4 and 6 lines respectively; first section saved, restored after closing/reopening and continued | Original menu and text prologue only; action stages, visuals and audio not connected; partial initial test |
| NightofRevenge (1.07) | Unity | Original New Game → NORMAL → confirm; difficulty and event position restored after closing/reopening, continued to end of four-line prologue | Original menu and text events only; other difficulty effects, maps, action gameplay and visuals not connected; partial initial test |
| NUKITASHI | Artemis / PFS | Full-edition auxiliary chapter entrance; 14 readable scripts, 5,417 text nodes; Simplified Chinese progression, independent save, reopened and restored/continued | Original title/New Game flow, original images, audio and complete presentation not restored; not full compatibility or per-node verification |
| NUKITASHI 2 | Artemis / PFS | Full-edition auxiliary chapter entrance; 13 readable scripts, 4,600 text nodes; three choices led to distinct subsequent scripts, recorded different route states, restored and continued after closing/reopening | Not original New Game entrance; limited text graph only; no original images, audio or full presentation; not per-node or all-route verification |
| NUKITASHI 2 (trial) | Artemis / PFS | Separate trial title, New Game, language and first-chapter continuation, load after closing/reopening | Trial text only; full edition currently has only the auxiliary chapter entrance above |
| Rance 4.1 | AliceSoft System 3 | WebAssembly original title, 176 distinct page positions, manual save/load | Full menu, battle and endings unverified |
| Rance 4.2 | AliceSoft System 3 | WebAssembly original title, multiple menu rounds, 676 page advances | Refresh retains read history; manual save/load and endings unverified |
| Rance 01 | AliceSoft System 4 | Original title menu and successive visual changes | Complete story and manual save/load unverified |
| Rance 02 | AliceSoft System 4 | Original title; 26 actions, later textures and interaction menus observed | Movies left blank; manual save/load and endings unverified |
| Rance 09 | AliceSoft System 4 | Original title; progression, manual save and load followed by further actions | Load after restart, complete battle and endings unverified |

Separate initial story-RPG tests (not included in the 28 records or 35 visual novel title groups): **OVER·DeviL** (RPG Maker MV) verified an auxiliary plaintext event entrance, selection of the third of six difficulty options, restoration of difficulty and event state after closing/reopening, and transition to the next map using the game's own prologue-skip option, followed by four automatic dialogue advances. Original title, map movement, battle and complete game remain unverified; this adapter is still a local development version.

**Magical Girl Celesphonia** (RPG Maker MV) ran a reduced open-source MV CoreScript in the local browser, with actual party initialization, initial map events, questions and two reward outcomes, difficulty selection, continuation after closing/reopening and in-game loading. The original plaintext window skin was read only from the local machine. Testing stopped at a custom-script condition in a common event; no proprietary installation plug-ins were executed. Later map movement, battle, endings and complete game remain unverified.

Rance 08 additionally loaded and displayed its title, but subsequent input did not progress reliably. Rance 5D encountered an unknown instruction during execution checks. Neither is included in the 28 records. Path replay counts are not counts of distinct endings. Agent17 also has a title-menu mapping test on the official Ren’Py Web engine: Simplified Chinese and English New Game buttons, limited initialization and language persistence across restart. It stopped before an original-script protection instruction, without reaching story text or connecting the original title visuals or game saves, and is not included in the 28 records. Future acceptance prioritizes original title, normal New Game and entering actual gameplay; chapter reading or title display alone will not count as a new original entrance.

### QLIE browser runtime module (15.68 local development, not publicly distributed)

The local development version reuses CrySirror's Rust QLIE interpreter and browser host, compiled to WebAssembly with WebGPU rendering. Required ranges are read on demand from game files the user has lawfully acquired and is entitled to process. Progress is saved and loaded independently in the browser. Early actual input and restoration after closing both browser and service for the two games above passed independent technical-log review. This covers only the tested local environment and versions; all editions, original-save interoperability, complete story and audiovisuals remain unconfirmed. The provenance of an additional package in the current Princess Lover installation was not confirmed, so it was not started and does not count as a new entrance. This runtime and its third-party engine are not included in the public Windows download or 15.65 source preview; corresponding source, licensing and resource-isolation review are required before distribution.

### Local runtime architecture experiments (not yet released)

A separate experiment uses Boxedwine to run a Win32-compatible interpreter in the browser. It verified two original-story branches, save/load across browser and service restarts, DirectDraw 8/32-bit same-color-depth tests and on-demand read-only loading. A synthetic sparse file of approximately 5 GiB logical size loaded approximately 46 KB and 38 KB of project data on initial run and restart respectively, plus approximately 102 MB of runtime transfer each time. This synthetic test does not represent the size, memory use, performance or compatibility of all games. Text previews of real local games remain limited and do not establish general original EXE or complete browser gameplay. This experimental component, third-party runtime, experimental source, game resources and saves are not distributed with the public Desktop Preview; future inclusion requires separate compatibility, resource-boundary and licensing validation.

## Testing

The offline smoke test uses two synthetic projects to check three Ren’Py choice paths, two KAG paths, save/load inside calls, return targets, cross-engine save rejection, dangerous-syntax rejection, page content security policy and output protection. The script does not access the network or start a browser. Generated files, choices and progress operations can be tested separately in a browser.

## Offline reproducibility

The source pins Node.js 24.24.0. Run the quick-start commands individually, or use npm 11.6.2. Execute the following commands in a separate, clean copy of the source. No dependencies need to be installed.

```sh
npm ci --offline --ignore-scripts --no-audit --no-fund
npm ls --all --offline
npm test
npm run check
npm run build
node --input-type=module -e "import{readFileSync}from'node:fs';import{createHash}from'node:crypto';for(const f of ['Renpy.html','Kag.html'])console.log(f,createHash('sha256').update(readFileSync(f)).digest('hex'))"
```

Repeat the same steps in a second identical clean copy. The SHA-256 values of both corresponding pages should match individually. Builds do not embed the current time or working directory. Ensure output names are not already in use before testing or regenerating.

Browser spot checks can be completed offline. Open both generated files and advance from the beginning to the choices. Export progress for the first example, switch routes, then import it again and check the menu. In the second example, export within the called substory; reopen, import and advance to return to the main story. Importing progress from the first example into the second should display a mismatch and preserve the current session. Expand the license text at the bottom of the player.
