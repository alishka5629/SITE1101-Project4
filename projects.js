'use strict';

function reelPose(progress) {
  if (progress < .22) return { opacity: 1 - progress / .22, drop: 0 };
  if (progress < .45) return { opacity: 0, drop: -1 };
  const fall = Math.min(1, (progress - .45) / .45);
  return { opacity: 1, drop: fall * fall - 1 };
}

function createSceneEgg(button, motion, isReel, message, redraw) {
  const notice = button.nextElementSibling;
  let progress = 0;
  let frame = 0;
  let lightTimer;

  button.addEventListener('click', () => {
    cancelAnimationFrame(frame);
    clearTimeout(lightTimer);
    button.setAttribute('data-egg-lit', '');
    notice.textContent = '';
    const start = performance.now();
    function step(now) {
      progress = motion.matches ? 1 : Math.min(1, Math.max(0, (now - start) / 1450));
      button.style.setProperty('--egg-turn', `${-720 * progress}deg`);
      if (isReel) {
        const reel = reelPose(progress);
        button.style.setProperty('--egg-fade', reel.opacity);
        button.style.setProperty('--egg-drop', `${reel.drop * 12}px`);
      }
      redraw();
      if (progress < 1) frame = requestAnimationFrame(step);
      else {
        notice.textContent = message;
        lightTimer = setTimeout(() => button.removeAttribute('data-egg-lit'), 450);
      }
    }
    frame = requestAnimationFrame(step);
  });

  return { get progress() { return progress; } };
}

function createGate(panel, onChange) {
  const inputs = [...panel.querySelectorAll('button')];
  const lamp = panel.querySelector('output');
  let on = false;

  for (const input of inputs) {
    input.addEventListener('click', () => {
      const pressed = input.getAttribute('aria-pressed') === 'false';
      input.setAttribute('aria-pressed', pressed);
      input.querySelector('span').textContent = pressed ? 'On' : 'Off';
      on = inputs.some(button => button.getAttribute('aria-pressed') === 'true');
      panel.toggleAttribute('data-on', on);
      const label = on ? 'Lamp on' : 'Lamp off';
      if (lamp.textContent !== label) lamp.textContent = label;
      onChange();
    });
  }

  return { get on() { return on; } };
}

function createRobotDemo(section, reduceMotion) {
  const canvas = section.querySelector('canvas.robot-track');
  const ctx = canvas.getContext('2d');
  const status = section.querySelector('.demo-status');
  const route = [
    [[53, 121], [128, 125], [154, 42], [228, 54]],
    [[228, 54], [288, 64], [319, 136], [386, 116]],
    [[386, 116], [445, 98], [481, 45], [546, 55]],
  ];
  const stations = [{ x: route[0][0][0], y: route[0][0][1], distance: 0 }];

  // Use the same curves to draw the line and sample the robot's path by distance.
  for (const [a, b, c, d] of route) {
    for (let i = 1; i <= 36; i++) {
      const t = i / 36;
      const s = 1 - t;
      const coordinate = index => s ** 3 * a[index] + 3 * s * s * t * b[index] + 3 * s * t * t * c[index] + t ** 3 * d[index];
      const x = coordinate(0);
      const y = coordinate(1);
      const previous = stations.at(-1);
      stations.push({ x, y, distance: previous.distance + Math.hypot(x - previous.x, y - previous.y) });
    }
  }

  let frame = 0;
  let inLab = false;
  let ranThisVisit = false;

  function draw(progress) {
    const { width, height } = canvas;
    const surface = ctx.createLinearGradient(0, 0, width, height);
    surface.addColorStop(0, '#f0dec0');
    surface.addColorStop(1, '#cab593');
    ctx.fillStyle = surface;
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = '#a08b665b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 15; x < width; x += 30) { ctx.moveTo(x, 0); ctx.lineTo(x, height); }
    for (let y = 12; y < height; y += 30) { ctx.moveTo(0, y); ctx.lineTo(width, y); }
    ctx.stroke();
    ctx.strokeStyle = '#25232a';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(...route[0][0]);
    for (const [, b, c, d] of route) ctx.bezierCurveTo(...b, ...c, ...d);
    ctx.stroke();

    const distance = progress * stations.at(-1).distance;
    const found = stations.findIndex(station => station.distance >= distance);
    const next = found === -1 ? stations.length - 1 : Math.max(1, found);
    const a = stations[next - 1];
    const b = stations[next];
    const span = b.distance - a.distance;
    const portion = span > 0 ? Math.min(1, Math.max(0, (distance - a.distance) / span)) : 0;
    ctx.save();
    ctx.translate(a.x + (b.x - a.x) * portion, a.y + (b.y - a.y) * portion);
    ctx.rotate(Math.atan2(b.y - a.y, b.x - a.x));
    ctx.fillStyle = '#30283143';
    ctx.fillRect(-24, -17, 54, 45);
    ctx.fillStyle = '#252631';
    ctx.fillRect(-22, -24, 38, 12);
    ctx.fillRect(-22, 12, 38, 12);
    ctx.fillStyle = '#555b63';
    for (let x = -18; x < 16; x += 7) {
      ctx.fillRect(x, -23, 2, 8);
      ctx.fillRect(x, 15, 2, 8);
    }
    ctx.fillStyle = '#444550';
    ctx.fillRect(-27, -16, 57, 32);
    ctx.fillStyle = '#b6604d';
    ctx.fillRect(-26, -13, 12, 26);
    ctx.fillRect(19, -12, 10, 24);
    ctx.fillStyle = '#e6decf';
    ctx.fillRect(-16, -13, 36, 26);
    ctx.fillStyle = '#68766a';
    ctx.fillRect(-13, -8, 15, 14);
    ctx.fillStyle = '#362e3a';
    ctx.font = 'bold 9px system-ui, sans-serif';
    ctx.fillText('EV3', 3, 4);
    ctx.fillRect(27, -6, 8, 12);
    ctx.fillStyle = '#ffad79';
    ctx.fillRect(33, -2, 3, 4);
    ctx.restore();
  }

  function run() {
    ranThisVisit = inLab;
    cancelAnimationFrame(frame);
    draw(0);
    status.textContent = 'Running';
    const stepped = reduceMotion.matches;
    let lastProgress = 0;
    const start = performance.now();

    function step(now) {
      const progress = Math.min(1, Math.max(0, (now - start) / 3200));
      const visibleProgress = stepped ? Math.floor(progress * 8) / 8 : progress;
      if (visibleProgress !== lastProgress) draw(visibleProgress);
      lastProgress = visibleProgress;
      if (progress < 1) {
        frame = requestAnimationFrame(step);
      } else {
        frame = 0;
        status.textContent = 'Run complete';
      }
    }

    frame = requestAnimationFrame(step);
  }

  section.querySelector('.replay').addEventListener('click', run);
  draw(0);

  return {
    setVisit(present, atBench) {
      if (inLab && !present) {
        cancelAnimationFrame(frame);
        frame = 0;
        ranThisVisit = false;
        draw(0);
        status.textContent = 'Ready to run';
      }
      inLab = present;
      if (inLab && atBench && !ranThisVisit && !reduceMotion.matches) run();
    },
  };
}
