# Phase 2 of 2: Final Engineering & Performance Pass — Handoff Record

- **Active Branch**: `perf/final-engineering-pass` (branched from `checkpoint/pre-final-optimization` at `ef6f14a`)
- **Pre-Optimization Checkpoint Tag**: `checkpoint/pre-final-optimization` -> `ef6f14a` (`feature/engineering-lab`)
- **Production `main`**: Untouched at `1b50857` — **DO NOT merge, push, or deploy (strictly local until user approves)**
- **Approved Intro Checkpoint**: `checkpoint/intro-final` (`8ef767e`, plus approved `assets/intro/soundtrack.mp3` SHA-256 `884C59D310654CBBEB831E5214A5DEE8FA19F4B25D0206BD6120AB33D1C45370`)

- **Latest Checkpoint Commit**: `6ddeb9f` (`P2-5`), committing `P2-6` (final Phase 2 local handoff) on `perf/final-engineering-pass`

## Milestones
- [x] **P2-1** (`4b7dff0`): Tagged `checkpoint/pre-final-optimization` at `ef6f14a`, created `perf/final-engineering-pass`, captured desktop + 4× CPU-throttled mobile + game walk pacing baselines (`scratch/p2_before/perf_before.json`).
- [x] **P2-2** (`6537102`): Fixed Firewall & Crypto internal overflow (`min-width: 0`, wrapping `.acl-row` & `.lab-digest-box`), CPU `2×2` grid controls, Pipeline stage padding & compact `KV Snapshot` label, ML legends, and PID oscilloscope left padding & waveform legend; verified `0` internal child offenders in `#pane-security`.
- [x] **P2-3** (`8dd0e91`): Replaced rectangular full-bleed `.after-hours::after` overlay with strictly edge-free radial light pools inside `.after-hours` (`inset: 0`), visually verified across top/bottom dividers and *Mulholland Drive* / *2001* lighting shifts.
- [x] **P2-4** (`132055e`): Unified frame-rate-independent Keyboard (`← →` / `A D`) + Mobile Pointer Touch Walk Pad + `visualViewport` adaptation + `stillMode` keyboard scroll + `landscape <= 400px` title clearance + `renderWalk()` / `artwork.js` `finish()` optimizations (`index.html`, `style.css`, `main.js`, `artwork.js`). Verified via `test_game_controls.py` (`exit 0`, keyboard walk `59.9 FPS` / `p95: 17.2ms`, `0` errors across desktop/portrait/landscape/reduced-motion).
- [x] **P2-5** (`6ddeb9f`): Converted ML, CPU, Security, and PID lab engines in `playground.mjs` (+ removed static `ml-engine.mjs` import from `renderers.mjs`) to dynamic lazy `import()` with `benchPromises` deduplication, throttled active `skills.mjs` onscreen pulse to ~30 FPS, verified `soundcheck-spotify.mjs` full play/pause/resume via `test_soundcheck.py`, fixed `780×360` `#skills` right-edge label clipping (`[data-edge="right"]` for `pos[0] >= 75`), stacked `.workflow-steps` vertically on `<= 440px` (`project-lobby.css`), and added 2-row 3-over-2 serpentine Edge Pipeline schematic for narrow mobile viewports (`w < 500`).
- [x] **P2-6**: Completed multi-run desktop & 4× CPU mobile performance comparison (`scratch/p2_after/perf_after.json`), ran full 9-script regression + protected-intro verification (`exit 0` across all 9 scripts after final resize-transition tweak), visually inspected final screenshots across all 5 labs, After Hours, mobile portfolio, and game, and updated `README.md`.

## Measured Before vs. After (Local Chromium Laboratory Benchmarks)
- `portfolioDesktop` (1440×900 median of 3 uncached loads): transfer `577.9 KB` → **`555.8 KB`** (`-22.1 KB`), JS heap `2.12 MB` → **`2.00 MB`**, TBT `0 ms`, CLS `0`, FCP/LCP `348 ms` → `420 ms`.
- `portfolioMobile4xCpu` (390×844 4× CPU throttle median): transfer `470.7 KB` → **`448.6 KB`** (`-22.1 KB`), JS heap `1.80 MB` → `1.81 MB`, TBT `0 ms`, CLS `0`, FCP/LCP `1912 ms` → `1964 ms`.
- `gameDesktop` (1440×900): transfer `203.7 KB` → `211.7 KB`, JS heap `1.63 MB` → **`1.29 MB`**, FCP/LCP `216 ms` → `216 ms`, TBT `0 ms`, CLS `0`.
- `keyboardWalkPacing` (`ArrowRight` held walk): **`60.0–60.1 FPS`** (`avg 16.65–16.67 ms`, `p95 16.9–17.2 ms`, `max 17.1–17.4 ms`).
- `gameWalkPacing` (`window.scrollBy(0, 120)` 70-frame synthetic full-route jump): `40.6 FPS` (`p95 65.9 ms`, `max 279.7 ms`) before → `34.2–42.2 FPS` (`p95 49.9–83.5 ms`, `max 266.6–399.9 ms`) across repeated headless runs (due to crossing all rooms + image decode in one continuous jump).
- Lazy Lab Engine Deferral on initial `/portfolio/` load: `pipelineLoaded: true`; `mlDeferred: true`, `cpuDeferred: true`, `secDeferred: true`, `pidDeferred: true`; all load cleanly on bench activation (`allLoadedAfterVisit: true`).
- Idle rAF at top of `/portfolio/` (`1500 ms`): **`0` app rAF calls**.
- Lab tab-cycle JS heap (`3×` full 5-tab loops): `2.09 MB` → `2.82 MB` (`+0.73 MB`).

## Regression & Protected Intro Verification (All Passed)
- `run_engine_unit_tests.py`: `0` errors
- `test_engineering_lab.py`: `0` runtime errors
- `test_game_controls.py`: all `14` functional checks + `4` landscape configs passed (`0` errors)
- `test_p2_matrix.py`: **`112 / 112`** page × viewport checks passed (`failureCount: 0`, `0px` doc overflow, `0` child offenders, `0` console errors)
- `test_vibe_match.py`: **`10 / 10`** validation checks passed
- `m4_verify.py`: passed (`overflow_390=0, errs=0`)
- `verify_removed_pages.py`: passed (`aboutHtmlStatus=404`, `projectsHtmlStatus=404`, `sameOriginLinksChecked=51`, `runtimeErrors=0`)
- `test_soundcheck.py`: passed (lazy iframe load, 4/4 studio tracks + 512px labels, play → pause → resume verified)
- `verify_v2.py`: passed (`fps: 60`, `audioCurrentTime` synced, all 4 scenes verified)
- Protected intro integrity: `git diff checkpoint/pre-final-optimization -- intro.js intro.css assets/intro/` is empty; `assets/intro/soundtrack.mp3` SHA-256 = `884C59D310654CBBEB831E5214A5DEE8FA19F4B25D0206BD6120AB33D1C45370`.
- Browser coverage note: Verified in Chromium; Firefox and WebKit are not installed in this Windows environment.
- Rollback command: `git reset --hard checkpoint/pre-final-optimization` (`ef6f14a`). `main` remains untouched at `1b50857`.
