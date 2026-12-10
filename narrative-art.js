'use strict';

const stageCenter = 716;
function stageVerticalOffset(view) {
  return view.mobile && view.height <= 640 ? 32 : 0;
}

const stagePoses = [
  // Progress, step, left elbow and hand, right elbow and hand, and foot spacing.
  [0,   -28, -32, -130, -35, -99,  30, -130,  37, -94,  24],
  [.28,   4, -45, -128, -60, -99,  38, -131,  44, -102, 14],
  [.52,  18, -53, -155, -77, -196, 31, -131,  38, -98,  19],
  [.78,  20, -62, -151, -111,-168, 63, -151, 112, -169, 19],
  [1,    20, -37, -130, -24, -106, 37, -130,  21, -107, 17],
];

function shakespearePose(progress) {
  const found = stagePoses.findIndex(pose => pose[0] >= progress);
  const index = found === -1 ? stagePoses.length - 1 : Math.max(1, found);
  const from = stagePoses[index - 1];
  const to = stagePoses[index];
  const fraction = Math.min(1, Math.max(0, (progress - from[0]) / (to[0] - from[0])));
  const blend = fraction * fraction * (3 - 2 * fraction);
  const [step, lx, ly, lhx, lhy, rx, ry, rhx, rhy, stance] = from.slice(1).map((value, i) => value + (to[i + 1] - value) * blend);
  const walking = Math.sin(Math.PI * 2 * Math.min(progress / .48, 1));
  return { step, left: [lx, ly, lhx, lhy], right: [rx, ry, rhx, rhy], stance, walking };
}

function createNarrativeArtwork(initialCtx, { rect, polygon, line, ellipse, gradient, glow, valance, projector, drawCached, getCtx }) {
  function display(x, y, width, height, highlight) {
    rect(x - 9, y - 8, width + 18, height + 18, '#261927');
    rect(x - 5, y - 4, width + 10, height + 9, '#a97662');
    rect(x, y, width, height, gradient(x, y, x + width, y + height, highlight, '#21323a', '#17252f'));
    rect(x, y, width, 2, '#e9caa7');
  }

  function displayTitle(text, x, y) {
    const c = getCtx();
    c.fillStyle = '#e7ebe1';
    c.font = '600 14px system-ui, sans-serif';
    c.fillText(text, x, y);
  }

  function engineering() {
    glow(249, 481, 158, '#f1ba7977');
    glow(638, 481, 164, '#91cec27b');
    display(116, 413, 267, 150, '#5e674f');
    displayTitle('Circuit', 136, 442);
    for (const [x, y] of [[151, 484], [151, 530], [302, 507], [352, 507]]) {
      ellipse(x, y, 6, 6, '#f1bb77');
      ellipse(x, y, 2.7, 2.7, '#2a3940');
    }
    line('#e1bc78', 2.5, 156, 484, 199, 484, 199, 495, 232, 495);
    line('#e1bc78', 2.5, 156, 530, 199, 530, 199, 518, 232, 518);
    polygon('#edb778', 231, 480, 288, 507, 231, 535);
    polygon('#405754', 235, 486, 280, 507, 235, 529);
    line('#e1bc78', 2.5, 288, 507, 296, 507);
    line('#e1bc78', 2.5, 309, 507, 345, 507);

    display(498, 413, 267, 150, '#476c72');
    displayTitle('Code', 518, 442);
    const c = getCtx();
    c.font = '15px Consolas, monospace';
    const code = ['signal = readInput()', 'if (signal > threshold)', '    light.turnOn()'];
    code.forEach((text, i) => {
      c.fillStyle = ['#cae4e0', '#edc981', '#9dd2bd'][i];
      c.fillText(text, 518, 477 + 24 * i);
    });
  }

  function drape(x, width, bottom, color) {
    rect(x, -600, width, bottom + 600, color);
    for (let fold = x; fold < x + width; fold += 27) {
      rect(fold, -600, Math.min(27, x + width - fold), bottom + 600,
        gradient(fold, 0, fold + 27, 0, '#3a1328', '#8c3546', '#b65153', '#54192d'));
    }
    rect(x, bottom - 8, width, 2, '#e1a668a8');
  }

  function scriptStand(x) {
    line('#292431', 5, x, 506, x, 577);
    line('#a4816b', 1.5, x - 2, 507, x - 2, 571);
    line('#332633', 4, x - 21, 577, x, 568, x + 21, 577);
    polygon('#4d3b42', x - 40, 509, x - 31, 480, x + 27, 480, x + 40, 509);
    polygon('#dbbf9a', x - 36, 500, x - 29, 474, x - 4, 477, x + 2, 481, x + 10, 477, x + 29, 474, x + 37, 500, x + 9, 502, x + 1, 505, x - 7, 502);
    line('#85735e', 1.6, x + 2, 481, x + 1, 503);
    for (let y = 484; y <= 493; y += 4) {
      line('#ad9476', 1.1, x - 25, y, x - 6, y + 2);
      line('#ad9476', 1.1, x + 9, y + 2, x + 26, y);
    }
  }

  function shakespeare(base, pose, light) {
    const { step, stance } = pose;
    const c = getCtx();
    c.save();
    c.translate(stageCenter + step, base);
    c.globalAlpha = light;
    ellipse(0, -1, 52, 7, '#281827b8');
    c.lineCap = 'round';
    for (const side of [-1, 1]) {
      const rise = Math.max(0, side * pose.walking) * 14;
      line('#33232c', 20, side * 16, -86, side * (stance + 2), -50, side * stance, -20 - rise);
      line('#bb9d86', 10, side * stance, -51, side * stance, -10 - rise);
      line('#78465a', 14, side * 16, -83, side * (stance + 2), -55);
      polygon('#2e2430', side * stance - 8, -15 - rise, side * stance + 8, -15 - rise, side * (stance + 17), -5 - rise, side * (stance + 15), -2 - rise, side * stance - 10, -2 - rise);
    }

    for (const [side, [ex, ey, hx, hy]] of [[-1, pose.left], [1, pose.right]]) {
      line('#361e2c', 23, side * 24, -158, ex, ey, hx, hy);
      line('#784052', 16, side * 24, -158, ex, ey, hx, hy);
      line('#a2535b', 4, side * 25, -161, ex, ey - 3, hx, hy - 3);
      ellipse(hx, hy, 7, 7, '#dfc3a3');
      ellipse(hx + side * 5, hy - 2, 7, 5, '#d59a78');
    }

    polygon('#d2a484', -27, -165, -17, -176, 17, -176, 27, -165, 25, -127, 21, -115, 29, -82, 8, -70, 0, -77, -8, -70, -29, -82, -21, -115, -25, -127);
    polygon(gradient(-27, -165, 28, -119, '#a15b5f', '#683449', '#4c2a3b'), -23, -165, -15, -173, 15, -173, 23, -165, 22, -130, 18, -115, 25, -84, 8, -73, 0, -81, -8, -73, -25, -84, -18, -115, -22, -130);
    line('#c78b70', 1.5, -16, -149, -13, -113, -15, -86);
    line('#c78b70', 1.5, 16, -149, 13, -113, 15, -86);
    line('#e0b483', 2, 0, -165, 0, -91);
    for (let y = -145; y < -95; y += 10) ellipse(0, y, 2, 2, '#eaca94');
    ellipse(0, -167, 26, 9, '#f0d8b1');
    for (let x = -22; x <= 22; x += 5) ellipse(x, -165 + Math.abs(x) * -.1, 2.4, 4.5, '#bda286');

    ellipse(1, -194, 21, 26, '#543341');
    ellipse(3, -193, 15, 20, '#dfa77e');
    ellipse(-10, -193, 5, 6, '#bd805f');
    c.beginPath();
    c.moveTo(-14, -201);
    c.quadraticCurveTo(-5, -227, 12, -214);
    c.quadraticCurveTo(18, -210, 17, -204);
    c.quadraticCurveTo(1, -213, -14, -201);
    c.fillStyle = '#5f3e47';
    c.fill();
    polygon('#693d44', -8, -187, -2, -181, 7, -181, 15, -186, 12, -175, 3, -171, -5, -176);
    polygon('#edb48a', 8, -198, 12, -199, 17, -189, 10, -189);
    line('#53313b', 1.5, 4, -199, 9, -199);
    ellipse(8, -196, 1.45, 1.2, '#392935');
    line('#754742', 1.25, 6, -186, 12, -186);
    c.restore();
  }

  function theater(view, scene, { stageProgress, curtainOpen }) {
    const c = getCtx();
    c.save();
    c.translate(scene.start - view.camera, 0);
    const width = scene.length;
    const sv = stageVerticalOffset(view);
    drawCached(`th-bg:${sv}`, 0, -320, width, 1260, view, () => {
      rect(0, -320, width, 934, gradient(0, 85, 0, 613, '#1c1928', '#442332', '#291b29'));
      rect(0, 613, width, 327, gradient(0, 613, 0, 880, '#4a3239', '#25202d'));
      line('#bd928362', 2, 0, 613, width, 613);
      line('#8b636b55', 1, 0, 645, width, 645);
      const gc = getCtx();
      gc.save();
      gc.translate(0, sv);
      rect(342, 238, 788, 367, '#211926');
      rect(361, 249, 750, 335, gradient(0, 249, 0, 584, '#201725', '#382333'));
      rect(334, 575, 804, 29, '#654045');
      rect(334, 575, 804, 4, '#bc8063');
      for (let x = 356; x < 1115; x += 56) line('#a8786666', 1, x, 580, x - 10, 603);
      gc.restore();
    });
    c.translate(0, sv);
    if (curtainOpen > 0) {
      const shade = Math.min(1, curtainOpen * 1.5);
      const beam = gradient(0, 212, 0, 580, '#ffe2a55e', '#f8bd732b', '#fed59856');
      c.globalAlpha = shade;
      polygon(beam, stageCenter - 23, 235, stageCenter + 18, 235, stageCenter + 159, 575, stageCenter - 138, 575);
      ellipse(stageCenter + 10, 574, 151, 15, '#efb77369');
      glow(stageCenter, 293, 148, '#ffc48451');
      c.globalAlpha = 1;
      shakespeare(574, shakespearePose(stageProgress), shade);
    }

    c.save();
    c.beginPath();
    c.rect(390, 240, 650, 334);
    c.clip();
    const slide = 325 * curtainOpen;
    drape(390 - slide, 325, 574, '#612339');
    drape(715 + slide, 325, 574, '#612339');
    c.restore();
    drawCached(`th-fg:${sv}`, 280, -320, 1210, 920, view, () => {
      drape(290, 110, 574, '#662339');
      drape(1039, 110, 574, '#662339');
      valance(1150);
      rect(352, 230, 767, 5, '#a36a5d');
      scriptStand(464);
    });
    for (const [x, intensity] of [[468, 1 - curtainOpen * .72], [stageCenter, curtainOpen], [953, 1 - curtainOpen * .72]]) {
      glow(x, 272, 84, `rgba(255, 201, 130, ${intensity * .52})`);
      rect(x - 9, 245, 18, 10, '#16151f');
      ellipse(x, 256, 9, 3, `rgba(255, 215, 154, ${intensity})`);
    }
    glow(474, 500, 103, `rgba(242, 190, 139, ${.18 + .48 * (1 - curtainOpen)})`);
    c.restore();
  }

  function shape(kind, x, y, radius, color) {
    if (kind === 0) ellipse(x, y, radius, radius, color);
    else if (kind === 1) rect(x - radius, y - radius, radius * 2, radius * 2, color);
    else polygon(color, x, y - radius, x + radius, y + radius, x - radius, y + radius);
  }

  function shapesScreen(x, width, progress) {
    const c = getCtx();
    c.save();
    c.translate(x, 407);
    c.scale(width / 380, width / 380);
    display(0, 0, 380, 175, '#3c6974');
    displayTitle('Training Shapes', 19, 29);
    displayTitle('Prediction', 235, 29);
    const colors = ['#e6aa78', '#b7d0ae', '#abbded'];
    const kind = Math.min(2, Math.floor(progress * 3));
    colors.forEach((color, row) => {
      if (row === kind) rect(19, 48 + row * 35, 151, 26, '#e3e6d427');
      for (let col = 0; col < 4; col++) shape(row, 36 + col * 40, 61 + row * 35, 6 + (col + row) % 4, color);
    });
    line('#d6dbc2', 2.4, 176, 96, 226, 96, 217, 87);
    line('#d6dbc2', 2.4, 226, 96, 217, 105);
    rect(241, 48, 112, 98, '#192936');
    rect(249, 57, 96, 79, '#35415b');
    shape(kind, 297, 95, 20, colors[kind]);
    c.restore();
  }

  function emptySet(x, light, scale) {
    const c = getCtx();
    c.save();
    c.translate(x, 606);
    c.scale(scale, scale);
    const warmth = gradient(0, -250, 0, 0, '#fff0c99f', '#f5b86e34', '#f9d18a94');
    c.globalAlpha = light;
    polygon(warmth, -12, -244, 19, -244, 153, 0, -163, 0);
    ellipse(0, 1, 162, 17, '#f4bf734f');
    c.globalAlpha = 1;
    rect(-115, -174, 201, 174, gradient(-110, -170, 100, 0, '#564d61', '#514254', '#332e45'));
    c.globalAlpha = light * .8;
    rect(-115, -174, 201, 174, gradient(-100, 0, 100, -170, '#936d7259', '#c9976da3', '#7f666000'));
    c.globalAlpha = 1;
    rect(-126, -183, 222, 10, '#3e3449');
    line('#77667b', 3, -125, -177, -125, 1);
    line('#77667b', 3, 96, -177, 96, 1);
    line('#a18478', 2, -141, 0, 128, 0);
    line('#1e1c28', 3, 1, -328, 1, -263);
    rect(-20, -263, 41, 17, '#242330');
    ellipse(0, -245, 20, 4, light > .02 ? '#ffe1a4' : '#7e6871');
    glow(0, -242, 67, `rgba(255, 205, 137, ${light * .6})`);
    rect(-143, -98, 42, 22, '#282936');
    rect(-139, -95, 35, 4, '#815e63');
    polygon('#392e40', -102, -91, -92, -98, -85, -98, -85, -78, -94, -78, -102, -84);
    line('#282536', 4, -123, -76, -123, -65, -148, 0);
    line('#282536', 4, -123, -65, -108, 0);
    line('#282536', 3, -123, -65, -124, 0);
    c.restore();
  }

  function screening(view, scene, { setLight, shapeProgress, screeningLight, still }) {
    const c = getCtx();
    c.save();
    c.translate(scene.start - view.camera, 0);
    const width = scene.length;
    drawCached('scr-bg', 0, -320, width, 1260, view, () => {
      rect(0, -320, width, 932, gradient(0, 110, 0, 640, '#171a2c', '#44344d', '#241e32'));
      rect(0, 612, width, 328, gradient(0, 612, 0, 900, '#3c3047', '#221e31'));
      rect(0, 609, width, 3, '#9a73858c');
      for (const y of [645, 692, 752, 827]) line('#a1818d2e', 1, 0, y, width, y);
      for (let x = 60; x < width; x += 174) rect(x, 255, 2, 352, '#9677843d');
      glow(1380, 492, 170, '#ffd3943f');
      rect(1332, 395, 99, 217, '#221a29');
      rect(1342, 402, 79, 209, gradient(1342, 402, 1421, 611, '#6a4651', '#2d293a'));
      rect(1405, 490, 4, 26, '#d59c73');
    });
    const compact = still && view.mobile;
    const x = compact ? view.camera - scene.start + 15 : 239;
    const screenWidth = compact ? view.width * .51 : 380;
    c.save();
    c.globalAlpha = screeningLight;
    glow(x + screenWidth * .48, 465, 192, '#aac9dc52');
    glow(1075, 584, 270, '#9ba6d735');
    shapesScreen(x, screenWidth, shapeProgress);
    c.restore();
    projector(x - 128, { left: x, right: x + screenWidth, top: 407, bottom: 407 + 175 * screenWidth / 380 }, screeningLight);
    emptySet(compact ? x + view.width * .73 : 927, setLight, compact ? .62 : 1);
    c.restore();
  }

  function credits(view, scene) {
    const c = getCtx();
    c.save();
    c.translate(scene.start - view.camera, 0);
    const { length } = scene;
    drawCached('cred-bg', 0, -320, length, 1260, view, () => {
      rect(0, -320, length, 935, gradient(0, 45, 0, 613, '#171626', '#35283b', '#775055'));
      ellipse(810, 238, 23, 23, '#fae3b899');
      polygon('#3c3042', 0, 510, 390, 509, 579, 454, 727, 479, 885, 465, 1012, 443, 1180, 496, 1393, 448, length, 505, length, 616, 0, 616);
      rect(0, 534, length, 79, gradient(0, 534, 0, 613, '#59434e', '#342c40', '#29283a'));
      for (let i = 0; i < 55; i++) {
        const x = 8 + (i * 107) % (length - 45);
        const y = 534 + (i * 47) % 64;
        rect(x, y, 5 + i % 29, 1, '#d1a29451');
      }
      rect(0, 613, length, 327, gradient(0, 613, 0, 880, '#413240', '#241e2d'));
      rect(0, 610, length, 3, '#aa786f');
      for (const y of [645, 708, 786, 881]) line('#e1b49b29', 1, 0, y, length, y);
      for (const x of [238, 1220]) {
        glow(x, 437, 116, '#ffba7763');
        ellipse(x, 643, 70, 12, '#c0916355');
        line('#251e2c', 9, x, 609, x, 430);
        rect(x - 14, 423, 28, 14, '#2e232e');
        rect(x - 10, 434, 20, 4, '#f6bd7c');
      }
    });
    c.restore();
  }

  return { engineering, theater, screening, credits };
}
