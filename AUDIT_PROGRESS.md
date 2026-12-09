# After the Premiere — Technical Audit Progress

Branch: `audit/technical-polish` (branched from `main` at `ddd24a5`, tagged `checkpoint/pre-audit`)

## Baseline Measurements (Pre-Audit, Real Headless Chrome CDP, Cache Disabled)

### 1x CPU (1440×900)
| Page | Requests | Transfer (KB) | JS Heap (MB) | FCP (ms) | LCP (ms) | CLS | TBT (ms) | FPS | Max Frame (ms) | Errors / 404s |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| `home` (`/`) | 16 | 168.1 | 1.28 | 760 | 760 | 0.0000 | 126 | 60.0 | 17.0 | 1 (`favicon.ico` 404) |
| `portfolio` (`/portfolio/`) | 34 | 442.4 | 1.50 | 608 | 608 | 0.0000 | 257 | 59.9 | 17.3 | 0 (6 imgs missing width/height) |
| `about` | 13 | 91.1 | 0.90 | 312 | 376 | 0.0010 | 0 | 60.0 | 16.9 | 0 |
| `projects` | 27 | 1070.0 | 0.70 | 424 | 424 | 0.0000 | 15 | 60.0 | 17.1 | 0 |
| `hardware` | 19 | 278.1 | 0.91 | 324 | 324 | 0.0000 | 66 | 60.0 | 17.2 | 0 |
| `hour-of-code` | 19 | 533.1 | 0.90 | 444 | 444 | 0.0000 | 75 | 60.0 | 17.1 | 0 |
| `robotics` | 18 | 486.5 | 0.90 | 280 | 280 | 0.0000 | 51 | 60.0 | 16.8 | 0 |
| `ev3-line-lab` | 17 | 169.2 | 0.90 | 320 | 320 | 0.0000 | 43 | 60.0 | 16.9 | 0 |
| `cinema-monitor-az` | 21 | 385.5 | 0.90 | 308 | 308 | 0.0000 | 45 | 60.0 | 17.7 | 0 |

### 4x CPU Throttling (1440×900)
| Page | DCL (ms) | Load (ms) | FCP (ms) | LCP (ms) | CLS | TBT (ms) | FPS | Max Frame (ms) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| `home` | 923 | 1053 | 632 | 632 | 0.0000 | 711 | 60.0 | 17.0 |
| `portfolio` | 1190 | 1198 | 1304 | 1304 | 0.0000 | 836 | 60.0 | 17.3 |
| `about` | 1319 | 1378 | 1112 | 1360 | 0.0010 | 37 | 60.0 | 17.3 |
| `projects` | 625 | 1022 | 1144 | 1144 | 0.0000 | 559 | 58.1 | 33.5 |

### Viewport Audit (320px–2560px + 844×390 landscape across all 9 pages)
- Horizontal overflow: **0px** on all 99 page/viewport combinations.
- Touch target polish identified: `.brand` (`140×18`) under 44px height on mobile.

## Completed Milestones

### Milestone 1–3: Safety Checkpoint, Baseline Profiling, and Full Codebase Audit
- Created recoverable tag `checkpoint/pre-audit` (`ddd24a5`) and branch `audit/technical-polish`.
- Audited all HTML, CSS, JS, MJS, and JSON files.
- Captured real Chrome CDP performance metrics (1x & 4x CPU) and 11-viewport checks + screenshots.

### Milestone 4: Bug Fixes, Stability, and Accessibility
- Added `assets/favicon.svg` and `<link rel="icon">` across all HTML pages (eliminates `/favicon.ico` 404).
- Fixed `main.js`:
  - Lazy-initialized still-mode Canvas renderers (avoids creating 8 unused contexts/textures in `playing` mode).
  - Guarded division-by-zero in `sizeCanvas` and `measureProjection`.
  - Set `opening.inert = openingHidden` in `renderWalk` and cleaned up `data-hidden`/`inert`/`data-active` when switching to `stillMode`.
  - Wired `#foyer-clock` and `#archive-reel` Easter eggs to redraw still canvases when `!playing`.
  - Coalesced `resize` and still-mode `scroll` handlers with `requestAnimationFrame`.
- Fixed `projects.js` (`createRobotDemo`) and `narrative-art.js` (`shakespearePose`) `findIndex === -1` boundary wrap-around bug.
- Fixed `assets/portfolio-entry.js` to match `/portfolio/` directory URLs as well as `/portfolio/index.html`.
- Fixed `portfolio/directors-cut.js`: guarded `alignFrame` against `undefined` frame on rapid clicks, clamped `.cut-view` badge to viewport bounds, and hid badge on scroll.
- Fixed `portfolio/portfolio.js`: guarded missing `.site-top` header and added backdrop-click-to-close on Quick Search `<dialog>`.
- Fixed `portfolio/project-transition.js`: wrapped `new URL` in `try/catch` and guarded missing `caseBack`.
- Fixed `portfolio/after-hours/playground.mjs`: reset `graph.lineWidth = 1` before drawing grid lines and deferred initial ML chart render until `#pane-ml` is opened.
- Fixed `portfolio/after-hours/skills.mjs`: case-insensitive `?skill=` deep-link matching.
- Fixed `portfolio/after-hours/after-hours.mjs`: handled empty-match state when all mood sliders are 0, added `aria-pressed` on `#vinyl-play`, and guarded `pairings.length`.
- Fixed `portfolio/after-hours/reel.mjs` (`if (!card) return;`) and `portfolio/after-hours/scroll-nav.mjs` (`aria-current="location"` on `.cut-rail`).
- Fixed `portfolio/after-hours/after-hours-data.json`: added missing `posterWidth`/`posterHeight` (`500×750`) for first 3 films and fixed `"Queen, David Bowie"` spacing.
- Fixed `portfolio/index.html`: removed unnecessary `blocking="render"` from `directors-cut.js` and added `loading="lazy"` to Project 05 image.
- Fixed `portfolio/portfolio.css`: set `min-height: 2.75rem` on `.brand` for accessible touch target height.

## Next Milestone
- **Milestone 5**: Performance & rendering optimizations (`artwork.js` shared grain canvas without per-pixel array allocations; `portfolio/project-desk.js` smart on-demand image preloading instead of eager 1.07 MB storm).
- **Milestone 6**: Full functional, regression, and before/after Chrome performance verification + final technical report.
