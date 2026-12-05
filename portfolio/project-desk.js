'use strict';

const desk = document.querySelector('.project-desk');
const deskStage = desk.querySelector('.desk-stage');
const deskScreen = desk.querySelector('.desk-screen');
const deskStrip = desk.querySelector('.desk-strip');
const deskPlayback = desk.querySelector('.desk-playback');
const deskCue = document.querySelector('.desk-scroll-cue');
const deskHeader = document.querySelector('.site-top');
const deskThumbs = [...deskStrip.querySelectorAll('.desk-thumb')];
const deskPanels = deskThumbs.map(thumb => document.getElementById(thumb.dataset.panel));
const desktopDesk = matchMedia('(min-width: 1050px) and (min-height: 720px)');
const deskMotion = matchMedia('(prefers-reduced-motion: reduce)');
let activeProject = -1;
let scrollFrame = 0;
let scrollAnchor;
let pendingProject;
let exposure;
const deskCopySelector = '.desk-copy, .desk-simulator-caption';

const previewLength = 5000;
let previewPlaying = !deskMotion.matches;
let previewVisible = false;
let previewHover = false;
let previewElapsed = 0;
let previewFrame = 0;
let previousPreviewTick;

function paintDeskProgress() {
  deskStrip.style.setProperty('--desk-progress', Math.min(1, previewElapsed / previewLength));
}

function previewTick(now) {
  previewFrame = 0;
  if (previousPreviewTick !== undefined) previewElapsed += now - previousPreviewTick;
  previousPreviewTick = now;

  if (previewElapsed >= previewLength) {
    previewElapsed = 0;
    selectDeskProject((activeProject + 1) % deskThumbs.length, true);
  }
  paintDeskProgress();
  updateDeskPreviewTimer();
}

function updateDeskPreviewTimer() {
  const running = previewPlaying && previewVisible && !previewHover && !document.hidden;
  if (running && !previewFrame) previewFrame = requestAnimationFrame(previewTick);
  if (!running) {
    cancelAnimationFrame(previewFrame);
    previewFrame = 0;
    previousPreviewTick = undefined;
    if (pendingProject?.automatic) pendingProject = undefined;
  }
}

function setDeskPreview(playing) {
  previewPlaying = playing;
  if (!playing && pendingProject?.automatic) pendingProject = undefined;
  deskPlayback.textContent = playing ? 'Pause Preview' : 'Play Preview';
  updateDeskPreviewTimer();
}

for (const image of deskScreen.querySelectorAll('img')) image.loading = 'eager';

function stopDeskVideos(panel) {
  for (const host of panel.querySelectorAll('.desk-video')) {
    host.querySelector('iframe')?.remove();
    host.querySelector('button').hidden = false;
  }
}

for (const host of deskScreen.querySelectorAll('.desk-video')) {
  const poster = host.querySelector('.video-poster');
  poster.addEventListener('click', () => {
    const frame = document.createElement('iframe');
    frame.src = `https://www.youtube-nocookie.com/embed/${host.dataset.video}?autoplay=1&playsinline=1&rel=0`;
    frame.title = `${host.dataset.title} on YouTube`;
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    poster.hidden = true;
    host.append(frame);
    frame.focus({ preventScroll: true });
  });
}

for (const panel of deskPanels) {
  const choices = [...panel.querySelectorAll('[data-desk-choice]')];
  const media = panel.querySelectorAll('[data-desk-media]');
  const captions = panel.querySelectorAll('[data-desk-caption]');

  for (const choice of choices) {
    choice.addEventListener('click', event => {
      if (choice.getAttribute('aria-pressed') === 'true') return;
      const next = choice.dataset.deskChoice;
      stopDeskVideos(panel);
      choices.forEach(button => button.setAttribute('aria-pressed', String(button === choice)));
      media.forEach(item => { item.hidden = item.dataset.deskMedia !== next; });
      captions.forEach(item => { item.hidden = item.dataset.deskCaption !== next; });
      if (event.detail > 0 && !desk.hasAttribute('data-scroll')) revealDeskScreen();
    });
  }
}

createGate(desk.querySelector('.desk-gate'), () => {});

function clampDeskValue(value, min, max) {
  return Math.max(min, Math.min(value, max));
}

function deskShot(panel) {
  return panel.querySelector('.desk-media > img:not([hidden]), .desk-video:not([hidden]) .video-poster img, .desk-simulator img, .desk-phone-screen img:not([hidden])');
}

function stopDeskExposure() {
  cancelAnimationFrame(exposure.frame);
  for (const copy of exposure.incoming) copy.style.removeProperty('opacity');
}

function clearDeskExposure() {
  if (!exposure) return;
  stopDeskExposure();
  exposure.layer.remove();
  exposure = undefined;
}

function freezeDeskPanel(panel) {
  const layer = document.createElement('div');
  layer.className = 'desk-exposure';
  layer.setAttribute('aria-hidden', 'true');
  layer.inert = true;

  const still = panel.cloneNode(true);
  still.removeAttribute('id');
  for (const node of still.querySelectorAll('[id]')) node.removeAttribute('id');
  stopDeskVideos(still);
  layer.append(still);

  if (exposure) {
    // Keep the current blend as the starting point for the next dissolve.
    const residue = exposure.layer;
    stopDeskExposure();
    exposure = undefined;
    if (Number(residue.style.opacity) > .015) {
      layer.append(residue);
      const held = layer.querySelectorAll('.desk-exposure');
      if (held.length > 7) held[held.length - 1].remove();
    } else residue.remove();
  }

  return layer;
}

function paintDeskDissolve(transition, elapsed) {
  const progress = clampDeskValue(elapsed / 500, 0, 1);
  transition.layer.style.opacity = 1 - progress ** 2 * (3 - 2 * progress);

  const fadeOut = 1 - Math.min(1, elapsed / 225) ** 2;
  const fadeIn = 1 - (1 - clampDeskValue((elapsed - 230) / 245, 0, 1)) ** 2;
  for (const { node, opacity } of transition.outgoing) node.style.opacity = opacity * fadeOut;
  for (const node of transition.incoming) node.style.opacity = fadeIn;
}

function dissolveDeskPanel(panel, layer) {
  deskScreen.append(layer);
  const outgoing = [...layer.querySelectorAll(deskCopySelector)].map(node => ({
    node, opacity: Number(node.style.opacity || 1),
  }));
  const incoming = [...panel.querySelectorAll(deskCopySelector)];
  const transition = { layer, outgoing, incoming, frame: 0 };
  const started = performance.now();

  function advance(now) {
    const elapsed = Math.max(0, now - started);
    if (elapsed >= 500) {
      clearDeskExposure();
      return;
    }
    paintDeskDissolve(transition, elapsed);
    transition.frame = requestAnimationFrame(advance);
  }

  exposure = transition;
  paintDeskDissolve(transition, 0);
  transition.frame = requestAnimationFrame(advance);
}

function displayDeskProject(index, automatic) {
  const previous = deskPanels[activeProject];
  const moveFocus = !automatic && previous?.contains(document.activeElement);
  const layer = previous && !deskMotion.matches ? freezeDeskPanel(previous) : undefined;
  if (previous) stopDeskVideos(previous);

  activeProject = index;
  if (automatic) scrollAnchor = { y: window.scrollY, slot: index + .5 };

  for (const [position, thumb] of deskThumbs.entries()) {
    const active = position === index;
    const panel = deskPanels[position];
    thumb.setAttribute('aria-selected', String(active));
    thumb.tabIndex = active ? 0 : -1;
    panel.hidden = !active;
    panel.inert = !active;
  }

  if (layer) dissolveDeskPanel(deskPanels[index], layer);
  previewElapsed = 0;
  paintDeskProgress();
  const thumb = deskThumbs[index];
  if (moveFocus) thumb.focus({ preventScroll: true });
}

function selectDeskProject(index, automatic = false) {
  if (activeProject === index) {
    if (!pendingProject?.automatic) pendingProject = undefined;
    return;
  }
  if (pendingProject?.index === index && pendingProject.automatic === automatic) return;

  const request = { index, automatic };
  pendingProject = request;
  const shot = deskShot(deskPanels[index]);
  function commit() {
    if (pendingProject !== request) return;
    pendingProject = undefined;
    displayDeskProject(index, automatic);
  }
  if (!(shot instanceof HTMLImageElement) || (shot.complete && shot.naturalWidth)) commit();
  else shot.decode().then(commit, commit);
}

function deskPinTop() {
  return deskHeader.offsetHeight + .75 * parseFloat(getComputedStyle(document.documentElement).fontSize);
}

function deskScrollRange() {
  const start = window.scrollY + desk.getBoundingClientRect().top - deskPinTop();
  const travel = desk.offsetHeight - deskStage.offsetHeight;
  const accessible = document.scrollingElement.scrollHeight - window.innerHeight - start;
  return { start, length: Math.max(1, Math.min(travel, accessible)) };
}

function syncDeskScroll() {
  scrollFrame = 0;
  if (!desk.hasAttribute('data-scroll')) return;
  const { start, length } = deskScrollRange();
  const origin = scrollAnchor ?? { y: start, slot: 0 };
  const position = Math.floor(origin.slot + (window.scrollY - origin.y) / length * deskThumbs.length);
  selectDeskProject(clampDeskValue(position, 0, deskThumbs.length - 1));
}

function scheduleDeskScroll() {
  if (!scrollFrame && desk.hasAttribute('data-scroll')) scrollFrame = requestAnimationFrame(syncDeskScroll);
}

function refreshDeskLayout() {
  const fits = desktopDesk.matches && deskPinTop() + deskStage.offsetHeight + 10 <= window.innerHeight;
  desk.toggleAttribute('data-scroll', fits);
  deskCue.hidden = !fits;
  scheduleDeskScroll();
}

function revealDeskScreen() {
  if (deskScreen.getBoundingClientRect().top < deskHeader.offsetHeight) {
    deskScreen.scrollIntoView({ block: 'start' });
  }
}

function jumpToDeskProject(index) {
  setDeskPreview(false);
  scrollAnchor = { y: window.scrollY, slot: index + .5 };
  selectDeskProject(index);
}

deskStrip.setAttribute('role', 'tablist');
for (const [index, thumb] of deskThumbs.entries()) {
  const panel = deskPanels[index];
  thumb.setAttribute('role', 'tab');
  thumb.setAttribute('aria-controls', panel.id);
  panel.setAttribute('role', 'tabpanel');
  panel.setAttribute('aria-labelledby', thumb.id);
  panel.tabIndex = 0;

  thumb.addEventListener('click', event => {
    if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    jumpToDeskProject(index);
  });

  thumb.addEventListener('keydown', event => {
    let next;
    switch (event.key) {
      case 'ArrowLeft': next = (index - 1 + deskThumbs.length) % deskThumbs.length; break;
      case 'ArrowRight': next = (index + 1) % deskThumbs.length; break;
      case 'Home': next = 0; break;
      case 'End': next = deskThumbs.length - 1; break;
      case ' ': next = index; break;
      default: return;
    }
    event.preventDefault();
    jumpToDeskProject(next);
    deskThumbs[next].focus({ preventScroll: true });
  });
}

deskScreen.hidden = false;
selectDeskProject(0);
refreshDeskLayout();
deskPlayback.hidden = false;
setDeskPreview(previewPlaying);

deskPlayback.addEventListener('click', () => setDeskPreview(!previewPlaying));
desk.addEventListener('focusin', event => {
  if (event.target !== deskPlayback) setDeskPreview(false);
});
desk.addEventListener('pointerdown', event => {
  const control = event.target.closest('button, a');
  if (control && control !== deskPlayback) setDeskPreview(false);
});
deskScreen.addEventListener('pointerenter', event => {
  if (event.pointerType !== 'mouse') return;
  previewHover = true;
  updateDeskPreviewTimer();
});
deskScreen.addEventListener('pointerleave', event => {
  if (event.pointerType !== 'mouse') return;
  previewHover = false;
  updateDeskPreviewTimer();
});

window.addEventListener('wheel', () => setDeskPreview(false), { passive: true });
window.addEventListener('scroll', () => {
  setDeskPreview(false);
  scheduleDeskScroll();
}, { passive: true });
document.addEventListener('visibilitychange', updateDeskPreviewTimer);
deskMotion.addEventListener('change', () => {
  if (!deskMotion.matches) return;
  setDeskPreview(false);
  clearDeskExposure();
});
const deskVisibility = new IntersectionObserver(([entry]) => {
  previewVisible = entry.isIntersecting && entry.intersectionRatio >= .2;
  updateDeskPreviewTimer();
}, { threshold: .2 });
deskVisibility.observe(deskScreen);

window.addEventListener('resize', refreshDeskLayout, { passive: true });
window.addEventListener('pageshow', refreshDeskLayout);
const deskSize = new ResizeObserver(refreshDeskLayout);
deskSize.observe(deskStage);
deskSize.observe(deskHeader);
