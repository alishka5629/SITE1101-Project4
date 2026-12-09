# After the Premiere — Creative Blueprint

## Vision & Art Direction: "Midnight Projection Room"

Elevate *After the Premiere* (`portfolio/`) from a well-structured technical portfolio into an editorial, cinema-literate creative engineering showcase worthy of top independent developer studios.

- **Atmosphere & Palette**: Deep projection-room obsidian (`#0f0f18`), layered architectural darks (`#161623`, `#1d1d2d`), warm cream ink (`#f6eee0`), muted pewter-lavender (`#bfb6ca`), crisp hairlines (`#343045` / `#514a66`), warm tungsten cinema gold (`#efc58b`), and an understated crimson velvet cue (`#b85d6b`) echoing *Twin Peaks* and late-night screening halls.
- **Typography & Rhythm**: `Instrument Serif` (large, tight display headlines with optical cadence) + `JetBrains Mono` (uppercase index cues, timestamps, technical metadata) + clean system sans body text. Generous vertical spacing, asymmetric spotlight washes, zero generic neon, zero heavy glassmorphism, and zero repetitive box grids.
- **Unity Across Pages**: Bring `portfolio/about.html` onto `.directors-cut` alongside `portfolio/index.html`, `projects.html`, and all 5 project case studies (`hardware.html`, `hour-of-code.html`, `robotics.html`, `ev3-line-lab.html`, `cinema-monitor-az.html`).

## Page & Feature Concepts

1. **Portfolio Shell (`portfolio/index.html`, `directors-cut.css`, `portfolio.js`)**
   - Floating specifier header with crisp top hairline, active underline indicator, and keyboard shortcut hint (`Ctrl/Cmd+K`) on the Quick Search button.
   - Left vertical act rail (`01`–`05`) with subtle act title hints on hover/focus.
   - Archival-framed hero portrait with metadata strip (`00 · STILL — ALI DZHAFAROV`), concise editorial eyebrow (`ADA University · Computer Engineering · Baku`), and magnetic primary action.
   - Act 01 About: anchor facts strip + refined Jay Gatsby portrait matte framing.
   - Act 02 Projects Reel: preserved sticky scroll mechanics with stack-tag pills, subtle hover depth, and crisp active-frame lighting.
   - Upgraded Quick Search `<dialog>` with category badges (`Act`, `Project`, `Page`, `Interactive`) and keyboard legend.

2. **Signature Interactive Skills (`#skills` — Engineering Architecture Topology + Live Playground)**
   - **Architecture Topology (`skills.mjs`)**: Group Ali's 13 authentic skills into 4 engineering domains (*Web & Cloud*, *Simulation & Graphics*, *Systems & Low-Level*, *Data & Security*). Render an interactive constellation canvas with faint ambient mesh + luminous golden signal pulses connecting active dependencies (pauses when off-screen or under `prefers-reduced-motion`).
   - **Skill Inspector**: Shows selected skill status (`Core Stack` / `Exploring`), domain, concise authentic explanation, clickable companion skill pills, direct project proof links (`EV3 Line Lab`, `Cinema Monitor AZ`, etc.), and a one-click *"Try in Live Playground →"* bridge. Preserves `?skill=<alias>#skills` deep linking.
   - **Live Playground (`playground.mjs`)**: Pre-populated initial state on every tab so nothing reads as an empty `<pre>`. Enriched scenarios for Cinema Monitor diff, an upgraded Logistic Classifier canvas showing a live 2D decision-boundary alongside loss/accuracy curves, multi-buffer Byte Inspector (ASCII/Hex/Binary with offsets), and multi-snippet Secret Exposure Audit.

3. **Flagship After Hours Screening Room (`#after-hours`)**
   - **Midnight Reel (`reel.mjs`, `after-hours.mjs`)**: Separate clean 2:3 unclipped poster frames from title/year matte plinths underneath so overlaid text never collides with poster title typography. Upgraded **Now Screening** strip displaying director/creators, year, note, and mood pills.
   - **Context-Aware Room Lighting**: Ambient CSS `--glow` wash transitions smoothly across active films, spinning turntable records, and mood presets.
   - **Soundcheck Turntable**: Sculptural deck with vinyl sheen, tonearm swing, color-matched center label, synchronized visualizer, and a direct *"Match this record's mood"* bridge into Vibe Match (plus *"Spin on deck"* from matching records).
   - **Tonight's Double Feature**: Pre-populated curated pairing strip with mood pills and `"Next pairing"` cycling.

4. **Vibe Match Reengineering (`match.mjs`, `after-hours-data.json`)**
   - **Hybrid Deterministic Scoring**: Weighted Cosine Similarity (`0.50`) + Weighted Intensity Closeness (`0.35`, resolving cosine's magnitude-blindness) + Peak Mood Alignment (`0.15`), using higher salience weights (`1.6x`) for sliders explicitly adjusted by the visitor.
   - **MMR-Inspired Artist Diversity**: Gentle artist-repetition decay (`0.085`) so a single artist doesn't monopolize all 3 results while preserving top relevance and deterministic tie-breaking.
   - **All 6 Mood Axes + Presets + Session Refinement**: Expose `Surreal`, `Tension`, `Melancholy`, `Cosmic`, `Energy`, `Nostalgia`, provide **Film Seed** vs **Free Mood** modes (4 presets: *Late-Night Noir*, *Cosmic Drift*, *Velvet Melancholy*, *Adrenaline Cut*), explainable per-track match rationales, `"Not this vibe"` track skip, one-click refinements (*More intense*, *More atmospheric*, *Reset skips*), and transparent *Match Math* breakdown.

## Non-Negotiable Guardrails & Acceptance Criteria

- **Locked GTA IV Intro**: `intro.js`, `intro.css`, `assets/intro/*` (and gitignored `soundtrack.mp3`), plus intro markup/config in root `index.html` remain **100% unmodified** (verified via SHA-256 + `git diff checkpoint/intro-final` + live playback regression).
- **Authenticity**: Zero invented skills, percentages, fake AI claims, or inaccurate metadata; all SITE 1101 academic links and the interactive game remain directly accessible.
- **Performance & Accessibility**: Zero console errors, zero horizontal overflow across `320px`–`2560px`, full keyboard/touch navigation, strict `prefers-reduced-motion` compliance, and no regression against the technical audit baseline.
