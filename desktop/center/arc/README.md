# ArchiveIntake rev3 (GPL-3.0-only)
Independent local development revision; preserves parent v1 unchanged.
This is admission and plaintext handoff, not a native engine runtime.

* FilePackVer1.0 / 2.0: exact metadata marker only, INDEX_NOT_ADMITTED; ambiguous index/layout.
* FilePackVer3.0 / 3.1: exact metadata marker only, RESTRICTED_INDEX; do not read the index. Marker does not prove particular encryption or licensing.
* Any other marker: FORMAT_UNCONFIRMED. .rio.ici: ICI_NOT_ADMITTED (candidate by filename, not proof of format/protection). No archive decoding or decryption.
* Explicit user-supplied authorized unprotected **already-converted** KAG/RenPy plaintext only. Must pass downstream GalWeb core validation; cannot infer native startup.

CLI: `node cli.mjs detect ROOT FILE`, `node cli.mjs admit ROOT intake.json`, `node cli.mjs stage ROOT intake.json NEW_OUTPUT`; exits 2 on refusal, 0 on admission. See test-delta.mjs for manifest example. Schema remains 1. Root/output must be absolute local paths; no UNC, network drive or relative root. Windows uses native case-insensitive comparisons; on other platforms exact case. Windows reparse point attributes queried via fixed local PowerShell executable, no input execution; if unavailable reject. File hardlinks, redirections, invalid UTF-8/control bytes/BOM, duplicate JSON keys, mismatching SHA256, oversized scripts and path traversal rejected. File identity checks dev/ino/size/mtimeNs/nlink before and after reads. Full SHA256 fingerprint normalizes property order; generated project ID uses first 160 bits to fit existing core 48-char constraint. Reference provenance is user-declared, not verified licensing. No source archive content or commercial audio is extracted.

Stages only in an exclusive fresh separate target; each file uses wx and project.json is written last, with INTAKE-INCOMPLETE marker until success. If the stage fails its new directory may remain; no automatic recursive cleanup, and do not import a directory with that marker or after failed exit. Directory identity and native path checks run throughout, but Node cannot guarantee race-free directory-relative access on all OSes. This is application admission for trusted local directories under exclusive control, not an OS sandbox against hostile concurrent writers/reparse changes. No proof of atomic directory commit. Do not run on untrusted network shares or concurrently edited directories. Raw OS failure paths are not returned by CLI.

Test: `node test-delta.mjs`. Original v1 reported 16 CLI tests: 14 refusals and 2 successes; its two original KAG routes passed downstream. Rev2 report records actual totals separately.

References (no third-party source copied): [GARbro QLIE](https://github.com/morkt/GARbro/blob/master/ArcFormats/Qlie/ArcQLIE.cs), [GarEx engine status](https://github.com/takoyune/GarEx/blob/main/docs/ENGINE_STATUS.md), [AgeReVerse rUGP notes](https://github.com/RepressedAlliance/AgeReVerse/blob/main/rUGP/README.md).


## rev3 handoff boundary
Exact raw-byte equality on 14-byte QLIE markers; high-bit lookalike refuses. A consumer must require successful stage CLI exit AND call requireComplete(output) before dispatching to the common core. The core itself does not reject INTAKE-INCOMPLETE. requireComplete checks marker absence and recognized project manifest, not proof of past successful exit or hostile concurrent writes. Never dispatch on failure, even if marker is missing. No atomic commit guarantee.
