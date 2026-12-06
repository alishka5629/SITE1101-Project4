(() => {
  "use strict";

  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const stack = matchMedia("(min-width: 1000px) and (min-height: 730px) and (prefers-reduced-motion: no-preference)");
  const masthead = document.querySelector(".site-top");
  const chapters = [...document.querySelectorAll(".cut-rail a")].map(link => ({
    link,
    section: document.getElementById(link.hash.slice(1)),
  }));
  const timeline = document.querySelector(".cut-timeline");
  const reel = document.querySelector(".cut-reel");
  const frames = [...reel.querySelectorAll(".cut-frame")];
  const frameControls = reel.querySelector(".reel-controls");
  const frameCount = reel.querySelector("[data-frame-count]");
  const progress = reel.querySelector("progress");
  const previous = reel.querySelector('[data-frame-step="-1"]');
  const next = reel.querySelector('[data-frame-step="1"]');
  let activeFrame = 0;
  let queuedUpdate;

  function frameTop() {
    return masthead.getBoundingClientRect().bottom + frameControls.offsetHeight;
  }

  function updatePage() {
    queuedUpdate = undefined;
    masthead.classList.toggle("is-floating", scrollY > 60);
    const headerEdge = masthead.getBoundingClientRect().bottom;
    const activeChapter = chapters.findLastIndex(({ section }) =>
      section.getBoundingClientRect().top <= headerEdge + innerHeight * .29);
    chapters.forEach(({ link }, index) => {
      if (index === activeChapter) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });

    const box = timeline.getBoundingClientRect();
    const fill = Math.max(0, Math.min(1, (innerHeight * .72 - box.top) / box.height));
    timeline.style.setProperty("--timeline-fill", reduced.matches ? 1 : fill);

    if (!stack.matches) return;
    const cut = frameTop() + 6;
    activeFrame = Math.max(0, frames.findLastIndex(frame =>
      frame.previousElementSibling.getBoundingClientRect().top <= cut));
    const number = activeFrame + 1;
    progress.value = number;
    frameCount.textContent = String(number).padStart(2, "0") + " / " + String(frames.length).padStart(2, "0");
    frameCount.setAttribute("aria-label", "Project frame " + number + " of " + frames.length);
    previous.disabled = number === 1;
    next.disabled = number === frames.length;
  }

  function requestUpdate() {
    if (!queuedUpdate) queuedUpdate = requestAnimationFrame(updatePage);
  }

  function alignFrame(frame, behavior) {
    const target = frame.previousElementSibling.getBoundingClientRect().top;
    window.scrollTo({ top: scrollY + target - frameTop() + 1, behavior });
  }

  function updateLayout() {
    reel.classList.toggle("stack-enabled", stack.matches);
    frameControls.hidden = !stack.matches;
    updatePage();
  }

  previous.addEventListener("click", () => alignFrame(frames[activeFrame - 1], "smooth"));
  next.addEventListener("click", () => alignFrame(frames[activeFrame + 1], "smooth"));
  reel.addEventListener("focusin", ({ target }) => {
    const frame = target.closest(".cut-frame");
    if (!restoringDossier && stack.matches && frame && target.matches(":focus-visible") && frame !== frames[activeFrame]) {
      alignFrame(frame, "instant");
      updatePage();
    }
  });
  window.addEventListener("scroll", requestUpdate, { passive: true });
  window.addEventListener("resize", requestUpdate);
  stack.addEventListener("change", updateLayout);
  reduced.addEventListener("change", requestUpdate);
  updateLayout();

  const skill = new URLSearchParams(location.search).get("skill");
  const skillDetails = [...document.querySelectorAll("[data-skill-topic]")]
    .find(element => element.dataset.skillTopic === skill);
  if (skillDetails) {
    skillDetails.open = true;
    // The original About page linked skill filters to the project grid.
    if (location.hash === "#projects" || !location.hash) {
      window.addEventListener("load", () => skillDetails.scrollIntoView(), { once: true });
    }
  }

  const dossierDetails = {
    hardware: {
      approach: "A breadboard circuit combines two input switches. The LED lights when either switch is on. The truth table records all four combinations.",
      stack: "Breadboard, OR logic circuit, switches, LED",
    },
    "hour-of-code": {
      approach: "Students programmed bugs to turn at random angles on a timer or when they hit a wall, then compared how much of the arena they painted with two- and five-second timers.",
      stack: "Microsoft MakeCode Arcade, Bug Arena",
    },
    robotics: {
      approach: "The program measures reflected light on black tape and the floor. It uses the midpoint as a target and adjusts the two wheel speeds to follow the line.",
      stack: "LEGO Mindstorms EV3, reflectance sensor, MakeCode",
    },
    "ev3-line-lab": {
      approach: "The browser simulator runs EV3 MakeCode programs across virtual tracks and supports automatic and manual sensor calibration.",
      stack: "JavaScript, Three.js, MakeCode",
    },
    "cinema-monitor-az": {
      approach: "A scheduled Worker checks Park Cinema and CineMastercard every five minutes. When it detects a presale, the bot sends a Telegram alert with film and trailer links.",
      stack: "JavaScript, Cloudflare Workers, Durable Objects, Workers KV, Wrangler, Telegram Bot API",
    },
  };

  const dossier = document.querySelector(".case-dossier");
  const closeButton = dossier.querySelector("[data-dossier-close]");
  const fullCase = dossier.querySelector("[data-dossier-link]");
  let dossierOpener;
  let openingScroll;
  let closing = false;
  let restoringDossier = false;

  function syncDossier() {
    const key = new URLSearchParams(location.search).get("case");
    const frame = frames.find(item => item.dataset.project === key);
    closing = false;
    if (!frame) {
      if (dossier.open) {
        restoringDossier = true;
        dossier.close();
      }
      return;
    }

    const title = frame.querySelector("h3");
    const photo = frame.querySelector("img").cloneNode(true);
    photo.loading = "eager";
    dossier.querySelector("#dossier-title").textContent = title.textContent;
    dossier.querySelector("[data-dossier-contribution]").textContent = title.nextElementSibling.textContent;
    dossier.querySelector("[data-dossier-approach]").textContent = dossierDetails[key].approach;
    dossier.querySelector("[data-dossier-stack]").textContent = dossierDetails[key].stack;
    const media = dossier.querySelector("[data-dossier-media]");
    media.replaceChildren(photo);
    if (key === "cinema-monitor-az") {
      const original = document.createElement("a");
      original.className = "text-link";
      original.href = photo.src;
      original.textContent = "Open full-size alert";
      media.append(original);
    }
    fullCase.href = frame.querySelector("[data-open-case]").href;
    dossier.scrollTop = 0;
    if (!dossier.open) {
      openingScroll = scrollY;
      dossier.showModal();
    }
    closeButton.focus({ preventScroll: true });
  }

  function closeDossier() {
    if (closing) return;
    if (history.state?.portfolioDossier) {
      closing = true;
      history.back();
    } else {
      const url = new URL(location.href);
      url.searchParams.delete("case");
      history.replaceState(history.state, "", url);
      syncDossier();
    }
  }

  if (typeof dossier.showModal === "function") {
    for (const frame of frames) {
      const link = frame.querySelector("[data-open-case]");
      link.addEventListener("click", event => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        dossierOpener = link;
        const url = new URL(location.href);
        url.searchParams.set("case", frame.dataset.project);
        history.pushState({ ...history.state, portfolioDossier: true }, "", url);
        syncDossier();
      });
    }
    closeButton.addEventListener("click", closeDossier);
    dossier.addEventListener("cancel", event => {
      event.preventDefault();
      closeDossier();
    });
    dossier.addEventListener("close", () => {
      if (dossierOpener) {
        dossierOpener.focus({ preventScroll: true });
        // Preserve the opening position even when native focus restoration scrolls a sticky card.
        window.scrollTo({ top: openingScroll, behavior: "instant" });
      }
      restoringDossier = false;
    });
    window.addEventListener("popstate", syncDossier);
    syncDossier();
  }

  const gate = document.querySelector("[data-bench-gate]");
  const operator = gate.querySelector("select");
  const inputs = [...gate.querySelectorAll("[data-bench-input]")];
  const lamp = gate.querySelector("output");
  const table = document.querySelector(".bench-table");
  const truthRows = [...table.tBodies[0].rows];
  const values = [false, false];
  const logic = {
    OR: (a, b) => a || b,
    AND: (a, b) => a && b,
    XOR: (a, b) => a !== b,
  };

  function renderGate() {
    const rule = logic[operator.value];
    const current = Number(values[0]) * 2 + Number(values[1]);
    const on = rule(...values);
    lamp.classList.toggle("on", on);
    lamp.textContent = on ? "Lamp on" : "Lamp off";
    table.caption.textContent = operator.value + " truth table";
    inputs.forEach((input, index) => {
      input.setAttribute("aria-pressed", String(values[index]));
      input.textContent = (index === 0 ? "A" : "B") + " · " + Number(values[index]);
    });
    truthRows.forEach((row, index) => {
      row.cells[2].textContent = Number(rule(index >= 2, index % 2 === 1));
      if (index === current) row.setAttribute("aria-current", "true");
      else row.removeAttribute("aria-current");
    });
  }

  const sound = document.querySelector("[data-bench-sound]");
  let audio;
  if ("AudioContext" in window) {
    sound.hidden = false;
    sound.addEventListener("click", () => {
      const enabled = sound.getAttribute("aria-pressed") === "false";
      sound.setAttribute("aria-pressed", String(enabled));
      sound.textContent = enabled ? "Sound on" : "Sound off";
    });
  }

  function playTap() {
    if (sound.getAttribute("aria-pressed") !== "true") return;
    audio ??= new AudioContext();
    if (audio.state === "suspended") audio.resume().catch(() => {});
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    const time = audio.currentTime;
    oscillator.frequency.value = 370;
    gain.gain.setValueAtTime(.05, time);
    gain.gain.exponentialRampToValueAtTime(.001, time + .06);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(time);
    oscillator.stop(time + .065);
  }

  gate.hidden = false;
  renderGate();
  operator.addEventListener("change", renderGate);
  inputs.forEach((input, index) => input.addEventListener("click", () => {
    values[index] = !values[index];
    renderGate();
    playTap();
  }));

  const track = document.querySelector("[data-bench-track]");
  const robot = document.querySelector("[data-bench-robot]");
  const run = document.querySelector("[data-bench-run]");
  const status = document.querySelector("[data-bench-status]");
  const speed = document.getElementById("bench-speed");
  const speedValue = document.querySelector("[data-speed-value]");
  const lapProgress = document.querySelector("[data-lap-progress]");
  const trackLength = track.getTotalLength();
  let runFrame;
  let lap = 0;
  let lastTick;

  function drawRobot() {
    const distance = lap * trackLength;
    const position = track.getPointAtLength(distance);
    const ahead = track.getPointAtLength((distance + 1) % trackLength);
    const direction = Math.atan2(ahead.y - position.y, ahead.x - position.x) * 180 / Math.PI;
    robot.setAttribute("transform", "translate(" + position.x + " " + position.y + ") rotate(" + direction + ")");
    lapProgress.textContent = "Lap " + Math.floor(lap * 100) + "%";
  }

  function stopRobot(message) {
    cancelAnimationFrame(runFrame);
    runFrame = undefined;
    lastTick = undefined;
    run.textContent = "Run preview";
    status.textContent = message;
  }

  function advanceRobot(now) {
    if (lastTick !== undefined) lap = Math.min(1, lap + (now - lastTick) * Number(speed.value) / 6000);
    lastTick = now;
    drawRobot();
    if (lap < 1) runFrame = requestAnimationFrame(advanceRobot);
    else stopRobot("Lap complete.");
  }

  function updateRobotControls() {
    if (runFrame) stopRobot("Preview stopped.");
    run.textContent = reduced.matches ? "Step preview" : "Run preview";
    speed.disabled = reduced.matches;
  }

  run.parentElement.hidden = false;
  lapProgress.hidden = false;
  drawRobot();
  updateRobotControls();
  speed.addEventListener("input", () => { speedValue.value = speed.value + "×"; });
  run.addEventListener("click", () => {
    if (reduced.matches) {
      lap = lap === 1 ? 0 : Math.min(1, lap + .25);
      drawRobot();
      status.textContent = lap === 1 ? "Lap complete." : lapProgress.textContent;
    } else if (runFrame) {
      stopRobot("Preview stopped.");
    } else {
      lap = 0;
      drawRobot();
      status.textContent = "Running one illustrated lap.";
      run.textContent = "Stop preview";
      runFrame = requestAnimationFrame(advanceRobot);
    }
  });
  reduced.addEventListener("change", updateRobotControls);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && runFrame) stopRobot("Preview stopped.");
  });

  const finePointer = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
  const marker = document.querySelector(".cut-view");
  finePointer.addEventListener("change", () => { marker.hidden = true; });
  for (const frame of frames) {
    const image = frame.querySelector("[data-view-media]");
    image.addEventListener("pointermove", event => {
      if (!finePointer.matches || event.pointerType !== "mouse") return;
      marker.hidden = false;
      marker.style.setProperty("--view-x", (event.clientX + 14) + "px");
      marker.style.setProperty("--view-y", (event.clientY + 14) + "px");
    });
    image.addEventListener("pointerleave", () => { marker.hidden = true; });
  }
  for (const link of document.querySelectorAll("[data-magnet]")) {
    link.addEventListener("pointermove", event => {
      if (!finePointer.matches || event.pointerType !== "mouse") return;
      link.style.setProperty("--magnet-x", (event.offsetX / link.offsetWidth - .5) * 8 + "px");
      link.style.setProperty("--magnet-y", (event.offsetY / link.offsetHeight - .5) * 6 + "px");
    });
    link.addEventListener("pointerleave", () => {
      link.style.removeProperty("--magnet-x");
      link.style.removeProperty("--magnet-y");
    });
  }
})();
