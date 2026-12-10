import { rankTracks, MOOD_PRESETS } from "./match.mjs?v=4";
import { animateReel } from "./reel.mjs?v=2";
import { createSpotifyDeck } from "./soundcheck-spotify.mjs?v=1";

const byId = id => document.getElementById(id);
const make = (tag, text, className) => {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (className) element.className = className;
  return element;
};
const label = word => (word ? word[0].toUpperCase() + word.slice(1) : "");
const years = film => (film.endYear ? film.year + "–" + film.endYear : String(film.year));

export function initAfterHours(data) {
  const area = byId("after-hours");
  const cards = byId("reel-track");
  const sliders = [...area.querySelectorAll("[data-axis]")];
  const sliderOutputs = sliders.map(s => area.querySelector(`[data-axis-out="${s.dataset.axis}"]`));
  const recordsEl = byId("records");
  const vinylMatchBtn = byId("vinyl-match");
  const modesEl = byId("match-modes");
  const presetsEl = byId("mood-presets");
  const moodResetBtn = byId("mood-reset");
  const refineBar = byId("refine-bar");
  const resetSkipsBtn = byId("reset-skips");
  const radarCanvas = byId("mood-radar");
  const turntableEl = byId("turntable");
  const vinylDiscEl = byId("vinyl-disc");
  const vinylLabelImg = byId("vinyl-label-img");
  const stationEl = byId("soundcheck-station");
  const spotifyMount = byId("spotify-embed-mount");
  const spotifyFallback = byId("spotify-fallback");
  const spotifyFallbackLink = byId("spotify-fallback-link");
  const spotifyExternal = byId("spotify-external");
  const platterTitle = byId("platter-title");
  const platterMeta = byId("platter-meta");
  const statusEl = byId("record-status");

  const recordIds = new Set(data.records.map(r => r.id));
  const trackById = new Map(data.tracks.map(t => [t.id, t]));
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  let activeFilmIdx = 0;
  let mode = "film"; // "film" | "free" | "record"
  let activePreset = MOOD_PRESETS[0];
  let vinyl = data.records[0];
  let playbackState = "idle";
  let playbackProgress = 0;
  let playing = false;
  let pairingIndex = 0;
  let baseMoods = [...data.films[0].moods];
  let weights = new Array(data.axes.length).fill(1);
  let activeBias = null;
  let currentGlow = data.films[0].color || "#b75f82";
  let lastRanked = [];
  let hoveredAxis = -1;
  let draggingAxis = -1;
  const excludedIds = new Set();

  // Platter inertial angle engine (preserves exact orientation on pause!)
  let turntableVisible = false;
  let vinylAngle = 0;
  let vinylOmega = 0; // degrees per second
  let spinRaf = 0;
  let lastSpinTick = 0;
  let swapTimer = 0;

  function syncPlatterLoop() {
    const targetOmega = playing && !reducedMotion.matches ? 148 : 0;
    const needsLoop =
      turntableVisible &&
      !reducedMotion.matches &&
      !document.hidden &&
      (targetOmega > 0 || vinylOmega > 0.4);

    if (needsLoop && !spinRaf) {
      lastSpinTick = performance.now();
      const step = now => {
        spinRaf = 0;
        if (!turntableVisible || reducedMotion.matches || document.hidden) return;
        const dt = Math.min(0.06, Math.max(0.001, (now - lastSpinTick) / 1000));
        lastSpinTick = now;

        const target = playing ? 148 : 0;
        const rate = playing ? 4.8 : 3.2; // smooth start / inertial coast down
        vinylOmega += (target - vinylOmega) * Math.min(1, dt * rate);
        if (!playing && vinylOmega < 0.4) vinylOmega = 0;

        vinylAngle += vinylOmega * dt;
        if (vinylDiscEl) vinylDiscEl.style.setProperty("--vinyl-angle", vinylAngle.toFixed(2) + "deg");

        if (vinylOmega > 0.4 || playing) {
          spinRaf = requestAnimationFrame(step);
        }
      };
      spinRaf = requestAnimationFrame(step);
    } else if (!needsLoop && spinRaf) {
      cancelAnimationFrame(spinRaf);
      spinRaf = 0;
    }
  }

  function updateDeckVisualState() {
    playing = playbackState === "playing";
    if (!turntableEl) return;

    turntableEl.dataset.state = playbackState;
    turntableEl.classList.toggle("spinning", playing);

    let armAngle = 0;
    if (playbackState === "loading" || playbackState === "buffering") armAngle = 15;
    else if (playbackState === "playing") armAngle = 22 + Math.min(1, Math.max(0, playbackProgress)) * 9;
    turntableEl.style.setProperty("--arm-angle", armAngle.toFixed(2) + "deg");

    const statusTextEl = statusEl?.querySelector("span:last-child");
    const statusMap = {
      idle: `${vinyl.title} · ready on platter`,
      loading: `Loading Spotify track for ${vinyl.title}…`,
      ready: `${vinyl.title} · ready in Spotify below`,
      playing: `Spinning · ${vinyl.title} (${vinyl.artist})`,
      paused: `Paused · ${vinyl.title}`,
      buffering: `Buffering · ${vinyl.title}…`,
      ended: `Finished preview · ${vinyl.title}`,
      unavailable: `Spotify player unavailable · use Open in Spotify`
    };
    if (statusTextEl) statusTextEl.textContent = statusMap[playbackState] || statusMap.ready;

    area.style.setProperty("--glow", playing ? vinyl.color : currentGlow);
    syncPlatterLoop();
  }

  const spotifyDeck = createSpotifyDeck({
    mountEl: spotifyMount,
    onStateChange(next) {
      playbackState = next.status;
      playbackProgress = next.duration > 0 ? next.position / next.duration : 0;
      if (spotifyFallback) spotifyFallback.hidden = next.status !== "unavailable";
      if (spotifyMount) spotifyMount.hidden = next.status === "unavailable";
      updateDeckVisualState();
    }
  });

  window.addEventListener("pagehide", () => spotifyDeck.pause());

  function filmTile(film, index, copy = false) {
    const element = make(copy ? "div" : "button");
    element.className = "poster" + (copy ? " reel-copy" : "");
    element.style.setProperty("--card-accent", film.color);
    element.dataset.index = index;
    element.title = film.title + " (" + years(film) + ")";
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
    const kicker = make("span", undefined, "poster-kicker");
    const num = make("span", String(index + 1).padStart(2, "0"), "poster-num");
    kicker.append(num, make("small", years(film)));
    meta.append(kicker, make("strong", film.title));
    element.append(art, meta);
    return element;
  }

  function showFilm(film) {
    const titleEl = byId("film-title");
    if (titleEl) titleEl.textContent = film.title;
    const attribution = film.creators
      ? film.type + " created by " + film.creators.join(" and ")
      : "Directed by " + film.director;
    byId("film-info").textContent = years(film) + " · " + attribution + ". " + film.note;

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

  function queryVector() {
    const query = new Array(data.axes.length).fill(0);
    for (const slider of sliders) {
      query[Number(slider.dataset.axis)] = Number(slider.value);
    }
    return query;
  }

  function drawRadar(query, topTrack) {
    if (!radarCanvas) return;
    const ctx = radarCanvas.getContext("2d");
    if (!ctx) return;

    const cssW = radarCanvas.clientWidth || 380;
    const cssH = radarCanvas.clientHeight || 315;
    const scale = Math.min(devicePixelRatio || 1, 2);
    const W = Math.round(cssW * scale);
    const H = Math.round(cssH * scale);
    if (radarCanvas.width !== W || radarCanvas.height !== H) {
      radarCanvas.width = W;
      radarCanvas.height = H;
    } else {
      ctx.clearRect(0, 0, W, H);
    }

    const cx = W / 2;
    const cy = H / 2;
    const R = Math.min(W, H) * 0.34;
    const count = data.axes.length;

    const vertex = (idx, radius) => {
      const ang = -Math.PI / 2 + (idx * Math.PI * 2) / count;
      return [cx + Math.cos(ang) * radius, cy + Math.sin(ang) * radius, ang];
    };

    for (let ring = 1; ring <= 4; ring++) {
      const r = (R * ring) / 4;
      ctx.beginPath();
      for (let i = 0; i < count; i++) {
        const [vx, vy] = vertex(i, r);
        if (i === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
      }
      ctx.closePath();
      ctx.strokeStyle = ring === 4 ? "rgba(190, 181, 201, 0.22)" : "rgba(190, 181, 201, 0.09)";
      ctx.lineWidth = 1 * scale;
      ctx.stroke();
    }

    for (let i = 0; i < count; i++) {
      const [vx, vy] = vertex(i, R);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(vx, vy);
      ctx.strokeStyle = i === hoveredAxis || i === draggingAxis
        ? "rgba(239, 197, 139, 0.55)"
        : "rgba(190, 181, 201, 0.14)";
      ctx.lineWidth = (i === hoveredAxis || i === draggingAxis ? 1.5 : 1) * scale;
      ctx.stroke();
    }

    if (topTrack?.track?.moods) {
      ctx.save();
      ctx.beginPath();
      topTrack.track.moods.forEach((v, i) => {
        const [vx, vy] = vertex(i, Math.max(0.08, v) * R);
        if (i === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
      });
      ctx.closePath();
      ctx.fillStyle = "rgba(154, 197, 236, 0.08)";
      ctx.fill();
      ctx.setLineDash([4 * scale, 3.5 * scale]);
      ctx.strokeStyle = "rgba(154, 197, 236, 0.72)";
      ctx.lineWidth = 1.4 * scale;
      ctx.stroke();
      ctx.restore();
    }

    ctx.beginPath();
    query.forEach((v, i) => {
      const [vx, vy] = vertex(i, Math.max(0.06, v) * R);
      if (i === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    });
    ctx.closePath();
    const fillGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, R);
    fillGrad.addColorStop(0, "rgba(184, 93, 107, 0.34)");
    fillGrad.addColorStop(1, "rgba(239, 197, 139, 0.24)");
    ctx.fillStyle = fillGrad;
    ctx.fill();
    ctx.strokeStyle = "#efc58b";
    ctx.lineWidth = 2 * scale;
    ctx.stroke();

    ctx.font = `500 ${10 * scale}px 'JetBrains Mono', monospace`;
    for (let i = 0; i < count; i++) {
      const val = query[i] ?? 0;
      const [hx, hy] = vertex(i, Math.max(0.06, val) * R);
      const isActive = i === hoveredAxis || i === draggingAxis || weights[i] > 1.01;

      ctx.beginPath();
      ctx.arc(hx, hy, (isActive ? 5 : 3.8) * scale, 0, Math.PI * 2);
      ctx.fillStyle = isActive ? "#fff5e2" : "#efc58b";
      ctx.fill();
      ctx.strokeStyle = "#0e0e16";
      ctx.lineWidth = 1.4 * scale;
      ctx.stroke();

      const [lx, ly, ang] = vertex(i, R + 20 * scale);
      const cosA = Math.cos(ang);
      ctx.textAlign = Math.abs(cosA) < 0.2 ? "center" : cosA > 0 ? "left" : "right";
      ctx.textBaseline = "middle";
      ctx.fillStyle = isActive ? "#efc58b" : "#cfc7da";
      ctx.fillText(label(data.axes[i]).toUpperCase(), lx, ly);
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
    currentGlow = glowColor || currentGlow;
    byId("matched-film").textContent = seedLabel;
    area.style.setProperty("--glow", playing ? vinyl.color : currentGlow);
    renderMatches();
  }

  function syncModeUI() {
    if (modesEl) {
      modesEl.querySelectorAll("[data-mode]").forEach(btn => {
        btn.setAttribute("aria-pressed", String(btn.dataset.mode === mode));
      });
    }
    if (presetsEl) {
      presetsEl.hidden = false;
      presetsEl.querySelectorAll("button").forEach(b => {
        b.setAttribute("aria-pressed", String(mode === "free" && b.dataset.preset === activePreset.id));
      });
    }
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
    for (const tile of cards.querySelectorAll(".poster")) {
      tile.toggleAttribute("data-selected", Number(tile.dataset.index) === index);
    }
    applySliders(film.moods, film.color, "Seed · Film: " + film.title);
  }

  function selectPreset(preset) {
    activePreset = preset;
    mode = "free";
    syncModeUI();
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

  function renderRecordSelection(record, { loadAudio = false, scrollToDeck = false } = {}) {
    const changed = record.id !== vinyl.id;
    vinyl = record;
    turntableEl.style.setProperty("--record-color", vinyl.color);
    area.style.setProperty("--record-accent", vinyl.color);
    if (platterTitle) platterTitle.textContent = vinyl.title;
    if (platterMeta) platterMeta.textContent = `${vinyl.artist} · ${vinyl.album} (${vinyl.year}) · ${vinyl.edition}`;
    if (spotifyExternal) spotifyExternal.href = vinyl.spotifyUrl;
    if (spotifyFallbackLink) spotifyFallbackLink.href = vinyl.spotifyUrl;

    recordsEl.querySelectorAll("button").forEach(item => {
      item.setAttribute("aria-pressed", String(item.dataset.record === vinyl.id));
    });

    if (vinylLabelImg) {
      const applyLabel = () => {
        vinylLabelImg.src = vinyl.label;
        vinylLabelImg.alt = `${vinyl.artist} — ${vinyl.album} (${vinyl.edition}) vinyl center label`;
      };
      if (changed && !reducedMotion.matches) {
        turntableEl.classList.add("is-swapping");
        clearTimeout(swapTimer);
        applyLabel();
        swapTimer = setTimeout(() => turntableEl.classList.remove("is-swapping"), 240);
      } else {
        applyLabel();
      }
    }

    if (loadAudio) {
      playbackProgress = 0;
      spotifyDeck.loadTrack("spotify:track:" + vinyl.spotifyId);
    }
    updateDeckVisualState();

    if (scrollToDeck) {
      byId("soundcheck-station")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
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
    lastRanked = ranked;
    const list = byId("matches");
    list.replaceChildren();

    if (resetSkipsBtn) {
      resetSkipsBtn.hidden = excludedIds.size === 0;
      resetSkipsBtn.textContent = `Restore skipped (${excludedIds.size})`;
    }

    drawRadar(query, ranked[0]);

    if (!ranked.length) {
      const msg = excludedIds.size
        ? "All matching tracks were skipped — restore skips or adjust the emotional compass."
        : "Raise at least one mood axis above zero to match tracks.";
      list.append(make("li", msg, "match-empty"));
      byId("match-math").replaceChildren(make("p", "No active matches for the current mood filters."));
      return;
    }

    for (const [idx, match] of ranked.entries()) {
      const line = make("li", undefined, "match-row" + (idx === 0 ? " is-lead-match" : ""));

      const topRow = make("div", undefined, "match-top");
      const titleGroup = make("div", undefined, "match-title-group");
      titleGroup.append(
        make("span", "0" + (idx + 1), "match-rank"),
        make("strong", match.track.title + " — " + match.track.artist)
      );
      const pct = Math.round(match.score * 100);
      const pctBadge = make("span", pct + "% resonance", "match-score");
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
          if (rec) renderRecordSelection(rec, { loadAudio: true, scrollToDeck: true });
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

  function setAxisFromCanvas(axisIdx, rawRadiusRatio) {
    const snapped = Math.max(0.05, Math.min(1, Math.round(rawRadiusRatio * 20) / 20));
    const slider = sliders.find(s => Number(s.dataset.axis) === axisIdx);
    if (!slider) return;
    slider.value = String(snapped);
    const sIdx = sliders.indexOf(slider);
    if (sliderOutputs[sIdx]) sliderOutputs[sIdx].value = snapped.toFixed(2);
    const tuned = Math.abs(snapped - (baseMoods[axisIdx] ?? 0)) > 0.01;
    weights[axisIdx] = tuned ? 1.65 : 1;
    slider.closest("label")?.classList.toggle("is-tuned", tuned);
    if (moodResetBtn) {
      const anyTuned = sliders.some(s => Math.abs(Number(s.value) - (baseMoods[Number(s.dataset.axis)] ?? 0)) > 0.01);
      moodResetBtn.hidden = !anyTuned;
    }
    renderMatches();
  }

  if (radarCanvas) {
    const pointerToPolar = event => {
      const rect = radarCanvas.getBoundingClientRect();
      const cx = rect.width / 2;
      const cy = rect.height / 2;
      const dx = event.clientX - rect.left - cx;
      const dy = event.clientY - rect.top - cy;
      const R = Math.min(rect.width, rect.height) * 0.34;
      const angle = (Math.atan2(dy, dx) + Math.PI / 2 + Math.PI * 2) % (Math.PI * 2);
      const sector = Math.round((angle / (Math.PI * 2)) * data.axes.length) % data.axes.length;
      const dist = Math.hypot(dx, dy);
      return { axisIdx: sector, ratio: dist / R, dist, R };
    };

    radarCanvas.addEventListener("pointerdown", event => {
      const { axisIdx, ratio, dist, R } = pointerToPolar(event);
      if (dist > R + 45) return;
      draggingAxis = axisIdx;
      radarCanvas.setPointerCapture(event.pointerId);
      setAxisFromCanvas(axisIdx, ratio);
    });
    radarCanvas.addEventListener("pointermove", event => {
      const { axisIdx, ratio, dist, R } = pointerToPolar(event);
      if (draggingAxis !== -1) {
        setAxisFromCanvas(draggingAxis, ratio);
        return;
      }
      const nextHover = dist <= R + 40 ? axisIdx : -1;
      if (nextHover !== hoveredAxis) {
        hoveredAxis = nextHover;
        drawRadar(queryVector(), lastRanked[0]);
      }
    });
    const endDrag = () => {
      draggingAxis = -1;
      drawRadar(queryVector(), lastRanked[0]);
    };
    radarCanvas.addEventListener("pointerup", endDrag);
    radarCanvas.addEventListener("pointercancel", endDrag);
    radarCanvas.addEventListener("pointerleave", () => {
      if (hoveredAxis !== -1) {
        hoveredAxis = -1;
        drawRadar(queryVector(), lastRanked[0]);
      }
    });
  }

  // Build Midnight Reel
  for (const [index, film] of data.films.entries()) cards.append(filmTile(film, index));
  for (const [index, film] of data.films.entries()) cards.append(filmTile(film, index, true));
  cards.addEventListener("click", event => {
    const choice = event.target.closest("[data-index]");
    if (choice) selectFilm(Number(choice.dataset.index));
  });

  // Build Curated Soundcheck Album Sleeves
  for (const record of data.records) {
    const itemWrap = make("div", undefined, "record-item");
    itemWrap.setAttribute("role", "listitem");

    const button = make("button", undefined, "record-sleeve-btn");
    button.type = "button";
    button.dataset.record = record.id;
    button.setAttribute("aria-label", `${record.title} by ${record.artist} (${record.album})`);
    button.setAttribute("aria-pressed", "false");
    button.style.setProperty("--sleeve", record.color);

    const frame = make("span", undefined, "sleeve-frame");
    const coverImg = make("img");
    coverImg.src = record.cover;
    coverImg.alt = `${record.album} album cover`;
    coverImg.width = 400;
    coverImg.height = 400;
    coverImg.loading = "lazy";
    frame.append(coverImg);

    const caption = make("span", undefined, "sleeve-caption");
    caption.append(
      make("strong", record.title),
      make("small", `${record.artist} · ${record.album}`)
    );

    button.append(frame, caption);
    itemWrap.append(button);
    recordsEl.append(itemWrap);
  }

  recordsEl.addEventListener("click", event => {
    const button = event.target.closest("[data-record]");
    if (!button) return;
    const chosen = data.records.find(item => item.id === button.dataset.record);
    if (chosen) renderRecordSelection(chosen, { loadAudio: true });
  });

  if (vinylMatchBtn) {
    vinylMatchBtn.hidden = false;
    vinylMatchBtn.addEventListener("click", selectRecordMood);
  }

  // Lazy-initialize single Spotify embed & pause off-screen platter animation cleanly
  if (typeof IntersectionObserver === "function" && stationEl) {
    new IntersectionObserver(([entry]) => {
      turntableVisible = Boolean(entry?.isIntersecting);
      syncPlatterLoop();
      if (turntableVisible) {
        spotifyDeck.ensureInitialized("spotify:track:" + vinyl.spotifyId);
      }
    }, { rootMargin: "320px 0px", threshold: 0.01 }).observe(stationEl);
  } else {
    turntableVisible = true;
    spotifyDeck.ensureInitialized("spotify:track:" + vinyl.spotifyId);
  }
  document.addEventListener("visibilitychange", syncPlatterLoop);
  reducedMotion.addEventListener("change", syncPlatterLoop);

  // Presets & Seed Modes
  if (presetsEl) {
    for (const preset of MOOD_PRESETS) {
      const btn = make("button", preset.label, "mini-btn");
      btn.type = "button";
      btn.dataset.preset = preset.id;
      btn.setAttribute("aria-pressed", "false");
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

  // Slider interactions inside progressive disclosure drawer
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

  // Tonight's Double Feature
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
  for (const id of ["reel-controls", "reel", "match-modes", "mood-presets", "mood-controls", "refine-bar", "math-details", "double-feature"]) {
    const el = byId(id);
    if (el) el.hidden = false;
  }

  selectFilm(0);
  showPairing();
  renderRecordSelection(data.records[0], { loadAudio: false });
  animateReel(byId("reel"), cards, byId("reel-next"), byId("reel-prev"), byId("reel-pause"));
}
