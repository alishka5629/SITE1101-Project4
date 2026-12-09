/**
 * Simulated event-driven edge worker pipeline inspired by Cinema Monitor AZ.
 * Uses pure deterministic Set diffing, idempotent dedupe, retry backoff, and
 * dead-letter accounting without external network or messaging side effects.
 */

export const PIPELINE_STAGES = [
  { id: "cron", label: "Cron Trigger", short: "CRON" },
  { id: "fetch", label: "Upstream Poll", short: "FETCH" },
  { id: "diff", label: "KV Diff & Dedupe", short: "DIFF" },
  { id: "format", label: "Alert Builder", short: "FORMAT" },
  { id: "dispatch", label: "Simulated Bot", short: "NOTIFY" }
];

export const PIPELINE_PRESETS = {
  new: {
    label: "New presale detected",
    previous: [
      { id: "01", title: "Retro Night (35mm)", presale: true },
      { id: "02", title: "Late Matinee", presale: false }
    ],
    current: [
      { id: "01", title: "Retro Night (35mm)", presale: true },
      { id: "02", title: "Late Matinee", presale: true },
      { id: "03", title: "Midnight Screening", presale: true }
    ],
    failureRate: 0,
    maxRetries: 2,
    baseLatencyMs: 65
  },
  same: {
    label: "Unchanged listings (idempotent)",
    previous: [
      { id: "01", title: "Retro Night (35mm)", presale: true },
      { id: "03", title: "Midnight Screening", presale: true }
    ],
    current: [
      { id: "01", title: "Retro Night (35mm)", presale: true },
      { id: "03", title: "Midnight Screening", presale: true }
    ],
    failureRate: 0,
    maxRetries: 2,
    baseLatencyMs: 55
  },
  flaky: {
    label: "Upstream 503 with retry recovery",
    previous: [
      { id: "01", title: "Retro Night (35mm)", presale: true }
    ],
    current: [
      { id: "01", title: "Retro Night (35mm)", presale: true },
      { id: "04", title: "2001: A Space Odyssey (IMAX)", presale: true },
      { id: "05", title: "Mulholland Drive (35mm)", presale: true }
    ],
    failureRate: 0.45,
    maxRetries: 3,
    baseLatencyMs: 110
  },
  outage: {
    label: "Sustained outage → Dead-letter",
    previous: [
      { id: "01", title: "Retro Night (35mm)", presale: true }
    ],
    current: [
      { id: "01", title: "Retro Night (35mm)", presale: true },
      { id: "06", title: "Blade Runner (Final Cut)", presale: true }
    ],
    failureRate: 0.95,
    maxRetries: 2,
    baseLatencyMs: 160
  }
};

function mulberry32(seed) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function createPipelineState(presetKey = "new") {
  const preset = PIPELINE_PRESETS[presetKey] ?? PIPELINE_PRESETS.new;
  return {
    presetKey,
    previous: preset.previous.map(item => ({ ...item })),
    current: preset.current.map(item => ({ ...item })),
    failureRate: preset.failureRate,
    maxRetries: preset.maxRetries,
    baseLatencyMs: preset.baseLatencyMs,
    runCount: 0,
    stats: {
      delivered: 0,
      deduped: 0,
      retries: 0,
      deadLetter: 0,
      avgLatencyMs: 0
    },
    packets: [],
    logs: []
  };
}

export function computeDiff(previous, current) {
  const seenOpen = new Set(previous.filter(x => x.presale).map(x => x.id));
  const newlyOpened = [];
  const suppressed = [];
  for (const item of current) {
    if (!item.presale) continue;
    if (seenOpen.has(item.id)) suppressed.push(item);
    else newlyOpened.push(item);
  }
  return { newlyOpened, suppressed };
}

export function executePipelineRun(state, options = {}) {
  const seed = Number(options.seed ?? (state.runCount * 97 + 1337));
  const rng = mulberry32(seed);
  const failureRate = Math.min(1, Math.max(0, Number(state.failureRate) || 0));
  const maxRetries = Math.min(3, Math.max(0, Math.round(Number(state.maxRetries) || 0)));
  const baseLatencyMs = Math.min(500, Math.max(20, Math.round(Number(state.baseLatencyMs) || 60)));

  state.runCount += 1;
  const runId = state.runCount;
  const { newlyOpened, suppressed } = computeDiff(state.previous, state.current);
  const logs = [];
  const packets = [];

  // Fetch simulation with exponential backoff on transient HTTP 503
  let attempt = 0;
  let retriesUsed = 0;
  let fetchSucceeded = false;
  let totalWaitMs = 0;

  while (attempt <= maxRetries) {
    const roll = rng();
    const failThreshold = failureRate === 1 ? 1.1 : failureRate;
    const hopLatency = Math.round(baseLatencyMs * (0.85 + rng() * 0.45));
    totalWaitMs += hopLatency;

    if (roll < failThreshold) {
      if (attempt < maxRetries) {
        const backoffMs = 40 * (1 << attempt);
        retriesUsed += 1;
        totalWaitMs += backoffMs;
        logs.push({
          type: "retry",
          text: `#${runId} FETCH HTTP 503 (attempt ${attempt + 1}/${maxRetries + 1}) -> backoff ${backoffMs}ms`
        });
        packets.push({
          id: `r${runId}-retry-${attempt}`,
          fromStage: 1,
          toStage: 1,
          status: "retry",
          label: `503 · R${attempt + 1}`
        });
        attempt += 1;
        continue;
      }
      logs.push({
        type: "error",
        text: `#${runId} FETCH HTTP 503 after ${retriesUsed} retries -> routed to dead-letter queue (${newlyOpened.length} queued)`
      });
      packets.push({
        id: `r${runId}-dlq`,
        fromStage: 0,
        toStage: 1,
        status: "error",
        label: "DLQ · 503"
      });
      break;
    }

    fetchSucceeded = true;
    break;
  }

  let delivered = 0;
  let deadLetter = 0;

  if (fetchSucceeded) {
    logs.push({
      type: "info",
      text: `#${runId} FETCH 200 OK (${totalWaitMs}ms) · inspected ${state.current.length} cinema records`
    });

    for (const dup of suppressed) {
      packets.push({
        id: `r${runId}-dup-${dup.id}`,
        fromStage: 0,
        toStage: 2,
        status: "deduped",
        label: `#${dup.id} SKIP`
      });
    }

    if (suppressed.length && !newlyOpened.length) {
      logs.push({
        type: "dedupe",
        text: `#${runId} DIFF -> ${suppressed.length} unchanged presale(s) deduped against KV snapshot; 0 alerts sent`
      });
    } else if (suppressed.length) {
      logs.push({
        type: "dedupe",
        text: `#${runId} DIFF -> ${suppressed.length} existing suppressed, ${newlyOpened.length} new opening(s) queued`
      });
    }

    for (const item of newlyOpened) {
      delivered += 1;
      packets.push({
        id: `r${runId}-ok-${item.id}`,
        fromStage: 0,
        toStage: 4,
        status: "delivered",
        label: `#${item.id} SENT`
      });
      logs.push({
        type: "ok",
        text: `#${runId} NOTIFY [simulated] -> "${item.title}" presale alert formatted & committed to KV`
      });
    }
  } else {
    deadLetter = Math.max(1, newlyOpened.length);
  }

  const deduped = fetchSucceeded ? suppressed.length : 0;
  const prevRuns = state.runCount - 1;
  state.stats.delivered += delivered;
  state.stats.deduped += deduped;
  state.stats.retries += retriesUsed;
  state.stats.deadLetter += deadLetter;
  state.stats.avgLatencyMs = Math.round(
    (state.stats.avgLatencyMs * prevRuns + totalWaitMs) / state.runCount
  );

  // Only advance KV checkpoint after successful poll and diff commit
  const commitCheckpoint = fetchSucceeded && options.commitSnapshot !== false;
  if (commitCheckpoint && newlyOpened.length) {
    state.previous = state.current.map(item => ({ ...item }));
  }

  state.packets = packets;
  state.logs = [...logs, ...state.logs].slice(0, 16);

  return {
    runId,
    fetchSucceeded,
    delivered,
    deduped,
    retriesUsed,
    deadLetter,
    totalWaitMs,
    logs,
    packets
  };
}
