/**
 * High-DPI Canvas 2D scientific instrument renderers for the Interactive Engineering Lab.
 * All geometry adapts to CSS container dimensions cleanly and reads only real engine state.
 */

import { PIPELINE_STAGES } from "./pipeline-engine.mjs?v=1";

const PALETTE = {
  bg: "#0e0d16",
  panel: "#13121d",
  grid: "#211e30",
  line: "#37324a",
  muted: "#9d94b0",
  ink: "#f6eee0",
  gold: "#efc58b",
  blue: "#9ac5ec",
  copper: "#f1a773",
  green: "#7fd4a1",
  crimson: "#d97c89"
};

function setupCanvas(canvas, fallbackW = 720, fallbackH = 380) {
  if (!canvas) return null;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(240, Math.round(rect.width || canvas.clientWidth || fallbackW));
  const h = Math.max(160, Math.round(rect.height || canvas.clientHeight || fallbackH));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const pxW = Math.round(w * dpr);
  const pxH = Math.round(h * dpr);
  if (canvas.width !== pxW || canvas.height !== pxH) {
    canvas.width = pxW;
    canvas.height = pxH;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  return { ctx, w, h };
}

function drawMicroGrid(ctx, w, h, step = 28) {
  ctx.strokeStyle = PALETTE.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = step; x < w; x += step) {
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, h);
  }
  for (let y = step; y < h; y += step) {
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(w, y + 0.5);
  }
  ctx.stroke();
}

function roundBox(ctx, x, y, w, h, r = 6) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/* ============================================================================
 * 1. EVENT-DRIVEN EDGE PIPELINE SCHEMATIC
 * ==========================================================================*/
export function drawPipelineSchematic(canvas, state, pulseT = 1) {
  const frame = setupCanvas(canvas, 760, 320);
  if (!frame) return;
  const { ctx, w, h } = frame;
  drawMicroGrid(ctx, w, h, 32);

  const count = PIPELINE_STAGES.length;
  const activeKinds = new Set(state.packets.map(p => p.status));
  const t = Math.min(1, Math.max(0, pulseT));

  // Compact 2-row 3-over-2 schematic on narrow mobile widths (< 500px) to avoid node collisions
  if (w < 500) {
    const colGap = 12;
    const marginX = 14;
    const nodeW = Math.floor((w - marginX * 2 - colGap * 2) / 3);
    const nodeH = 46;
    const r1Y = 78;
    const r2Y = 186;
    const colsX = [
      marginX + nodeW / 2,
      marginX + nodeW * 1.5 + colGap,
      marginX + nodeW * 2.5 + colGap * 2
    ];
    const pts = [
      { x: colsX[0], y: r1Y },
      { x: colsX[1], y: r1Y },
      { x: colsX[2], y: r1Y },
      { x: colsX[1], y: r2Y },
      { x: colsX[2], y: r2Y }
    ];

    ctx.strokeStyle = PALETTE.line;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    ctx.lineTo(pts[2].x, pts[2].y);
    ctx.lineTo(pts[2].x, (r1Y + r2Y) / 2);
    ctx.lineTo(pts[3].x, (r1Y + r2Y) / 2);
    ctx.lineTo(pts[3].x, pts[3].y);
    ctx.lineTo(pts[4].x, pts[4].y);
    ctx.stroke();

    ctx.font = "500 9px 'JetBrains Mono', monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = PALETTE.copper;
    ctx.fillText(`RETRY / DLQ (${state.stats.deadLetter})`, pts[0].x + 12, r2Y + 42);
    ctx.fillStyle = PALETTE.blue;
    ctx.fillText(`DEDUPE (${state.stats.deduped})`, pts[2].x, r1Y + nodeH / 2 + 16);

    PIPELINE_STAGES.forEach((stage, i) => {
      const p = pts[i];
      let stroke = PALETTE.line;
      if (i === 4 && activeKinds.has("delivered")) stroke = PALETTE.green;
      else if (i === 2 && (activeKinds.has("deduped") || activeKinds.has("delivered"))) stroke = PALETTE.blue;
      else if (i === 1 && (activeKinds.has("error") || activeKinds.has("retry"))) stroke = activeKinds.has("error") ? PALETTE.crimson : PALETTE.gold;
      else if (state.runCount > 0) stroke = PALETTE.gold;

      roundBox(ctx, p.x - nodeW / 2, p.y - nodeH / 2, nodeW, nodeH, 6);
      ctx.fillStyle = PALETTE.panel;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = stroke;
      ctx.stroke();

      ctx.fillStyle = stroke === PALETTE.line ? PALETTE.muted : stroke;
      ctx.font = "600 9px 'JetBrains Mono', monospace";
      ctx.fillText(`0${i + 1}`, p.x, p.y - 5);
      ctx.fillStyle = PALETTE.ink;
      ctx.font = "500 9.5px 'JetBrains Mono', monospace";
      ctx.fillText(stage.short, p.x, p.y + 11);
    });

    state.packets.slice(0, 5).forEach((pkt, idx) => {
      const dest = Math.min(4, pkt.toStage ?? 4);
      const exactIdx = Math.min(dest, t * dest);
      const i0 = Math.floor(exactIdx);
      const i1 = Math.min(4, i0 + 1);
      const frac = exactIdx - i0;
      const px = pts[i0].x + (pts[i1].x - pts[i0].x) * frac + (idx % 3 - 1) * 4;
      const py = pts[i0].y + (pts[i1].y - pts[i0].y) * frac + (idx % 2 === 0 ? -4 : 4);
      const col = pkt.status === "delivered" ? PALETTE.green
        : pkt.status === "deduped" ? PALETTE.blue
        : pkt.status === "retry" ? PALETTE.gold : PALETTE.crimson;
      ctx.beginPath();
      ctx.arc(px, py, 4, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.strokeStyle = PALETTE.bg;
      ctx.lineWidth = 1.25;
      ctx.stroke();
    });

    ctx.textAlign = "left";
    ctx.font = "500 10px 'JetBrains Mono', monospace";
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`EDGE PIPELINE · RUNS: ${state.runCount}`, 14, 20);
    return;
  }

  const approxSpan = Math.max(120, w - 120);
  const nodeW = Math.min(110, Math.max(54, approxSpan / (count * 1.28)));
  const nodeH = 54;
  const padX = Math.max(56, Math.round(nodeW / 2 + 18));
  const spanW = Math.max(80, w - padX * 2);
  const mainY = Math.round(h * 0.42);
  const xs = PIPELINE_STAGES.map((_, i) => padX + (spanW * i) / (count - 1));

  // Main trunk bus
  ctx.strokeStyle = PALETTE.line;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(xs[0], mainY);
  ctx.lineTo(xs[count - 1], mainY);
  ctx.stroke();

  // Branch paths: retry loop under stage 1, dedupe sink under stage 2, DLQ under stage 1->right
  const retryY = mainY + 78;
  const sinkY = mainY + 78;
  ctx.save();
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = "#4b3e33";
  ctx.beginPath();
  ctx.moveTo(xs[1], mainY + nodeH / 2);
  ctx.bezierCurveTo(xs[1] + 42, retryY + 14, xs[1] - 42, retryY + 14, xs[1], mainY + nodeH / 2);
  ctx.stroke();

  // Dedupe sink drop line from stage 2
  ctx.strokeStyle = "#314357";
  ctx.beginPath();
  ctx.moveTo(xs[2], mainY + nodeH / 2);
  ctx.lineTo(xs[2], sinkY);
  ctx.stroke();
  ctx.restore();

  // Sink labels
  ctx.font = "500 10px 'JetBrains Mono', monospace";
  ctx.textAlign = "center";
  ctx.fillStyle = PALETTE.copper;
  ctx.fillText("EXP. BACKOFF RETRY", xs[1], retryY + 26);
  ctx.fillStyle = PALETTE.blue;
  ctx.fillText(`KV DEDUPE SINK (${state.stats.deduped})`, xs[2], sinkY + 16);
  ctx.fillStyle = PALETTE.crimson;
  ctx.fillText(`DLQ (${state.stats.deadLetter})`, xs[0] + (xs[1] - xs[0]) * 0.35, retryY + 26);

  // Determine highlighted stages from latest run packets
  PIPELINE_STAGES.forEach((stage, i) => {
    const x = xs[i] - nodeW / 2;
    const y = mainY - nodeH / 2;
    let stroke = PALETTE.line;
    if (i === 4 && activeKinds.has("delivered")) stroke = PALETTE.green;
    else if (i === 2 && (activeKinds.has("deduped") || activeKinds.has("delivered"))) stroke = PALETTE.blue;
    else if (i === 1 && (activeKinds.has("error") || activeKinds.has("retry"))) stroke = activeKinds.has("error") ? PALETTE.crimson : PALETTE.gold;
    else if (state.runCount > 0) stroke = PALETTE.gold;

    roundBox(ctx, x, y, nodeW, nodeH, 6);
    ctx.fillStyle = PALETTE.panel;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = stroke;
    ctx.stroke();

    ctx.fillStyle = stroke === PALETTE.line ? PALETTE.muted : stroke;
    ctx.font = "600 10px 'JetBrains Mono', monospace";
    ctx.textAlign = "center";
    ctx.fillText(`0${i + 1} · ${stage.short}`, xs[i], mainY - 4);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = "500 10.5px 'JetBrains Mono', monospace";
    const compactLabel = stage.id === "diff" ? "KV Snapshot" : stage.label;
    const sub = compactLabel.length > 14 && nodeW < 105 ? stage.short : compactLabel;
    ctx.fillText(sub, xs[i], mainY + 14);
  });

  // Animated discrete event packets (clear output sink rail for delivered tokens!)
  let deliveredIdx = 0;
  state.packets.slice(0, 6).forEach((pkt, idx) => {
    const startX = xs[0];
    const endX = xs[pkt.toStage] ?? xs[4];
    const laneOffset = (idx % 3 - 1) * 7;
    let px = startX + (endX - startX) * t;
    let py = mainY + laneOffset;
    let col = PALETTE.green;

    if (pkt.status === "delivered") {
      if (t > 0.72) {
        const dropT = (t - 0.72) / 0.28;
        px = xs[4];
        py = mainY + nodeH / 2 + 12 + dropT * (deliveredIdx * 16 + 10);
      }
      deliveredIdx += 1;
    } else if (pkt.status === "deduped") {
      col = PALETTE.blue;
      if (t > 0.62) {
        const dropT = (t - 0.62) / 0.38;
        px = xs[2];
        py = mainY + dropT * (sinkY - mainY - 8);
      } else {
        px = xs[0] + (xs[2] - xs[0]) * (t / 0.62);
      }
    } else if (pkt.status === "retry") {
      col = PALETTE.gold;
      const loopT = Math.sin(t * Math.PI);
      px = xs[1] + Math.cos(t * Math.PI * 2) * 18;
      py = mainY + 26 + loopT * 42;
    } else if (pkt.status === "error") {
      col = PALETTE.crimson;
      px = xs[0] + (xs[1] - xs[0]) * Math.min(1, t * 1.1) * 0.45;
      py = mainY + Math.pow(t, 1.3) * 62;
    }

    ctx.beginPath();
    ctx.arc(px, py, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.strokeStyle = PALETTE.bg;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    if (t > 0.78) {
      ctx.font = "500 9px 'JetBrains Mono', monospace";
      ctx.fillStyle = col;
      ctx.textAlign = pkt.status === "delivered" ? "right" : "center";
      ctx.fillText(pkt.label, pkt.status === "delivered" ? px - 10 : px, pkt.status === "delivered" ? py + 3 : py - 10);
    }
  });

  // Top telemetry header inside schematic
  ctx.textAlign = "left";
  ctx.font = "500 10px 'JetBrains Mono', monospace";
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`EDGE PIPELINE · RUNS: ${state.runCount} · SIMULATED WORKER RUNTIME`, 16, 20);
}

/* ============================================================================
 * 2. MACHINE LEARNING FIELD & ARCHITECTURE
 * ==========================================================================*/
export function mlCanvasToDomain(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const pad = 28;
  const usableW = Math.max(10, rect.width - pad * 2);
  const usableH = Math.max(10, rect.height - pad * 2);
  const rx = (clientX - rect.left - pad) / usableW;
  const ry = (clientY - rect.top - pad) / usableH;
  const x = Math.max(-2.45, Math.min(2.45, -2.5 + rx * 5.0));
  const y = Math.max(-2.45, Math.min(2.45, 2.5 - ry * 5.0));
  return { x: Number(x.toFixed(2)), y: Number(y.toFixed(2)) };
}

export function drawMlField(canvas, model, predictFn) {
  const frame = setupCanvas(canvas, 380, 320);
  if (!frame) return;
  const { ctx, w, h } = frame;
  const pad = 28;
  const fw = w - pad * 2;
  const fh = h - pad * 2;

  const toPxX = vx => pad + ((vx + 2.5) / 5.0) * fw;
  const toPxY = vy => pad + ((2.5 - vy) / 5.0) * fh;

  // 28x28 probability grid
  const N = 28;
  const cw = fw / N;
  const ch = fh / N;
  const vals = Array.from({ length: N + 1 }, (_, gx) =>
    Array.from({ length: N + 1 }, (_, gy) => {
      const vx = -2.5 + (gx / N) * 5.0;
      const vy = 2.5 - (gy / N) * 5.0;
      return predictFn(model, vx, vy).p;
    })
  );

  for (let gx = 0; gx < N; gx++) {
    for (let gy = 0; gy < N; gy++) {
      const p = (vals[gx][gy] + vals[gx + 1][gy] + vals[gx][gy + 1] + vals[gx + 1][gy + 1]) * 0.25;
      const conf = Math.min(1, Math.abs(p - 0.5) * 2);
      ctx.fillStyle = p >= 0.5
        ? `rgba(154, 197, 236, ${(0.06 + conf * 0.26).toFixed(3)})`
        : `rgba(241, 167, 115, ${(0.06 + conf * 0.26).toFixed(3)})`;
      ctx.fillRect(pad + gx * cw, pad + gy * ch, cw + 0.6, ch + 0.6);
    }
  }

  // Coordinate frame & axes
  ctx.strokeStyle = PALETTE.line;
  ctx.lineWidth = 1;
  ctx.strokeRect(pad, pad, fw, fh);
  ctx.strokeStyle = "#29253a";
  ctx.beginPath();
  ctx.moveTo(pad, toPxY(0));
  ctx.lineTo(pad + fw, toPxY(0));
  ctx.moveTo(toPxX(0), pad);
  ctx.lineTo(toPxX(0), pad + fh);
  ctx.stroke();

  // Marching-squares p=0.5 iso-contour segments (renders both linear and curved boundaries cleanly)
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let gx = 0; gx < N; gx++) {
    for (let gy = 0; gy < N; gy++) {
      const tl = vals[gx][gy] - 0.5;
      const tr = vals[gx + 1][gy] - 0.5;
      const br = vals[gx + 1][gy + 1] - 0.5;
      const bl = vals[gx][gy + 1] - 0.5;
      const x0 = pad + gx * cw;
      const y0 = pad + gy * ch;
      const hits = [];
      const interp = (a, b) => a / (a - b || 1e-6);
      if (tl * tr < 0) hits.push([x0 + interp(tl, tr) * cw, y0]);
      if (tr * br < 0) hits.push([x0 + cw, y0 + interp(tr, br) * ch]);
      if (br * bl < 0) hits.push([x0 + (1 - interp(br, bl)) * cw, y0 + ch]);
      if (bl * tl < 0) hits.push([x0, y0 + (1 - interp(bl, tl)) * ch]);
      if (hits.length >= 2) {
        ctx.moveTo(hits[0][0], hits[0][1]);
        ctx.lineTo(hits[1][0], hits[1][1]);
      }
    }
  }
  ctx.stroke();

  // Points
  for (const pt of model.points) {
    const px = toPxX(pt.x);
    const py = toPxY(pt.y);
    const pred = predictFn(model, pt.x, pt.y).p >= 0.5 ? 1 : 0;
    if (pred !== pt.label) {
      ctx.beginPath();
      ctx.arc(px, py, 8.5, 0, Math.PI * 2);
      ctx.strokeStyle = PALETTE.crimson;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(px, py, 5.2, 0, Math.PI * 2);
    ctx.fillStyle = pt.label === 1 ? PALETTE.blue : PALETTE.copper;
    ctx.fill();
    ctx.strokeStyle = PALETTE.bg;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  ctx.font = "500 9.5px 'JetBrains Mono', monospace";
  ctx.fillStyle = PALETTE.gold;
  ctx.textAlign = "left";
  ctx.fillText("DECISION SURFACE", pad, 17);
  ctx.textAlign = "right";
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText("C0 / C1 · p=0.5", pad + fw, 17);
}

export function drawMlNetworkAndCurves(canvas, model) {
  const frame = setupCanvas(canvas, 380, 320);
  if (!frame) return;
  const { ctx, w, h } = frame;
  drawMicroGrid(ctx, w, h, 30);

  const splitY = Math.round(h * 0.53);

  // Top Half: Network weight & activation graph
  ctx.font = "500 10px 'JetBrains Mono', monospace";
  ctx.fillStyle = PALETTE.gold;
  ctx.textAlign = "left";
  ctx.fillText(model.arch === "mlp" ? "MLP 2 -> 6 (TANH) -> 1 (SIGMOID)" : "LINEAR LOGISTIC 2 -> 1", 14, 18);

  const inX = 52;
  const hidX = Math.round(w * 0.48);
  const outX = w - 52;
  const inYs = [splitY * 0.38, splitY * 0.72];

  if (model.arch === "linear") {
    const weights = [model.linear.wx, model.linear.wy];
    inYs.forEach((y, i) => {
      const wt = weights[i];
      ctx.strokeStyle = wt >= 0 ? PALETTE.blue : PALETTE.copper;
      ctx.lineWidth = Math.min(5, Math.max(1, Math.abs(wt) * 1.8));
      ctx.beginPath();
      ctx.moveTo(inX, y);
      ctx.lineTo(outX, splitY * 0.55);
      ctx.stroke();
    });
  } else {
    const m = model.mlp;
    const hidYs = Array.from({ length: m.hiddenCount }, (_, j) => 30 + ((splitY - 44) * j) / (m.hiddenCount - 1));
    hidYs.forEach((hy, j) => {
      inYs.forEach((iy, i) => {
        const wt = m.w1[j][i];
        ctx.strokeStyle = wt >= 0 ? "rgba(154,197,236,0.55)" : "rgba(241,167,115,0.55)";
        ctx.lineWidth = Math.min(3.4, Math.max(0.7, Math.abs(wt) * 1.1));
        ctx.beginPath();
        ctx.moveTo(inX, iy);
        ctx.lineTo(hidX, hy);
        ctx.stroke();
      });
      const outW = m.w2[j];
      ctx.strokeStyle = outW >= 0 ? PALETTE.blue : PALETTE.copper;
      ctx.lineWidth = Math.min(3.8, Math.max(0.8, Math.abs(outW) * 1.25));
      ctx.beginPath();
      ctx.moveTo(hidX, hy);
      ctx.lineTo(outX, splitY * 0.55);
      ctx.stroke();

      const act = m.lastHidden[j] ?? 0;
      ctx.beginPath();
      ctx.arc(hidX, hy, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(239, 197, 139, ${(0.22 + act * 0.78).toFixed(2)})`;
      ctx.fill();
      ctx.strokeStyle = PALETTE.line;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    });
  }

  ["x₁", "x₂"].forEach((lbl, i) => {
    ctx.beginPath();
    ctx.arc(inX, inYs[i], 9, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.panel;
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = PALETTE.ink;
    ctx.textAlign = "center";
    ctx.fillText(lbl, inX, inYs[i] + 3.5);
  });

  ctx.beginPath();
  ctx.arc(outX, splitY * 0.55, 11, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.panel;
  ctx.fill();
  ctx.strokeStyle = PALETTE.blue;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = "center";
  ctx.fillText("ŷ", outX, splitY * 0.55 + 3.5);

  // Bottom Half: Real loss & accuracy trajectories
  const px = 38;
  const pw = w - 52;
  const py = splitY + 14;
  const ph = h - py - 24;
  ctx.strokeStyle = PALETTE.line;
  ctx.lineWidth = 1;
  ctx.strokeRect(px, py, pw, ph);

  ctx.textAlign = "left";
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText("1.0", 8, py + 8);
  ctx.fillText("0.0", 8, py + ph);
  ctx.fillStyle = PALETTE.blue;
  ctx.fillText(`ACC ${Math.round(model.metrics.accuracy * 100)}%`, px, h - 7);
  ctx.textAlign = "center";
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`EPOCH ${model.epoch}`, px + pw * 0.5, h - 7);
  ctx.textAlign = "right";
  ctx.fillStyle = PALETTE.copper;
  ctx.fillText(`LOSS ${model.metrics.loss.toFixed(3)}`, w - 16, h - 7);

  if (model.history.length > 1) {
    for (const [key, color] of [["loss", PALETTE.copper], ["accuracy", PALETTE.blue]]) {
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      model.history.forEach((pt, idx) => {
        const x = px + (idx / (model.history.length - 1)) * pw;
        const val = Math.min(1, Math.max(0, pt[key]));
        const y = py + ph - val * ph;
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    }
  }
}

/* ============================================================================
 * 3. 8-BIT VIRTUAL CPU DATAPATH & BUS SCHEMATIC
 * ==========================================================================*/
export function drawCpuDatapath(canvas, cpu) {
  const frame = setupCanvas(canvas, 760, 320);
  if (!frame) return;
  const { ctx, w, h } = frame;
  drawMicroGrid(ctx, w, h, 30);

  const stage = cpu.bus.stage;
  const busActiveAddr = stage === "FETCH" || stage === "EXECUTE" || stage === "WRITEBACK";
  const busActiveData = stage === "FETCH" || stage === "EXECUTE" || stage === "WRITEBACK";
  ctx.font = "500 10px 'JetBrains Mono', monospace";
  ctx.textAlign = "left";

  if (w < 540) {
    // Mobile 2x2 architectural schematic (prevents column overlap at 320px-430px)
    const pad = 10;
    const gap = 8;
    const colW = Math.floor((w - pad * 2 - gap) / 2);
    const x0 = pad;
    const x1 = pad + colW + gap;
    const topY = 34;
    const rowH = Math.floor((h - 60 - gap) / 2);
    const botY = topY + rowH + gap;

    ctx.fillStyle = busActiveAddr ? PALETTE.gold : PALETTE.muted;
    ctx.fillText(`ADDR: 0x0${(cpu.bus.addr & 0x0f).toString(16).toUpperCase()}`, pad, 18);
    ctx.textAlign = "right";
    ctx.fillStyle = busActiveData ? PALETTE.blue : PALETTE.muted;
    ctx.fillText(`DATA: 0x${(cpu.bus.data & 0xff).toString(16).toUpperCase().padStart(2, "0")}`, w - pad, 18);
    ctx.textAlign = "left";

    // Top-Left: Control Unit
    roundBox(ctx, x0, topY, colW, rowH, 5);
    ctx.fillStyle = PALETTE.panel; ctx.fill();
    ctx.strokeStyle = stage === "FETCH" || stage === "DECODE" ? PALETTE.gold : PALETTE.line;
    ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = PALETTE.gold; ctx.fillText("CONTROL", x0 + 8, topY + 15);
    ctx.fillStyle = PALETTE.ink; ctx.fillText(`PC 0x0${(cpu.pc & 0x0f).toString(16).toUpperCase()} IR ${cpu.ir.toString(16).toUpperCase().padStart(2, "0")}`, x0 + 8, topY + 33);
    ctx.fillStyle = PALETTE.blue; ctx.fillText(stage, x0 + 8, topY + 51);
    ctx.fillStyle = PALETTE.muted; ctx.fillText(`CYC ${cpu.cycles} Z${cpu.flags.Z ? 1 : 0}C${cpu.flags.C ? 1 : 0}`, x0 + 8, topY + 69);

    // Top-Right: Register Bank
    roundBox(ctx, x1, topY, colW, rowH, 5);
    ctx.fillStyle = PALETTE.panel; ctx.fill();
    ctx.strokeStyle = stage === "WRITEBACK" && cpu.bus.writeReg !== -1 ? PALETTE.green : PALETTE.line;
    ctx.stroke();
    ctx.fillStyle = PALETTE.gold; ctx.fillText("REGISTERS", x1 + 8, topY + 15);
    cpu.regs.forEach((v, idx) => {
      ctx.fillStyle = stage === "WRITEBACK" && cpu.bus.writeReg === idx ? PALETTE.green : PALETTE.ink;
      ctx.fillText(`R${idx}: 0x${v.toString(16).toUpperCase().padStart(2, "0")} (${v})`, x1 + 8, topY + 32 + idx * 14);
    });

    // Bottom-Left: ALU
    roundBox(ctx, x0, botY, colW, rowH, 5);
    ctx.fillStyle = PALETTE.panel; ctx.fill();
    ctx.strokeStyle = stage === "EXECUTE" ? PALETTE.gold : PALETTE.line;
    ctx.stroke();
    ctx.fillStyle = PALETTE.gold; ctx.fillText(`ALU ${cpu.bus.aluOp}`, x0 + 8, botY + 15);
    ctx.fillStyle = PALETTE.ink; ctx.fillText(`A=${cpu.bus.aluA} B=${cpu.bus.aluB}`, x0 + 8, botY + 35);
    ctx.fillStyle = PALETTE.blue; ctx.fillText(`OUT=${cpu.bus.aluOut} (0x${(cpu.bus.aluOut & 0xff).toString(16).toUpperCase().padStart(2, "0")})`, x0 + 8, botY + 55);

    // Bottom-Right: Compact RAM summary (4x4 hex bytes)
    roundBox(ctx, x1, botY, colW, rowH, 5);
    ctx.fillStyle = PALETTE.panel; ctx.fill();
    ctx.strokeStyle = stage === "WRITEBACK" && cpu.bus.writeRam !== -1 ? PALETTE.green : PALETTE.line;
    ctx.stroke();
    ctx.fillStyle = PALETTE.gold; ctx.fillText("RAM 00–0F", x1 + 8, botY + 15);
    const cellStep = Math.floor((colW - 14) / 4);
    for (let i = 0; i < 16; i++) {
      const c = i % 4;
      const r = Math.floor(i / 4);
      ctx.fillStyle = i === (cpu.bus.addr & 0x0f) ? PALETTE.gold : i >= 12 ? PALETTE.blue : PALETTE.muted;
      ctx.fillText(cpu.ram[i].toString(16).toUpperCase().padStart(2, "0"), x1 + 8 + c * cellStep, botY + 33 + r * 15);
    }
    return;
  }

  const pad = 20;
  const colW = Math.floor((w - pad * 4) / 3);
  const cuX = pad;
  const midX = pad * 2 + colW;
  const ramX = pad * 3 + colW * 2;

  // Bus traces (Address Bus top, Data Bus bottom)
  const addrBusY = 48;
  const dataBusY = h - 26;

  ctx.strokeStyle = busActiveAddr ? PALETTE.gold : PALETTE.line;
  ctx.lineWidth = busActiveAddr ? 2.4 : 1.2;
  ctx.beginPath();
  ctx.moveTo(cuX + colW * 0.5, addrBusY);
  ctx.lineTo(ramX + colW * 0.5, addrBusY);
  ctx.stroke();
  ctx.fillStyle = busActiveAddr ? PALETTE.gold : PALETTE.muted;
  ctx.fillText(`ADDRESS BUS -> 0x0${(cpu.bus.addr & 0x0f).toString(16).toUpperCase()}`, midX, addrBusY - 8);

  ctx.strokeStyle = busActiveData ? PALETTE.blue : PALETTE.line;
  ctx.lineWidth = busActiveData ? 2.4 : 1.2;
  ctx.beginPath();
  ctx.moveTo(cuX + colW * 0.5, dataBusY);
  ctx.lineTo(ramX + colW * 0.5, dataBusY);
  ctx.stroke();
  ctx.fillStyle = busActiveData ? PALETTE.blue : PALETTE.muted;
  ctx.fillText(`DATA BUS -> 0x${(cpu.bus.data & 0xff).toString(16).toUpperCase().padStart(2, "0")} (${cpu.bus.data & 0xff})`, midX, dataBusY - 8);

  // Control Unit block (left)
  const boxTop = 74;
  const boxH = h - 122;
  roundBox(ctx, cuX, boxTop, colW, boxH, 6);
  ctx.fillStyle = PALETTE.panel;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = stage === "FETCH" || stage === "DECODE" ? PALETTE.gold : PALETTE.line;
  ctx.stroke();

  ctx.fillStyle = PALETTE.gold;
  ctx.fillText("CONTROL UNIT", cuX + 12, boxTop + 20);
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(`PC : 0x0${(cpu.pc & 0x0f).toString(16).toUpperCase()}`, cuX + 12, boxTop + 48);
  ctx.fillText(`IR : 0x${(cpu.ir & 0xff).toString(16).toUpperCase().padStart(2, "0")}`, cuX + 12, boxTop + 68);
  ctx.fillStyle = PALETTE.blue;
  ctx.fillText(`PHASE: ${stage}`, cuX + 12, boxTop + 94);
  ctx.fillStyle = cpu.halted ? PALETTE.green : PALETTE.muted;
  ctx.fillText(`CYCLES: ${cpu.cycles} · RET: ${cpu.instructionsRetired}`, cuX + 12, boxTop + 116);
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(`FLAGS: Z=${cpu.flags.Z ? 1 : 0} C=${cpu.flags.C ? 1 : 0} N=${cpu.flags.N ? 1 : 0}`, cuX + 12, boxTop + 142);

  // Registers & ALU (center)
  const regH = Math.floor((boxH - 12) * 0.52);
  roundBox(ctx, midX, boxTop, colW, regH, 6);
  ctx.fillStyle = PALETTE.panel;
  ctx.fill();
  ctx.strokeStyle = stage === "WRITEBACK" && cpu.bus.writeReg !== -1 ? PALETTE.green : PALETTE.line;
  ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText("REGISTER BANK", midX + 12, boxTop + 18);
  cpu.regs.forEach((val, idx) => {
    const ry = boxTop + 38 + idx * 14;
    const isWritten = stage === "WRITEBACK" && cpu.bus.writeReg === idx;
    ctx.fillStyle = isWritten ? PALETTE.green : PALETTE.ink;
    ctx.fillText(`R${idx}  0x${val.toString(16).toUpperCase().padStart(2, "0")}  (${String(val).padStart(3, " ")})`, midX + 12, ry);
  });

  const aluY = boxTop + regH + 12;
  const aluH = boxH - regH - 12;
  roundBox(ctx, midX, aluY, colW, aluH, 6);
  ctx.fillStyle = PALETTE.panel;
  ctx.fill();
  ctx.strokeStyle = stage === "EXECUTE" ? PALETTE.gold : PALETTE.line;
  ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(`ALU · ${cpu.bus.aluOp}`, midX + 12, aluY + 18);
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(`A=${cpu.bus.aluA}  B=${cpu.bus.aluB}`, midX + 12, aluY + 38);
  ctx.fillStyle = PALETTE.blue;
  ctx.fillText(`OUT = ${cpu.bus.aluOut} (0b${(cpu.bus.aluOut & 0xff).toString(2).padStart(8, "0")})`, midX + 12, aluY + 56);

  // RAM window (right)
  roundBox(ctx, ramX, boxTop, colW, boxH, 6);
  ctx.fillStyle = PALETTE.panel;
  ctx.fill();
  ctx.strokeStyle = stage === "WRITEBACK" && cpu.bus.writeRam !== -1 ? PALETTE.green : PALETTE.line;
  ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText("RAM (0x00–0x0F)", ramX + 12, boxTop + 18);
  for (let i = 0; i < 16; i++) {
    const c = i % 2;
    const r = Math.floor(i / 2);
    const rx = ramX + 12 + c * Math.floor((colW - 20) / 2);
    const ry = boxTop + 38 + r * 18;
    const active = i === (cpu.bus.addr & 0x0f);
    ctx.fillStyle = active ? PALETTE.gold : i >= 12 ? PALETTE.blue : PALETTE.muted;
    ctx.fillText(`${i.toString(16).toUpperCase().padStart(2, "0")}:${cpu.ram[i].toString(16).toUpperCase().padStart(2, "0")}`, rx, ry);
  }
}

/* ============================================================================
 * 4. FIREWALL NETWORK TOPOLOGY & SHA-256 BIT AVALANCHE MATRIX
 * ==========================================================================*/
export function drawSecurityTopology(canvas, fwResult, rateCap, pulseT = 1) {
  const frame = setupCanvas(canvas, 440, 260);
  if (!frame) return;
  const { ctx, w, h } = frame;
  drawMicroGrid(ctx, w, h, 28);

  const zones = [
    { label: "PUBLIC", sub: "Client" },
    { label: "FIREWALL", sub: `${rateCap}/m` },
    { label: "DMZ", sub: "Proxy" },
    { label: "INTERNAL", sub: "Database" }
  ];
  const padX = 44;
  const span = w - padX * 2;
  const xs = zones.map((_, i) => padX + (span * i) / (zones.length - 1));
  const cy = Math.round(h * 0.45);

  ctx.strokeStyle = PALETTE.line;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(xs[0], cy);
  ctx.lineTo(xs[3], cy);
  ctx.stroke();

  zones.forEach((z, i) => {
    const bw = Math.min(92, span / 4.2);
    const bh = 48;
    roundBox(ctx, xs[i] - bw / 2, cy - bh / 2, bw, bh, 6);
    ctx.fillStyle = PALETTE.panel;
    ctx.fill();
    ctx.strokeStyle = i === 1 ? PALETTE.gold : PALETTE.line;
    ctx.lineWidth = i === 1 ? 1.8 : 1.2;
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.font = "600 9.5px 'JetBrains Mono', monospace";
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText(z.label, xs[i], cy - 4);
    ctx.font = "500 9px 'JetBrains Mono', monospace";
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(z.sub, xs[i], cy + 12);
  });

  const t = Math.min(1, Math.max(0, pulseT));
  const results = fwResult?.results || [];
  results.forEach((res, idx) => {
    const rowY = cy + 50 + idx * 24;
    const stopX = res.decision === "ALLOW" ? xs[2] : xs[1];
    const px = xs[0] + (stopX - xs[0]) * t;
    const py = rowY;
    const col = res.decision === "ALLOW" ? PALETTE.green : PALETTE.crimson;

    ctx.strokeStyle = col;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(xs[0], rowY);
    ctx.lineTo(stopX, rowY);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(px, py, 5, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();

    ctx.textAlign = "left";
    ctx.font = "500 9.5px 'JetBrains Mono', monospace";
    ctx.fillStyle = col;
    ctx.fillText(`TCP/${res.packet.port} -> ${res.decision} (${res.matchedRule})`, xs[0], rowY - 7);
  });

  ctx.textAlign = "left";
  ctx.font = "500 10px 'JetBrains Mono', monospace";
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText("LOCAL SIMULATED ACL PACKET FILTER", 14, 18);
}

export function drawDigestMatrix(canvas, diffMask, flippedBits, avalanchePct) {
  const frame = setupCanvas(canvas, 320, 260);
  if (!frame) return;
  const { ctx, w, h } = frame;
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, 0, w, h);

  const cols = 32;
  const rows = 8;
  const padX = 16;
  const padTop = 44;
  const gridW = w - padX * 2;
  const gridH = h - padTop - 40;
  const cellW = Math.floor(gridW / cols);
  const cellH = Math.floor(gridH / rows);

  ctx.font = "500 10px 'JetBrains Mono', monospace";
  ctx.fillStyle = PALETTE.gold;
  ctx.textAlign = "left";
  ctx.fillText("SHA-256 256-BIT AVALANCHE MATRIX", padX, 20);
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`${flippedBits} / 256 bits flipped (${avalanchePct}%)`, padX, 34);

  for (let i = 0; i < 256; i++) {
    const c = i % cols;
    const r = Math.floor(i / cols);
    const flipped = diffMask[i] === 1;
    ctx.fillStyle = flipped ? PALETTE.gold : "#262336";
    ctx.fillRect(padX + c * cellW + 1, padTop + r * cellH + 1, Math.max(2, cellW - 2), Math.max(2, cellH - 2));
  }

  ctx.fillStyle = PALETTE.muted;
  ctx.fillText("Dark = match · Gold = flipped bit", padX, h - 14);
}

/* ============================================================================
 * 5. EMBEDDED PID OSCILLOSCOPE & SERVO ROTOR
 * ==========================================================================*/
export function drawPidOscilloscope(canvas, pid) {
  const frame = setupCanvas(canvas, 480, 280);
  if (!frame) return;
  const { ctx, w, h } = frame;
  drawMicroGrid(ctx, w, h, 28);

  const padL = 50;
  const padR = 16;
  const gw = w - padL - padR;
  const topY = 28;
  const topH = Math.round((h - 60) * 0.67);
  const botY = topY + topH + 16;
  const botH = h - botY - 16;

  // Angle chart (-180..+180)
  ctx.strokeStyle = PALETTE.line;
  ctx.lineWidth = 1;
  ctx.strokeRect(padL, topY, gw, topH);
  ctx.strokeRect(padL, botY, gw, botH);

  ctx.font = "500 9.5px 'JetBrains Mono', monospace";
  ctx.fillStyle = PALETTE.muted;
  ctx.textAlign = "right";
  ctx.fillText("+180°", padL - 6, topY + 9);
  ctx.fillText("0°", padL - 6, topY + topH / 2 + 3);
  ctx.fillText("-180°", padL - 6, topY + topH - 2);
  ctx.fillText("+100%", padL - 6, botY + 9);
  ctx.fillText("-100%", padL - 6, botY + botH - 1);

  ctx.textAlign = "left";
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(`SCOPE · t=${pid.timeSec.toFixed(1)}s`, padL, 17);
  ctx.textAlign = "right";
  ctx.fillStyle = PALETTE.blue;
  ctx.fillText("Target(---) · Angle(—) · PWM", padL + gw, 17);

  const trace = pid.trace;
  if (trace.length > 1) {
    // Setpoint dashed gold
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    trace.forEach((s, i) => {
      const x = padL + (i / (trace.length - 1)) * gw;
      const y = topY + topH / 2 - (s.setpoint / 180) * (topH / 2 - 4);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.restore();

    // Angle solid ice blue
    ctx.strokeStyle = PALETTE.blue;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    trace.forEach((s, i) => {
      const x = padL + (i / (trace.length - 1)) * gw;
      const clamped = Math.max(-180, Math.min(180, s.angle));
      const y = topY + topH / 2 - (clamped / 180) * (topH / 2 - 4);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // PWM effort bottom trace
    ctx.strokeStyle = PALETTE.copper;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    trace.forEach((s, i) => {
      const x = padL + (i / (trace.length - 1)) * gw;
      const y = botY + botH / 2 - (s.pwm / 100) * (botH / 2 - 3);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
  }
}

export function drawPidRotor(canvas, pid) {
  const frame = setupCanvas(canvas, 250, 280);
  if (!frame) return;
  const { ctx, w, h } = frame;
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, 0, w, h);

  const cx = w / 2;
  const cy = Math.round(h * 0.43);
  const R = Math.min(w * 0.36, h * 0.32);

  // Outer dial ring
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.strokeStyle = PALETTE.line;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Ticks around dial (0deg at top)
  for (let deg = 0; deg < 360; deg += 30) {
    const rad = ((deg - 90) * Math.PI) / 180;
    const inner = R - 8;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(rad) * inner, cy + Math.sin(rad) * inner);
    ctx.lineTo(cx + Math.cos(rad) * R, cy + Math.sin(rad) * R);
    ctx.strokeStyle = deg % 90 === 0 ? PALETTE.muted : PALETTE.grid;
    ctx.lineWidth = deg % 90 === 0 ? 1.5 : 1;
    ctx.stroke();
  }

  // Target setpoint marker (gold triangle on rim)
  const spRad = ((pid.setpoint - 90) * Math.PI) / 180;
  ctx.beginPath();
  ctx.arc(cx + Math.cos(spRad) * (R + 6), cy + Math.sin(spRad) * (R + 6), 5, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.gold;
  ctx.fill();

  // Rotor arm (ice blue)
  const angRad = ((pid.angle - 90) * Math.PI) / 180;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(angRad) * (R - 10), cy + Math.sin(angRad) * (R - 10));
  ctx.strokeStyle = PALETTE.blue;
  ctx.lineWidth = 3.2;
  ctx.lineCap = "round";
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, 6, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.ink;
  ctx.fill();

  ctx.textAlign = "center";
  ctx.font = "500 10px 'JetBrains Mono', monospace";
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText("ROTOR ACTUATOR", cx, 18);

  // Signed PWM bar at bottom
  const barW = Math.min(180, w - 36);
  const barX = (w - barW) / 2;
  const barY = h - 42;
  ctx.fillStyle = "#1d1b2b";
  ctx.fillRect(barX, barY, barW, 10);
  const fillRatio = pid.pwm / 100;
  ctx.fillStyle = fillRatio >= 0 ? PALETTE.copper : PALETTE.crimson;
  const midBar = barX + barW / 2;
  ctx.fillRect(midBar, barY, (barW / 2) * fillRatio, 10);
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`PWM DRIVE: ${pid.pwm.toFixed(0)}%`, cx, h - 14);
}
