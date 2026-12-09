# After the Premiere

<p align="center">
  <a href="https://alishka5629.github.io/SITE1101-Project4/"><img src="https://img.shields.io/badge/Live_Experience-After_the_Premiere-efc58b?style=for-the-badge&labelColor=111019" alt="Live Interactive Experience"></a>
  <a href="https://alishka5629.github.io/SITE1101-Project4/portfolio/"><img src="https://img.shields.io/badge/Portfolio-Director's_Cut-b85d6b?style=for-the-badge&labelColor=111019" alt="Portfolio Director's Cut"></a>
  <img src="https://img.shields.io/badge/Stack-HTML_%C2%B7_CSS_%C2%B7_Vanilla_ES_Modules-9ac5ec?style=for-the-badge&labelColor=111019" alt="Zero-Framework Vanilla Stack">
  <img src="https://img.shields.io/badge/Hosting-GitHub_Pages-1d1c29?style=for-the-badge&labelColor=111019" alt="Hosted on GitHub Pages">
</p>

**After the Premiere** is a cinema-inspired Computer Engineering portfolio by **Ali Dzhafarov** (ADA University, Baku), combining a GTA IV PC-style animated opening, a scroll-driven interactive detective narrative, and a multi-act *Director's Cut* engineering showcase featuring live browser sandboxes, an explainable music-to-film recommender, and a Spotify-connected physical turntable.

**Launch Live Site:** [https://alishka5629.github.io/SITE1101-Project4/](https://alishka5629.github.io/SITE1101-Project4/)  
**Direct Portfolio Entry:** [https://alishka5629.github.io/SITE1101-Project4/portfolio/](https://alishka5629.github.io/SITE1101-Project4/portfolio/)

<p align="center">
  <img src="docs/screenshots/gta-iv-intro.jpg" alt="After the Premiere — GTA IV PC-style opening sequence over Baku boulevard" width="100%">
</p>

---

## Cinematic Concept & Creative Direction

Inspired by late-night neo-noir cinema, *Twin Peaks*, projection rooms, and analog Hi-Fi hardware, the site treats a Computer Engineering portfolio as two interconnected experiences:

1. **Interactive Screening Route (`index.html`)** — An authentic four-scene GTA IV PC-style intro gives way to a walkable midnight Baku waterfront, passing physical project installations and entering a crimson-curtained theater before reaching the end credits.
2. **Director's Cut Portfolio (`portfolio/`)** — A structured editorial portfolio organized into five acts with a sticky section rail, quick-search command palette (`Ctrl+K`), interactive engineering labs, project case studies, and the *After Hours* listening room.

---

## Opening Sequence & Interactive Narrative Game

### GTA IV PC-Style Opening Intro

Built in vanilla JavaScript (`intro.js`) and CSS (`intro.css`), the opening recreates the layered motion grammar of the original Windows GTA IV loading sequence:

- **Independent Layer Compositing**: Four custom illustrated portraits (`character.png`) move across cleanly separated monochromatic Baku backgrounds (`background.webp`) at calibrated relative velocities and subtle camera scaling across `16:9`, ultrawide, tablet, and mobile viewports.
- **Audio-Synchronized Timeline**: Driven by the HTMLAudio playback clock of [`assets/intro/soundtrack.mp3`](assets/intro/soundtrack.mp3) after an unobtrusive entry gate (`Press any key or click to begin`), preventing visual timer drift while keeping `Mute`, `Skip Intro`, and `Watch Intro` replay controls accessible.
- **Graceful Fallback**: Respects `prefers-reduced-motion: reduce`, handles audio/asset load failures without blocking access, and hands off smoothly into the opening marquee.

### Walkable Narrative Route (`/?#marquee`)

<p align="center">
  <img src="docs/screenshots/interactive-game.jpg" alt="Playable scroll-driven narrative route outside the cinema marquee" width="100%">
</p>

Walking or scrolling via mouse wheel, smooth held keyboard controls (`←` `→` / `A` `D`), or mobile touch hold buttons (`◀` / `▶`) moves the detective across nine synchronized Canvas 2D and DOM chapters (falling back cleanly to stepped keyboard scrolling under `prefers-reduced-motion`):

- **The Marquee & Behind the Screen**: Seaside Baku cinema exterior, foyer projection room with Ali's computer engineering introduction, and an interactive backward-running foyer clock Easter egg.
- **The Archive**: Breadboard OR-gate installation with working **`A`** and **`B`** logic switches powering a live indicator lamp.
- **The Workshop & The Robotics Lab**: Hour of Code classroom room and an interactive LEGO EV3 line-following simulation (`Run Again`).
- **On Stage, After Hours & End Credits**: Theater performance, late-night screening alcove, and direct transition to the full portfolio.

---

## Director's Cut Portfolio Highlights

<p align="center">
  <img src="docs/screenshots/portfolio-hero.jpg" alt="Director's Cut portfolio hero section" width="100%">
</p>

### 1. Skills & Engineering Atlas (`#skills`)

An interactive spatial constellation maps **13 technologies** across four engineering disciplines (**Web & Cloud**, **Simulation & 3D**, **Systems & Low-Level**, and **Data & Security**) with dynamic Bezier connection curves, discipline filters (`All`, `Core Stack`, `Exploring`), arrow-key navigation, URL deep linking (`?skill=Python`), and direct links to the projects where each tool was applied.

<p align="center">
  <img src="docs/screenshots/skills-playground.jpg" alt="Interactive Skills & Engineering Atlas constellation" width="100%">
</p>

### 2. Interactive Engineering Laboratory (`#lab`)

Five genuine, client-side engineering laboratories integrated with the Skills Atlas (with heavy simulation engines loaded lazily on bench selection):

| Bench | Interactive Laboratory |
|---|---|
| **01 · Edge Pipeline** | Event-driven Cinema Monitor AZ worker pipeline simulation across **Cron → Fetch → KV Snapshot → Format → Notify**, with configurable failure rate, latency, exponential backoff retries, KV deduplication, and DLQ tracking |
| **02 · Neural ML Lab** | Live in-browser linear & MLP binary classifier with interactive click-to-add dataset points, tunable learning rate & L2 regularization, live decision boundary iso-contour, confusion matrix (`TP/FP/FN/TN`), and epoch loss/accuracy telemetry |
| **03 · 8-Bit CPU Bus** | Deterministic 8-bit educational virtual processor with **Fetch / Decode / Execute** micro-cycle stepping, live editable 16-byte RAM cells, register/flag inspection, disassembly, and datapath signal animation |
| **04 · Firewall & Crypto** | Configurable packet-filtering firewall ACLs & rate cap paired with live Web Crypto `SHA-256` digest computation, single-bit tamper avalanche inspection, and a 256-bit diff matrix |
| **05 · Embedded PID** | Closed-loop PID controller & physical rotary plant simulation with real-time overshoot/error/PWM telemetry, disturbance injection, interactive `Kp/Ki/Kd` sliders, oscilloscope traces, and actuator view |

<p align="center">
  <img src="docs/screenshots/live-playground.jpg" alt="Interactive Computation Bench — 02 Neural ML Lab 2D decision boundary and MLP network" width="100%">
</p>

### 3. After Hours — Midnight Reel & Vibe Match (`#after-hours`)

- **Midnight Reel**: Frameless exhibition print gallery featuring 11 atmospheric films and series with numbered editorial placards, authentic posters, editorial notes, dominant mood tags, dynamic edge-free ambient room color shifts, and verified Letterboxd links.

<p align="center">
  <img src="docs/screenshots/midnight-reel.jpg" alt="Midnight Reel frameless exhibition film gallery and transport controls" width="100%">
</p>
- **Vibe Match Recommender** ([`portfolio/after-hours/match.mjs`](portfolio/after-hours/match.mjs)): Explainable client-side recommendation engine scoring **68 mood-tagged tracks** across a broader library of **813 tracks** and **401 logged films**. Uses normalized 6-axis profiles (`Surreal`, `Tension`, `Melancholy`, `Cosmic`, `Energy`, `Nostalgia`), weighted cosine similarity (`0.48`), intensity proximity (`0.37`), peak alignment (`0.15`), user-adjusted axis salience, Maximal Marginal Relevance (MMR, `0.085`) artist diversity, and deterministic tie-breaking.
- **Emotional Discovery UI**: Interactive 6-axis `#mood-radar` pointer compass overlaid with the #1 matched track, mood presets, progressive-disclosure slider drawer, refinement controls (`+ More intense`, `+ More atmospheric`, skip/restore), and an inspectable mathematical factor breakdown.

<p align="center">
  <img src="docs/screenshots/after-hours-vibe-match.jpg" alt="Vibe Match 6-axis emotional radar and track recommendations" width="100%">
</p>

### 4. Soundcheck — Analog Listening Station (`#soundcheck-station`)

A physical listening deck integrating genuine archival vinyl imagery with the official **Spotify Embed iFrame API** ([`portfolio/after-hours/soundcheck-spotify.mjs`](portfolio/after-hours/soundcheck-spotify.mjs)):

- **Four Verified Studio Recordings & Pressing Labels**:
  - **Comfortably Numb** — Pink Floyd (*The Wall*, 1979 UK Harvest, Side 3 · `SHDW 411`)
  - **Heroes** — David Bowie (*"Heroes"*, 1977 UK RCA Victor, Side 1 · `PL 12522`)
  - **Innuendo** — Queen (*Innuendo*, UK Parlophone · `QUEENLP 14`, Side 1)
  - **November Rain** — Guns N' Roses (*Use Your Illusion I*, 2016 Geffen reissue, Side 3)
- **Physical Turntable Geometry**: Constructed with `container-type: inline-size` and proportional `cqw` scaling for gimbal bearing, counterweight, wand, headshell, cartridge, cue rest, central spindle, strobe platter dots, `512×512` circular transparent vinyl labels (`assets/soundcheck/labels/`), square `.webp` album covers (`assets/soundcheck/covers/`), and stationary radial specular sheen.
- **Real Playback-Driven Mechanics**: Lazy-mounts a single Spotify Embed iframe when scrolled near view, switches tracks via `controller.loadUri` without audio overlap, drives smooth monotonic inertial platter spin while preserving angular orientation across pauses, tracks tonearm sweep across playback progress, links bidirectionally with **Vibe Match** (`Match this record's mood` / `Spin on deck`), and falls back cleanly to direct `Open in Spotify` links when third-party embeds are blocked.

<p align="center">
  <img src="docs/screenshots/soundcheck-deck.jpg" alt="Soundcheck vinyl turntable, authentic center labels, album sleeves, and integrated Spotify player" width="100%">
</p>

---

## Academic & Independent Projects

| Project | Domain | Summary | Live Page |
|---|---|---|---|
| **How Does Hardware Work?** | Digital Logic · Breadboard | Built and demonstrated a discrete breadboard OR gate circuit for SITE 1101 | [Open Case Study](https://alishka5629.github.io/SITE1101-Project4/portfolio/hardware.html) |
| **Hour of Code** | Computer Science Outreach | Led a Microsoft MakeCode *Bug Arena* coding session for 24 ninth-grade students | [Open Case Study](https://alishka5629.github.io/SITE1101-Project4/portfolio/hour-of-code.html) |
| **LEGO EV3 Line-Following Robot** | Embedded Robotics · Control | Team-led autonomous EV3 rover calibrated with dual reflectance sensors on a closed tape course | [Open Case Study](https://alishka5629.github.io/SITE1101-Project4/portfolio/robotics.html) |
| **EV3 Line Lab** | Browser Simulation · Three.js | Built an interactive 3D browser simulator to test and debug EV3 line-following control loops | [Open Case Study](https://alishka5629.github.io/SITE1101-Project4/portfolio/ev3-line-lab.html) |
| **Cinema Monitor AZ** | Cloudflare Workers · Telegram API | Serverless monitor polling Baku cinema schedules via Wrangler cron triggers and sending Telegram presale alerts | [Open Case Study](https://alishka5629.github.io/SITE1101-Project4/portfolio/cinema-monitor-az.html) |

Browse all five projects inside the [Director's Cut Portfolio](https://alishka5629.github.io/SITE1101-Project4/portfolio/#projects) (additional redirect page: [Resume](https://alishka5629.github.io/SITE1101-Project4/portfolio/resume.html)).

---

## Technology Stack & Architecture

- **Frontend Stack**: Zero build dependencies — semantic HTML5, modern CSS (`@view-transition`, CSS Container Queries `cqw`, `color-mix`, custom properties), Vanilla JavaScript ES Modules, and HTML5 Canvas 2D.
- **External Integrations**: Official Spotify Embed iFrame API (loaded lazily on demand, client-side only; zero API secrets or backend servers required) and static GitHub Pages compatibility.

```text
SITE1101-Project4/
├── index.html                  # GTA IV opening mount + interactive scroll narrative game
├── intro.js / intro.css        # Synchronized 4-scene layered intro controller
├── main.js / artwork.js        # Scroll-to-camera engine & Canvas 2D world renderer
├── project-art.js / projects.js / narrative-art.js / captions.js
├── assets/
│   ├── intro/                  # 4 layered scenes (character.png + background.webp) & soundtrack.mp3
│   ├── soundcheck/             # Approved covers/*.webp, 512x512 RGBA labels/*.png, SOURCES.md
│   └── ...                     # Project photography, posters, SVGs, thumbnails
├── docs/screenshots/           # Publication screenshots rendered in README
└── portfolio/
    ├── index.html              # 5-act Director's Cut portfolio experience
    ├── resume.html
    ├── hardware.html / hour-of-code.html / robotics.html / ev3-line-lab.html / cinema-monitor-az.html
    ├── portfolio.css / directors-cut.css / backstage.css / project-desk.css / project-lobby.css
    ├── portfolio.js / directors-cut.js / project-transition.js / contact.js
    └── after-hours/
        ├── main.mjs            # Scroll nav, Skills Atlas, Playground & After Hours bootstrap
        ├── skills.mjs          # 13-node interactive topology canvas
        ├── playground.mjs      # Lazy-loaded 5-bench Interactive Engineering Laboratory orchestrator
        ├── lab/                # pipeline-engine, ml-engine, cpu-engine, security-engine, pid-engine & renderers.mjs
        ├── after-hours.mjs     # Midnight Reel, Vibe Match radar UI & Soundcheck turntable loop
        ├── match.mjs           # Validated 6-axis hybrid recommendation & MMR diversity engine
        ├── soundcheck-spotify.mjs # Singleton lazy Spotify Embed iFrame API controller
        ├── reel.mjs            # Continuous marquee & drag/wheel reel animator
        └── after-hours-data.json  # Curated films, 68 mood-tagged tracks, and 4 vinyl editions
```

---

## Responsiveness, Accessibility & Performance

- **Viewport Coverage**: Tested across 16 viewports (`320px`, `360px`, `375px`, `390px`, `393px`, `412px`, `430px`, `667×375`, `780×360`, `844×390`, `768px`, `1024px`, `1280px`, `1440px`, `1920px`, and `2560px`) across all 7 HTML pages (`112/112` checks) with `0px` horizontal overflow and zero internal container clipping.
- **Accessibility**: Full keyboard navigation (`Tab`, held `←` `→` / `A` `D` game walk, arrow-key skill traversal, `Ctrl+K` quick-search dialog), mobile pointer hold controls (`◀` / `▶`), ARIA live regions and pressed/selected states, high-contrast focus outlines, semantic landmarks, skip-to-content link, and complete `prefers-reduced-motion: reduce` support across intro, narrative route, reel, radar, and turntable animations.
- **Performance Discipline**: Off-screen `IntersectionObserver` pausing for Canvas loops and turntable animation (`0` idle rAF callbacks at page top), dynamic lazy `import()` loading for the ML, 8-Bit CPU, Security, and PID laboratory engines, lazy-loaded below-the-fold media and Spotify embed script (~`449 KB` median initial `/portfolio/` mobile transfer and ~`556 KB` desktop transfer under uncached local Chromium load tests, `0` TBT, `0` CLS).

---

## Local Setup & Preview

No package manager, bundler, or environment secrets are required. Clone the repository and serve the root with any static HTTP server:

```sh
git clone https://github.com/alishka5629/SITE1101-Project4.git
cd SITE1101-Project4
python -m http.server 8000 --bind 127.0.0.1
```

On Windows, if `python` is mapped via the launcher, use:

```powershell
py -m http.server 8000 --bind 127.0.0.1
```

Then open:
- Interactive Intro & Game: `http://127.0.0.1:8000/` (or `http://127.0.0.1:8000/#marquee` to skip directly to the game)
- Director's Cut Portfolio: `http://127.0.0.1:8000/portfolio/`

---

## Credits & Acknowledgments

- **Author**: [Ali Dzhafarov](https://github.com/alishka5629) — Computer Engineering student at ADA University, Baku (`SITE 1101`).
- **Opening Motion Study**: Visual layer-separation cadence inspired by the original Windows PC *Grand Theft Auto IV* loading sequence, featuring original personalized portraits, Baku scenes, and Michael Hunter soundtrack excerpt (`assets/intro/soundtrack.mp3`).
- **Scroll-Driven Walk Mechanics**: Root route camera and movement architecture informed by Robby Leonardi's interactive resume implementation ([reference](https://github.com/huidge/Resume_Robby-Leonardi/blob/master/main.js#L134)).
- **Vinyl Label Provenance & Audio**: Authentic center label release details documented in [`assets/soundcheck/SOURCES.md`](assets/soundcheck/SOURCES.md); streaming previews and track playback provided through the official Spotify Embed iFrame API.
