'use strict';

const scenes = [
  { id: 'marquee', length: 1430, painter: 'exterior', architecture: 'threshold', still: 'world' },
  { id: 'behind-the-screen', length: 1260, entry: 254, still: 'room-still' },
  { id: 'computer-engineering', length: 1140, architecture: 'passage', entry: 340, still: 'engineering-still' },
  { id: 'archive', length: 1160, painter: 'archive', architecture: 'passage', entry: 315, still: 'archive-still' },
  { id: 'workshop', length: 1220, painter: 'workshop', architecture: 'passage', entry: 260, still: 'workshop-still' },
  { id: 'robotics-lab', length: 1260, painter: 'lab', architecture: 'passage', entry: 385, still: 'lab-still' },
  { id: 'on-stage', length: 1490, painter: 'theater', architecture: 'passage', entry: 285, stillAt: 760, still: 'theater-still' },
  { id: 'after-hours', length: 1500, painter: 'screening', architecture: 'passage', entry: 335, still: 'screening-still' },
  { id: 'end-credits', length: 1740, painter: 'credits', entry: 335, stop: 645, still: 'credits-still' },
];

let routeLength = 0;
for (const scene of scenes) {
  scene.start = routeLength;
  routeLength += scene.length;
  scene.end = routeLength;
}

const openingScene = scenes[0];
const projectionScene = scenes[1];
const engineeringScene = scenes[2];
const corridor = {
  painter: 'interior',
  start: projectionScene.start,
  end: engineeringScene.end,
  length: engineeringScene.end - projectionScene.start,
  engineeringOffset: engineeringScene.start - projectionScene.start,
};
const scenery = [openingScene, corridor, ...scenes.slice(3)];
const doorways = scenes.filter(scene => scene.architecture);
const archiveScene = scenes.find(scene => scene.id === 'archive');
const workshopScene = scenes.find(scene => scene.id === 'workshop');
const labScene = scenes.find(scene => scene.id === 'robotics-lab');
const theaterScene = scenes.find(scene => scene.id === 'on-stage');
const screeningScene = scenes.find(scene => scene.id === 'after-hours');
const finalScene = scenes.at(-1);
const journey = document.querySelector('#journey');
const stage = document.querySelector('#stage');
const opening = document.querySelector('#marquee');
const credits = document.querySelector('#end-credits');
const interior = document.querySelector('#behind-the-screen');
const projection = document.querySelector('#projection');
const cue = document.querySelector('.scroll-cue');
const chapterMenu = document.querySelector('.chapter-menu');
const menuToggle = chapterMenu.querySelector('summary');
const chapterCurrent = menuToggle.querySelector('.chapter-current');
const links = [...document.querySelectorAll('.scenes a')];
const screeningBeat = document.querySelector('.screening-beat');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const stillMode = matchMedia('(prefers-reduced-motion: reduce), (max-height: 400px)');
const progressBar = document.querySelector('.route-line');
const stops = scenes.map(() => {
  const stop = document.createElement('span');
  stop.className = 'route-stop';
  progressBar.append(stop);
  return stop;
});
const projectPanels = new Map(scenes.slice(2, -1)
  .map(scene => [scene, document.getElementById(scene.id)]));
const captions = createCaptionSequence(new Map([[projectionScene, interior], ...projectPanels]));
const workshopPanel = projectPanels.get(workshopScene);
const gate = createGate(projectPanels.get(archiveScene).querySelector('.gate'), () => {
  if (playing) scheduleFrame();
  else drawStill(archiveScene);
});
const robot = createRobotDemo(projectPanels.get(labScene), motion);
const clockEgg = createSceneEgg(document.querySelector('#foyer-clock'), motion, false, 'The clock ran backward.', () => {
  if (playing) scheduleFrame();
  else drawStill(projectionScene);
});
const reelEgg = createSceneEgg(document.querySelector('#archive-reel'), motion, true, 'The reel returned to the light.', () => {
  if (playing) scheduleFrame();
  else drawStill(archiveScene);
});
const renderers = new Map();
function getRenderer(still) {
  let renderer = renderers.get(still);
  if (!renderer) {
    const canvas = document.getElementById(still);
    const context = canvas.getContext('2d', { alpha: false });
    renderer = { canvas, context, art: createArtwork(context) };
    renderers.set(still, renderer);
  }
  return renderer;
}
const world = getRenderer(openingScene.still);

let playing = false;
let view;
let screen;
let start;
let finish;
let distance;
let activeScene = openingScene;
let lastScroll;
let direction = 1;
let pendingChapter;
let moving = false;
let frame = 0;
let resizeFrame = 0;
let stillScrollFrame = 0;
let idleTimer;
let lastOpeningHidden = null;
let lastCreditsActive = null;
let lastPassedIndex = -1;
let lastWorkshopPhase = '';
let lastPercent = '';
let lastTitleOpacity = -1;
let drivingScroll = false;
let virtualScroll = 0;
let expectedScrollY = -1;
let expectedScrollUntil = 0;
let walkControlActive = false;
let seenCredits = false;
try {
  seenCredits = localStorage.getItem('premiere-credits-seen') === 'true';
} catch { /* The portfolio shortcut also works when storage is unavailable. */ }
opening.toggleAttribute('data-returning', seenCredits);

function clamp(value, low, high) {
  return Math.min(Math.max(value, low), high);
}

function sizeCanvas(renderer) {
  const { canvas, art } = renderer;
  const width = canvas.clientWidth || 1;
  const height = canvas.clientHeight || 1;
  const density = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * density);
  canvas.height = Math.round(height * density);

  const mobile = width <= 700;
  const scale = Math.max(height / (mobile ? 1090 : 830), width / 1375);
  return { width: width / scale, height, density, scale, mobile, offsetY: height * .803 - art.ground * scale, camera: 0 };
}

function measureProjection({ canvas }, { density }) {
  // Match the beam to the displayed canvas even if a scrollbar changes its width.
  const cw = canvas.clientWidth || 1;
  const ch = canvas.clientHeight || 1;
  const scaleX = canvas.width / (cw * density);
  const scaleY = canvas.height / (ch * density);
  const left = projection.offsetLeft * scaleX;
  const top = projection.offsetTop * scaleY;
  return { left, top, right: left + projection.offsetWidth * scaleX, bottom: top + projection.offsetHeight * scaleY };
}

function openingCamera({ width, mobile }) {
  return mobile ? Math.max(0, 1125 - width) * .91 : Math.max(0, 1360 - width) * .88;
}

function cameraFor(view, actor) {
  const followed = actor - view.width * .29;
  let camera = followed;
  if (view.mobile) {
    const offset = actor - theaterScene.start;
    const focus = clamp((offset - 345) / 165, 0, 1) * clamp((1120 - offset) / 190, 0, 1);
    const center = theaterScene.start + stageCenter;
    const framed = clamp(followed, center - view.width * .64, center - view.width * .36);
    camera += (framed - camera) * focus;
  }
  return clamp(camera, openingCamera(view), Math.max(0, routeLength - view.width));
}

function paint(renderer, view, actor, facing, state, walking = false) {
  const { context, art } = renderer;
  const { camera, width, height, density, scale, offsetY } = view;
  context.setTransform(density * scale, 0, 0, density * scale, 0, offsetY * density);
  const top = -offsetY / scale;
  const worldHeight = height / scale;
  context.fillStyle = '#211827';
  context.fillRect(0, top, width, worldHeight);

  for (const room of scenery) {
    if (room.end <= camera || room.start >= camera + width) continue;
    context.save();
    context.beginPath();
    context.rect(room.start - camera, top, room.length, worldHeight);
    context.clip();
    art[room.painter](view, room, state);
    context.restore();
  }

  for (const doorway of doorways) {
    if (doorway.end >= camera - 24 && doorway.end <= camera + width + 24) {
      art[doorway.architecture](view, doorway);
    }
  }
  art.detective(actor - camera, facing, walking ? (actor - start) / 16 : 0, walking);
  art.finish(view);
}

function selectScene(scene) {
  if (scene === finalScene && !seenCredits) {
    seenCredits = true;
    opening.setAttribute('data-returning', '');
    try {
      localStorage.setItem('premiere-credits-seen', 'true');
    } catch { /* Access to the credits does not depend on storage. */ }
  }
  if (scene === activeScene) return;
  activeScene = scene;
  for (const link of links) {
    if (link.hash === `#${scene.id}`) {
      link.setAttribute('aria-current', 'location');
      chapterCurrent.textContent = link.textContent;
    } else link.removeAttribute('aria-current');
  }
}

function renderWalk(scrollOverride) {
  const scroll = clamp(scrollOverride ?? window.scrollY, 0, distance);
  const progress = distance > 0 ? scroll / distance : 0;
  const actor = start + (finish - start) * progress;
  const reverse = lastScroll !== undefined && scroll < lastScroll;
  if (lastScroll !== undefined && lastScroll !== scroll) direction = Math.sign(scroll - lastScroll);
  if (scroll === 0 && !moving) direction = 1;
  lastScroll = scroll;
  virtualScroll = scroll;
  view.camera = cameraFor(view, actor);

  const scene = scenes.findLast(scene => actor >= scene.start) ?? openingScene;
  const jumped = pendingChapter === scene;
  pendingChapter = undefined;
  const titleOpacity = 1 - clamp((actor - start - 54) / 275, 0, 1);
  const workshopLight = clamp((actor - workshopScene.start - 415) / 230, 0, 1);
  const theaterOffset = actor - theaterScene.start;
  const stageProgress = clamp((theaterOffset - 435) / 435, 0, 1);
  const curtainOpen = clamp((theaterOffset - 315) / 165, 0, 1);
  const screeningOffset = actor - screeningScene.start;
  const setLight = clamp((screeningOffset - 630) / 162, 0, 1);
  progressBar.style.setProperty('--route-progress', progress);
  if (Math.abs(titleOpacity - lastTitleOpacity) > 0.001) {
    lastTitleOpacity = titleOpacity;
    opening.style.setProperty('--title-opacity', titleOpacity);
  }
  const percent = String(Math.round(progress * 100));
  if (percent !== lastPercent) {
    lastPercent = percent;
    progressBar.setAttribute('aria-valuenow', percent);
  }
  const activeIdx = scenes.indexOf(scene);
  if (activeIdx !== lastPassedIndex) {
    lastPassedIndex = activeIdx;
    stops.forEach((stop, index) => stop.toggleAttribute('data-passed', actor >= scenes[index].start));
  }
  const openingHidden = titleOpacity < .15;
  if (openingHidden !== lastOpeningHidden) {
    lastOpeningHidden = openingHidden;
    opening.toggleAttribute('data-hidden', openingHidden);
    opening.inert = openingHidden;
  }
  const creditsActive = scene === finalScene;
  if (creditsActive !== lastCreditsActive) {
    lastCreditsActive = creditsActive;
    credits.toggleAttribute('data-active', creditsActive);
    credits.inert = !creditsActive;
  }
  captions.update(scene, jumped || direction > 0, reverse && !jumped);
  const nextWorkshopPhase = workshopLight < .5 ? 'explain' : 'practice';
  if (nextWorkshopPhase !== lastWorkshopPhase) {
    lastWorkshopPhase = nextWorkshopPhase;
    workshopPanel.dataset.phase = nextWorkshopPhase;
  }
  const beat = setLight < .5 ? 'Learning Shapes' : 'The Empty Set';
  if (screeningBeat.textContent !== beat) screeningBeat.textContent = beat;
  robot.setVisit(scene === labScene, actor >= labScene.start + 325);
  selectScene(scene);

  paint(world, view, actor, direction, {
    projection: scene === projectionScene ? screen : null,
    gateOn: gate.on,
    clockProgress: clockEgg.progress,
    reelProgress: reelEgg.progress,
    workshopLight,
    stageProgress,
    curtainOpen,
    setLight,
    screeningLight: 1 - clamp((screeningOffset - 600) / 520, 0, 1),
    shapeProgress: clamp((screeningOffset - 220) / 315, 0, 1),
  }, moving);
}

function scheduleFrame() {
  if (frame || !playing) return;
  frame = requestAnimationFrame(() => {
    frame = 0;
    if (playing) renderWalk();
  });
}

function layout() {
  if (playing) {
    view = sizeCanvas(world);
    start = openingCamera(view) + view.width * .29;
    finish = finalScene.start + finalScene.stop;
    journey.style.height = `${stage.clientHeight + Math.round((finish - start) * 1.14)}px`;
    distance = document.scrollingElement.scrollHeight - document.scrollingElement.clientHeight;
    virtualScroll = clamp(window.scrollY, 0, distance);
    screen = measureProjection(world, view);
    stops.forEach((stop, index) => {
      const fraction = clamp((scenes[index].start - start) / (finish - start), 0, 1);
      stop.style.setProperty('--stop', `${fraction * 100}%`);
    });
    scheduleFrame();
    return;
  }

  journey.style.removeProperty('height');
  for (const scene of scenes) drawStill(scene);
}

function drawStill(scene) {
  const renderer = getRenderer(scene.still);
  const still = sizeCanvas(renderer);
  if (still.width > scene.length) {
    still.scale *= still.width / scene.length;
    still.width = scene.length;
    still.offsetY = still.height * .803 - renderer.art.ground * still.scale;
  }
  const actor = scene === openingScene
    ? openingCamera(still) + still.width * .29
    : scene.start + (scene.stillAt ?? scene.entry + (scene === labScene ? 65 : 165));
  still.camera = clamp(cameraFor(still, actor), scene.start, scene.end - still.width);
  paint(renderer, still, actor, 1, {
    projection: scene === projectionScene ? measureProjection(renderer, still) : null,
    gateOn: gate.on,
    clockProgress: clockEgg.progress,
    reelProgress: reelEgg.progress,
    workshopLight: .5,
    stageProgress: 1,
    curtainOpen: 1,
    setLight: 1,
    screeningLight: 1,
    shapeProgress: 1,
    still: true,
  });
}

function sceneFromHash() {
  return scenes.find(scene => location.hash === `#${scene.id}`);
}

function jumpTo(scene) {
  if (!playing) {
    document.getElementById(scene.id).scrollIntoView();
    selectScene(scene);
    return;
  }

  const progress = scene === openingScene ? 0 : (scene.start + scene.entry - start) / (finish - start);
  pendingChapter = scene;
  virtualScroll = clamp(distance * progress, 0, distance);
  window.scrollTo(0, virtualScroll);
  scheduleFrame();
}

function setMode(preserveScene) {
  const selected = preserveScene ? activeScene : sceneFromHash();
  playing = !stillMode.matches;
  lastScroll = undefined;
  if (!preserveScene) direction = 1;
  moving = false;
  clearTimeout(idleTimer);
  journey.classList.toggle('is-playing', playing);
  captions.reset(playing);
  credits.inert = playing;
  lastTitleOpacity = -1;
  if (!playing) {
    opening.removeAttribute('data-hidden');
    opening.inert = false;
    credits.removeAttribute('data-active');
    delete workshopPanel.dataset.phase;
    screeningBeat.textContent = 'Learning Shapes · The Empty Set';
    robot.setVisit(false);
  }
  layout();
  if (selected) jumpTo(selected);
}

window.addEventListener('scroll', () => {
  if (playing && drivingScroll) return;
  if (playing && (walkControlActive || (expectedScrollY >= 0 && performance.now() <= expectedScrollUntil && Math.abs(window.scrollY - expectedScrollY) <= 2))) return;
  if (!playing) {
    if (!stillScrollFrame) {
      stillScrollFrame = requestAnimationFrame(() => {
        stillScrollFrame = 0;
        if (playing) return;
        const scene = scenes.findLast(({ id }) => document.getElementById(id).getBoundingClientRect().top <= innerHeight * .4);
        selectScene(scene ?? openingScene);
      });
    }
    return;
  }

  moving = true;
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    moving = false;
    scheduleFrame();
  }, 125);
  scheduleFrame();
}, { passive: true });

for (const link of links) {
  link.addEventListener('click', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    chapterMenu.open = false;
    menuToggle.focus({ preventScroll: true });
    jumpTo(scenes.find(scene => link.hash === `#${scene.id}`));
  });
}

chapterMenu.addEventListener('keydown', event => {
  if (event.key === 'Escape' && chapterMenu.open) {
    chapterMenu.open = false;
    menuToggle.focus({ preventScroll: true });
  }
});

document.addEventListener('pointerdown', event => {
  if (chapterMenu.open && !chapterMenu.contains(event.target)) chapterMenu.open = false;
});

cue.addEventListener('click', event => {
  if (!playing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  window.scrollBy(0, Math.min(260, innerHeight * .34));
});

credits.querySelector('.replay-route').addEventListener('click', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  history.replaceState(null, '', location.pathname + location.search);
  window.scrollTo(0, 0);
  location.reload();
});

function handleResize() {
  if (!resizeFrame) {
    resizeFrame = requestAnimationFrame(() => {
      resizeFrame = 0;
      layout();
    });
  }
}

window.addEventListener('resize', handleResize, { passive: true });
window.visualViewport?.addEventListener('resize', handleResize, { passive: true });
if (typeof MutationObserver === 'function') {
  const introObserver = new MutationObserver(() => {
    if (!document.documentElement.classList.contains('intro-active')) handleResize();
  });
  introObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
}
if (typeof ResizeObserver === 'function') {
  new ResizeObserver(() => {
    if (!playing || !view) return;
    screen = measureProjection(world, view);
    scheduleFrame();
  }).observe(projection);
}
window.addEventListener('hashchange', () => {
  const scene = location.hash ? sceneFromHash() : openingScene;
  if (scene) jumpTo(scene);
});
stillMode.addEventListener('change', () => setMode(true));

/* ----------------------------------------------------------------------------
 * Unified Frame-Rate-Independent Keyboard & Touch Walk Controls
 * --------------------------------------------------------------------------*/
{
  const MAX_SPEED = 620;
  const ACCEL = 2600;
  const DECEL = 3800;
  const heldLeft = new Set();
  const heldRight = new Set();
  const touchButtons = [...document.querySelectorAll('.touch-walk-btn')];
  let touchDir = 0;
  let walkVel = 0;
  let walkRaf = 0;
  let lastTick = 0;

  const isRightKey = event => event.code === 'ArrowRight' || event.code === 'KeyD' || event.key === 'd' || event.key === 'D' || event.key === 'ArrowRight';
  const isLeftKey = event => event.code === 'ArrowLeft' || event.code === 'KeyA' || event.key === 'a' || event.key === 'A' || event.key === 'ArrowLeft';

  function getTargetDir() {
    if (touchDir !== 0) return touchDir;
    const r = heldRight.size > 0;
    const l = heldLeft.size > 0;
    if (r && !l) return 1;
    if (l && !r) return -1;
    return 0;
  }

  function clearWalkInputs() {
    heldLeft.clear();
    heldRight.clear();
    touchDir = 0;
    for (const btn of touchButtons) btn.classList.remove('is-active');
  }

  function stopWalkLoop() {
    if (walkRaf) {
      cancelAnimationFrame(walkRaf);
      walkRaf = 0;
    }
    clearWalkInputs();
    walkVel = 0;
    lastTick = 0;
    walkControlActive = false;
    moving = false;
    if (playing) renderWalk(virtualScroll);
  }

  function canHandleGameWalk(target) {
    if (!playing) return false;
    if (window.premiereIntro?.getState?.().active) return false;
    if (chapterMenu.open && target?.closest?.('.chapter-menu')) return false;
    if (chapterMenu.open) return false;
    if (target?.closest?.('input, textarea, select, [contenteditable], dialog[open], summary, .chapter-menu nav a')) return false;
    return true;
  }

  function stepWalk(now) {
    walkRaf = 0;
    if (!playing || window.premiereIntro?.getState?.().active) {
      stopWalkLoop();
      return;
    }

    const dt = lastTick ? Math.min(0.06, Math.max(0.001, (now - lastTick) / 1000)) : 0.016;
    lastTick = now;
    const targetDir = getTargetDir();
    const targetVel = targetDir * MAX_SPEED;
    const prevVel = walkVel;

    if (targetDir !== 0) {
      const rate = Math.sign(targetVel) !== Math.sign(walkVel) && walkVel !== 0 ? DECEL : ACCEL;
      if (walkVel < targetVel) walkVel = Math.min(targetVel, walkVel + rate * dt);
      else if (walkVel > targetVel) walkVel = Math.max(targetVel, walkVel - rate * dt);
    } else {
      if (walkVel > 0) walkVel = Math.max(0, walkVel - DECEL * dt);
      else if (walkVel < 0) walkVel = Math.min(0, walkVel + DECEL * dt);
    }

    if ((virtualScroll <= 0 && walkVel < 0) || (virtualScroll >= distance && walkVel > 0)) {
      walkVel = 0;
    }

    const avgVel = (virtualScroll <= 0 && prevVel < 0) || (virtualScroll >= distance && prevVel > 0)
      ? walkVel
      : (prevVel + walkVel) * 0.5;
    const nextScroll = clamp(virtualScroll + avgVel * dt, 0, distance);

    if ((nextScroll <= 0 && walkVel < 0) || (nextScroll >= distance && walkVel > 0)) {
      walkVel = 0;
    }

    const moved = Math.abs(nextScroll - virtualScroll) > 0.005;
    if (walkVel !== 0) direction = Math.sign(walkVel);
    else if (targetDir !== 0) direction = targetDir;

    moving = moved || targetDir !== 0;
    virtualScroll = nextScroll;

    if (moved) {
      clearTimeout(idleTimer);
      if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
      expectedScrollY = Math.round(nextScroll);
      expectedScrollUntil = now + 180;
      drivingScroll = true;
      window.scrollTo(0, nextScroll);
      drivingScroll = false;
      renderWalk(virtualScroll);
    }

    if (targetDir !== 0 || Math.abs(walkVel) > 2) {
      walkControlActive = true;
      walkRaf = requestAnimationFrame(stepWalk);
    } else {
      walkVel = 0;
      lastTick = 0;
      walkControlActive = false;
      moving = false;
      renderWalk(virtualScroll);
    }
  }

  function ensureWalkLoop() {
    if (walkRaf) return;
    if (distance <= 0 && playing && !document.documentElement.classList.contains('intro-active')) {
      layout();
    }
    const actualY = clamp(window.scrollY, 0, distance);
    if (Math.abs(virtualScroll - actualY) > 1.5) virtualScroll = actualY;
    lastTick = 0;
    walkControlActive = true;
    walkRaf = requestAnimationFrame(stepWalk);
  }

  window.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const right = isRightKey(event);
    const left = isLeftKey(event);
    if (!right && !left) return;
    if (!playing) {
      if (window.premiereIntro?.getState?.().active || chapterMenu.open) return;
      if (event.target?.closest?.('input, textarea, select, [contenteditable], dialog[open]')) return;
      event.preventDefault();
      window.scrollBy({
        top: (right ? 1 : -1) * Math.round(window.innerHeight * 0.45),
        behavior: motion.matches ? 'auto' : 'smooth'
      });
      return;
    }
    if (!canHandleGameWalk(event.target)) return;
    event.preventDefault();
    const id = event.code || event.key;
    if (right) heldRight.add(id);
    if (left) heldLeft.add(id);
    ensureWalkLoop();
  });

  window.addEventListener('keyup', event => {
    const id = event.code || event.key;
    if (isRightKey(event)) heldRight.delete(id);
    if (isLeftKey(event)) heldLeft.delete(id);
    if (playing && (getTargetDir() !== 0 || Math.abs(walkVel) > 2)) {
      ensureWalkLoop();
    }
  });

  for (const btn of touchButtons) {
    const dir = Number(btn.dataset.walkDir) || 0;
    const release = () => {
      touchDir = 0;
      btn.classList.remove('is-active');
    };
    btn.addEventListener('pointerdown', event => {
      if (!canHandleGameWalk(event.target)) return;
      event.preventDefault();
      touchDir = dir;
      btn.classList.add('is-active');
      try { btn.setPointerCapture(event.pointerId); } catch { /* ignore */ }
      ensureWalkLoop();
    });
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('lostpointercapture', release);
  }

  window.addEventListener('blur', stopWalkLoop);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopWalkLoop(); });
  window.addEventListener('pagehide', stopWalkLoop);
}

history.scrollRestoration = 'manual';
setMode(false);
