'use strict';

function createProjectArtwork(initialCtx, { rect, polygon, line, ellipse, gradient, glow, ground, drawCached, getCtx }) {
  function room(width, ceiling, wall, trim, floor) {
    rect(0, -900, width, 1510, gradient(0, 25, 0, 620, ceiling, wall, ceiling));
    rect(0, 275, width, 4, trim);
    rect(0, 589, width, 22, ceiling);
    rect(0, 609, width, 3, trim);
    rect(0, 612, width, 700, gradient(0, 612, 0, 880, floor, ceiling));
    for (let x = 0; x < width; x += 116) {
      line('#15192355', 1, x, 612, x - 76, 855);
    }
    for (const y of [ground, 690, 752, 826]) line('#e6b89e26', 1, 0, y, width, y);
  }

  function pool(x, radius, color) {
    glow(x, 420, radius, color);
    ellipse(x, ground - 20, radius * .73, 20, color);
  }

  function cabinet(x, y) {
    rect(x - 6, y - 7, 180, 259, '#211b25');
    rect(x, y, 167, 245, gradient(x, y, x + 167, y + 245, '#725453', '#453239', '#3a2a35'));
    for (let i = 0; i < 4; i++) {
      const top = y + 8 + 58 * i;
      rect(x + 8, top, 151, 49, '#241f28');
      for (let j = 0; j < 5; j++) {
        const left = x + 12 + j * 29;
        const color = ['#785e50', '#b78466', '#535457', '#968174'][(i + j) % 4];
        ellipse(left + 15, top + 28, 12, 16, color);
        ellipse(left + 15, top + 28, 8, 11, '#46363c');
        ellipse(left + 15, top + 28, 2.3, 3.2, color);
      }
      rect(x + 6, top + 48, 155, 4, '#a07862');
    }
    rect(x, y + 242, 167, 4, '#171822');
  }

  function table(x, y, width, top = '#a5785e', leg = '#443039') {
    ellipse(x + width * .5, 617, width * .56, 10, '#100f1a78');
    for (const left of [x + 11, x + width - 25]) {
      rect(left, y + 9, 14, 611 - y, leg);
      rect(left, y + 15, 2, 601 - y, '#e1a98366');
    }
    rect(x + 10, y + 14, width - 20, 18, leg);
    polygon(top, x - 7, y, x + 10, y - 11, x + width - 5, y - 11, x + width + 8, y);
    rect(x - 7, y, width + 15, 5, '#d1a084');
    rect(x - 7, y + 5, width + 15, 7, leg);
  }

  function workbench(x) {
    table(x, 510, 245);
    rect(x + 26, 473, 57, 28, '#392732');
    rect(x + 30, 475, 49, 20, '#715751');
    rect(x + 34, 479, 26, 10, '#c4a47c');
    ellipse(x + 69, 484, 4, 4, '#332932');
    rect(x + 91, 492, 101, 8, '#c6a587');
    for (let j = 0; j < 11; j++) rect(x + 96 + j * 8, 494, 2, 3, '#796459');
    line('#d67863', 2, x + 78, 493, x + 90, 483, x + 110, 483, x + 117, 494);
    line('#acb891', 2, x + 78, 491, x + 92, 470, x + 142, 470, x + 148, 494);
    rect(x + 170, 485, 8, 8, '#6f4d47');
    const c = getCtx();
    c.beginPath();
    c.moveTo(x + 109, 282);
    c.lineTo(x + 109, 365);
    c.strokeStyle = '#302431';
    c.lineWidth = 3;
    c.stroke();
    pool(x + 109, 145, '#e4ad6a32');
    polygon('#322833', x + 83, 384, x + 97, 366, x + 121, 366, x + 136, 384);
    rect(x + 84, 384, 51, 3, '#ffd69c');
  }

  function archive(width, { gateOn, reelProgress }, view) {
    drawCached('arch-bg', 0, -320, width, 1260, view, () => {
      room(width, '#26212c', '#655056', '#aa785e', '#483b43');
      for (const x of [84, 575, 813, 1030]) cabinet(x, 352);
      workbench(297);
      const beam = gradient(488, 393, 567, 415, '#fbd48973', '#db9d5542', '#db9d5500');
      polygon(beam, 488, 391, 566, 360, 566, 443, 488, 399);
      rect(461, 387, 27, 14, '#4a343b');
      rect(485, 390, 4, 8, '#ffcf96');
      const reflection = gradient(0, 647, 0, 685, '#b37f5844', '#674a6600');
      rect(0, 647, width, 38, reflection);
    });
    if (gateOn) glow(471, 478, 37, '#ffbf6fb9');
    ellipse(471, 479, 6, 7, gateOn ? '#ffe2a3' : '#7c625a');
    const pose = reelPose(reelProgress);
    const y = 410 + pose.drop * 60;
    const c = getCtx();
    c.save();
    c.globalAlpha = pose.opacity;
    ellipse(535, y, 16, 16, '#b78966');
    ellipse(535, y, 13, 13, '#5d4647');
    for (let i = 0; i < 5; i++) {
      const angle = i * 2 * Math.PI / 5 + reelProgress * Math.PI * 4;
      ellipse(535 + Math.cos(angle) * 7, y + Math.sin(angle) * 7, 2.8, 2.8, '#251e2c');
    }
    ellipse(535, y, 2, 2, '#f0bd85');
    c.restore();
  }

  function monitor(x, y, intensity) {
    glow(x + 31, y + 25, 51, `rgba(135, 214, 188, ${.06 + intensity * .19})`);
    rect(x, y, 65, 43, '#1c272b');
    rect(x + 1, y + 1, 63, 3, '#839188');
    rect(x + 5, y + 5, 55, 30, intensity > .5 ? '#8ebcb0' : '#486d67');
    for (let i = 0; i < 3; i++) rect(x + 12, y + 11 + i * 6, [31, 19, 24][i], 1.4, '#e0efc19c');
    rect(x + 29, y + 42, 7, 9, '#485a56');
    rect(x + 20, y + 50, 25, 4, '#252e2d');
  }

  function workshop(width, { workshopLight }, view) {
    const practice = workshopLight;
    const explain = 1 - practice;
    drawCached('work-bg', 0, -320, width, 1260, view, () => {
      room(width, '#212a2d', '#4d6660', '#87a38b', '#3a4948');
      for (let x = 92; x < width; x += 148) rect(x, 280, 1, 303, '#8daf9c30');
      rect(135, 342, 312, 145, '#293537');
      rect(140, 347, 302, 135, '#b5b195');
      table(190, 529, 167, '#8d7a62', '#344445');
      table(487, 521, 466, '#8d7a62', '#344445');
      for (const x of [517, 650, 783]) {
        polygon('#aaa28c', x - 4, 514, x + 54, 514, x + 61, 518, x - 9, 518);
        rect(x + 66, 512, 10, 4, '#c6bc9b');
      }
      for (let x = 10; x < 96; x += 18) {
        rect(x, -320, 25, 928, gradient(x, 0, x + 25, 0, '#37212d', '#773c48', '#37212d'));
      }
      line('#c38868', 2, 11, 508, 102, 508);
    });
    pool(283, 205, `rgba(243, 219, 155, ${.035 + explain * .25})`);
    pool(711, 225, `rgba(151, 233, 201, ${.035 + practice * .25})`);
    rect(146, 353, 290, 123, `rgba(250, 230, 174, ${.12 + explain * .72})`);
    rect(164, 375, 135, 7, '#4c5e5b93');
    rect(164, 390, 98, 3, '#4c5e5b82');
    const c = getCtx();
    c.strokeStyle = '#536f66';
    c.lineWidth = 2;
    c.strokeRect(168, 421, 51, 28);
    c.strokeRect(252, 421, 51, 28);
    c.strokeRect(336, 421, 51, 28);
    line('#536f66', 2, 219, 435, 252, 435);
    line('#536f66', 2, 303, 435, 336, 435);
    for (const x of [517, 650, 783]) {
      monitor(x, 452, practice);
    }
  }

  function toolsWall(x, y) {
    rect(x, y, 235, 124, '#252d36');
    rect(x + 3, y + 3, 229, 118, '#47525a');
    for (let col = 0; col < 14; col++) {
      for (let row = 0; row < 6; row++) ellipse(x + 12 + 16 * col, y + 13 + 17 * row, 1.25, 1.25, '#29333c');
    }
    line('#c2b8a3', 5, x + 33, y + 43, x + 70, y + 80);
    ellipse(x + 31, y + 42, 9, 9, '#c2b8a3');
    ellipse(x + 31, y + 42, 5, 5, '#47525a');
    line('#cdb294', 4, x + 94, y + 35, x + 122, y + 80);
    rect(x + 89, y + 29, 11, 17, '#a46350');
    rect(x + 147, y + 46, 50, 26, '#b4a78f');
    for (let i = 0; i < 6; i++) rect(x + 151 + i * 7, y + 46, 1, 6, '#62636b');
  }

  function lab(width, _state, view) {
    drawCached('lab-bg', 0, -320, width, 1260, view, () => {
      room(width, '#232a37', '#4a5663', '#8698a5', '#434858');
      for (let x = 100; x < width; x += 330) {
        rect(x, 276, 4, 315, '#a4b2c02e');
        toolsWall(x + 38, 333);
      }
      pool(483, 225, '#c7d6ec37');
      table(319, 516, 348, '#a59682', '#34424c');
      polygon('#bfb39c', 327, 508, 364, 480, 631, 480, 659, 508);
      line('#e0caaa', 2, 327, 508, 659, 508, 631, 480);
      const c = getCtx();
      c.beginPath();
      c.moveTo(349, 502);
      c.bezierCurveTo(407, 502, 415, 480, 461, 485);
      c.bezierCurveTo(500, 488, 553, 513, 620, 488);
      c.lineWidth = 3;
      c.strokeStyle = '#24242a';
      c.stroke();
      rect(411, 281, 137, 7, '#b3bdc1');
      rect(418, 287, 123, 3, '#e2e5d4');
    });
  }

  function place(painter) {
    return (view, scene, state) => {
      const c = getCtx();
      c.save();
      c.translate(scene.start - view.camera, 0);
      painter(scene.length, state, view);
      c.restore();
    };
  }

  function passage(view, scene) {
    const x = scene.end - view.camera;
    rect(x - 18, -600, 35, 1215, gradient(x - 18, 0, x + 17, 0, '#72515a', '#382733', '#231f2c'));
    rect(x - 13, -600, 2, 1215, '#ce9b7a72');
    rect(x - 21, 602, 39, 20, '#332730');
    rect(x - 21, 602, 39, 3, '#8d6a64');
  }

  return { archive: place(archive), workshop: place(workshop), lab: place(lab), passage };
}
