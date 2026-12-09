/**
 * Browser-based Machine Learning engine supporting Linear Logistic Regression
 * and a 2-layer MLP (2 -> 6 tanh -> 1 sigmoid) trained live via analytic backprop.
 */

export const ML_DATASETS = {
  linear: {
    label: "Linear Cluster",
    description: "Linearly separable two-class cluster solvable by both models.",
    makePoints() {
      return [
        { x: -1.8, y: -1.1, label: 0 },
        { x: -1.2, y: -1.7, label: 0 },
        { x: -1.3, y: 0.7, label: 0 },
        { x: -0.6, y: -0.2, label: 0 },
        { x: -0.9, y: -0.8, label: 0 },
        { x: 0.6, y: 0.3, label: 1 },
        { x: 1.2, y: 1.5, label: 1 },
        { x: 1.1, y: -0.5, label: 1 },
        { x: 1.9, y: 0.2, label: 1 },
        { x: 0.8, y: 0.9, label: 1 }
      ];
    }
  },
  xor: {
    label: "XOR Quadrants",
    description: "Non-linear parity pattern where linear models plateau near 50%.",
    makePoints() {
      const pts = [];
      const quads = [
        [-1.3, -1.3, 0], [-0.8, -1.5, 0], [-1.5, -0.7, 0],
        [1.3, 1.3, 0], [0.8, 1.5, 0], [1.5, 0.7, 0],
        [-1.3, 1.3, 1], [-0.8, 1.5, 1], [-1.5, 0.7, 1],
        [1.3, -1.3, 1], [0.8, -1.5, 1], [1.5, -0.7, 1]
      ];
      for (const [x, y, label] of quads) pts.push({ x, y, label });
      return pts;
    }
  },
  rings: {
    label: "Concentric Rings",
    description: "Inner core vs. outer ring — tests radial non-linear boundaries.",
    makePoints() {
      const pts = [];
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI * 2) / 8;
        pts.push({ x: Number((Math.cos(a) * 0.58).toFixed(2)), y: Number((Math.sin(a) * 0.58).toFixed(2)), label: 1 });
        pts.push({ x: Number((Math.cos(a + 0.2) * 1.72).toFixed(2)), y: Number((Math.sin(a + 0.2) * 1.72).toFixed(2)), label: 0 });
      }
      return pts;
    }
  },
  moons: {
    label: "Two Moons",
    description: "Interlocking half-moons requiring curved boundary composition.",
    makePoints() {
      const pts = [];
      for (let i = 0; i < 8; i++) {
        const t = (i / 7) * Math.PI;
        pts.push({ x: Number((Math.cos(t) - 0.5).toFixed(2)), y: Number((Math.sin(t) * 1.15 - 0.15).toFixed(2)), label: 0 });
        pts.push({ x: Number((1 - Math.cos(t) - 0.5).toFixed(2)), y: Number((-Math.sin(t) * 1.15 + 0.5).toFixed(2)), label: 1 });
      }
      return pts;
    }
  }
};

const sigmoid = z => (z >= 0 ? 1 / (1 + Math.exp(-z)) : Math.exp(z) / (1 + Math.exp(z)));

export function createMlModel(arch = "mlp", datasetKey = "xor", config = {}) {
  const dataset = ML_DATASETS[datasetKey] ?? ML_DATASETS.xor;
  const hiddenCount = 6;
  // Deterministic non-symmetric initialization for reproducible educational runs
  const seedW1 = [
    [1.15, -0.95], [-1.05, -1.1], [0.85, 1.2],
    [-1.25, 0.8], [1.45, 0.35], [-0.45, -1.35]
  ];
  const seedB1 = [0.25, -0.35, 0.15, -0.2, 0.4, 0.1];
  const seedW2 = [0.9, -0.85, 0.75, 0.8, -0.6, 0.7];

  return {
    arch: arch === "linear" ? "linear" : "mlp",
    datasetKey,
    points: dataset.makePoints(),
    rate: Math.min(1.5, Math.max(0.01, Number(config.rate ?? (arch === "linear" ? 0.15 : 0.22)))),
    l2: Math.min(0.05, Math.max(0, Number(config.l2 ?? 0.001))),
    epoch: 0,
    history: [],
    linear: { wx: -0.25, wy: 0.4, b: -0.3 },
    mlp: {
      hiddenCount,
      w1: seedW1.map(row => [...row]),
      b1: [...seedB1],
      w2: [...seedW2],
      b2: -0.1,
      lastHidden: new Array(hiddenCount).fill(0)
    },
    metrics: {
      loss: 0,
      accuracy: 0,
      tp: 0,
      fp: 0,
      fn: 0,
      tn: 0
    }
  };
}

export function predictMlPoint(model, x, y) {
  if (model.arch === "linear") {
    const { wx, wy, b } = model.linear;
    return { p: sigmoid(wx * x + wy * y + b), hidden: [] };
  }
  const { hiddenCount, w1, b1, w2, b2 } = model.mlp;
  const hidden = new Array(hiddenCount);
  let outLogit = b2;
  for (let j = 0; j < hiddenCount; j++) {
    const act = Math.tanh(w1[j][0] * x + w1[j][1] * y + b1[j]);
    hidden[j] = act;
    outLogit += w2[j] * act;
  }
  return { p: sigmoid(outLogit), hidden };
}

export function evaluateMlModel(model) {
  const pts = model.points;
  if (!pts.length) {
    model.metrics = { loss: 0, accuracy: 0, tp: 0, fp: 0, fn: 0, tn: 0 };
    return model.metrics;
  }
  let totalLoss = 0;
  let tp = 0, fp = 0, fn = 0, tn = 0;
  for (const pt of pts) {
    const { p } = predictMlPoint(model, pt.x, pt.y);
    totalLoss -= Math.log(Math.max(1e-9, pt.label ? p : 1 - p));
    const pred = p >= 0.5 ? 1 : 0;
    if (pred === 1 && pt.label === 1) tp++;
    else if (pred === 1 && pt.label === 0) fp++;
    else if (pred === 0 && pt.label === 1) fn++;
    else tn++;
  }
  model.metrics = {
    loss: totalLoss / pts.length,
    accuracy: (tp + tn) / pts.length,
    tp,
    fp,
    fn,
    tn
  };
  return model.metrics;
}

export function stepMlEpoch(model, count = 1) {
  const steps = Math.min(500, Math.max(1, Math.round(Number(count) || 1)));
  const pts = model.points;
  if (!pts.length) return evaluateMlModel(model);
  const n = pts.length;
  const lr = Math.min(1.5, Math.max(0.01, Number(model.rate) || 0.1));
  const l2 = Math.min(0.05, Math.max(0, Number(model.l2) || 0));

  for (let s = 0; s < steps; s++) {
    if (model.arch === "linear") {
      let dwx = 0, dwy = 0, db = 0, loss = 0, right = 0;
      const { wx, wy, b } = model.linear;
      for (const pt of pts) {
        const p = sigmoid(wx * pt.x + wy * pt.y + b);
        const err = p - pt.label;
        dwx += err * pt.x;
        dwy += err * pt.y;
        db += err;
        loss -= Math.log(Math.max(1e-9, pt.label ? p : 1 - p));
        if ((p >= 0.5 ? 1 : 0) === pt.label) right++;
      }
      model.linear.wx -= lr * (dwx / n + l2 * wx);
      model.linear.wy -= lr * (dwy / n + l2 * wy);
      model.linear.b -= lr * (db / n);
      model.epoch += 1;
      model.history.push({ loss: loss / n, accuracy: right / n });
    } else {
      const m = model.mlp;
      const H = m.hiddenCount;
      const dw1 = Array.from({ length: H }, () => [0, 0]);
      const db1 = new Array(H).fill(0);
      const dw2 = new Array(H).fill(0);
      let db2 = 0, loss = 0, right = 0;
      const avgHidden = new Array(H).fill(0);

      for (const pt of pts) {
        const { p, hidden } = predictMlPoint(model, pt.x, pt.y);
        const dz2 = p - pt.label;
        db2 += dz2;
        loss -= Math.log(Math.max(1e-9, pt.label ? p : 1 - p));
        if ((p >= 0.5 ? 1 : 0) === pt.label) right++;
        for (let j = 0; j < H; j++) {
          const hVal = hidden[j];
          avgHidden[j] += Math.abs(hVal) / n;
          dw2[j] += dz2 * hVal;
          const dz1 = dz2 * m.w2[j] * (1 - hVal * hVal);
          dw1[j][0] += dz1 * pt.x;
          dw1[j][1] += dz1 * pt.y;
          db1[j] += dz1;
        }
      }
      for (let j = 0; j < H; j++) {
        m.w2[j] -= lr * (dw2[j] / n + l2 * m.w2[j]);
        m.w1[j][0] -= lr * (dw1[j][0] / n + l2 * m.w1[j][0]);
        m.w1[j][1] -= lr * (dw1[j][1] / n + l2 * m.w1[j][1]);
        m.b1[j] -= lr * (db1[j] / n);
      }
      m.b2 -= lr * (db2 / n);
      m.lastHidden = avgHidden;
      model.epoch += 1;
      model.history.push({ loss: loss / n, accuracy: right / n });
    }
    if (model.history.length > 400) model.history.shift();
  }
  return evaluateMlModel(model);
}
