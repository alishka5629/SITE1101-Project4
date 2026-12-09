(() => {
  "use strict";

  const stack = matchMedia("(min-width: 1000px) and (min-height: 730px) and (prefers-reduced-motion: no-preference)");
  const masthead = document.querySelector(".site-top");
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
    if (!stack.matches) return;
    const cut = frameTop() + 10;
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
    if (!frame) return;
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
    if (stack.matches && frame && target.matches(":focus-visible") && frame !== frames[activeFrame]) {
      alignFrame(frame, "instant");
      updatePage();
    }
  });
  window.addEventListener("scroll", requestUpdate, { passive: true });
  window.addEventListener("resize", requestUpdate);
  stack.addEventListener("change", updateLayout);
  updateLayout();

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
