export function animateReel(reel, track, next, previous, pause) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const desktop = matchMedia("(hover: hover) and (pointer: fine)");
  let hovered = false, focused = false, paused = !desktop.matches, visible = false;
  let cycle = 0, animation = 0, last = 0;
  let remainder = 0;

  function measure() {
    const copy = track.querySelector(".reel-copy");
    cycle = copy ? copy.offsetLeft - track.firstElementChild.offsetLeft : 0;
  }

  function canPlay() {
    return visible && !reduced.matches && !paused && !hovered &&
      !focused && !reel.contains(document.activeElement) && !document.hidden;
  }

  function animate(now) {
    animation = 0;
    if (!canPlay()) return;
    const elapsed = Math.min(65,now - last);
    last = now;
    if (cycle > 0) {
      remainder += elapsed * .026;
      const nextPixel = Math.floor(remainder);
      if (nextPixel) {
        remainder -= nextPixel;
        reel.scrollLeft = (reel.scrollLeft + nextPixel) % cycle;
      }
    }
    animation = requestAnimationFrame(animate);
  }

  function update() {
    const manual = reduced.matches;
    pause.hidden = manual;
    pause.textContent = paused ? "Play reel" : "Pause reel";
    pause.setAttribute("aria-pressed", String(paused));
    const on = canPlay();
    if (on && !animation) {
      last = performance.now();
      animation = requestAnimationFrame(animate);
    } else if (!on && animation) {
      cancelAnimationFrame(animation);
      animation = 0;
    }
  }

  function jump(direction) {
    paused = true;
    update();
    const card = track.firstElementChild;
    if (!card) return;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    const step = card.getBoundingClientRect().width + gap;
    if (!reduced.matches && cycle) {
      if (reel.scrollLeft >= cycle) reel.scrollLeft -= cycle;
      if (direction < 0 && reel.scrollLeft < step - 1) reel.scrollLeft += cycle;
    }
    const end = reel.scrollWidth - reel.clientWidth;
    const target = reel.scrollLeft + step * direction;
    reel.scrollTo({left:reduced.matches && target < 0 ? end :
      reduced.matches && reel.scrollLeft >= end - 1 && direction > 0 ? 0 : target,
      behavior:reduced.matches ? "instant" : "smooth"});
  }

  next.addEventListener("click",() => jump(1));
  previous.addEventListener("click",() => jump(-1));
  reel.addEventListener("keydown", event => {
    if (event.target !== reel || !["ArrowLeft","ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    jump(event.key === "ArrowRight" ? 1 : -1);
  });
  pause.addEventListener("click", () => {
    paused = !paused;
    update();
  });
  reel.addEventListener("pointerenter", event => { if (event.pointerType === "mouse") { hovered = true; update(); } });
  reel.addEventListener("pointerleave", () => { hovered = false; update(); });
  reel.addEventListener("focusin", () => {
    focused = true;
    update();
  });
  reel.addEventListener("focusout", event => {
    focused = reel.contains(event.relatedTarget);
    queueMicrotask(update);
  });
  reel.addEventListener("pointerdown", event => {
    if (event.pointerType !== "mouse") {
      paused = true;
      update();
    }
  });
  document.addEventListener("visibilitychange",update);
  reduced.addEventListener("change",update);
  desktop.addEventListener("change",update);
  if (typeof ResizeObserver === "function") new ResizeObserver(measure).observe(track);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  }).observe(reel);
  measure();
  update();
}
