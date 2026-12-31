# GalWeb RPG ModuleLab 0.02 (original synthetic profiles)

GPL-3.0-only original source. Prior 0.01 folder is unchanged. No commercial files or third-party engine code used.

## Run
node build.mjs then open RPG-Lab-MV.html or RPG-Lab-MZ.html locally. New game, Continue, choose Copper/Glass, allow six-frame wait; export JSON, close/reopen and import. verify.mjs uses the already-installed local Chrome/Playwright, synthetic fixtures only.

## API and safety
Async createSession(project,replay=[],restore=null) => {state,current,input,save,digest} or blocked current + reason/location. JSON shape is exact at project, event and plugin declaration level. Explicit MV 1.6.2/MZ 1.9.0 labels refer to original fixture profiles only, not full version compatibility. Validate all event records including unselected branches before any state changes. Nested choices must have exactly zero-based sequential branches and matching 404; text 101+401 validates every record and indent. Unknown engines, missing/malformed project, disabled/unknown/version mismatch plugins, scripts 355/655, unknown commands and media all fail closed. Only GalWebLab1.0.0 Equip/SetVariable, code 0/101+401/102/402/404/121/122/230 and 356/357 subset are implemented. No eval or script loading. HTML CSP denies all resources except the exact inline script hash; no external resources or music.

Save schema galweb-rpg-lab@2: id/engine/version/revision, canonical key-sorted project SHA-256 via Web Crypto, input history, PC, canonical state/current SHA-256. The receiver recomputes, replays and verifies PC + state digest; changed content with same ID/version/revision and altered state/input are rejected. It is consistency binding, not cryptographic authenticity against someone able to regenerate a valid save; no secret key. The module takes trusted in-memory plain JSON data; caller should supply an immutable validated copy and not mutate its public state. No application-native RPG saves supported. Browser exports at dialogue/choice/end, not pending waits.

## Verified
43 negative tests, including both malformed profile cases without commands, malformed 101/401, malformed branch ordering/indent, unknown command in unchosen branch, invalid plugin versions, protected media, 355/655, same ID/engine/version/revision with changed project, revision and tampered state/PC/inputs. Two nested authored choice tests. Real Chrome: MV/MZ title/new game, normal alternate branches, save download, close and reopen/import, exact state, ending, wrong digest refused, CSP present. 0 external requests/0 page errors. SHA256 of canonical project independently cross-checked via Node crypto. Evidence.json contains no commercial data.

## Not yet implemented
Actual RPG Maker project parser, standard parameter variants beyond declared subset, full graph/control instructions, autorun/parallel/common-event scheduling, native interpreter/plugin compatibility, true animation/graphics, media/resource loading or protection bypass. Real third-party plugin/source and commercial games were not accessed. This is an independent safe IR adapter prototype, not proof of commercial compatibility.
