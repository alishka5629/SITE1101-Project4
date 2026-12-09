# Soundcheck: The Analog Director's Cut — Handoff Record

- **Active Branch**: `feature/soundcheck-spotify` (branched from `checkpoint/pre-soundcheck-upgrade` at `1d3bbcf`)
- **Pre-Soundcheck Checkpoint Tag**: `checkpoint/pre-soundcheck-upgrade` -> `1d3bbcf`
- **Approved Intro Checkpoint Tag**: `checkpoint/intro-final` -> `8ef767e` (all 11 files SHA-256 locked)
- **Production `main`**: Untouched at `500697c` — **DO NOT merge, push, or deploy until user approval**
- **Latest Checkpoint Commit**: Committing `SC-2` on `feature/soundcheck-spotify` (descending from `4eca5e1` & `1d3bbcf`)

## Verified Official Spotify Studio Album Tracks
1. `comfortably-numb` (`d5035ecf4057f4`): Pink Floyd — *Comfortably Numb* (*The Wall*, 1979) -> `spotify:track:5HNCy40Ni5BZJFw1TKzRsC`
2. `heroes` (`2febe0252af1dc`): David Bowie — *"Heroes" - 2017 Remaster* (*"Heroes"*, 1977) -> `spotify:track:7Jh1bpe76CNTCgdgAdBw4Z`
3. `innuendo` (`fdf54c879e3161`): Queen — *Innuendo - Remastered 2011* (*Innuendo*, 1991) -> `spotify:track:6eGjyvl2LCovg5fstFxAga`
4. `november-rain` (`a47db19afa6b70`): Guns N' Roses — *November Rain* (*Use Your Illusion I*, 1991) -> `spotify:track:3YRCqOhFifThpSRFJ1VWFM`

## Milestone Progress
- [x] **SC-1**: Checkpoint `checkpoint/pre-soundcheck-upgrade`, branch `feature/soundcheck-spotify`, extract 4 exact album covers (`assets/soundcheck/covers/*.webp`), capture `sc_before/` screenshots, verify intro lock.
- [x] **SC-2**: Retrieve, inspect, perspective-correct & isolate 4 authentic `512×512` circular transparent vinyl center labels (`assets/soundcheck/labels/*.png`), document sources in `assets/soundcheck/SOURCES.md`.
- [ ] **SC-3**: Redesign physical turntable, 4-sleeve record collection, listening station layout, and enrich `after-hours-data.json`.
- [ ] **SC-4**: Integrate official Spotify Embed iFrame API (`soundcheck-spotify.mjs`), inertial angle-preserving rotation, real tonearm tracking, and Vibe Match bridge.
- [ ] **SC-5**: Visual critique (`sc_after/` vs `sc_before/`), 11-viewport & Playwright/CDP regression, Vibe Match 10/10 verification, and full protected intro verification.

## Exact Next Action
Execute **Milestone SC-3 & SC-4**: enrich `records` in `portfolio/after-hours/after-hours-data.json`, redesign Movement 3 in `portfolio/index.html` and `after-hours.css` with a sculptural physical turntable (`min(21rem, 100%)`), clean 4-sleeve album art shelf, recessed Spotify bay, create `portfolio/after-hours/soundcheck-spotify.mjs` using official Spotify Embed iFrame API, and wire angle-preserving inertial vinyl motion + tonearm tracking in `after-hours.mjs`.
