const DEFAULT_DIVERSITY_PENALTY = 0.085;

export const MOOD_PRESETS = [
  {
    id: "noir",
    label: "Late-Night Noir",
    moods: [0.9, 0.85, 0.8, 0.15, 0.35, 0.65],
    color: "#b75f82",
    note: "Rain-slick streets, dream logic, and quiet dread."
  },
  {
    id: "cosmic",
    label: "Cosmic Drift",
    moods: [0.75, 0.45, 0.45, 1.0, 0.3, 0.35],
    color: "#7799c0",
    note: "Wide horizons, slow tempo shifts, and suspended scale."
  },
  {
    id: "velvet",
    label: "Velvet Melancholy",
    moods: [0.35, 0.25, 0.95, 0.15, 0.25, 0.95],
    color: "#b67969",
    note: "Slow fades, memory, and late-night introspection."
  },
  {
    id: "adrenaline",
    label: "Adrenaline Cut",
    moods: [0.25, 0.9, 0.35, 0.1, 0.95, 0.65],
    color: "#c35a57",
    note: "High tension, sharp momentum, and driving percussion."
  }
];

const clamp01 = value => {
  const num = Number(value);
  return Number.isFinite(num) ? Math.max(0, Math.min(1, num)) : 0;
};

export function sanitizeVector(vec, length = 6) {
  const arr = Array.isArray(vec) ? vec : [];
  const out = new Array(length);
  for (let i = 0; i < length; i++) {
    out[i] = clamp01(arr[i]);
  }
  return out;
}

function sanitizeWeights(weights, length) {
  if (!Array.isArray(weights) || weights.length !== length) {
    return new Array(length).fill(1);
  }
  return weights.map(w => {
    const num = Number(w);
    return Number.isFinite(num) && num > 0 ? num : 1;
  });
}

export function cosine(a, b, weights = null) {
  const len = Math.min(Array.isArray(a) ? a.length : 0, Array.isArray(b) ? b.length : 0);
  if (!len) return 0;
  const va = sanitizeVector(a, len);
  const vb = sanitizeVector(b, len);
  const w = sanitizeWeights(weights, len);
  let dot = 0, left = 0, right = 0;
  for (let i = 0; i < len; i++) {
    const wi = w[i];
    dot += wi * va[i] * vb[i];
    left += wi * va[i] * va[i];
    right += wi * vb[i] * vb[i];
  }
  return left > 0 && right > 0 ? clamp01(dot / Math.sqrt(left * right)) : 0;
}

export function intensityProximity(a, b, weights = null) {
  const len = Math.min(Array.isArray(a) ? a.length : 0, Array.isArray(b) ? b.length : 0);
  if (!len) return 0;
  const va = sanitizeVector(a, len);
  const vb = sanitizeVector(b, len);
  const w = sanitizeWeights(weights, len);
  let diffSum = 0, weightSum = 0;
  for (let i = 0; i < len; i++) {
    diffSum += w[i] * Math.abs(va[i] - vb[i]);
    weightSum += w[i];
  }
  return weightSum > 0 ? clamp01(1 - diffSum / weightSum) : 0;
}

export function peakAlignment(query, candidate) {
  const len = Math.min(query.length, candidate.length);
  if (!len) return 0;
  const rankedAxes = [];
  for (let i = 0; i < len; i++) {
    if (query[i] > 0.05) rankedAxes.push({ i, v: query[i] });
  }
  if (!rankedAxes.length) return 0;
  rankedAxes.sort((x, y) => y.v - x.v || x.i - y.i);
  const top = rankedAxes.slice(0, 2);
  let total = 0, weightSum = 0;
  for (const item of top) {
    const closeness = clamp01(1 - Math.abs(item.v - candidate[item.i]) * 1.15);
    total += item.v * closeness;
    weightSum += item.v;
  }
  return weightSum > 0 ? clamp01(total / weightSum) : 0;
}

export function sharedMood(left, right, axes) {
  const len = Array.isArray(axes) ? axes.length : 0;
  if (!len) return [];
  const va = sanitizeVector(left, len);
  const vb = sanitizeVector(right, len);
  return axes
    .map((axis, index) => ({ axis, strength: va[index] * vb[index] }))
    .filter(item => item.strength >= 0.12)
    .sort((a, b) => b.strength - a.strength || a.axis.localeCompare(b.axis))
    .slice(0, 3)
    .map(item => item.axis);
}

export function scoreTrack(queryRaw, track, axes, options = {}) {
  const len = Array.isArray(axes) && axes.length ? axes.length : (Array.isArray(queryRaw) ? queryRaw.length : 6);
  const bias = Array.isArray(options.biasVector) ? options.biasVector : null;
  const q = sanitizeVector(queryRaw, len).map((val, i) => clamp01(val + (Number(bias?.[i]) || 0)));
  const t = sanitizeVector(track?.moods, len);
  const w = sanitizeWeights(options.weights, len);

  if (!q.some(v => v > 0) || !t.some(v => v > 0)) {
    return { score: 0, cosine: 0, proximity: 0, peak: 0, queryUsed: q, trackMoods: t };
  }

  const cos = cosine(q, t, w);
  const prox = intensityProximity(q, t, w);
  const peak = peakAlignment(q, t);
  const score = clamp01(0.48 * cos + 0.37 * prox + 0.15 * peak);
  return { score, cosine: cos, proximity: prox, peak, queryUsed: q, trackMoods: t };
}

const cap = s => (s ? s[0].toUpperCase() + s.slice(1) : "");

export function explainMatch(queryUsed, trackMoods, axes, components, diversityPenalty = 0) {
  const shared = [];
  for (let i = 0; i < axes.length; i++) {
    const product = queryUsed[i] * trackMoods[i];
    if (product >= 0.12) {
      shared.push({ axis: axes[i], strength: product });
    }
  }
  shared.sort((a, b) => b.strength - a.strength || a.axis.localeCompare(b.axis));
  const reasons = shared.slice(0, 2).map(item => item.axis);

  const avg = arr => arr.reduce((s, n) => s + n, 0) / Math.max(1, arr.length);
  const delta = avg(trackMoods) - avg(queryUsed);
  const intensityFit =
    Math.abs(delta) <= 0.11 ? "Close intensity balance" :
    delta > 0 ? "Slightly more intense" : "Subtler late-night tone";

  let maxContrast = null;
  for (let i = 0; i < axes.length; i++) {
    const gap = trackMoods[i] - queryUsed[i];
    if (gap >= 0.35 && (!maxContrast || gap > maxContrast.gap)) {
      maxContrast = { axis: axes[i], gap };
    }
  }

  const parts = [intensityFit];
  if (reasons.length) parts.push("Strong " + reasons.map(r => r.toLowerCase()).join(" & "));
  if (maxContrast) parts.push("adds " + cap(maxContrast.axis).toLowerCase());

  return {
    reasons,
    shared: shared.slice(0, 3),
    intensityFit,
    contrast: maxContrast ? maxContrast.axis : null,
    summary: parts.join(" · "),
    breakdown: {
      cosine: components.cosine,
      proximity: components.proximity,
      peak: components.peak,
      diversityPenalty,
      baseScore: components.score
    }
  };
}

export function rankTracks(queryRaw, tracks, axes, limitOrOptions = 3, maybeOptions = {}) {
  const isOptsObj = limitOrOptions && typeof limitOrOptions === "object" && !Array.isArray(limitOrOptions);
  const options = isOptsObj ? limitOrOptions : (maybeOptions || {});
  const limit = Math.max(0, isOptsObj ? (options.limit ?? 3) : Number(limitOrOptions));
  if (!limit || !Array.isArray(tracks) || !Array.isArray(axes) || !axes.length) return [];

  const qCheck = sanitizeVector(queryRaw, axes.length);
  const bias = Array.isArray(options.biasVector) ? options.biasVector : null;
  const activeCheck = qCheck.map((v, i) => clamp01(v + (Number(bias?.[i]) || 0)));
  if (!activeCheck.some(level => level > 0)) return [];

  const excludeIds = options.excludeIds instanceof Set ? options.excludeIds : new Set(options.excludeIds || []);
  const excludeArtists = options.excludeArtists instanceof Set
    ? options.excludeArtists
    : new Set(options.excludeArtists || []);
  const diversityPenalty = Number.isFinite(options.diversityPenalty)
    ? Math.max(0, options.diversityPenalty)
    : DEFAULT_DIVERSITY_PENALTY;

  const pool = [];
  for (const track of tracks) {
    if (!track || !track.id || excludeIds.has(track.id)) continue;
    const primaryArtist = String(track.artist || "").split(",")[0].trim().toLowerCase();
    if (primaryArtist && excludeArtists.has(primaryArtist)) continue;
    const scored = scoreTrack(queryRaw, track, axes, options);
    if (scored.score <= 0) continue;
    pool.push({ track, primaryArtist, scored });
  }

  const chosen = [];
  const artistCounts = new Map();
  const remaining = [...pool];

  while (chosen.length < limit && remaining.length) {
    let bestIdx = -1;
    let bestAdjusted = -1;
    let bestPenalty = 0;

    for (let i = 0; i < remaining.length; i++) {
      const item = remaining[i];
      const count = item.primaryArtist ? (artistCounts.get(item.primaryArtist) ?? 0) : 0;
      const penalty = diversityPenalty * count;
      const adjusted = Math.max(0, item.scored.score - penalty);

      if (bestIdx === -1) {
        bestIdx = i;
        bestAdjusted = adjusted;
        bestPenalty = penalty;
        continue;
      }
      const incumbent = remaining[bestIdx];
      const better =
        adjusted > bestAdjusted + 1e-12 ||
        (Math.abs(adjusted - bestAdjusted) <= 1e-12 && (
          item.scored.score > incumbent.scored.score + 1e-12 ||
          (Math.abs(item.scored.score - incumbent.scored.score) <= 1e-12 && (
            item.scored.proximity > incumbent.scored.proximity + 1e-12 ||
            (Math.abs(item.scored.proximity - incumbent.scored.proximity) <= 1e-12 &&
              String(item.track.id).localeCompare(String(incumbent.track.id)) < 0)
          ))
        ));
      if (better) {
        bestIdx = i;
        bestAdjusted = adjusted;
        bestPenalty = penalty;
      }
    }

    if (bestIdx === -1) break;
    const [picked] = remaining.splice(bestIdx, 1);
    if (picked.primaryArtist) {
      artistCounts.set(picked.primaryArtist, (artistCounts.get(picked.primaryArtist) ?? 0) + 1);
    }
    const explanation = explainMatch(
      picked.scored.queryUsed,
      picked.scored.trackMoods,
      axes,
      picked.scored,
      bestPenalty
    );
    chosen.push({
      track: picked.track,
      score: picked.scored.score,
      adjustedScore: bestAdjusted,
      reasons: explanation.reasons,
      shared: explanation.shared,
      summary: explanation.summary,
      intensityFit: explanation.intensityFit,
      breakdown: explanation.breakdown
    });
  }

  return chosen;
}
