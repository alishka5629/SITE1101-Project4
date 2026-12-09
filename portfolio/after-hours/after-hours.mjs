import {rankTracks} from "./match.mjs";
import {animateReel} from "./reel.mjs";

const byId = id => document.getElementById(id);
const make = (tag,text) => {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  return element;
};
const label = word => word[0].toUpperCase() + word.slice(1);
const years = film => film.endYear ? film.year + "–" + film.endYear : String(film.year);

export function initAfterHours(data) {
  const area = byId("after-hours");
  const cards = byId("reel-track");
  const sliders = [...area.querySelectorAll("[data-axis]")];
  const records = byId("records");
  let active = 0;
  let vinyl = data.records[0];
  let playing = false;
  const playback = byId("vinyl-play");
  let pairingIndex = -1;

  function filmTile(film,index,copy = false) {
    const element = make(copy ? "div" : "button");
    element.className = "poster" + (copy ? " reel-copy" : "");
    element.style.setProperty("--card-accent",film.color);
    element.dataset.index = index;
    if (copy) element.setAttribute("aria-hidden","true");
    else {
      element.type = "button";
      element.setAttribute("aria-pressed","false");
    }
    if (film.poster) {
      const image = make("img");
      image.src = film.poster;
      image.alt = copy ? "" : film.posterAlt ?? "";
      if (film.posterWidth && film.posterHeight) {
        image.width = film.posterWidth;
        image.height = film.posterHeight;
      }
      image.loading = "lazy";
      image.addEventListener("error", () => image.remove(), { once: true });
      element.append(image);
    }
    element.append(make("strong",film.title),make("small",years(film)));
    return element;
  }

  function showFilm(film) {
    const attribution = film.creators
      ? film.type + " created by " + film.creators.join(" and ")
      : film.director;
    byId("film-info").textContent = film.title + " (" + years(film) + ") · " + attribution + ". " + film.note;
    const link = byId("film-link");
    const url = film.watchUrl ?? film.letterboxd;
    if (url) {
      link.href = url;
      link.textContent = film.watchUrl ? "View series" : "Open film on Letterboxd ↗";
      link.hidden = false;
    } else {
      link.removeAttribute("href");
      link.hidden = true;
    }
  }

  function selectFilm(index) {
    active = index;
    const film = data.films[index];
    showFilm(film);
    byId("matched-film").textContent = film.title;
    area.style.setProperty("--glow",playing ? vinyl.color : film.color);
    sliders.forEach(slider => { slider.value = film.moods[Number(slider.dataset.axis)]; });
    for (const button of cards.querySelectorAll("button")) button.setAttribute("aria-pressed",String(Number(button.dataset.index) === index));
    renderMatches();
  }

  function queryVector() {
    const query = [...data.films[active].moods];
    for (const slider of sliders) query[Number(slider.dataset.axis)] = Number(slider.value);
    return query;
  }

  function matchDetails(query,best) {
    const table = make("table");
    const caption = make("caption","Mood levels for the query and its highest-scoring match");
    const header = table.createTHead().insertRow();
    for (const text of ["Mood","Query","Track"]) {
      const heading = make("th",text);
      heading.scope = "col";
      header.append(heading);
    }
    const body = table.createTBody();
    for (const [index,axis] of data.axes.entries()) {
      const row = body.insertRow();
      row.insertCell().textContent = label(axis);
      row.insertCell().textContent = query[index].toFixed(2);
      row.insertCell().textContent = best.track.moods[index].toFixed(2);
    }
    table.prepend(caption);
    byId("match-math").replaceChildren(table,make("p","Cosine similarity divides the dot product by the product of the two vector lengths. The scores measure alignment between editorial mood tags."));
  }

  function renderMatches() {
    const query = queryVector();
    const ranked = rankTracks(query,data.tracks,data.axes);
    const list = byId("matches");
    list.replaceChildren();
    if (!ranked.length) {
      const empty = make("li","Adjust a mood slider above zero to match tracks.");
      list.append(empty);
      byId("match-math").replaceChildren(make("p","No mood levels are active for this query."));
      return;
    }
    for (const match of ranked) {
      const line = make("li");
      line.append(make("strong",match.track.title + " — " + match.track.artist));
      const reasons = match.reasons.map(label).join(" · ");
      line.append(make("small",Math.round(match.score * 100) + "% mood match" + (reasons ? " · " + reasons : "")));
      list.append(line);
    }
    matchDetails(query,ranked[0]);
  }

  for (const [index,film] of data.films.entries()) cards.append(filmTile(film,index));
  for (const [index,film] of data.films.entries()) cards.append(filmTile(film,index,true));
  cards.addEventListener("click", event => {
    const choice = event.target.closest("[data-index]");
    if (choice) selectFilm(Number(choice.dataset.index));
  });

  for (const record of data.records) {
    const button = make("button");
    const mark = make("span");
    mark.className = "sleeve";
    mark.setAttribute("aria-hidden","true");
    button.append(mark,make("strong",record.title),make("small",record.artist));
    button.type = "button";
    button.dataset.record = record.id;
    button.setAttribute("aria-label",record.title + " by " + record.artist);
    button.setAttribute("aria-pressed","false");
    button.style.setProperty("--sleeve",record.color);
    records.append(button);
  }
  records.addEventListener("click", event => {
    const button = event.target.closest("[data-record]");
    if (!button) return;
    vinyl = data.records.find(item => item.id === button.dataset.record);
    playing = true;
    renderVinyl();
  });
  function renderVinyl() {
    const turntable = byId("turntable");
    turntable.classList.toggle("spinning",playing);
    turntable.style.setProperty("--record-color",vinyl.color);
    area.style.setProperty("--glow",vinyl.color);
    records.querySelectorAll("button").forEach(item => item.setAttribute("aria-pressed",String(item.dataset.record === vinyl.id)));
    playback.textContent = playing ? "Pause record" : "Play record";
    playback.setAttribute("aria-pressed", String(playing));
    byId("record-status").textContent = vinyl.title + (playing ? " · playing silently" : " · paused");
  }
  playback.hidden = false;
  playback.addEventListener("click", () => {
    playing = !playing;
    renderVinyl();
  });

  const pairings = data.films.flatMap((film,index) =>
    rankTracks(film.moods,data.tracks,data.axes,3).map((match,rank) => ({film,index,rank,...match})));
  pairings.sort((a,b) => a.rank - b.rank || b.score - a.score || a.index - b.index);
  byId("double-feature").addEventListener("click", () => {
    if (!pairings.length) return;
    pairingIndex = (pairingIndex + 1) % pairings.length;
    const pair = pairings[pairingIndex];
    const shades = pair.reasons.length ? pair.reasons.map(label).join(" and ") : "similar mood";
    byId("pairing").textContent = pair.film.title + " × " + pair.track.title + " — " + pair.track.artist + ". Shared mood: " + shades + ".";
  });

  sliders.forEach(slider => slider.addEventListener("input", renderMatches));
  byId("coverage").textContent = data.tracks.length + " mood-tagged tracks from " + data.exportCounts.tracks + " in my playlist.";
  for (const id of ["reel-controls","reel","mood-controls","math-details","double-feature"]) byId(id).hidden = false;
  selectFilm(0);
  byId("turntable").style.setProperty("--record-color",vinyl.color);
  playback.setAttribute("aria-pressed","false");
  records.firstElementChild?.setAttribute("aria-pressed","true");
  animateReel(byId("reel"),cards,byId("reel-next"),byId("reel-prev"),byId("reel-pause"));
}
