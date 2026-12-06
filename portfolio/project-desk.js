'use strict';

const desk = document.querySelector('.project-desk');
const deskScreen = desk.querySelector('.desk-screen');
const deskStrip = desk.querySelector('.desk-strip');
const deskPlayback = desk.querySelector('.desk-playback');
const deskThumbs = [...deskStrip.querySelectorAll('.desk-thumb')];
const deskPanels = deskThumbs.map(thumb => document.getElementById(thumb.dataset.panel));
const deskMotion = matchMedia('(prefers-reduced-motion: reduce)');
let activeProject = -1;
let pendingProject;
let exposure;

const caseKeys = deskThumbs.map(thumb => new URL(thumb.href).pathname.split('/').at(-1).replace('.html', ''));
const requested = new URLSearchParams(location.search);
const traversed = performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
const restored = traversed ? history.state?.showcase : null;
const initialKey = restored?.project ?? requested.get('project');
const previewLength = 5000;
let previewPlaying = !deskMotion.matches && !traversed && !caseKeys.includes(initialKey);
let previewVisible = false;
let previewHover = false;
let previewElapsed = 0;
let previewFrame = 0;
let previousPreviewTick;

function paintDeskProgress() {
  desk.style.setProperty('--desk-progress', Math.min(100, previewElapsed / previewLength * 100) + '%');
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
  deskPlayback.textContent = playing ? 'Pause' : 'Play';
  updateDeskPreviewTimer();
}

for (const image of deskScreen.querySelectorAll('img')) image.loading = 'eager';

const telegramPanel = document.querySelector('#desk-cinema-monitor-az');
const telegramLink = telegramPanel.querySelector('.desk-project-link');
const telegramChoices = [...telegramPanel.querySelectorAll('[data-desk-choice]')];
let telegramView = 'presale';

function selectDeskTelegram(view) {
  telegramView = view === 'menu' ? 'menu' : 'presale';
  for (const image of telegramPanel.querySelectorAll('[data-desk-media]')) {
    image.hidden = image.dataset.deskMedia !== telegramView;
  }
  for (const choice of telegramChoices) {
    choice.setAttribute('aria-pressed', String(choice.dataset.deskChoice === telegramView));
  }
  telegramLink.href = './cinema-monitor-az.html?from=showcase' + (telegramView === 'menu' ? '&view=menu' : '');
}

telegramChoices.forEach(choice => choice.addEventListener('click', () => {
  setDeskPreview(false);
  selectDeskTelegram(choice.dataset.deskChoice);
}));
createGate(desk.querySelector('.desk-gate'), () => setDeskPreview(false));

function clampDeskValue(value, min, max) {
  return Math.max(min, Math.min(value, max));
}

function deskShot(panel) {
  return panel.querySelector('.desk-media img:not([hidden])');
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
  const textAndControls = '.desk-copy, .desk-interactions';
  const outgoing = [...layer.querySelectorAll(textAndControls)].map(node => ({
    node, opacity: Number(node.style.opacity || 1),
  }));
  const incoming = [...panel.querySelectorAll(textAndControls)];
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

  activeProject = index;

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

function jumpToDeskProject(index) {
  setDeskPreview(false);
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

  panel.querySelector('.desk-project-link').addEventListener('click', event => {
    if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    history.replaceState({ ...history.state, showcase: { project: caseKeys[index], view: telegramView } }, '');
    setDeskPreview(false);
    pendingProject = undefined;
    clearDeskExposure();
  });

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
selectDeskTelegram(restored?.view ?? requested.get('view'));
displayDeskProject(Math.max(0, caseKeys.indexOf(initialKey)), false);
deskPlayback.hidden = false;
desk.querySelector('.desk-progress').hidden = false;
setDeskPreview(previewPlaying);

deskPlayback.addEventListener('click', () => setDeskPreview(!previewPlaying));
desk.addEventListener('focusin', event => {
  if (event.target.matches(':focus-visible')) setDeskPreview(false);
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

window.addEventListener('pageshow', event => {
  if (!event.persisted) return;
  setDeskPreview(false);
  clearDeskExposure();
  const saved = history.state?.showcase;
  if (!saved) return;
  selectDeskTelegram(saved.view);
  const index = caseKeys.indexOf(saved.project);
  if (index >= 0 && index !== activeProject) displayDeskProject(index, false);
});
