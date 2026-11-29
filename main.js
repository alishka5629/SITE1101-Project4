'use strict';

const scenes = [
  { id: 'marquee', length: 1430, painter: 'exterior', foreground: 'threshold', still: 'world' },
  { id: 'behind-the-screen', length: 1240, painter: 'interior', foreground: 'passage', entry: 254, still: 'room-still' },
  { id: 'archive', length: 1160, painter: 'archive', foreground: 'passage', entry: 315, reveal: 140, still: 'archive-still' },
  { id: 'workshop', length: 1220, painter: 'workshop', foreground: 'passage', entry: 260, reveal: 125, still: 'workshop-still' },
  { id: 'robotics-lab', length: 1790, painter: 'lab', entry: 385, reveal: 325, stop: 680, still: 'lab-still' },
];

let routeLength = 0;
for (const scene of scenes) {
  scene.start = routeLength;
  routeLength += scene.length;
  scene.end = routeLength;
}

const openingScene = scenes[0];
const projectionScene = scenes[1];
const archiveScene = scenes.find(scene => scene.id === 'archive');
const workshopScene = scenes.find(scene => scene.id === 'workshop');
const labScene = scenes.find(scene => scene.id === 'robotics-lab');
const finalScene = scenes.at(-1);
const journey = document.querySelector('#journey');
const stage = document.querySelector('#stage');
const opening = document.querySelector('#marquee');
const interior = document.querySelector('#behind-the-screen');
const projection = document.querySelector('#projection');
const cue = document.querySelector('.scroll-cue');
const links = [...document.querySelectorAll('.scenes a')];
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const stillMode = matchMedia('(prefers-reduced-motion: reduce), (max-height: 355px)');
const progressBar = document.querySelector('.route-line');
const stops = scenes.map(() => {
  const stop = document.createElement('span');
  stop.className = 'route-stop';
  progressBar.append(stop);
  return stop;
});
const projectPanels = new Map(scenes.filter(scene => scene.reveal !== undefined)
  .map(scene => [scene, document.getElementById(scene.id)]));
const workshopPanel = projectPanels.get(workshopScene);
const gate = createGate(projectPanels.get(archiveScene).querySelector('.gate'), () => {
  if (playing) scheduleFrame();
  else drawStill(archiveScene);
});
const robot = createRobotDemo(projectPanels.get(labScene), motion);
const renderers = new Map(scenes.map(({ still }) => {
  const canvas = document.getElementById(still);
  const context = canvas.getContext('2d', { alpha: false });
  return [still, { canvas, context, art: createArtwork(context) }];
}));
const world = renderers.get(openingScene.still);

let playing = false;
let view;
let screen;
let start;
let finish;
let distance;
let activeScene = openingScene;
let lastScroll;
let direction = 1;
let moving = false;
let frame = 0;
let idleTimer;

function clamp(value, low, high) {
  return Math.min(Math.max(value, low), high);
}

function sizeCanvas(renderer) {
  const { canvas, art } = renderer;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const density = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * density);
  canvas.height = Math.round(height * density);

  const mobile = width <= 700;
  const scale = Math.max(height / (mobile ? 1090 : 830), width / 1375);
  return { width: width / scale, height, density, scale, mobile, offsetY: height * .803 - art.ground * scale, camera: 0 };
}

function measureProjection() {
  const left = projection.offsetLeft;
  const top = projection.offsetTop;
  return { left, top, right: left + projection.offsetWidth, bottom: top + projection.offsetHeight };
}

function openingCamera({ width, mobile }) {
  return mobile ? Math.max(0, 1125 - width) * .91 : Math.max(0, 1360 - width) * .88;
}

function cameraFor(view, actor) {
  return clamp(actor - view.width * .29, openingCamera(view), Math.max(0, routeLength - view.width));
}

function paint(renderer, view, actor, facing, state, walking = false) {
  const { context, art } = renderer;
  const { camera, width, height, density, scale, offsetY } = view;
  context.setTransform(density * scale, 0, 0, density * scale, 0, offsetY * density);
  const top = -offsetY / scale;
  const worldHeight = height / scale;
  context.fillStyle = '#211827';
  context.fillRect(0, top, width, worldHeight);

  const visible = scenes.filter(scene => scene.end > camera && scene.start < camera + width);
  for (const scene of visible) {
    context.save();
    context.beginPath();
    context.rect(scene.start - camera, top, scene.length, worldHeight);
    context.clip();
    art[scene.painter](view, scene, state);
    context.restore();
  }

  art.detective(actor - camera, facing, walking ? (actor - start) / 16 : 0, walking);
  for (const scene of visible) {
    if (scene.foreground) art[scene.foreground](view, scene);
  }
  art.finish(view);
}

function selectScene(scene) {
  if (scene === activeScene) return;
  activeScene = scene;
  for (const link of links) {
    if (link.hash === `#${scene.id}`) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}

function renderWalk() {
  const scroll = clamp(window.scrollY, 0, distance);
  const progress = distance > 0 ? scroll / distance : 0;
  const actor = start + (finish - start) * progress;
  if (lastScroll !== undefined && lastScroll !== scroll) direction = Math.sign(scroll - lastScroll);
  if (scroll === 0 && !moving) direction = 1;
  lastScroll = scroll;
  view.camera = cameraFor(view, actor);

  const scene = scenes.findLast(scene => actor >= scene.start) ?? openingScene;
  const titleOpacity = 1 - clamp((actor - start - 54) / 275, 0, 1);
  const projectionOpacity = Math.min(
    clamp((actor - projectionScene.start - 125) / 122, 0, 1),
    clamp((projectionScene.end - actor) / 120, 0, 1),
  );
  const workshopLight = clamp((actor - workshopScene.start - 415) / 230, 0, 1);
  stage.style.setProperty('--route-progress', progress);
  stage.style.setProperty('--title-opacity', titleOpacity);
  stage.style.setProperty('--projection-opacity', projectionOpacity);
  const percent = String(Math.round(progress * 100));
  if (progressBar.getAttribute('aria-valuenow') !== percent) progressBar.setAttribute('aria-valuenow', percent);
  stops.forEach((stop, index) => stop.toggleAttribute('data-passed', actor >= scenes[index].start));
  opening.toggleAttribute('data-hidden', titleOpacity < .15);
  interior.toggleAttribute('data-revealed', projectionOpacity === 1);
  for (const [project, panel] of projectPanels) {
    panel.toggleAttribute('hidden', project !== scene || actor - project.start < project.reveal);
  }
  workshopPanel.dataset.phase = workshopLight < .5 ? 'explain' : 'practice';
  robot.setAtBench(!projectPanels.get(labScene).hidden);
  selectScene(scene);

  paint(world, view, actor, direction, {
    projection: projectionOpacity > 0 ? screen : null,
    gateOn: gate.on,
    workshopLight,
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
    screen = measureProjection();
    start = openingCamera(view) + view.width * .29;
    finish = finalScene.start + finalScene.stop;
    journey.style.height = `${stage.clientHeight + Math.round((finish - start) * 1.14)}px`;
    distance = document.scrollingElement.scrollHeight - document.scrollingElement.clientHeight;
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
  const renderer = renderers.get(scene.still);
  const still = sizeCanvas(renderer);
  if (still.width > scene.length) {
    still.scale *= still.width / scene.length;
    still.width = scene.length;
    still.offsetY = still.height * .803 - renderer.art.ground * still.scale;
  }
  const actor = scene === openingScene
    ? openingCamera(still) + still.width * .29
    : scene.start + scene.entry + (scene === labScene ? 65 : 165);
  still.camera = clamp(cameraFor(still, actor), scene.start, scene.end - still.width);
  paint(renderer, still, actor, 1, {
    projection: scene === projectionScene ? measureProjection() : null,
    gateOn: gate.on,
    workshopLight: .5,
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
  window.scrollTo(0, distance * progress);
}

function setMode(preserveScene) {
  const selected = preserveScene ? activeScene : sceneFromHash();
  playing = !stillMode.matches;
  lastScroll = undefined;
  if (!preserveScene) direction = 1;
  moving = false;
  clearTimeout(idleTimer);
  journey.classList.toggle('is-playing', playing);
  if (!playing) {
    for (const panel of projectPanels.values()) panel.hidden = false;
    delete workshopPanel.dataset.phase;
    robot.setAtBench(false);
  }
  layout();
  if (selected) jumpTo(selected);
}

window.addEventListener('scroll', () => {
  if (!playing) {
    const scene = scenes.findLast(({ id }) => document.getElementById(id).getBoundingClientRect().top <= innerHeight * .4);
    selectScene(scene ?? openingScene);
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
    if (!playing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    jumpTo(scenes.find(scene => link.hash === `#${scene.id}`));
  });
}

cue.addEventListener('click', event => {
  if (!playing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  window.scrollBy(0, Math.min(260, innerHeight * .34));
});

window.addEventListener('resize', layout, { passive: true });
window.addEventListener('hashchange', () => {
  const scene = sceneFromHash();
  if (scene && playing) jumpTo(scene);
});
stillMode.addEventListener('change', () => setMode(true));
setMode(false);
