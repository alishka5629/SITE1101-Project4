# Interactive Engineering Laboratory — Handoff Record

- **Active Branch**: `feature/engineering-lab` (branched from `checkpoint/pre-engineering-lab` at `66ccf1f`)
- **Pre-Lab Checkpoint Tag**: `checkpoint/pre-engineering-lab` -> `66ccf1f` (`chore/remove-standalone-about-projects`)
- **Production `main`**: Untouched at `1b50857` — **DO NOT merge, push, or deploy (Phase 1 of 2, strictly local)**
- **Approved Intro Checkpoint**: `checkpoint/intro-final` (`8ef767e`, plus approved `assets/intro/soundtrack.mp3`)
- **Latest Checkpoint Commit**: `f5637a9` (`EL-3`), committing `EL-4` final refinement & verification checkpoint on `feature/engineering-lab`

## Milestones
- [x] **EL-1** (`80c851e`): Created `checkpoint/pre-engineering-lab` (`66ccf1f`), branched `feature/engineering-lab`, captured baseline screenshots & 3-run median perf (`scratch/lab_before/`), and authored `ENGINEERING_LAB_BLUEPRINT.md`.
- [x] **EL-2** (`56aae32`): Fixed protruding lower-left divider (`.after-hours::before` -> `.after-hours::after`), implemented all 5 pure deterministic simulation engines (`pipeline-engine.mjs`, `ml-engine.mjs`, `cpu-engine.mjs`, `security-engine.mjs`, `pid-engine.mjs`) under `portfolio/after-hours/lab/`, and verified all 5 via Chromium V8 unit tests.
- [x] **EL-3** (`f5637a9`): Implemented `renderers.mjs`, `lab.css`, new 5-bench `#lab` semantic markup (`portfolio/index.html`), and lazy/lifecycle orchestrator (`playground.mjs`, `main.mjs`).
- [x] **EL-4**: Visual critique & refinement pass completed across desktop, `768px` tablet, and `390px`/`320px` mobile (fixed Bench 0 delivered packet rail, Bench 2 2×2 mobile CPU datapath + collapsible RAM drawer, Bench 3 concise captions, and full-width mobile chart stacking); verified across all test suites, 11 responsive viewports, performance medians, and protected intro integrity.

## Final Verification Results (Chromium CDP, Local `http://127.0.0.1:8000`)
- **`run_engine_unit_tests.py` (V8 + Web Crypto)**:
  - Edge Pipeline: `same` deduped `2` (0 alerts), `new` delivered `2` then `0` on replay, `outage` exhausted retries & routed to DLQ.
  - ML Lab: Linear XOR = `50%`, 2-Layer MLP (`2→6→1 tanh→sigmoid`) XOR = `100%`.
  - 8-Bit CPU: `Loop Sum 1..5` halted with `R0 == 15` & `RAM[0x0C] == 15`; `ASCII "ADA"` XOR+SHL wrote `10` to `RAM[0x0F]`.
  - Security & Crypto: Firewall blocked SSH/DB (`1` blocked), native `crypto.subtle.digest('SHA-256')` matched exact NIST vector for `"abc"` (`ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad`), 1-char edit `"abd"` flipped `122/256` bits.
  - Embedded PID: Critically damped preset settled with `-1.8°` error & `3.6%` overshoot, recovered to `-1.1°` after `-70°/s` torque disturbance.
- **`test_engineering_lab.py` (Interactive UI, Divider & 11-Viewport Sweep)**:
  - Lower-left Act 04 divider aligned flush (`afterHoursBeforeLeft === skillsBeforeLeft === "0px"`).
  - Live point addition on ML canvas (`+1` sample), CPU micro-cycle stepping & RAM cell increment, ACL toggle (`0` allowed / `2` blocked via `IMPLICIT_DENY`), 1-bit SHA-256 tamper flip (`131/256`), PID overshoot (`14.3%` underdamped) & disturbance injection, keyboard `ArrowRight`, Skills Atlas jump, `prefers-reduced-motion: reduce` safety, **`0` runtime errors**, and **`<= 0px` horizontal overflow** across `2560, 1920, 1440, 1280, 1024, 768, 430, 390, 360, 320px`, and `844×390` landscape.
- **3-Run Median Performance (`/portfolio/`, cache disabled, `1440×900`)**:
  - Before (`EL-1`): `479.7 KB`, JS Heap `1.97 MB`, FCP/LCP `448 ms`, TBT `0 ms`, CLS `0`.
  - After (`EL-4`): `577.9 KB` (+`98.2 KB`), JS Heap `2.14 MB`, FCP/LCP `400 ms` (-`48 ms`), TBT `0 ms`, CLS `0`.
- **Site-Wide Regressions & Protected Assets**:
  - `test_vibe_match.py`: **10/10 PASS**; `m4_verify.py`: **PASS** (`overflow_390=0`, `errs=0`); `verify_removed_pages.py`: **51/51** links OK (`about.html` / `projects.html` 404, `runtimeErrors=0`); `test_soundcheck.py`: **PASS** (`tracksVerified=4`, `512×512` labels, single lazy iframe, blocked fallback `true`, Play->Spin `103.76°`->Pause `159.82°`).
  - Protected intro Git blobs (`intro.js`, `intro.css`, `index.html`, 4 scenes) match `checkpoint/intro-final` cleanly (`DIFF_EXIT=0`) and `assets/intro/soundtrack.mp3` SHA-256 = `884C59D310654CBBEB831E5214A5DEE8FA19F4B25D0206BD6120AB33D1C45370`.

## Git & Approval State
- Local branch: `feature/engineering-lab` (`checkpoint/pre-engineering-lab` at `66ccf1f`, `main` untouched at `1b50857`). Do NOT push, merge, or deploy until user explicitly approves after Phase 2.
