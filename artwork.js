'use strict';

let sharedGrainCanvas;
let sharedBulbSprites;

function getSharedGrainCanvas() {
  if (sharedGrainCanvas) return sharedGrainCanvas;
  const grain = document.createElement('canvas');
  grain.width = grain.height = 128;
  const grainContext = grain.getContext('2d');
  const pixels = grainContext.createImageData(128, 128);
  const data = pixels.data;
  for (let i = 0; i < 128 * 128; i++) {
    const v1 = Math.sin(i * 127.1 + 19.7) * 43758.5453;
    const tone = (v1 - Math.floor(v1)) > .5 ? 255 : 0;
    const v2 = Math.sin((i + 128 * 128) * 127.1 + 19.7) * 43758.5453;
    const offset = i * 4;
    data[offset] = tone;
    data[offset + 1] = tone;
    data[offset + 2] = tone;
    data[offset + 3] = Math.floor((v2 - Math.floor(v2)) * 13);
  }
  grainContext.putImageData(pixels, 0, 0);
  sharedGrainCanvas = grain;
  return sharedGrainCanvas;
}

function makeBulbSprite(radius, glowColor, dotRadius, dotColor) {
  const size = Math.ceil(radius * 2) + 2;
  const half = size / 2;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const paint = g.createRadialGradient(half, half, 0, half, half, radius);
  paint.addColorStop(0, glowColor);
  paint.addColorStop(1, '#ff994500');
  g.fillStyle = paint;
  g.beginPath();
  g.arc(half, half, radius, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = dotColor;
  g.beginPath();
  g.arc(half, half, dotRadius, 0, Math.PI * 2);
  g.fill();
  return { canvas: c, half };
}

function getSharedBulbSprites() {
  if (!sharedBulbSprites) {
    sharedBulbSprites = {
      top: makeBulbSprite(12, '#f99b547a', 2.1, '#ffcb8b'),
      bottom: makeBulbSprite(15, '#eda55092', 2.4, '#ffdd9f'),
    };
  }
  return sharedBulbSprites;
}

function createArtwork(initialCtx) {
  let ctx = initialCtx;
  const ground = 645;
  const grainPattern = ctx.createPattern(getSharedGrainCanvas(), 'repeat');
  const layerCache = new Map();
  const MAX_CACHED_LAYERS = 10;
  let cachedResKey = '';

  function drawCached(key, x, y, w, h, view, drawFn) {
    const res = Math.min(2, Math.max(0.5, view.scale * view.density));
    const resKey = String(Math.round(res * 100));
    if (resKey !== cachedResKey) {
      for (const entry of layerCache.values()) {
        entry.canvas.width = entry.canvas.height = 0;
      }
      layerCache.clear();
      cachedResKey = resKey;
    }
    let entry = layerCache.get(key);
    if (!entry) {
      if (layerCache.size >= MAX_CACHED_LAYERS) {
        const oldestKey = layerCache.keys().next().value;
        const oldest = layerCache.get(oldestKey);
        if (oldest) oldest.canvas.width = oldest.canvas.height = 0;
        layerCache.delete(oldestKey);
      }
      const off = document.createElement('canvas');
      const pxW = Math.max(1, Math.min(2400, Math.ceil(w * res)));
      const pxH = Math.max(1, Math.min(1800, Math.ceil(h * res)));
      off.width = pxW;
      off.height = pxH;
      const g = off.getContext('2d');
      g.setTransform(pxW / w, 0, 0, pxH / h, -x * (pxW / w), -y * (pxH / h));
      const prevCtx = ctx;
      ctx = g;
      try {
        drawFn(g);
      } finally {
        ctx = prevCtx;
      }
      entry = { canvas: off };
      layerCache.set(key, entry);
    } else {
      layerCache.delete(key);
      layerCache.set(key, entry);
    }
    ctx.drawImage(entry.canvas, x, y, w, h);
  }

  function noise(index) {
    const value = Math.sin(index * 127.1 + 19.7) * 43758.5453;
    return value - Math.floor(value);
  }

  // Precompute deterministic static scenery distributions once per artwork instance.
  const starBuckets = [[], []];
  for (let i = 0; i < 95; i++) {
    starBuckets[i % 3 === 0 ? 0 : 1].push(
      noise(i + 100) * 1950,
      -15 + noise(i + 270) * 355,
      i % 13 === 0 ? 1.25 : .58
    );
  }
  const shimmerBuckets = [[], [], [], []];
  for (let i = 0; i < 156; i++) {
    const x = -100 + noise(i + 440) * 1470;
    const y = 503 + noise(i + 630) * 119;
    shimmerBuckets[i % 4].push(x, y, x + 3 + noise(i + 810) * 35);
  }
  const skylineData = [];
  for (let i = 0; i < 56; i++) {
    skylineData.push(
      -30 + i * 11.5,
      471 + noise(i + 230) * 23,
      6 + noise(i + 690) * 12,
      i % 3,
      i % 4 === 0,
      i % 2 === 0
    );
  }
  const pavementData = [];
  for (let i = 0; i < 196; i++) {
    const x = noise(i + 1000) * 1430;
    const y = 614 + noise(i + 1260) ** 1.48 * 244;
    const nearCinema = x > 729 && x < 1392;
    const w = 3 + noise(i + 1510) * (nearCinema ? 47 : 29);
    const h = 1 + noise(i + 1710) * 2;
    const palette = nearCinema ? ['#d38c6049', '#efab694d', '#95485378'] : ['#a9889a55', '#59658077', '#434754'];
    pavementData.push(x, y, w, h, palette[i % 3]);
  }
  const puddleData = [];
  for (let i = 0; i < 22; i++) {
    puddleData.push(
      760 + noise(i + 1810) * 615,
      637 + noise(i + 1970) ** 2 * 89,
      16 + noise(i + 1845) * 64
    );
  }

  function rect(x, y, width, height, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
  }

  function polygon(color, ...points) {
    ctx.beginPath();
    ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function line(color, width, ...points) {
    ctx.beginPath();
    ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function ellipse(x, y, rx, ry, color) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function gradient(x, y, endX, endY, ...colors) {
    const paint = ctx.createLinearGradient(x, y, endX, endY);
    colors.forEach((color, i) => paint.addColorStop(i / (colors.length - 1), color));
    return paint;
  }

  function glow(x, y, radius, color) {
    const paint = ctx.createRadialGradient(x, y, 0, x, y, radius);
    paint.addColorStop(0, color);
    paint.addColorStop(1, '#ff994500');
    ellipse(x, y, radius, radius, paint);
  }

  function sky(camera) {
    rect(-200, -900, 2400, 1800, gradient(0, -180, 0, 580, '#101423', '#202438', '#634752', '#bc796a'));
    ctx.save();
    ctx.translate(-camera * .24, 0);
    const starColors = ['#eac0a491', '#c1a7bd60'];
    for (let b = 0; b < 2; b++) {
      const arr = starBuckets[b];
      ctx.beginPath();
      for (let i = 0; i < arr.length; i += 3) {
        const x = arr[i], y = arr[i + 1], rx = arr[i + 2];
        ctx.moveTo(x + rx, y);
        ctx.ellipse(x, y, rx, .7, 0, 0, Math.PI * 2);
      }
      ctx.fillStyle = starColors[b];
      ctx.fill();
    }
    ellipse(548, 172, 28, 28, '#e5b7a439');
    ellipse(548, 172, 20, 20, '#f6caac');
    ellipse(554, 166, 19, 18, '#303045');

    polygon('#49394c', -100, 461, 15, 439, 65, 443, 119, 423, 172, 427, 205, 418, 281, 429, 342, 411, 420, 447, 501, 451, 590, 475, 830, 484, 980, 534, -100, 534);
    polygon('#303044', -100, 482, 30, 452, 71, 461, 132, 440, 180, 453, 244, 436, 283, 438, 335, 458, 416, 457, 473, 478, 622, 491, 846, 497, 965, 527, -100, 527);
    rect(-200, 500, 2400, 140, gradient(0, 500, 0, 640, '#5c4d5f', '#2b344a', '#242938'));
    const shimmerColors = ['#ad797559', '#e4a68045', '#71738b8c', '#283144'];
    ctx.lineWidth = 1;
    for (let b = 0; b < 4; b++) {
      const arr = shimmerBuckets[b];
      ctx.beginPath();
      for (let i = 0; i < arr.length; i += 3) {
        ctx.moveTo(arr[i], arr[i + 1]);
        ctx.lineTo(arr[i + 2], arr[i + 1]);
      }
      ctx.strokeStyle = shimmerColors[b];
      ctx.stroke();
    }

    const bldgColors = ['#2d2b3c', '#3d3545', '#4b3a46'];
    for (let i = 0; i < skylineData.length; i += 6) {
      const x = skylineData[i], y = skylineData[i + 1], width = skylineData[i + 2];
      rect(x, y, width, 500 - y, bldgColors[skylineData[i + 3]]);
      rect(x + 2, y + 3, 2.6, 2, skylineData[i + 4] ? '#ffcb87' : '#ae7375');
      if (skylineData[i + 5]) line('#cb927e55', 1, x + 2, 502, x + 7, 502);
    }

    polygon('#1c2639', 227, 548, 288, 548, 277, 556, 237, 555);
    line('#b3959a85', 1, 260, 546, 260, 510);
    polygon('#8c697b88', 258, 517, 243, 544, 258, 544);
    line('#d7a79582', 1, 235, 559, 280, 559);
    ctx.restore();
  }

  function palm(x, y, size, lean, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size * lean, size);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-11, 0);
    ctx.bezierCurveTo(-2, -90, 4, -159, -29, -234);
    ctx.lineTo(-19, -236);
    ctx.bezierCurveTo(14, -170, 16, -81, 8, 0);
    ctx.closePath();

    for (let i = 0; i < 10; i++) {
      const direction = (i - 4.5) / 4.5;
      const spread = Math.abs(direction);
      const endX = -25 + direction * (115 + noise(i + 50) * 24);
      const endY = -291 + spread * 119 + noise(i + 64) * 15;
      const controlX = -25 + direction * 85;
      const crest = -319 + spread * 52;
      ctx.moveTo(-25, -229);
      ctx.quadraticCurveTo(controlX, crest - 7, endX, endY);
      ctx.quadraticCurveTo(controlX + direction * 5, crest + 11, -25, -229);

      for (let leaflet = 1; leaflet <= 9; leaflet++) {
        const t = leaflet / 11;
        const px = (1 - t) ** 2 * -25 + 2 * t * (1 - t) * controlX + t * t * endX;
        const py = (1 - t) ** 2 * -229 + 2 * t * (1 - t) * crest + t * t * endY;
        const length = (8 + spread * 16) * Math.sin(t * Math.PI);
        ctx.moveTo(px - direction * 3, py);
        ctx.quadraticCurveTo(px + direction * length * .4, py + length * .16, px + direction * length, py + length);
        ctx.quadraticCurveTo(px + direction * length * .27, py + length * .46, px + direction * 4, py + 2);
      }
    }
    ctx.moveTo(-14, -232);
    ctx.ellipse(-24, -232, 10, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function waterfront(camera) {
    ctx.save();
    ctx.translate(-camera * .56, 0);
    for (const [x, size, lean] of [[118, 1.03, 1], [225, .63, -1], [360, .72, -1], [561, .8, -1], [715, 1.32, 1], [962, .7, -1]]) {
      palm(x, 602, size, lean, '#242235');
    }
    ctx.restore();
    ctx.save();
    ctx.translate(-camera * .79, 0);
    rect(-180, 590, 1680, 25, '#242435');
    rect(-180, 589, 1680, 3, '#a185872e');
    line('#272738', 3, -180, 559, 1530, 559);
    line('#aaa2a04a', 1, -180, 557, 1530, 557);
    for (let x = -140; x < 1500; x += 45) line('#242534', 3, x, 559, x, 591);
    for (const x of [55, 415, 770]) {
      line('#202131', 7, x, 610, x, 475, x + 7, 467, x + 31, 467);
      line('#8c676651', 1, x - 3, 609, x - 3, 475, x + 5, 465, x + 30, 465);
      glow(x + 29, 476, 35, '#ffd58466');
      polygon('#191e2d', x + 19, 474, x + 24, 466, x + 36, 466, x + 41, 474);
      rect(x + 23, 474, 14, 3, '#ffe0a3');
    }
    ctx.restore();
  }

  function pavement() {
    rect(0, 610, 1430, 720, gradient(0, 610, 0, 880, '#363141', '#1f2232', '#141925'));
    rect(0, 610, 1430, 2, '#90808a66');
    rect(0, ground, 1430, 2, '#977b8172');
    for (let row = 1; row < 9; row++) {
      const y = 642 + row * row * 4;
      line('#96909726', 1.2, 0, y, 1430, y);
    }
    for (let x = -620; x < 1840; x += 145) line('#9892a022', 1, x, 945, (x - 730) * .7 + 730, 611);

    for (let i = 0; i < pavementData.length; i += 5) {
      rect(pavementData[i], pavementData[i + 1], pavementData[i + 2], pavementData[i + 3], pavementData[i + 4]);
    }
    const puddle = gradient(742, 0, 1370, 0, '#eca77800', '#d58a6554', '#dc906b25', '#ed9c7100');
    ctx.beginPath();
    for (let i = 0; i < puddleData.length; i += 3) {
      const x = puddleData[i], y = puddleData[i + 1], length = puddleData[i + 2];
      ctx.moveTo(x, y);
      ctx.lineTo(x + length * .66, y - 1);
      ctx.lineTo(x + length, y + 2);
      ctx.lineTo(x + 15, y + 3);
      ctx.closePath();
    }
    ctx.fillStyle = puddle;
    ctx.fill();
    ellipse(1160, 691, 273, 44, '#7d443131');
    ellipse(1172, 674, 218, 24, '#d1844431');
  }

  function window(x, y, width, height, lit) {
    rect(x - 5, y - 5, width + 10, height + 11, '#2b2030');
    rect(x - 3, y - 3, width + 6, height + 6, '#9a6359');
    rect(x, y, width, height, gradient(x, y, x + width, y + height, lit ? '#d19163' : '#514153', '#452d3c', '#1f1d2d'));
    polygon('#edd3b132', x + 1, y + 2, x + width * .7, y + 2, x + 1, y + height * .75);
    line('#332638', 2, x + width / 2, y, x + width / 2, y + height);
    line('#39273a', 2, x, y + height * .43, x + width, y + height * .43);
    rect(x - 6, y + height + 3, width + 12, 3, '#b5806c');
  }

  function facade() {
    polygon('#382936', 628, 315, 723, 265, 723, 609, 628, 616);
    polygon('#584050', 628, 315, 723, 257, 723, 275, 628, 329);
    rect(718, 257, 712, 357, gradient(719, 255, 1330, 610, '#ad786a', '#684351', '#452f3d'));
    rect(738, 235, 448, 26, '#765160');
    rect(788, 219, 349, 19, '#654557');
    rect(857, 201, 199, 21, '#664451');
    rect(882, 194, 149, 8, '#513849');
    rect(1190, 243, 240, 21, '#684353');
    for (const [x, y, w] of [[717, 258, 713], [737, 235, 449], [788, 219, 349], [856, 201, 201], [1190, 243, 240]]) {
      rect(x, y, w, 3, '#bd8571');
      rect(x, y + 10, w, 3, '#35243560');
    }
    for (let i = 0; i < 9; i++) {
      const y = 278 + i * 33;
      line('#412a3d61', 1, 720, y, 1430, y);
    }
    for (const x of [750, 864, 980, 1096, 1212, 1328]) window(x + 23, 289, 53, 73, x !== 864 && x !== 1328);
    window(647, 355, 30, 91, false);
    window(680, 343, 28, 87, true);
    for (const x of [735, 845, 960, 1077, 1192, 1308, 1405]) {
      rect(x, 272, 9, 339, '#c2866b51');
      rect(x + 9, 272, 4, 339, '#3e293b8f');
      rect(x - 3, 269, 20, 5, '#c48873');
    }
    rect(720, 375, 710, 8, '#c88c6d');
    rect(720, 383, 710, 6, '#573043');
    rect(720, 392, 710, 222, '#442b3a');
    rect(725, 462, 693, 149, gradient(0, 462, 0, 608, '#4c2937', '#75474e', '#3e2835'));
    rect(718, 600, 712, 14, '#372737');
    rect(718, 600, 712, 3, '#b07766a7');
    for (const x of [753, 870, 987]) poster(x, 473);
    entrance();
    marquee();
  }

  function poster(x, y) {
    rect(x - 3, y - 3, 64, 102, '#34212c');
    rect(x, y, 58, 96, '#b98462');
    rect(x + 3, y + 3, 52, 90, '#211b2c');
    rect(x + 6, y + 7, 46, 61, gradient(0, y, 0, y + 66, '#80475b', '#d39065', '#382a3d'));
    ellipse(x + 34, y + 27, 8, 8, '#f7c68a');
    polygon('#292135', x + 6, y + 66, x + 21, y + 37, x + 30, y + 55, x + 39, y + 43, x + 52, y + 65);
    for (let i = 0; i < 3; i++) rect(x + 13 + i * 3, y + 75 + i * 4, 32 - i * 6, 1, '#cc9b78');
  }

  function entrance() {
    const warm = gradient(1095, 500, 1418, 570, '#a96b50', '#f8c88d', '#653945');
    rect(1090, 459, 338, 182, '#322335');
    rect(1097, 460, 328, 180, warm);
    rect(1105, 467, 316, 173, '#6a3c43');
    rect(1114, 471, 304, 168, gradient(1120, 471, 1380, 620, '#e4a777', '#805057', '#2a1c29'));
    rect(1121, 479, 64, 147, '#442c3b');
    rect(1125, 483, 55, 108, gradient(1125, 483, 1180, 591, '#9b6567', '#4c3444', '#765355'));
    line('#f4bb818c', 2, 1152, 482, 1152, 592);
    line('#edb287', 2, 1125, 559, 1180, 559);
    rect(1192, 474, 226, 162, gradient(1192, 474, 1418, 600, '#ce8e62', '#542b3a', '#1b1725'));
    polygon('#b77855', 1192, 474, 1241, 503, 1418, 503, 1418, 474);
    polygon('#472738', 1192, 474, 1241, 503, 1241, 599, 1192, 626);
    rect(1241, 503, 177, 98, '#2b202c');
    rect(1285, 512, 20, 82, '#5e3442');
    rect(1291, 523, 2, 57, '#d894668c');
    rect(1192, 622, 230, 12, '#9a655c');
    polygon(gradient(1045, 684, 1402, 595, '#57283b', '#a8424b', '#803344'), 870, 730, 1155, 730, 1430, 646, 1430, 617, 1260, 617);
    line('#e4916a9e', 1.5, 876, 729, 1260, 618, 1430, 618);
    line('#e28b699d', 1.5, 1153, 728, 1430, 645);
    for (let i = 0; i < 28; i++) {
      const y = 640 + noise(i + 2050) * 80;
      const path = (y - 618) / 112;
      const left = 1260 - path * 390;
      const x = left + noise(i + 2130) * Math.min(140, 155 * path + 35);
      rect(x, y, 9 + noise(i + 2200) * 34, 1, '#f4a08023');
    }
    rope([912, 1002, 1092], [730, 704, 677]);
    rope([1055, 1147, 1238], [728, 701, 674]);
  }

  function rope(xs, ys) {
    ctx.beginPath();
    ctx.moveTo(xs[0], ys[0] - 39);
    for (let i = 1; i < xs.length; i++) {
      ctx.quadraticCurveTo((xs[i - 1] + xs[i]) / 2 + 5, ys[i - 1] - 10, xs[i], ys[i] - 39);
    }
    ctx.strokeStyle = '#6f293e';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = '#b65d5c';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    xs.forEach((x, i) => {
      const y = ys[i];
      ellipse(x, y, 11, 2.6, '#231d2b');
      line('#ad7b57', 3.3, x, y, x, y - 39);
      line('#e1a775', 1, x - 1, y - 2, x - 1, y - 39);
      ellipse(x, y - 41, 3.5, 3.5, '#ffc98a');
    });
  }

  function marquee() {
    polygon('#422938', 721, 388, 786, 399, 786, 472, 721, 449);
    polygon('#a46755', 721, 384, 789, 398, 789, 406, 721, 393);
    polygon('#f0ac70', 721, 443, 787, 460, 787, 472, 721, 451);
    rect(780, 389, 650, 85, '#362331');
    rect(780, 395, 650, 72, gradient(0, 395, 0, 472, '#eab57e', '#ab684f', '#f9c587'));
    rect(787, 402, 643, 57, '#693744');
    rect(793, 408, 637, 45, gradient(793, 408, 1429, 451, '#8d4e4b', '#673543', '#472638'));
    rect(794, 410, 635, 1, '#ffcc9269');
    rect(781, 472, 649, 3, '#573343');
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const { top: topBulb, bottom: botBulb } = getSharedBulbSprites();
    for (let i = 0; i < 42; i++) {
      const x = 789 + i * 15.45;
      ctx.drawImage(topBulb.canvas, x - topBulb.half, 398 - topBulb.half);
      ctx.drawImage(botBulb.canvas, x - botBulb.half, 464 - botBulb.half);
    }
    ctx.restore();
    ctx.save();
    ctx.font = '600 29px Georgia, serif';
    ctx.fillStyle = '#ffe0a6';
    ctx.shadowColor = '#e9a25e';
    ctx.shadowBlur = 8;
    [...'CINEMA'].forEach((letter, i) => ctx.fillText(letter, 890 + i * 34, 441));
    ctx.restore();
    for (const x of [847, 1165, 1344]) {
      polygon('#f9bc81', x, 431, x + 5, 426, x + 10, 431, x + 5, 436);
      line('#c68965', 1, x - 14, 431, x - 5, 431);
      line('#c68965', 1, x + 15, 431, x + 24, 431);
    }
  }

  function exterior(view) {
    rect(-200, -900, 2400, 620, '#101423');
    ctx.save();
    ctx.translate(-view.camera * .24, 0);
    drawCached('ext-sky', -200, -320, 2250, 960, view, () => sky(0));
    ctx.restore();
    ctx.save();
    ctx.translate(-view.camera * .56, 0);
    drawCached('ext-palms', -100, 150, 1350, 470, view, () => {
      for (const [x, size, lean] of [[118, 1.03, 1], [225, .63, -1], [360, .72, -1], [561, .8, -1], [715, 1.32, 1], [962, .7, -1]]) {
        palm(x, 602, size, lean, '#242235');
      }
    });
    ctx.restore();
    ctx.save();
    ctx.translate(-view.camera * .79, 0);
    drawCached('ext-rail', -180, 420, 1680, 220, view, () => {
      rect(-180, 590, 1680, 25, '#242435');
      rect(-180, 589, 1680, 3, '#a185872e');
      line('#272738', 3, -180, 559, 1530, 559);
      line('#aaa2a04a', 1, -180, 557, 1530, 557);
      for (let x = -140; x < 1500; x += 45) line('#242534', 3, x, 559, x, 591);
      for (const x of [55, 415, 770]) {
        line('#202131', 7, x, 610, x, 475, x + 7, 467, x + 31, 467);
        line('#8c676651', 1, x - 3, 609, x - 3, 475, x + 5, 465, x + 30, 465);
        glow(x + 29, 476, 35, '#ffd58466');
        polygon('#191e2d', x + 19, 474, x + 24, 466, x + 36, 466, x + 41, 474);
        rect(x + 23, 474, 14, 3, '#ffe0a3');
      }
    });
    ctx.restore();
    ctx.save();
    ctx.translate(-view.camera, 0);
    drawCached('ext-fg', -160, 185, 1620, 770, view, () => {
      pavement();
      facade();
      palm(16, 650, 1.39, -1, '#171b2b');
    });
    ctx.restore();
  }

  function curtain(x, end, startFold = x) {
    const velvet = x === 0
      ? gradient(x, 0, x + 110, 0, '#250e22', '#751f3d', '#481429', '#b34550', '#281125')
      : '#281125';
    for (let fold = startFold; fold < end; fold += 46) {
      ctx.fillStyle = gradient(fold, 0, fold + 48, 0, '#250e22', '#6c1f3a', '#963043', '#4d172e', '#240e21');
      ctx.beginPath();
      ctx.moveTo(fold, -370);
      ctx.bezierCurveTo(fold + 9, 100, fold + 12, 393, fold - 5, 612);
      ctx.quadraticCurveTo(fold + 20, 633, fold + 42, 615);
      ctx.bezierCurveTo(fold + 54, 381, fold + 58, 50, fold + 49, -370);
      ctx.fill();
    }
    polygon(velvet, x, 265, end, 265, end - 8, 278, x + 5, 282);
    rect(x, 264, end - x, 2, '#bd796a79');
  }

  function valance(end, startX = 53) {
    for (let x = startX; x < end; x += 210) {
      ctx.beginPath();
      ctx.moveTo(x - 125, -330);
      ctx.lineTo(x + 264, -330);
      ctx.lineTo(x + 228, 215);
      ctx.bezierCurveTo(x + 184, 267, x + 38, 274, x - 8, 214);
      ctx.closePath();
      ctx.fillStyle = gradient(0, 50, 0, 270, '#220e22', '#5c1b36', '#47152d', '#873248');
      ctx.fill();
      ctx.strokeStyle = '#bc7b5f78';
      ctx.lineWidth = 1.7;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + 5, 219);
      ctx.bezierCurveTo(x + 58, 253, x + 167, 254, x + 218, 219);
      ctx.strokeStyle = '#ad595390';
      ctx.stroke();
    }
  }

  function zigzag(end, startX = -86) {
    rect(Math.max(0, startX), 613, end - Math.max(0, startX), 850, '#25222c');
    const rows = [613, 628, 650, 682, 728, 793, 882, 990, 1120, 1280];
    const tile = 86;
    const slant = 38;
    ctx.beginPath();
    for (let x = startX; x < end + tile; x += tile) {
      for (let i = 0; i < rows.length - 1; i++) {
        const y = rows[i];
        const next = rows[i + 1];
        const a = x + (i % 2 ? slant : 0);
        const b = x + (i % 2 ? 0 : slant);
        ctx.moveTo(a, y);
        ctx.lineTo(a + tile / 2, y);
        ctx.lineTo(b + tile / 2, next);
        ctx.lineTo(b, next);
        ctx.closePath();
      }
    }
    ctx.fillStyle = '#ded3c9';
    ctx.fill();
    const fillX = Math.max(0, startX);
    rect(fillX, 613, end - fillX, 820, gradient(0, 613, 0, 894, '#4a182510', '#4e283b3b', '#211526b9'));
    rect(fillX, 612, end - fillX, 3, '#af6f628f');
  }

  function sconce(x) {
    glow(x, 429, 97, '#f9a06346');
    polygon('#3c1f2c', x - 18, 408, x + 18, 408, x + 13, 447, x - 13, 447);
    polygon(gradient(0, 408, 0, 449, '#ffe0a2', '#b86651'), x - 14, 412, x + 14, 412, x + 9, 443, x - 9, 443);
    for (const offset of [-8, 0, 8]) line('#703849', 1.4, x + offset, 413, x + offset * .7, 443);
    rect(x - 7, 447, 14, 4, '#bc7a59');
    rect(x - 2, 451, 4, 13, '#ba7556');
  }

  function projector(x, beam, lightLevel = 1) {
    const y = 473;
    if (beam && lightLevel > 0) {
      ctx.save();
      ctx.globalAlpha *= lightLevel;
      const lens = x + 39;
      let edge = [beam.left, beam.bottom, beam.right, beam.bottom];
      if (lens <= beam.left) edge = [beam.left, beam.top, beam.left, beam.bottom];
      else if (lens >= beam.right) edge = [beam.right, beam.top, beam.right, beam.bottom];
      else if (y < beam.top) edge = [beam.left, beam.top, beam.right, beam.top];
      const [ax, ay, bx, by] = edge;
      const light = gradient(lens, y, (ax + bx) / 2, (ay + by) / 2, '#fff1be94', '#ffd9a74f', '#ffe7c03b');
      polygon(light, lens, y - 2, ax, ay, bx, by, lens, y + 4);
      for (let i = 0; i < 22; i++) {
        const t = noise(i + 2400);
        const spread = noise(i + 2560);
        const xSpot = lens + (ax + (bx - ax) * spread - lens) * t;
        const ySpot = y + (ay + (by - ay) * spread - y) * t;
        ellipse(xSpot, ySpot, .55 + noise(i + 2700), .7, '#ffe7bc9c');
      }
      ctx.restore();
    }
    polygon('#2b1a29', x - 40, 500, x + 33, 500, x + 24, 611, x + 37, 621, x - 43, 621, x - 29, 611);
    rect(x - 29, 507, 10, 104, '#784b49');
    rect(x - 17, 512, 2, 95, '#a87460');
    rect(x - 39, 619, 78, 6, '#211824');
    rect(x - 47, 495, 86, 12, '#211825');
    rect(x - 46, 494, 85, 2, '#bd8466');
    rect(x - 35, 456, 65, 39, '#2c2331');
    rect(x - 33, 456, 60, 5, '#a27a68');
    rect(x - 30, 465, 42, 24, '#594252');
    for (let i = 0; i < 5; i++) rect(x - 24, 470 + i * 3.5, 22, 1, '#211c2b');
    rect(x + 24, 466, 16, 15, '#64414a');
    ellipse(x + 39, y + 1, 3.8, 7.2, '#665366');
    ctx.save();
    ctx.globalAlpha *= lightLevel;
    glow(x + 39, y, 27, '#ffe0a56e');
    ellipse(x + 39, y + 1, 3.8, 7.2, '#ffe8bc');
    ctx.restore();
    for (const [dx, dy, radius] of [[-22, 437, 22], [16, 441, 17]]) {
      ellipse(x + dx, dy, radius + 2, radius + 2, '#201921');
      ellipse(x + dx, dy, radius, radius, '#b48d74');
      ellipse(x + dx, dy, radius - 3, radius - 3, '#63515a');
      for (let i = 0; i < 5; i++) {
        const angle = i * Math.PI * 2 / 5;
        ellipse(x + dx + Math.cos(angle) * radius * .56, dy + Math.sin(angle) * radius * .56, radius * .2, radius * .2, '#211b28');
      }
      ellipse(x + dx, dy, 2.8, 2.8, '#d6a686');
    }
  }

  function foyerClock(x, y, progress) {
    ellipse(x, y, 42, 42, '#2a1b2a');
    ellipse(x, y, 38, 38, '#c1976c');
    ellipse(x, y, 33, 33, '#312839');
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6;
      line('#dbbb8e', i % 3 === 0 ? 2.5 : 1, x + Math.cos(angle) * 26, y + Math.sin(angle) * 26,
        x + Math.cos(angle) * 30, y + Math.sin(angle) * 30);
    }
    const minutes = -Math.PI / 3 - progress * Math.PI * 4;
    const hours = Math.PI * .7 - progress * Math.PI * 2;
    line('#f3d5a2', 1.65, x, y, x + Math.cos(minutes) * 25, y + Math.sin(minutes) * 25);
    line('#f3d5a2', 2.6, x, y, x + Math.cos(hours) * 17, y + Math.sin(hours) * 17);
    ellipse(x, y, 2.5, 2.5, '#f3cc91');
  }

  function interior(view, scene, { projection, clockProgress }) {
    ctx.save();
    ctx.translate(scene.start - view.camera, 0);
    const width = scene.length;
    const foyerEnd = scene.engineeringOffset;
    if (view.camera < scene.start + foyerEnd) {
      drawCached('int-0', 0, -320, foyerEnd, 1260, view, () => {
        rect(0, -320, foyerEnd, 960, '#251525');
        curtain(0, foyerEnd);
        valance(foyerEnd);
        zigzag(foyerEnd);
        for (const x of [165, 388, 865, 1150]) sconce(x);
      });
    }
    const engW = width - foyerEnd;
    if (engW > 0 && view.camera + view.width > scene.start + foyerEnd) {
      drawCached('int-1', foyerEnd, -320, engW, 1260, view, () => {
        rect(foyerEnd, -320, engW, 960, '#251525');
        const fold0 = Math.floor((foyerEnd - 10) / 46) * 46;
        curtain(foyerEnd, width, fold0);
        const val0 = 53 + Math.max(0, Math.floor((foyerEnd - 264 - 53) / 210)) * 210;
        valance(width, val0);
        const zig0 = Math.floor((foyerEnd - 86) / 86) * 86;
        zigzag(width, zig0);
        ctx.save();
        ctx.translate(foyerEnd, 0);
        for (const x of [94, 459, 823, 1055]) sconce(x);
        narrative.engineering();
        ctx.restore();
      });
    }
    if (view.camera < scene.start + foyerEnd) {
      foyerClock(282, 392, clockProgress);
    }
    if (projection || view.camera < scene.start + foyerEnd) {
      const offset = view.camera - scene.start;
      const beam = projection && {
        left: offset + projection.left / view.scale,
        right: offset + projection.right / view.scale,
        top: (projection.top - view.offsetY) / view.scale,
        bottom: (projection.bottom - view.offsetY) / view.scale,
      };
      projector(595, beam);
    }
    ctx.restore();
  }

  function threshold(view, scene) {
    const x = scene.end - view.camera;
    rect(x - 13, 240, 24, 374, gradient(x - 13, 0, x + 11, 0, '#db9668', '#7f4a4c', '#42273a'));
    rect(x - 4, 242, 3, 371, '#f2b7808f');
    rect(x - 18, 600, 34, 42, '#4c303d');
    rect(x - 18, 600, 34, 4, '#a76a5e');
    rect(x - 16, 640, 32, 4, '#251d2b');
  }

  function detective(x, direction, phase, walking) {
    const swing = walking ? Math.sin(phase) : 0;
    const bob = walking ? (1 - Math.abs(Math.cos(phase))) * 2 : 0;
    ellipse(x + 3, ground + 2, 30, 5.7, '#1515229d');
    ctx.save();
    ctx.translate(x, ground);
    ctx.scale(direction, 1);

    function leg(hip, stride, color, edge) {
      const footX = hip + stride * 20;
      const footY = -Math.max(0, stride) * 7;
      const kneeX = hip + stride * 11;
      ctx.lineCap = 'round';
      line(edge, 13, hip, -53, kneeX, -28, footX, footY - 6);
      line(color, 9, hip, -52, kneeX, -28, footX, footY - 6);
      polygon('#161720', footX - 5, footY - 8, footX + 4, footY - 8, footX + 12, footY - 4, footX + 11, footY, footX - 7, footY);
      line('#b78b72', 1, footX - 5, footY, footX + 10, footY);
    }

    leg(6, -swing, '#222332', '#4f3a47');
    leg(-4, swing, '#313444', '#997b75');
    ctx.translate(0, -bob);
    polygon('#d0a080', -12, -107, -4, -110, 8, -107, 16, -98, 17, -77, 11, -51, -13, -50, -18, -74, -17, -96);
    polygon('#222736', -11, -105, -3, -108, 7, -104, 14, -98, 15, -76, 10, -53, -12, -52, -16, -74, -15, -95);
    polygon('#475065', -11, -104, -5, -106, -1, -83, -7, -90, -10, -91, -6, -83, -12, -58, -15, -76);
    polygon('#f8e9ce', 0, -108, 10, -105, 13, -97, 7, -82, 2, -92, -2, -105);
    polygon('#963d4f', 5, -102, 10, -102, 9, -98, 9, -87, 6, -81, 4, -86, 6, -98);
    polygon('#151c2a', 12, -104, 15, -96, 12, -87, 7, -81, 11, -96);
    line('#b69b87', 1, 10, -76, 13, -76);
    ellipse(1, -73, 1.2, 1.2, '#d7b196');
    ellipse(0, -64, 1.2, 1.2, '#a58a79');

    const handX = -9 - swing * 12;
    const elbowX = -13 - swing * 5;
    ctx.lineCap = 'round';
    line('#8a6d67', 9.5, -10, -99, elbowX, -83, handX, -67);
    line('#333747', 7, -10, -99, elbowX, -83, handX, -67);
    ellipse(handX, -65, 3.4, 3.9, '#cf9478');
    line('#decbb2', 1.5, handX - 2, -68, handX + 2, -69);

    polygon('#a16b60', 0, -117, 11, -116, 10, -106, 4, -102, -1, -107);
    polygon('#d49d7d', -7, -132, 0, -139, 11, -137, 17, -132, 18, -125, 22, -120, 17, -118, 17, -112, 12, -109, 3, -112, -4, -120);
    polygon('#edb38d', 13, -132, 17, -129, 18, -124, 21, -120, 15, -119, 15, -113, 11, -111, 10, -117);
    polygon('#302432', -7, -115, -10, -124, -11, -133, -7, -138, 2, -141, 12, -141, 18, -138, 16, -134, 8, -133, 3, -129, 2, -121, -2, -119, -2, -114);
    polygon('#4d3741', -10, -132, -5, -138, 4, -140, 15, -138, 10, -136, 2, -136, -5, -131);
    line('#91665e', 1.2, -7, -135, 0, -138, 10, -139);
    ellipse(2, -121, 2.5, 3.6, '#c68b72');
    line('#6d4b4c', 1.1, 12, -127, 17, -128);
    ellipse(15.2, -125, .95, .85, '#33242c');
    line('#894d51', 1, 13, -115, 17, -115);
    ctx.restore();
  }

  let cachedFinishKey = '';
  let cachedFinishGrad = null;

  function finish(view) {
    const top = -view.offsetY / view.scale;
    const bottom = top + view.height / view.scale;
    const key = top.toFixed(1) + ':' + bottom.toFixed(1);
    if (key !== cachedFinishKey || !cachedFinishGrad) {
      cachedFinishKey = key;
      cachedFinishGrad = gradient(0, top, 0, bottom, '#10122383', '#150e1d00', '#150e1d00', '#16142390');
    }
    rect(0, top, view.width, view.height / view.scale, cachedFinishGrad);
    rect(0, top, view.width, view.height / view.scale, grainPattern);
  }

  const api = { rect, polygon, line, ellipse, gradient, glow, ground, drawCached, getCtx: () => ctx };
  const projects = createProjectArtwork(ctx, api);
  const narrative = createNarrativeArtwork(ctx, { ...api, valance, projector });
  return { exterior, interior, threshold, detective, finish, ground, ...projects, ...narrative };
}
