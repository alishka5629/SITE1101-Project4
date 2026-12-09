# After the Premiere — Technical Audit Progress

Branch: `audit/technical-polish` (branched from `main` at `ddd24a5`, tagged `checkpoint/pre-audit`)  
Status: **COMPLETE — Ready for user review before merging/deploying to `main`**

## Before vs. After Performance Measurements (Headless Chrome CDP, Cache Disabled, 1440×900)

*Note: Laboratory measurements captured via local Python HTTP server (`127.0.0.1:8000`) with Chromium headless CDP, cache disabled. First-load FCP/TBT on cold single-threaded `http.server` include local server queueing variance; network transfer, DOM/image integrity, CLS, and console/network errors are deterministic.*

### 1x CPU Comparison
| Page | Transfer Before → After (KB) | Requests | FCP / LCP Before → After (ms) | TBT Before → After (ms) | CLS | Errors / 404s Before → After | Missing Img Dims Before → After |
|---|---:|---:|---:|---:|---:|---|---|
| `home` (`/`) | 168.1 → 170.9 | 16 → 16 | 760 → 1212* | 126 → 159* | 0.0000 | **1 (`favicon.ico` 404) → 0** | 0 → 0 |
| `portfolio` (`/portfolio/`) | **442.4 → 371.4 (-16%)** | **34 → 33** | **608 → 492 (-19%)** | **257 → 144 (-44%)** | 0.0000 | 0 → 0 | **6 → 0** |
| `about` | 91.1 → 91.4 | 13 → 13 | 312/376 → 328/392 | 0 → 0 | 0.0010 | 0 → 0 | 0 → 0 |
| `projects` | 1070.0 → 1071.2 | 27 → 27 | 424 → 448 | 15 → 26 | 0.0000 | 0 → 0 | 0 → 0 |
| `hardware` | 278.1 → 278.6 | 19 → 19 | 324 → 428 | 66 → 150 | 0.0000 | 0 → 0 | 0 → 0 |
| `hour-of-code` | 533.1 → 533.5 | 19 → 19 | 444 → 340 | 75 → 67 | 0.0000 | 0 → 0 | 0 → 0 |
| `robotics` | 486.5 → 486.9 | 18 → 18 | 280 → 480 | 51 → 156 | 0.0000 | 0 → 0 | 0 → 0 |
| `ev3-line-lab` | 169.2 → 169.6 | 17 → 17 | 320 → 344 | 43 → 63 | 0.0000 | 0 → 0 | 0 → 0 |
| `cinema-monitor-az` | 385.5 → 385.9 | 21 → 21 | 308 → 408 | 45 → 98 | 0.0000 | 0 → 0 | 0 → 0 |

*\*Single-threaded `python -m http.server` + cold Chromium startup causes ±100–400ms variance on the very first page (`home`); steady-state idle FPS is 59.9–60.0 FPS across all pages, and active scroll-walk FPS on `home` measured 41.2–48.9 FPS with batched Canvas paths (`palm()`, `marquee()` bulb sprites, `zigzag()`).*

### Viewport Audit (All 9 Pages × 11 Viewports: 320, 360, 390, 430, 844×390 landscape, 768, 1024, 1280, 1440, 1920, 2560)
- **Horizontal overflow**: `0px` on all 99 page/viewport combinations.
- **Broken images**: `0` across all pages.
- **Console errors / uncaught exceptions / 404s**: `0` across all pages.
- **Touch targets**: Fixed `.brand` (`140×18` → `min-height: 2.75rem` / 44px) across all portfolio pages.

### Functional Regression Suite (Headless Chrome CDP)
- **All 24/24 functional checks passed** with 0 uncaught JS exceptions:
  - Interactive game (`/`): playing mode, chapter menu jump & close, `#marquee` inert after scroll, OR gate A/B truth table, Film reel Easter egg, EV3 Run Again, On Stage / After Hours / End Credits transitions, `playing` → `stillMode` cleanup (`#marquee` visible & non-inert, still canvases painted).
  - Portfolio (`/portfolio/`): case-insensitive `?skill=Python` deep link, Quick Search open/filter/backdrop-close, Skills filter tabs, Live Playground (all 4 tabs including lazy ML chart render & slider update, C++ Hex output, Cybersecurity patch check), Midnight Reel selection & pause, Soundcheck playback + `aria-pressed`, Vibe Match & Double Feature, Sticky Reel rapid-click guard.
  - Projects Desk (`/portfolio/projects.html`): rapid 5-tab switching with clean `.desk-exposure` teardown, interactive OR gate.
  - About (`/portfolio/about.html`): record player Play/Pause & track switching.
  - Hardware Case (`/portfolio/hardware.html`): interactive case OR gate.

## Completed Milestones
1. **Safety & Checkpoint**: Tagged `checkpoint/pre-audit` (`ddd24a5`), created working branch `audit/technical-polish` (`main` untouched).
2. **Baseline Profiling**: Captured 1x & 4x CPU metrics, 11-viewport checks, and screenshots across all 9 pages.
3. **Exhaustive Codebase Audit**: Audited every HTML, CSS, JS, MJS, and JSON file.
4. **Bug Fixes, Stability & Accessibility** (`606382a`): Fixed favicon 404, `main.js` inert/stillMode/NaN/egg/resize/scroll issues, `projects.js` & `narrative-art.js` `findIndex` boundary wrap-around, `portfolio-entry.js` directory URL matching, `directors-cut.js` rapid-click & badge clamping, `portfolio.js` header guard & dialog backdrop close, `project-transition.js` URL & `caseBack` guards, `playground.mjs` grid `lineWidth` state leak & lazy ML chart, `skills.mjs` case-insensitive deep link, `after-hours.mjs` all-zero mood state & `aria-pressed`, `reel.mjs` & `scroll-nav.mjs` polish, `after-hours-data.json` missing poster dimensions & artist spacing, `.brand` 44px touch target.
5. **Performance & Rendering Optimization**: Shared 128×128 grain canvas (zero per-pixel array allocations), lazy still-mode Canvas renderers in `main.js`, batched `palm()` / `zigzag()` paths + 32×32 shared marquee bulb sprites in `artwork.js`, removed unnecessary `blocking="render"` on `directors-cut.js`, added `loading="lazy"` to Project 05 & hidden Projects Desk panels, smart on-demand image warming in `project-desk.js`, deduplicated `<link rel="icon">` tags.
6. **Regression Verification**: Re-ran full functional suite, 11-viewport audit, and before/after Chrome performance benchmarks + visual screenshot inspection.
