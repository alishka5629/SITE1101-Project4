import { rankTracks, MOOD_PRESETS } from "./match.mjs?v=4";
import { animateReel } from "./reel.mjs";

const byId = id => document.getElementById(id);
const make = (tag, text, className) => {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (className) element.className = className;
  return element;
};
const label = word => (word ? word[0].toUpperCase() + word.slice(1) : "");
const years = film => (film.endYear ? film.year + "–" + film.endYear : String(film.year));
const initials = artist =>
  artist
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0].toUpperCase())
    .join("");

export function initAfterHours(data) {
  const area = byId("after-hours");
  const cards = byId("reel-track");
  const sliders = [...area.querySelectorAll("[data-axis]")];
  const sliderOutputs = sliders.map(s => area.querySelector(`[data-axis-out="${s.dataset.axis}"]`));
  const recordsEl = byId("records");
  const playback = byId("vinyl-play");
  const vinylMatchBtn = byId("vinyl-match");
  const discMonogram = byId("disc-monogram");
  const modesEl = byId("match-modes");
  const presetsEl = byId("mood-presets");
  const moodResetBtn = byId("mood-reset");
  const refineBar = byId("refine-bar");
  const resetSkipsBtn = byId("reset-skips");

  const recordIds = new Set(data.records.map(r => r.id));
  const trackById = new Map(data.tracks.map(t => [t.id, t]));

  let activeFilmIdx = 0;
  let mode = "film"; // "film" | "free" | "record"
  let activePreset = MOOD_PRESETS[0];
  let vinyl = data.records[0];
  let playing = false;
  let pairingIndex = 0;
  let baseMoods = [...data.films[0].moods];
  let weights = new Array(data.axes.length).fill(1);
  let activeBias = null; // "intense" | "atmospheric" | null
  const excludedIds = new Set();

  function filmTile(film, index, copy = false) {
    const element = make(copy ? "div" : "button");
    element.className = "poster" + (copy ? " reel-copy" : "");
    element.style.setProperty("--card-accent", film.color);
    element.dataset.index = index;
    if (copy) {
      element.setAttribute("aria-hidden", "true");
    } else {
      element.type = "button";
      element.setAttribute("aria-pressed", "false");
    }
    const art = make("span", undefined, "poster-art");
    if (film.poster) {
      const image = make("img");
      image.src = film.poster;
      image.alt = copy ? "" : (film.posterAlt ?? film.title + " poster");
      if (film.posterWidth && film.posterHeight) {
        image.width = film.posterWidth;
        image.height = film.posterHeight;
      }
      image.loading = "lazy";
      image.addEventListener("error", () => image.remove(), { once: true });
      art.append(image);
    }
    const meta = make("span", undefined, "poster-meta");
    meta.append(make("strong", film.title), make("small", years(film)));
    element.append(art, meta);
    return element;
  }

  function showFilm(film) {
    const attribution = film.creators
      ? film.type + " created by " + film.creators.join(" and ")
      : "Directed by " + film.director;
    byId("film-info").textContent =
      film.title + " (" + years(film) + ") · " + attribution + ". " + film.note;

    const pills = byId("film-moods");
    if (pills) {
      pills.replaceChildren(
        ...film.moods
          .map((value, idx) => ({ axis: data.axes[idx], value }))
          .filter(item => item.value >= 0.7)
          .sort((a, b) => b.value - a.value)
          .slice(0, 3)
          .map(item => make("span", label(item.axis), "mood-pill"))
      );
    }

    const link = byId("film-link");
    const url = film.watchUrl ?? film.letterboxd;
    if (url) {
      link.href = url;
      link.textContent = film.watchUrl ? "View series ↗" : "Open film on Letterboxd ↗";
      link.hidden = false;
    } else {
      link.removeAttribute("href");
      link.hidden = true;
    }
  }

  function applySliders(vector, glowColor, seedLabel) {
    baseMoods = [...vector];
    weights = new Array(data.axes.length).fill(1);
    sliders.forEach((slider, idx) => {
      const val = baseMoods[Number(slider.dataset.axis)] ?? 0;
      slider.value = val;
      slider.closest("label")?.classList.remove("is-tuned");
      if (sliderOutputs[idx]) sliderOutputs[idx].value = val.toFixed(2);
    });
    if (moodResetBtn) moodResetBtn.hidden = true;
    byId("matched-film").textContent = seedLabel;
    area.style.setProperty("--glow", playing ? vinyl.color : glowColor);
    renderMatches();
  }

  function syncModeUI() {
    if (modesEl) {
      modesEl.querySelectorAll("[data-mode]").forEach(btn => {
        btn.setAttribute("aria-pressed", String(btn.dataset.mode === mode));
      });
    }
    if (presetsEl) presetsEl.hidden = mode !== "free";
  }

  function selectFilm(index) {
    activeFilmIdx = index;
    mode = "film";
    syncModeUI();
    const film = data.films[index];
    showFilm(film);
    for (const button of cards.querySelectorAll("button")) {
      button.setAttribute("aria-pressed", String(Number(button.dataset.index) === index));
    }
    applySliders(film.moods, film.color, "Seed · Film: " + film.title);
  }

  function selectPreset(preset) {
    activePreset = preset;
    mode = "free";
    syncModeUI();
    presetsEl.querySelectorAll("button").forEach(b => {
      b.setAttribute("aria-pressed", String(b.dataset.preset === preset.id));
    });
    applySliders(preset.moods, preset.color, "Seed · Preset: " + preset.label);
  }

  function selectRecordMood() {
    mode = "record";
    syncModeUI();
    const matchedTrack = trackById.get(vinyl.id);
    const vec = vinyl.moods ?? matchedTrack?.moods ?? data.films[activeFilmIdx].moods;
    applySliders(vec, vinyl.color, "Seed · Vinyl: " + vinyl.title + " — " + vinyl.artist);
    byId("match-title")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function queryVector() {
    const query = new Array(data.axes.length).fill(0);
    for (const slider of sliders) {
      query[Number(slider.dataset.axis)] = Number(slider.value);
    }
    return query;
  }

  function currentBiasVector() {
    if (activeBias === "intense") return [0.05, 0.22, 0.05, 0, 0.22, 0];
    if (activeBias === "atmospheric") return [0.18, -0.05, 0.12, 0.18, -0.12, 0.1];
    return null;
  }

  function matchDetails(query, best) {
    const table = make("table");
    const caption = make("caption", "6-axis query weights vs. top-ranked track");
    const header = table.createTHead().insertRow();
    for (const text of ["Mood", "Query", "Salience", "Top Track"]) {
      const heading = make("th", text);
      heading.scope = "col";
      header.append(heading);
    }
    const body = table.createTBody();
    for (const [index, axis] of data.axes.entries()) {
      const row = body.insertRow();
      row.insertCell().textContent = label(axis);
      row.insertCell().textContent = query[index].toFixed(2);
      row.insertCell().textContent = weights[index] > 1.01 ? "1.65×" : "1.00×";
      row.insertCell().textContent = best.track.moods[index].toFixed(2);
    }
    table.prepend(caption);

    const bd = best.breakdown;
    const formula = make(
      "p",
      `Hybrid score: Cosine Direction ${(bd.cosine * 100).toFixed(0)}% (×0.48) + Intensity Closeness ${(bd.proximity * 100).toFixed(0)}% (×0.37) + Peak Fit ${(bd.peak * 100).toFixed(0)}% (×0.15) with artist diversity control.`,
      "math-summary"
    );
    byId("match-math").replaceChildren(table, formula);
  }

  function renderMatches() {
    const query = queryVector();
    const ranked = rankTracks(query, data.tracks, data.axes, {
      limit: 3,
      weights,
      excludeIds: excludedIds,
      biasVector: currentBiasVector()
    });
    const list = byId("matches");
    list.replaceChildren();

    if (resetSkipsBtn) {
      resetSkipsBtn.hidden = excludedIds.size === 0;
      resetSkipsBtn.textContent = `Restore skipped (${excludedIds.size})`;
    }

    if (!ranked.length) {
      const msg = excludedIds.size
        ? "All matching tracks were skipped — restore skips or adjust the sliders."
        : "Raise at least one mood slider above zero to match tracks.";
      list.append(make("li", msg, "match-empty"));
      byId("match-math").replaceChildren(make("p", "No active matches for the current mood filters."));
      return;
    }

    for (const [idx, match] of ranked.entries()) {
      const line = make("li", undefined, "match-card");

      const topRow = make("div", undefined, "match-top");
      const titleGroup = make("div", undefined, "match-title-group");
      titleGroup.append(
        make("span", "0" + (idx + 1), "match-rank"),
        make("strong", match.track.title + " — " + match.track.artist)
      );
      const pct = Math.round(match.score * 100);
      const pctBadge = make("span", pct + "%", "match-score");
      topRow.append(titleGroup, pctBadge);

      const meter = make("div", undefined, "match-meter");
      const bar = make("span");
      bar.style.width = pct + "%";
      meter.append(bar);

      const reasonRow = make("div", undefined, "match-reasons");
      for (const r of match.reasons) {
        reasonRow.append(make("span", label(r), "mood-pill small"));
      }
      reasonRow.append(make("small", match.summary));

      const actions = make("div", undefined, "match-actions");
      if (recordIds.has(match.track.id)) {
        const spinBtn = make("button", "Spin on deck", "mini-btn spin-shortcut");
        spinBtn.type = "button";
        spinBtn.addEventListener("click", () => {
          const rec = data.records.find(r => r.id === match.track.id);
          if (rec) {
            vinyl = rec;
            playing = true;
            renderVinyl();
          }
        });
        actions.append(spinBtn);
      }
      const skipBtn = make("button", "Not this vibe", "mini-btn");
      skipBtn.type = "button";
      skipBtn.addEventListener("click", () => {
        excludedIds.add(match.track.id);
        renderMatches();
      });
      actions.append(skipBtn);

      line.append(topRow, meter, reasonRow, actions);
      list.append(line);
    }
    matchDetails(query, ranked[0]);
  }

  // Build Midnight Reel
  for (const [index, film] of data.films.entries()) cards.append(filmTile(film, index));
  for (const [index, film] of data.films.entries()) cards.append(filmTile(film, index, true));
  cards.addEventListener("click", event => {
    const choice = event.target.closest("[data-index]");
    if (choice) selectFilm(Number(choice.dataset.index));
  });

  // Build Soundcheck Records
  for (const record of data.records) {
    const button = make("button");
    const mark = make("span", undefined, "sleeve");
    mark.setAttribute("aria-hidden", "true");
    button.append(mark, make("strong", record.title), make("small", record.artist));
    button.type = "button";
    button.dataset.record = record.id;
    button.setAttribute("aria-label", record.title + " by " + record.artist);
    button.setAttribute("aria-pressed", "false");
    button.style.setProperty("--sleeve", record.color);
    recordsEl.append(button);
  }
  recordsEl.addEventListener("click", event => {
    const button = event.target.closest("[data-record]");
    if (!button) return;
    vinyl = data.records.find(item => item.id === button.dataset.record);
    playing = true;
    renderVinyl();
  });

  function renderVinyl() {
    const turntable = byId("turntable");
    turntable.classList.toggle("spinning", playing);
    turntable.style.setProperty("--record-color", vinyl.color);
    if (discMonogram) discMonogram.textContent = initials(vinyl.artist);
    area.style.setProperty("--glow", vinyl.color);
    recordsEl.querySelectorAll("button").forEach(item => {
      item.setAttribute("aria-pressed", String(item.dataset.record === vinyl.id));
    });
    playback.textContent = playing ? "Pause record" : "Play record";
    playback.setAttribute("aria-pressed", String(playing));
    byId("record-status").textContent =
      vinyl.title + " · " + vinyl.artist + (playing ? " · spinning silently" : " · paused");
  }

  playback.hidden = false;
  playback.addEventListener("click", () => {
    playing = !playing;
    renderVinyl();
  });
  if (vinylMatchBtn) {
    vinylMatchBtn.hidden = false;
    vinylMatchBtn.addEventListener("click", selectRecordMood);
  }

  // Presets & Seed Modes
  if (presetsEl) {
    for (const preset of MOOD_PRESETS) {
      const btn = make("button", preset.label, "mini-btn");
      btn.type = "button";
      btn.dataset.preset = preset.id;
      btn.setAttribute("aria-pressed", String(preset.id === activePreset.id));
      btn.addEventListener("click", () => selectPreset(preset));
      presetsEl.append(btn);
    }
  }
  modesEl?.addEventListener("click", event => {
    const btn = event.target.closest("[data-mode]");
    if (!btn) return;
    if (btn.dataset.mode === "film") selectFilm(activeFilmIdx);
    else if (btn.dataset.mode === "free") selectPreset(activePreset);
  });

  // Slider interactions with salience weighting
  sliders.forEach((slider, idx) => {
    slider.addEventListener("input", () => {
      const axis = Number(slider.dataset.axis);
      const val = Number(slider.value);
      if (sliderOutputs[idx]) sliderOutputs[idx].value = val.toFixed(2);
      const tuned = Math.abs(val - (baseMoods[axis] ?? 0)) > 0.01;
      weights[axis] = tuned ? 1.65 : 1;
      slider.closest("label")?.classList.toggle("is-tuned", tuned);
      if (moodResetBtn) {
        const anyTuned = sliders.some(s => Math.abs(Number(s.value) - (baseMoods[Number(s.dataset.axis)] ?? 0)) > 0.01);
        moodResetBtn.hidden = !anyTuned;
      }
      renderMatches();
    });
  });

  moodResetBtn?.addEventListener("click", () => {
    if (mode === "film") selectFilm(activeFilmIdx);
    else if (mode === "free") selectPreset(activePreset);
    else selectRecordMood();
  });

  // Refinement pills & skip restore
  refineBar?.addEventListener("click", event => {
    const refBtn = event.target.closest("[data-refine]");
    if (refBtn) {
      const target = refBtn.dataset.refine;
      activeBias = activeBias === target ? null : target;
      refineBar.querySelectorAll("[data-refine]").forEach(b => {
        b.setAttribute("aria-pressed", String(b.dataset.refine === activeBias));
      });
      renderMatches();
    }
  });
  resetSkipsBtn?.addEventListener("click", () => {
    excludedIds.clear();
    renderMatches();
  });

  // Tonight's Double Feature (pre-populated!)
  const pairings = data.films.flatMap((film, index) =>
    rankTracks(film.moods, data.tracks, data.axes, 3).map((match, rank) => ({ film, index, rank, ...match }))
  );
  pairings.sort((a, b) => a.rank - b.rank || b.score - a.score || a.index - b.index);
  function showPairing() {
    if (!pairings.length) return;
    const pair = pairings[pairingIndex];
    const shades = pair.reasons.length ? pair.reasons.map(label).join(" & ") : "aligned mood";
    byId("pairing").textContent =
      pair.film.title + " × " + pair.track.title + " — " + pair.track.artist + " (" + Math.round(pair.score * 100) + "% · " + shades + ").";
  }
  byId("double-feature").addEventListener("click", () => {
    if (!pairings.length) return;
    pairingIndex = (pairingIndex + 1) % pairings.length;
    showPairing();
  });

  byId("coverage").textContent =
    data.tracks.length + " mood-tagged tracks across " + data.exportCounts.tracks + " library tracks & " + data.exportCounts.films + " logged films.";
  for (const id of ["reel-controls", "reel", "match-modes", "mood-controls", "refine-bar", "math-details", "double-feature"]) {
    const el = byId(id);
    if (el) el.hidden = false;
  }

  selectFilm(0);
  showPairing();
  renderVinyl();
  area.style.setProperty("--glow", data.films[0].color);
  animateReel(byId("reel"), cards, byId("reel-next"), byId("reel-prev"), byId("reel-pause"));
}
