'use strict';

const desk = document.querySelector('.project-desk');
const deskStage = desk.querySelector('.desk-stage');
const deskScreen = desk.querySelector('.desk-screen');
const deskStrip = desk.querySelector('.desk-strip');
const deskCue = document.querySelector('.desk-scroll-cue');
const deskHeader = document.querySelector('.site-top');
const deskThumbs = [...deskStrip.querySelectorAll('.desk-thumb')];
const deskPanels = deskThumbs.map(thumb => document.getElementById(thumb.dataset.panel));
const desktopDesk = matchMedia('(min-width: 1050px) and (min-height: 720px)');
const deskMotion = matchMedia('(prefers-reduced-motion: reduce)');
let activeProject = -1;
let scrollFrame = 0;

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

function sampleWarmUpRun() {
  const centerX = 320;
  const centerY = 180;
  const radiusX = 212;
  const radiusY = 102;
  const halfTape = 7;
  const stepsPerSecond = 120;
  let x = centerX;
  let y = centerY + radiusY + halfTape;
  let heading = 0;
  const frames = [];

  // Approximate the simulator's normalized reflectance and basic proportional edge follower.
  for (let step = 0; step <= 5.5 * stepsPerSecond; step++) {
    const sensorX = x + 20 * Math.cos(heading) - centerX;
    const sensorY = y + 20 * Math.sin(heading) - centerY;
    const oval = Math.hypot(sensorX / radiusX, sensorY / radiusY);
    const gradient = Math.hypot(sensorX / radiusX ** 2, sensorY / radiusY ** 2) / oval;
    const distance = Math.abs(oval - 1) / gradient;
    const light = clampDeskValue(50 + ((distance - halfTape) / 6) * 50, 0, 100);
    const error = light - 50;
    const turn = clampDeskValue(.65 * error, -34, 34);
    const speed = 18 * clampDeskValue(1 - Math.abs(error) / 45, 0, 1);
    const left = speed - turn;
    const right = speed + turn;

    frames.push({ x, y, heading, light, left, right });
    const distanceScale = 8 / stepsPerSecond;
    x += Math.cos(heading) * speed * distanceScale;
    y += Math.sin(heading) * speed * distanceScale;
    heading += (left - right) * distanceScale / 36;
  }
  return frames;
}

function createDeskRun(panel) {
  const button = panel.querySelector('[data-run-demo]');
  const message = panel.querySelector('[data-demo-status]');
  const robot = panel.querySelector('.demo-robot');
  const trace = panel.querySelector('.demo-trace');
  const light = panel.querySelector('[data-demo-value="light"]');
  const leftWheel = panel.querySelector('[data-demo-value="left"]');
  const rightWheel = panel.querySelector('[data-demo-value="right"]');
  const poses = sampleWarmUpRun();
  let frame = 0;

  function draw(index, moving) {
    const pose = poses[index];
    const points = poses.slice(0, index + 1).filter((_, step) => step % 5 === 0 || step === index);
    trace.setAttribute('d', points.map((point, step) => `${step ? 'L' : 'M'}${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(' '));
    robot.setAttribute('transform', `translate(${pose.x.toFixed(2)} ${pose.y.toFixed(2)}) rotate(${(pose.heading * 180 / Math.PI).toFixed(2)})`);
    light.textContent = `${Math.round(pose.light)} / 100`;
    leftWheel.textContent = `${moving ? Math.round(pose.left) : 0}%`;
    rightWheel.textContent = `${moving ? Math.round(pose.right) : 0}%`;
  }

  function stop() {
    if (!frame) return;
    cancelAnimationFrame(frame);
    frame = 0;
    leftWheel.textContent = rightWheel.textContent = '0%';
    message.textContent = 'Demo stopped';
  }

  function finish() {
    frame = 0;
    draw(poses.length - 1, false);
    message.textContent = 'Demo complete';
  }

  button.addEventListener('click', () => {
    cancelAnimationFrame(frame);
    message.textContent = 'Following the tape';
    if (deskMotion.matches) {
      finish();
      return;
    }
    draw(0, true);
    const started = performance.now();
    function advance(now) {
      const index = Math.max(0, Math.floor((now - started) * .12));
      if (index >= poses.length - 1 || deskMotion.matches) {
        finish();
        return;
      }
      draw(index, true);
      frame = requestAnimationFrame(advance);
    }
    frame = requestAnimationFrame(advance);
  });
  draw(0, false);
  return stop;
}

const labPanel = desk.querySelector('#desk-ev3-line-lab');
const stopDeskRun = createDeskRun(labPanel);

function revealDeskThumb(thumb) {
  const rail = deskStrip.getBoundingClientRect();
  const card = thumb.getBoundingClientRect();
  if (card.left < rail.left + 4) deskStrip.scrollLeft += card.left - rail.left - 6;
  else if (card.right > rail.right - 4) deskStrip.scrollLeft += card.right - rail.right + 6;
}

function selectDeskProject(index) {
  if (activeProject === index) return;
  const previous = deskPanels[activeProject];
  const moveFocus = previous?.contains(document.activeElement);
  if (previous) stopDeskVideos(previous);
  if (previous === labPanel) stopDeskRun();

  activeProject = index;
  for (const [position, thumb] of deskThumbs.entries()) {
    const active = position === index;
    const panel = deskPanels[position];
    thumb.setAttribute('aria-selected', String(active));
    thumb.tabIndex = active ? 0 : -1;
    panel.hidden = !active;
    panel.classList.toggle('is-cut', active);
  }

  const thumb = deskThumbs[index];
  if (moveFocus) thumb.focus({ preventScroll: true });
  revealDeskThumb(thumb);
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
  const position = Math.floor((window.scrollY - start) / length * deskThumbs.length);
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

function jumpToDeskProject(index, fromPointer) {
  selectDeskProject(index);
  if (desk.hasAttribute('data-scroll')) {
    const { start, length } = deskScrollRange();
    window.scrollTo(0, start + length * (index + .5) / deskThumbs.length);
  } else if (fromPointer) revealDeskScreen();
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
    jumpToDeskProject(index, event.detail > 0);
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
    jumpToDeskProject(next, false);
    deskThumbs[next].focus({ preventScroll: true });
  });
}

deskScreen.hidden = false;
selectDeskProject(0);
refreshDeskLayout();
window.addEventListener('scroll', scheduleDeskScroll, { passive: true });
window.addEventListener('resize', refreshDeskLayout, { passive: true });
window.addEventListener('pageshow', refreshDeskLayout);
const deskSize = new ResizeObserver(refreshDeskLayout);
deskSize.observe(deskStage);
deskSize.observe(deskHeader);
