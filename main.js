'use strict';

const scenes = [
  { id: 'marquee', length: 1430, painter: 'exterior', foreground: 'threshold', still: 'world' },
  { id: 'behind-the-screen', length: 1900, painter: 'interior', entry: 254, stop: 690, still: 'room-still' },
];

let routeLength = 0;
for (const scene of scenes) {
  scene.start = routeLength;
  routeLength += scene.length;
  scene.end = routeLength;
}

const openingScene = scenes[0];
const projectionScene = scenes[1];
const finalScene = scenes.at(-1);
const journey = document.querySelector('#journey');
const stage = document.querySelector('#stage');
const opening = document.querySelector('#marquee');
const interior = document.querySelector('#behind-the-screen');
const projection = document.querySelector('#projection');
const cue = document.querySelector('.scroll-cue');
const links = [...document.querySelectorAll('.scenes a')];
const motion = matchMedia('(prefers-reduced-motion: reduce)');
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

function paint(renderer, view, actor, facing, stride = 0, walking = false, screen = null) {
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
    art[scene.painter](view, scene, screen);
    context.restore();
  }

  art.detective(actor - camera, facing, stride, walking);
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
  lastScroll = scroll;
  view.camera = cameraFor(view, actor);

  const titleOpacity = 1 - clamp((actor - start - 54) / 275, 0, 1);
  const projectionOpacity = clamp((actor - projectionScene.start - 125) / 122, 0, 1);
  stage.style.setProperty('--route-progress', progress);
  stage.style.setProperty('--title-opacity', titleOpacity);
  stage.style.setProperty('--projection-opacity', projectionOpacity);
  opening.toggleAttribute('data-hidden', titleOpacity < .15);
  interior.toggleAttribute('data-revealed', projectionOpacity === 1);
  selectScene(scenes.findLast(scene => actor >= scene.start) ?? openingScene);

  paint(world, view, actor, direction, (actor - start) / 16, moving, projectionOpacity > 0 ? screen : null);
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
    scheduleFrame();
    return;
  }

  journey.style.removeProperty('height');
  for (const scene of scenes) {
    const renderer = renderers.get(scene.still);
    const still = sizeCanvas(renderer);
    const actor = scene === openingScene
      ? openingCamera(still) + still.width * .29
      : scene.start + scene.entry + 310;
    still.camera = cameraFor(still, actor);
    paint(renderer, still, actor, 1, 0, false, scene === projectionScene ? measureProjection() : null);
  }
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
  playing = !motion.matches;
  lastScroll = undefined;
  moving = false;
  clearTimeout(idleTimer);
  journey.classList.toggle('is-playing', playing);
  layout();
  if (selected) jumpTo(selected);
}

window.addEventListener('scroll', () => {
  if (!playing) {
    if (motion.matches) {
      const scene = scenes.findLast(({ id }) => document.getElementById(id).getBoundingClientRect().top <= innerHeight * .4);
      selectScene(scene ?? openingScene);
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
motion.addEventListener('change', () => setMode(true));
setMode(false);
