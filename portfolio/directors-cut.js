(() => {
  "use strict";

  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const masthead = document.querySelector(".site-top");
  const reel = document.querySelector(".cut-reel");
  const slidesWrap = reel?.querySelector(".reel-slides") || reel;
  const frames = reel ? [...reel.querySelectorAll(".cut-frame")] : [];
  const frameControls = reel?.querySelector(".reel-controls");
  const frameCount = reel?.querySelector("[data-frame-count]");
  const dotsWrap = reel?.querySelector("[data-reel-dots]");
  const progress = reel?.querySelector("progress");
  const previous = reel?.querySelector('[data-frame-step="-1"]');
  const next = reel?.querySelector('[data-frame-step="1"]');
  let activeFrame = 0;
  let hasSynced = false;
  let cachedHeaderBottom = 0;
  let cachedCtrlHeight = 52;
  let layoutMode = "reduced"; // "stack" | "carousel" | "reduced"
  let queuedUpdate;
  let layoutRaf;

  const dotButtons = frames.map((frame, idx) => {
    if (!dotsWrap) return null;
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "reel-dot";
    const title = frame.querySelector("h3")?.textContent?.trim() || `Project ${idx + 1}`;
    dot.setAttribute("aria-label", `Project ${idx + 1} of ${frames.length}: ${title}`);
    dot.setAttribute("aria-pressed", String(idx === 0));
    dot.addEventListener("click", () => alignFrame(frames[idx], "smooth"));
    dotsWrap.append(dot);
    return dot;
  });

  function headerBottom() {
    return cachedHeaderBottom || Math.max(0, masthead?.getBoundingClientRect().bottom ?? 0);
  }

  function frameTop() {
    return headerBottom() + cachedCtrlHeight;
  }

  function syncIndicator(index) {
    const nextIdx = Math.max(0, Math.min(frames.length - 1, index));
    if (hasSynced && nextIdx === activeFrame) return;
    hasSynced = true;
    activeFrame = nextIdx;
    const number = activeFrame + 1;
    if (progress) progress.value = number;
    if (frameCount) {
      frameCount.textContent = String(number).padStart(2, "0") + " / " + String(frames.length).padStart(2, "0");
      frameCount.setAttribute("aria-label", "Project frame " + number + " of " + frames.length);
    }
    if (previous) previous.disabled = number === 1;
    if (next) next.disabled = number === frames.length;
    frames.forEach((frame, idx) => frame.classList.toggle("is-active-frame", idx === activeFrame));
    dotButtons.forEach((dot, idx) => {
      if (!dot) return;
      dot.classList.toggle("is-active", idx === activeFrame);
      dot.setAttribute("aria-pressed", String(idx === activeFrame));
    });
  }

  function updatePage() {
    queuedUpdate = undefined;
    if (!reel || !frames.length) return;

    if (layoutMode === "carousel" && slidesWrap) {
      const center = slidesWrap.scrollLeft + slidesWrap.clientWidth / 2;
      let best = 0;
      let bestDist = Infinity;
      for (let i = 0; i < frames.length; i++) {
        const cardCenter = frames[i].offsetLeft + frames[i].offsetWidth / 2;
        const dist = Math.abs(cardCenter - center);
        if (dist < bestDist) {
          bestDist = dist;
          best = i;
        }
      }
      syncIndicator(best);
      return;
    }

    const cut = frameTop() + 14;
    const idx = Math.max(0, frames.findLastIndex(frame => {
      const anchor = frame.previousElementSibling || frame;
      return anchor.getBoundingClientRect().top <= cut;
    }));
    syncIndicator(idx);
  }

  function requestUpdate() {
    if (!queuedUpdate) queuedUpdate = requestAnimationFrame(updatePage);
  }

  function alignFrame(frame, behavior = "smooth") {
    if (!frame || !reel) return;
    const idx = frames.indexOf(frame);
    const effective = reducedMotion.matches ? "auto" : behavior;

    if (layoutMode === "carousel" && slidesWrap) {
      const targetLeft = Math.max(0, frame.offsetLeft - Math.max(0, (slidesWrap.clientWidth - frame.offsetWidth) / 2));
      slidesWrap.scrollTo({ left: targetLeft, behavior: effective });
      syncIndicator(idx);
      const r = reel.getBoundingClientRect();
      const hb = headerBottom();
      if (r.top < hb || frame.getBoundingClientRect().bottom > innerHeight) {
        window.scrollTo({ top: Math.max(0, scrollY + r.top - hb - 8), behavior: effective });
      }
      return;
    }

    const anchor = frame.previousElementSibling || frame;
    const target = anchor.getBoundingClientRect().top;
    window.scrollTo({ top: Math.max(0, scrollY + target - frameTop() + 1), behavior: effective });
    syncIndicator(idx);
  }

  function updateLayout() {
    layoutRaf = undefined;
    if (!reel || !frames.length) return;

    if (frameControls) frameControls.hidden = false;
    cachedHeaderBottom = Math.max(0, masthead?.getBoundingClientRect().bottom ?? 0);
    cachedCtrlHeight = frameControls?.getBoundingClientRect().height || 52;
    const hb = cachedHeaderBottom;
    const ctrlH = cachedCtrlHeight;
    const availableH = Math.max(200, Math.round(innerHeight - hb - ctrlH - 16));
    reel.style.setProperty("--reel-offset", `${Math.round(hb + ctrlH)}px`);
    reel.style.setProperty("--reel-available-h", `${availableH}px`);

    const wideViewport = innerWidth >= 860;
    let nextMode = "carousel";

    if (wideViewport && !reducedMotion.matches) {
      // Measure whether the full adaptive card fits cleanly below header + sticky controls
      reel.classList.add("stack-enabled");
      reel.classList.remove("carousel-enabled", "reduced-reel");
      const tallest = Math.max(...frames.map(f => f.getBoundingClientRect().height));
      if (availableH >= 280 && tallest <= availableH + 8) {
        nextMode = "stack";
      } else {
        nextMode = "carousel";
      }
    } else if (wideViewport && reducedMotion.matches) {
      nextMode = "reduced";
    } else {
      nextMode = "carousel";
    }

    const prevMode = layoutMode;
    layoutMode = nextMode;
    reel.classList.toggle("stack-enabled", nextMode === "stack");
    reel.classList.toggle("carousel-enabled", nextMode === "carousel");
    reel.classList.toggle("reduced-reel", nextMode === "reduced");

    if (nextMode === "carousel" && slidesWrap && prevMode !== "carousel") {
      const target = frames[activeFrame];
      if (target) {
        slidesWrap.scrollTo({
          left: Math.max(0, target.offsetLeft - Math.max(0, (slidesWrap.clientWidth - target.offsetWidth) / 2)),
          behavior: "auto"
        });
      }
    }
    updatePage();
  }

  function scheduleLayout() {
    if (!layoutRaf) layoutRaf = requestAnimationFrame(updateLayout);
  }

  if (reel && frames.length) {
    previous?.addEventListener("click", () => alignFrame(frames[activeFrame - 1], "smooth"));
    next?.addEventListener("click", () => alignFrame(frames[activeFrame + 1], "smooth"));
    reel.addEventListener("focusin", ({ target }) => {
      const frame = target.closest(".cut-frame");
      if (frame && target.matches(":focus-visible") && frame !== frames[activeFrame]) {
        alignFrame(frame, "auto");
      }
    });
    reel.addEventListener("keydown", event => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      if (!event.target.closest(".reel-controls, .reel-slides")) return;
      event.preventDefault();
      const delta = event.key === "ArrowRight" ? 1 : -1;
      const targetIdx = Math.max(0, Math.min(frames.length - 1, activeFrame + delta));
      alignFrame(frames[targetIdx], "smooth");
    });

    window.addEventListener("scroll", requestUpdate, { passive: true });
    if (slidesWrap && slidesWrap !== reel) {
      slidesWrap.addEventListener("scroll", requestUpdate, { passive: true });
    }
    window.addEventListener("resize", scheduleLayout, { passive: true });
    window.visualViewport?.addEventListener("resize", scheduleLayout, { passive: true });
    window.addEventListener("orientationchange", scheduleLayout, { passive: true });
    if (typeof ResizeObserver === "function" && masthead) {
      new ResizeObserver(scheduleLayout).observe(masthead);
    }
    reducedMotion.addEventListener("change", scheduleLayout);
    document.fonts?.ready?.then(scheduleLayout);
    updateLayout();
  }

  window.premiereReel = {
    focusFrame(key, { align = true } = {}) {
      const frame = frames.find(f => f.dataset.project === key);
      if (!frame) return;
      const idx = frames.indexOf(frame);
      syncIndicator(idx);
      if (align) alignFrame(frame, "auto");
    },
    getMode: () => layoutMode
  };

  // Choreographed section heading reveals (reduced-motion safe, never leaves scrolled-past headings hidden)
  const motionOk = matchMedia("(prefers-reduced-motion: no-preference)");
  const revealTargets = [...document.querySelectorAll(".cut-heading, .case-heading")];
  if (revealTargets.length && motionOk.matches && typeof IntersectionObserver === "function") {
    document.documentElement.classList.add("motion-ready");
    const pending = new Set(revealTargets);
    const revealPassed = () => {
      for (const el of pending) {
        if (el.getBoundingClientRect().top <= innerHeight * 0.96) {
          el.classList.add("is-revealed");
          pending.delete(el);
          observer.unobserve(el);
        }
      }
      if (!pending.size) window.removeEventListener("scroll", revealPassed);
    };
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting || entry.boundingClientRect.top <= innerHeight) {
          entry.target.classList.add("is-revealed");
          pending.delete(entry.target);
          observer.unobserve(entry.target);
        }
      }
      if (pending.size) revealPassed();
    }, { threshold: 0.05 });
    for (const el of revealTargets) observer.observe(el);
    revealPassed();
    if (pending.size) window.addEventListener("scroll", revealPassed, { passive: true });
  }

  const finePointer = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
  const marker = document.querySelector(".cut-view");
  const hideMarker = () => { if (marker) marker.hidden = true; };
  finePointer.addEventListener("change", hideMarker);
  window.addEventListener("scroll", hideMarker, { passive: true });
  for (const frame of frames) {
    const image = frame.querySelector("[data-view-media]");
    image.addEventListener("pointermove", event => {
      if (!marker || !finePointer.matches || event.pointerType !== "mouse") return;
      marker.hidden = false;
      const x = Math.min(event.clientX + 14, innerWidth - marker.offsetWidth - 8);
      const y = Math.min(event.clientY + 14, innerHeight - marker.offsetHeight - 8);
      marker.style.setProperty("--view-x", x + "px");
      marker.style.setProperty("--view-y", y + "px");
    });
    image.addEventListener("pointerleave", hideMarker);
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
