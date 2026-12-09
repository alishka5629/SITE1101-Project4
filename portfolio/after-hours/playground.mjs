const byId = id => document.getElementById(id);

export function train(epochs, rate) {
  const points = [
    [-2, -1, 0], [-1, -2, 0], [-1, .8, 0], [-.5, -.1, 0],
    [.5, .3, 1], [1, 1.5, 1], [1, -.4, 1], [2, 0, 1]
  ];
  const sigmoid = x => 1 / (1 + Math.exp(-x));
  const history = [];
  let wx = -.25, wy = .4, bias = -.6;
  for (let epoch = 0; epoch < epochs; epoch++) {
    let dx = 0, dy = 0, db = 0, loss = 0, right = 0;
    for (const [x, y, label] of points) {
      const probability = sigmoid(x * wx + y * wy + bias);
      const error = probability - label;
      dx += error * x;
      dy += error * y;
      db += error;
      loss -= Math.log(Math.max(1e-9, label ? probability : 1 - probability));
      if (Number(probability >= .5) === label) right++;
    }
    history.push({ loss: loss / points.length, accuracy: right / points.length });
    wx -= rate * dx / points.length;
    wy -= rate * dy / points.length;
    bias -= rate * db / points.length;
  }
  history.model = { wx, wy, bias, points };
  return history;
}

const CINEMA_SCENARIOS = {
  new: {
    previous: [{ id: "01", title: "Retro Night", presale: true }],
    current: [
      { id: "01", title: "Retro Night", presale: true },
      { id: "02", title: "Midnight Screening", presale: true }
    ]
  },
  same: {
    previous: [
      { id: "01", title: "Retro Night", presale: true },
      { id: "02", title: "Midnight Screening", presale: true }
    ],
    current: [
      { id: "01", title: "Retro Night", presale: true },
      { id: "02", title: "Midnight Screening", presale: true }
    ]
  },
  multi: {
    previous: [{ id: "01", title: "Retro Night", presale: true }],
    current: [
      { id: "01", title: "Retro Night", presale: true },
      { id: "03", title: "2001: A Space Odyssey (IMAX)", presale: true },
      { id: "04", title: "Mulholland Drive (35mm)", presale: true }
    ]
  }
};

const BUFFER_SAMPLES = {
  ada: {
    decl: "std::uint8_t bytes[] = { 65, 68, 65, 10 };",
    bytes: [65, 68, 65, 10]
  },
  ev3: {
    decl: "std::uint8_t bytes[] = { 69, 86, 51, 0 };",
    bytes: [69, 86, 51, 0]
  },
  elf: {
    decl: "std::uint8_t bytes[] = { 127, 69, 76, 70 };",
    bytes: [127, 69, 76, 70]
  }
};

const SECURITY_SNIPPETS = [
  [
    { safe: "yes", code: '01  LOG_LEVEL="info"' },
    { safe: "no", code: '02  BOT_TOKEN="DEMO_ONLY_123"' },
    { safe: "yes", code: "03  RETRY_LIMIT=3" }
  ],
  [
    { safe: "yes", code: '01  WORKER_ENV="production"' },
    { safe: "yes", code: "02  CACHE_TTL_SECONDS=60" },
    { safe: "no", code: '03  WEBHOOK_SECRET="hardcoded_demo_secret"' }
  ]
];

export function initPlayground() {
  const tabs = byId("lab-tabs");
  const buttons = [...tabs.querySelectorAll("button")];
  const panels = buttons.map(button => byId(button.getAttribute("aria-controls")));
  let chartRendered = false;

  function select(index, focus = false) {
    for (const [position, button] of buttons.entries()) {
      const active = position === index;
      button.setAttribute("aria-selected", String(active));
      button.tabIndex = active ? 0 : -1;
      panels[position].hidden = !active;
    }
    if (index === 1 && !chartRendered) {
      chartRendered = true;
      renderChart();
    }
    if (focus) buttons[index].focus();
  }

  tabs.addEventListener("click", event => {
    const index = buttons.indexOf(event.target);
    if (index !== -1) select(index);
  });
  tabs.addEventListener("keydown", event => {
    const index = buttons.indexOf(event.target);
    const last = buttons.length - 1;
    const options = { ArrowLeft: index ? index - 1 : last, ArrowRight: (index + 1) % buttons.length, Home: 0, End: last };
    if (!Object.hasOwn(options, event.key)) return;
    event.preventDefault();
    select(options[event.key], true);
  });
  tabs.hidden = false;
  select(0);

  // Tab 1: Cinema Monitor Diff
  const cinemaSelect = byId("cinema-scenario");
  function runCinema() {
    const key = cinemaSelect?.value || "new";
    const { previous, current } = CINEMA_SCENARIOS[key] ?? CINEMA_SCENARIOS.new;
    const existing = new Set(previous.filter(item => item.presale).map(item => item.id));
    const added = current.filter(item => item.presale && !existing.has(item.id));
    if (!added.length) {
      byId("cinema-output").textContent =
        "DIFF · Checked " + current.length + " presale listings against KV snapshot.\nNo new openings — alert suppressed (deduped).";
      return;
    }
    byId("cinema-output").textContent = added
      .map(item => "DEMO · Telegram alert (#" + item.id + ")\nPresale is open: " + item.title)
      .join("\n\n");
  }
  byId("run-cinema").addEventListener("click", runCinema);
  cinemaSelect?.addEventListener("change", runCinema);
  runCinema();

  // Tab 2: Live ML Classifier (curves + 2D separating hyperplane)
  const epochs = byId("epochs"), rate = byId("learning-rate");
  const chart = byId("loss-chart");
  const graph = chart.getContext("2d");

  function renderChart() {
    const iterations = Number(epochs.value);
    const speed = Number(rate.value);
    byId("epochs-value").value = String(iterations);
    byId("rate-value").value = speed.toFixed(2);
    const results = train(iterations, speed);
    const last = results.at(-1);
    const { wx, wy, bias, points } = results.model;
    byId("training-results").value =
      last.loss.toFixed(3) + " loss · " + Math.round(last.accuracy * 100) + "% accuracy";
    if (!graph) return;

    const W = chart.width, H = chart.height;
    graph.clearRect(0, 0, W, H);

    // Left plot: Loss & Accuracy trajectories
    const plotX = 42, plotW = 395, plotY = 20, plotH = H - 46;
    graph.strokeStyle = "#343045";
    graph.lineWidth = 1;
    graph.font = "11px 'JetBrains Mono', monospace";
    graph.fillStyle = "#958ca6";
    for (let step = 0; step <= 4; step++) {
      const y = plotY + (step * plotH) / 4;
      graph.beginPath();
      graph.moveTo(plotX, y);
      graph.lineTo(plotX + plotW, y);
      graph.stroke();
      const tick = (1 - step * 0.25).toFixed(2);
      graph.fillText(tick, 6, y + 4);
    }
    graph.fillText("Epoch 1", plotX, H - 8);
    graph.fillText("Epoch " + iterations, plotX + plotW - 64, H - 8);

    for (const [metric, color] of [["loss", "#f1a773"], ["accuracy", "#9ac5ec"]]) {
      graph.beginPath();
      graph.strokeStyle = color;
      graph.lineWidth = 2.6;
      results.forEach((sample, index) => {
        const denom = Math.max(1, results.length - 1);
        const x = plotX + (index / denom) * plotW;
        const y = plotY + plotH - Math.min(1, Math.max(0, sample[metric])) * plotH;
        if (index === 0) graph.moveTo(x, y);
        else graph.lineTo(x, y);
      });
      graph.stroke();
    }

    // Divider
    const bx = 468, bw = 234, by = 28, bh = H - 54;
    graph.strokeStyle = "#343045";
    graph.strokeRect(bx, by, bw, bh);
    graph.fillStyle = "#efc58b";
    graph.fillText("2D DECISION BOUNDARY", bx, by - 8);

    const mapX = vx => bx + ((vx + 2.6) / 5.2) * bw;
    const mapY = vy => by + bh - ((vy + 2.6) / 5.2) * bh;

    // Probability field shading across 2D plane
    const sigmoid = z => 1 / (1 + Math.exp(-z));
    const grid = 16;
    const cellW = bw / grid, cellH = bh / grid;
    for (let gx = 0; gx < grid; gx++) {
      for (let gy = 0; gy < grid; gy++) {
        const vx = -2.6 + ((gx + 0.5) / grid) * 5.2;
        const vy = 2.6 - ((gy + 0.5) / grid) * 5.2;
        const p = sigmoid(vx * wx + vy * wy + bias);
        const strength = Math.abs(p - 0.5) * 2;
        graph.fillStyle = p >= 0.5
          ? `rgba(154, 197, 236, ${(0.04 + strength * 0.14).toFixed(3)})`
          : `rgba(241, 167, 115, ${(0.04 + strength * 0.14).toFixed(3)})`;
        graph.fillRect(bx + gx * cellW, by + gy * cellH, cellW + 0.5, cellH + 0.5);
      }
    }

    // Crosshairs
    graph.strokeStyle = "#292536";
    graph.beginPath();
    graph.moveTo(mapX(-2.6), mapY(0));
    graph.lineTo(mapX(2.6), mapY(0));
    graph.moveTo(mapX(0), mapY(-2.6));
    graph.lineTo(mapX(0), mapY(2.6));
    graph.stroke();

    // Separating line: wx*x + wy*y + bias = 0
    if (Math.abs(wy) > 1e-4 || Math.abs(wx) > 1e-4) {
      graph.save();
      graph.beginPath();
      graph.rect(bx + 1, by + 1, bw - 2, bh - 2);
      graph.clip();
      graph.strokeStyle = "#efc58b";
      graph.lineWidth = 2;
      graph.setLineDash([5, 4]);
      graph.beginPath();
      if (Math.abs(wy) >= Math.abs(wx)) {
        const yLeft = -(wx * -2.6 + bias) / wy;
        const yRight = -(wx * 2.6 + bias) / wy;
        graph.moveTo(mapX(-2.6), mapY(yLeft));
        graph.lineTo(mapX(2.6), mapY(yRight));
      } else {
        const xBot = -(wy * -2.6 + bias) / wx;
        const xTop = -(wy * 2.6 + bias) / wx;
        graph.moveTo(mapX(xBot), mapY(-2.6));
        graph.lineTo(mapX(xTop), mapY(2.6));
      }
      graph.stroke();
      graph.restore();
    }

    // Points
    for (const [x, y, label] of points) {
      graph.beginPath();
      graph.arc(mapX(x), mapY(y), 5, 0, Math.PI * 2);
      graph.fillStyle = label ? "#9ac5ec" : "#f1a773";
      graph.fill();
      graph.strokeStyle = "#0e0e16";
      graph.lineWidth = 1.5;
      graph.stroke();
    }
  }
  epochs.addEventListener("input", renderChart);
  rate.addEventListener("input", renderChart);

  // Tab 3: C++ / Linux Byte & Memory Inspector
  const shellSample = byId("shell-sample");
  const shellMode = byId("shell-mode");
  const shellSource = byId("shell-source");
  function runShell() {
    const sample = BUFFER_SAMPLES[shellSample?.value] ?? BUFFER_SAMPLES.ada;
    if (shellSource) shellSource.textContent = sample.decl;
    const mode = shellMode.value;
    const lines = sample.bytes.map((byte, idx) => {
      const addr = "0x0" + idx;
      const printable = byte >= 32 && byte <= 126 ? "'" + String.fromCharCode(byte) + "'" : byte === 10 ? "'\\n'" : "'\\0'";
      if (mode === "hex") return `${addr}  0x${byte.toString(16).toUpperCase().padStart(2, "0")}  (${String(byte).padStart(3, " ")})`;
      if (mode === "bin") return `${addr}  ${byte.toString(2).padStart(8, "0")}  ${printable}`;
      return `${addr}  dec:${String(byte).padStart(3, " ")}  char:${printable}`;
    });
    const summary = mode === "text" ? '  // string: "' + sample.bytes.map(b => (b >= 32 && b <= 126 ? String.fromCharCode(b) : ".")).join("") + '"' : "";
    byId("shell-output").textContent = lines.join("\n") + (summary ? "\n" + summary : "");
  }
  byId("run-shell").addEventListener("click", runShell);
  shellSample?.addEventListener("change", runShell);
  shellMode.addEventListener("change", runShell);
  runShell();

  // Tab 4: Cybersecurity Audit
  const secList = byId("security-list");
  const secOut = byId("security-output");
  const secNext = byId("security-next");
  let secIdx = 0;

  function renderSecuritySnippet() {
    if (!secList) return;
    const rows = SECURITY_SNIPPETS[secIdx];
    secList.replaceChildren(
      ...rows.map(item => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.dataset.safe = item.safe;
        const code = document.createElement("code");
        code.textContent = item.code;
        btn.append(code);
        return btn;
      })
    );
    secOut.textContent = "Inspect each line and click the exposed credential.";
    secOut.dataset.state = "";
  }

  if (secNext) {
    secNext.hidden = false;
    secNext.addEventListener("click", () => {
      secIdx = (secIdx + 1) % SECURITY_SNIPPETS.length;
      renderSecuritySnippet();
    });
  }

  panels[3].addEventListener("click", event => {
    const choice = event.target.closest("[data-safe]");
    if (!choice) return;
    for (const btn of secList.querySelectorAll("[data-safe]")) btn.classList.remove("audit-hit", "audit-safe");
    if (choice.dataset.safe === "no") {
      choice.classList.add("audit-hit");
      secOut.dataset.state = "pass";
      secOut.textContent = "Patched ✓ Move the credential to a Cloudflare Worker secret binding and read env at runtime.";
    } else {
      choice.classList.add("audit-safe");
      secOut.dataset.state = "hint";
      secOut.textContent = "Safe config value — non-secret runtime option. Inspect the remaining lines.";
    }
  });

  return {
    selectTab(index) {
      select(index, true);
      byId("lab")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  };
}
