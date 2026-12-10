/**
 * Interactive Engineering Laboratory orchestrator (#lab).
 * Preserves initPlayground() -> { selectTab(index) } contract for Skills Atlas
 * while lazily initializing each of the 5 genuine computational benches.
 */

import {
  createPipelineState,
  executePipelineRun
} from "./lab/pipeline-engine.mjs?v=1";
import {
  drawCpuDatapath,
  drawDigestMatrix,
  drawMlField,
  drawMlNetworkAndCurves,
  drawPidOscilloscope,
  drawPidRotor,
  drawPipelineSchematic,
  drawSecurityTopology,
  mlCanvasToDomain
} from "./lab/renderers.mjs?v=5";

const byId = id => document.getElementById(id);

export function initPlayground() {
  const labEl = byId("lab");
  const tabsEl = byId("lab-tabs");
  if (!labEl || !tabsEl) return { selectTab() {} };

  const tabButtons = [...tabsEl.querySelectorAll('[role="tab"]')];
  const panels = tabButtons.map(btn => byId(btn.getAttribute("aria-controls")));
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  const initialized = new Array(tabButtons.length).fill(false);
  const benchPromises = new Array(tabButtons.length).fill(null);
  const benchRenderers = new Array(tabButtons.length).fill(null);
  const pauseOnHide = [];
  let activeIndex = 0;
  let labVisible = typeof IntersectionObserver !== "function";

  function renderActiveBench() {
    if (!initialized[activeIndex]) initBench(activeIndex);
    benchRenderers[activeIndex]?.();
  }

  function selectTab(index, focus = false) {
    const safeIdx = Math.max(0, Math.min(tabButtons.length - 1, Number(index) || 0));
    if (safeIdx !== activeIndex) {
      pauseOnHide.forEach(fn => fn());
    }
    activeIndex = safeIdx;
    tabButtons.forEach((btn, i) => {
      const selected = i === safeIdx;
      btn.setAttribute("aria-selected", String(selected));
      btn.tabIndex = selected ? 0 : -1;
      if (panels[i]) panels[i].hidden = !selected;
    });
    if (!initialized[safeIdx]) {
      initBench(safeIdx);
    }
    benchRenderers[safeIdx]?.();
    if (focus) tabButtons[safeIdx]?.focus();
  }

  tabsEl.addEventListener("click", event => {
    const btn = event.target.closest('[role="tab"]');
    const idx = tabButtons.indexOf(btn);
    if (idx !== -1) selectTab(idx);
  });

  tabsEl.addEventListener("keydown", event => {
    const current = tabButtons.indexOf(document.activeElement);
    if (current === -1) return;
    const last = tabButtons.length - 1;
    const map = {
      ArrowLeft: current ? current - 1 : last,
      ArrowRight: (current + 1) % tabButtons.length,
      Home: 0,
      End: last
    };
    if (!Object.hasOwn(map, event.key)) return;
    event.preventDefault();
    selectTab(map[event.key], true);
  });

  /* --------------------------------------------------------------------------
   * BENCH 0: Event-Driven Edge Pipeline
   * ------------------------------------------------------------------------*/
  function setupPipelineBench() {
    const canvas = byId("pipe-canvas");
    const presetSel = byId("pipe-preset");
    const failInput = byId("pipe-fail-rate");
    const latInput = byId("pipe-latency");
    const failOut = byId("pipe-fail-out");
    const latOut = byId("pipe-lat-out");
    const logEl = byId("pipe-log");
    const runBtn = byId("pipe-run");
    const addBtn = byId("pipe-add-opening");
    const resetBtn = byId("pipe-reset");

    let state = createPipelineState("new");
    let customCounter = 10;
    let pulseT = 1;
    let rafId = 0;

    function syncStats() {
      byId("pipe-stat-delivered").textContent = String(state.stats.delivered);
      byId("pipe-stat-deduped").textContent = String(state.stats.deduped);
      byId("pipe-stat-retries").textContent = String(state.stats.retries);
      byId("pipe-stat-latency").textContent = state.stats.avgLatencyMs ? `${state.stats.avgLatencyMs}ms` : "0ms";

      logEl.replaceChildren(
        ...state.logs.map(entry => {
          const line = document.createElement("div");
          line.className = "lab-log-entry";
          line.dataset.kind = entry.type;
          line.textContent = entry.text;
          return line;
        })
      );
    }

    function stopAnim() {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
    }
    pauseOnHide.push(stopAnim);

    function draw() {
      drawPipelineSchematic(canvas, state, pulseT);
    }

    function triggerRun(animate = true) {
      state.failureRate = Number(failInput.value);
      state.baseLatencyMs = Number(latInput.value);
      failOut.value = `${Math.round(state.failureRate * 100)}%`;
      latOut.value = `${state.baseLatencyMs}ms`;
      executePipelineRun(state);
      syncStats();

      stopAnim();
      if (!animate || reducedMotion.matches || !labVisible) {
        pulseT = 1;
        draw();
        return;
      }
      const start = performance.now();
      const duration = 680;
      const tick = now => {
        rafId = 0;
        if (!labVisible || activeIndex !== 0) {
          pulseT = 1;
          draw();
          return;
        }
        pulseT = Math.min(1, (now - start) / duration);
        draw();
        if (pulseT < 1) rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    }

    function loadPreset(key, runImmediate = true) {
      state = createPipelineState(key);
      failInput.value = String(state.failureRate);
      latInput.value = String(state.baseLatencyMs);
      failOut.value = `${Math.round(state.failureRate * 100)}%`;
      latOut.value = `${state.baseLatencyMs}ms`;
      if (runImmediate) triggerRun(false);
      else {
        syncStats();
        draw();
      }
    }

    presetSel.addEventListener("change", () => loadPreset(presetSel.value, true));
    failInput.addEventListener("input", () => {
      state.failureRate = Number(failInput.value);
      failOut.value = `${Math.round(state.failureRate * 100)}%`;
    });
    latInput.addEventListener("input", () => {
      state.baseLatencyMs = Number(latInput.value);
      latOut.value = `${state.baseLatencyMs}ms`;
    });
    runBtn.addEventListener("click", () => triggerRun(true));
    addBtn.addEventListener("click", () => {
      customCounter += 1;
      state.current.push({
        id: String(customCounter),
        title: `Encore IMAX #${customCounter}`,
        presale: true
      });
      triggerRun(true);
    });
    resetBtn.addEventListener("click", () => loadPreset(presetSel.value, true));

    loadPreset("new", true);
    return draw;
  }

  /* --------------------------------------------------------------------------
   * BENCH 1: Interactive Neural & Logistic ML Lab
   * ------------------------------------------------------------------------*/
  async function setupMlBench() {
    const {
      createMlModel,
      evaluateMlModel,
      predictMlPoint,
      stepMlEpoch
    } = await import("./lab/ml-engine.mjs?v=1");
    const fieldCanvas = byId("ml-field-canvas");
    const netCanvas = byId("ml-net-canvas");
    const archSel = byId("ml-arch");
    const dataSel = byId("ml-dataset");
    const rateInput = byId("ml-rate");
    const l2Input = byId("ml-l2");
    const rateOut = byId("ml-rate-out");
    const l2Out = byId("ml-l2-out");
    const classToggle = byId("ml-add-class");
    const playBtn = byId("ml-play");
    const stepBtn = byId("ml-step");
    const burstBtn = byId("ml-burst");
    const resetBtn = byId("ml-reset");

    let nextPointLabel = 1;
    let model = createMlModel(archSel.value, dataSel.value, {
      rate: Number(rateInput.value),
      l2: Number(l2Input.value)
    });
    // Seed initial non-trivial boundary for immediate visual meaning
    stepMlEpoch(model, 40);

    let playing = false;
    let rafId = 0;

    function pauseTraining() {
      playing = false;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
      playBtn.setAttribute("aria-pressed", "false");
      playBtn.textContent = "Train Loop";
    }
    pauseOnHide.push(pauseTraining);

    function syncReadouts() {
      evaluateMlModel(model);
      byId("ml-stat-epoch").textContent = String(model.epoch);
      byId("ml-stat-loss").textContent = model.metrics.loss.toFixed(3);
      byId("ml-stat-acc").textContent = `${Math.round(model.metrics.accuracy * 100)}%`;
      byId("ml-stat-pts").textContent = String(model.points.length);
      byId("ml-cm-tp").textContent = `TP ${model.metrics.tp}`;
      byId("ml-cm-fp").textContent = `FP ${model.metrics.fp}`;
      byId("ml-cm-fn").textContent = `FN ${model.metrics.fn}`;
      byId("ml-cm-tn").textContent = `TN ${model.metrics.tn}`;
    }

    function draw() {
      syncReadouts();
      drawMlField(fieldCanvas, model, predictMlPoint);
      drawMlNetworkAndCurves(netCanvas, model);
    }

    function resetModel() {
      pauseTraining();
      model = createMlModel(archSel.value, dataSel.value, {
        rate: Number(rateInput.value),
        l2: Number(l2Input.value)
      });
      stepMlEpoch(model, 1);
      draw();
    }

    archSel.addEventListener("change", () => {
      pauseTraining();
      const prevPts = model.points.map(p => ({ ...p }));
      model = createMlModel(archSel.value, dataSel.value, {
        rate: Number(rateInput.value),
        l2: Number(l2Input.value)
      });
      model.points = prevPts;
      stepMlEpoch(model, 15);
      draw();
    });
    dataSel.addEventListener("change", resetModel);
    rateInput.addEventListener("input", () => {
      model.rate = Number(rateInput.value);
      rateOut.value = model.rate.toFixed(2);
    });
    l2Input.addEventListener("input", () => {
      model.l2 = Number(l2Input.value);
      l2Out.value = model.l2.toFixed(4);
    });
    classToggle.addEventListener("click", () => {
      nextPointLabel = nextPointLabel === 1 ? 0 : 1;
      classToggle.textContent = nextPointLabel === 1 ? "Click adds: Class 1 (Blue)" : "Click adds: Class 0 (Amber)";
    });
    fieldCanvas.addEventListener("click", event => {
      const pt = mlCanvasToDomain(fieldCanvas, event.clientX, event.clientY);
      model.points.push({ x: pt.x, y: pt.y, label: nextPointLabel });
      stepMlEpoch(model, 4);
      draw();
    });
    stepBtn.addEventListener("click", () => {
      stepMlEpoch(model, 1);
      draw();
    });
    burstBtn.addEventListener("click", () => {
      stepMlEpoch(model, 25);
      draw();
    });
    resetBtn.addEventListener("click", resetModel);

    playBtn.addEventListener("click", () => {
      if (playing) {
        pauseTraining();
        return;
      }
      if (reducedMotion.matches) {
        stepMlEpoch(model, 25);
        draw();
        return;
      }
      playing = true;
      playBtn.setAttribute("aria-pressed", "true");
      playBtn.textContent = "Pause Loop";
      const loop = () => {
        rafId = 0;
        if (!playing || !labVisible || activeIndex !== 1) {
          pauseTraining();
          return;
        }
        stepMlEpoch(model, 2);
        draw();
        rafId = requestAnimationFrame(loop);
      };
      rafId = requestAnimationFrame(loop);
    });

    draw();
    return draw;
  }

  /* --------------------------------------------------------------------------
   * BENCH 2: 8-Bit Virtual CPU & Memory Bus
   * ------------------------------------------------------------------------*/
  async function setupCpuBench() {
    const {
      createCpuState,
      disassembleAt,
      setCpuRamByte,
      stepCpuInstruction,
      stepCpuMicroCycle
    } = await import("./lab/cpu-engine.mjs?v=1");
    const canvas = byId("cpu-canvas");
    const progSel = byId("cpu-program");
    const ramGridEl = byId("cpu-ram-grid");
    const phaseEl = byId("cpu-bus-summary");
    const disasmEl = byId("cpu-disasm");
    const stepMicroBtn = byId("cpu-step-micro");
    const stepInstBtn = byId("cpu-step-inst");
    const runBtn = byId("cpu-run");
    const resetBtn = byId("cpu-reset");

    let cpu = createCpuState(progSel.value);
    let timerId = 0;

    function stopCpuTimer() {
      if (timerId) clearInterval(timerId);
      timerId = 0;
      runBtn.setAttribute("aria-pressed", "false");
      runBtn.textContent = "Run Clock";
    }
    pauseOnHide.push(stopCpuTimer);

    function syncRamGrid() {
      const cells = [];
      for (let i = 0; i < 16; i++) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "ram-cell-btn" + (i === (cpu.pc & 0x0f) ? " is-pc" : "") + (i >= 12 ? " is-data" : "");
        btn.dataset.addr = String(i);
        btn.title = `RAM[0x0${i.toString(16).toUpperCase()}] = ${cpu.ram[i]} — click to increment (+1 mod 256)`;
        const addrLbl = document.createElement("span");
        addrLbl.textContent = `0x0${i.toString(16).toUpperCase()}`;
        const valLbl = document.createElement("strong");
        valLbl.textContent = cpu.ram[i].toString(16).toUpperCase().padStart(2, "0");
        const ascii = cpu.ram[i] >= 32 && cpu.ram[i] <= 126 ? String.fromCharCode(cpu.ram[i]) : String(cpu.ram[i]);
        const decLbl = document.createElement("span");
        decLbl.textContent = ascii;
        btn.append(addrLbl, valLbl, decLbl);
        cells.push(btn);
      }
      ramGridEl.replaceChildren(...cells);
    }

    function draw() {
      byId("cpu-stat-pc").textContent = `0x0${(cpu.pc & 0x0f).toString(16).toUpperCase()}`;
      byId("cpu-stat-r0").textContent = `${cpu.regs[0]} (0x${cpu.regs[0].toString(16).toUpperCase().padStart(2, "0")})`;
      byId("cpu-stat-cycles").textContent = String(cpu.cycles);
      byId("cpu-stat-status").textContent = cpu.halted ? "HALTED" : cpu.bus.stage;
      phaseEl.textContent = cpu.bus.summary;
      disasmEl.textContent = `Next @ PC: ${disassembleAt(cpu.ram, cpu.pc).mnemonic}`;
      syncRamGrid();
      drawCpuDatapath(canvas, cpu);
    }

    function loadProgram(key) {
      stopCpuTimer();
      cpu = createCpuState(key);
      draw();
    }

    progSel.addEventListener("change", () => loadProgram(progSel.value));
    ramGridEl.addEventListener("click", event => {
      const btn = event.target.closest("[data-addr]");
      if (!btn) return;
      const addr = Number(btn.dataset.addr);
      setCpuRamByte(cpu, addr, (cpu.ram[addr] + 1) & 0xff);
      draw();
    });
    stepMicroBtn.addEventListener("click", () => {
      stepCpuMicroCycle(cpu);
      draw();
    });
    stepInstBtn.addEventListener("click", () => {
      stepCpuInstruction(cpu);
      draw();
    });
    resetBtn.addEventListener("click", () => loadProgram(progSel.value));

    runBtn.addEventListener("click", () => {
      if (timerId) {
        stopCpuTimer();
        return;
      }
      if (cpu.halted) cpu = createCpuState(progSel.value);
      runBtn.setAttribute("aria-pressed", "true");
      runBtn.textContent = "Pause Clock";
      const stepMs = reducedMotion.matches ? 20 : 190;
      timerId = setInterval(() => {
        if (!labVisible || activeIndex !== 2 || cpu.halted) {
          stopCpuTimer();
          draw();
          return;
        }
        stepCpuMicroCycle(cpu);
        draw();
      }, stepMs);
    });

    draw();
    return draw;
  }

  /* --------------------------------------------------------------------------
   * BENCH 3: Defensive Firewall & Native Web Crypto SHA-256
   * ------------------------------------------------------------------------*/
  async function setupSecurityBench() {
    const {
      DEFAULT_FIREWALL_RULES,
      compareDigestBits,
      evaluateFirewallScenario,
      sha256Hex
    } = await import("./lab/security-engine.mjs?v=1");
    const topoCanvas = byId("sec-topo-canvas");
    const digestCanvas = byId("sec-digest-canvas");
    const scenarioSel = byId("sec-scenario");
    const rateCapInput = byId("sec-rate-cap");
    const rateCapOut = byId("sec-rate-out");
    const aclListEl = byId("sec-acl-list");
    const sendBtn = byId("sec-send-pkt");
    const baseInput = byId("sec-hash-a");
    const editInput = byId("sec-hash-b");
    const hashOutA = byId("sec-digest-a");
    const hashOutB = byId("sec-digest-b");
    const tamperBtn = byId("sec-tamper");

    const rules = DEFAULT_FIREWALL_RULES.map(r => ({ ...r }));
    let fwResult = evaluateFirewallScenario(scenarioSel.value, rules, Number(rateCapInput.value));
    let pulseT = 1;
    let rafId = 0;
    let digestState = { diffMask: new Array(256).fill(0), flippedBits: 0, avalanchePct: 0 };

    function stopAnim() {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
    }
    pauseOnHide.push(stopAnim);

    function renderRules() {
      aclListEl.replaceChildren(
        ...rules.map((rule, idx) => {
          const row = document.createElement("div");
          row.className = "acl-row";
          const btn = document.createElement("button");
          btn.type = "button";
          btn.dataset.ruleIdx = String(idx);
          btn.setAttribute("aria-pressed", String(rule.enabled));
          btn.textContent = rule.enabled ? rule.action : "DISABLED";
          const text = document.createElement("span");
          text.textContent = `${rule.id.toUpperCase()} · ${rule.protocol}/${rule.port} · ${rule.note}`;
          row.append(btn, text);
          return row;
        })
      );
    }

    function drawTopologyOnly() {
      byId("sec-stat-allowed").textContent = String(fwResult.allowed);
      byId("sec-stat-blocked").textContent = String(fwResult.blocked);
      drawSecurityTopology(topoCanvas, fwResult, Number(rateCapInput.value), pulseT);
    }

    function runFirewall(animate = true) {
      const cap = Number(rateCapInput.value);
      rateCapOut.value = `${cap}/m`;
      fwResult = evaluateFirewallScenario(scenarioSel.value, rules, cap);
      stopAnim();
      if (!animate || reducedMotion.matches || !labVisible) {
        pulseT = 1;
        drawTopologyOnly();
        return;
      }
      const start = performance.now();
      const tick = now => {
        rafId = 0;
        if (!labVisible || activeIndex !== 3) {
          pulseT = 1;
          drawTopologyOnly();
          return;
        }
        pulseT = Math.min(1, (now - start) / 620);
        drawTopologyOnly();
        if (pulseT < 1) rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    }

    async function updateSha256() {
      const [hexA, hexB] = await Promise.all([
        sha256Hex(baseInput.value),
        sha256Hex(editInput.value)
      ]);
      hashOutA.textContent = hexA;
      hashOutB.textContent = hexB;
      digestState = compareDigestBits(hexA, hexB);
      byId("sec-stat-flips").textContent = `${digestState.flippedBits}/256`;
      byId("sec-stat-avalanche").textContent = `${digestState.avalanchePct}%`;
      drawDigestMatrix(digestCanvas, digestState.diffMask, digestState.flippedBits, digestState.avalanchePct);
    }

    scenarioSel.addEventListener("change", () => runFirewall(true));
    rateCapInput.addEventListener("input", () => runFirewall(false));
    sendBtn.addEventListener("click", () => runFirewall(true));
    aclListEl.addEventListener("click", event => {
      const btn = event.target.closest("[data-rule-idx]");
      if (!btn) return;
      const rule = rules[Number(btn.dataset.ruleIdx)];
      rule.enabled = !rule.enabled;
      renderRules();
      runFirewall(true);
    });
    baseInput.addEventListener("input", updateSha256);
    editInput.addEventListener("input", updateSha256);
    tamperBtn.addEventListener("click", () => {
      const val = editInput.value || "abc";
      const last = val.charCodeAt(val.length - 1);
      editInput.value = val.slice(0, -1) + String.fromCharCode(last ^ 1);
      updateSha256();
    });

    renderRules();
    runFirewall(false);
    updateSha256();
    return () => {
      drawTopologyOnly();
      drawDigestMatrix(digestCanvas, digestState.diffMask, digestState.flippedBits, digestState.avalanchePct);
    };
  }

  /* --------------------------------------------------------------------------
   * BENCH 4: Embedded PID Closed-Loop Controller & Plant
   * ------------------------------------------------------------------------*/
  async function setupPidBench() {
    const {
      createPidState,
      getPidMetrics,
      injectPidDisturbance,
      setPidSetpoint,
      stepPidSimulation
    } = await import("./lab/pid-engine.mjs?v=1");
    const scopeCanvas = byId("pid-scope-canvas");
    const rotorCanvas = byId("pid-rotor-canvas");
    const presetSel = byId("pid-preset");
    const spInput = byId("pid-setpoint");
    const kpInput = byId("pid-kp");
    const kiInput = byId("pid-ki");
    const kdInput = byId("pid-kd");
    const spOut = byId("pid-sp-out");
    const kpOut = byId("pid-kp-out");
    const kiOut = byId("pid-ki-out");
    const kdOut = byId("pid-kd-out");
    const runBtn = byId("pid-run");
    const disturbBtn = byId("pid-disturb");
    const resetBtn = byId("pid-reset");

    let pid = createPidState(presetSel.value);
    for (let i = 0; i < 65; i++) stepPidSimulation(pid, 0.025);
    let running = false;
    let rafId = 0;

    function pausePid() {
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
      runBtn.setAttribute("aria-pressed", "false");
      runBtn.textContent = "Run Closed Loop";
    }
    pauseOnHide.push(pausePid);

    function syncOutputs() {
      spOut.value = `${pid.setpoint}°`;
      kpOut.value = pid.kp.toFixed(2);
      kiOut.value = pid.ki.toFixed(2);
      kdOut.value = pid.kd.toFixed(2);
      const m = getPidMetrics(pid);
      byId("pid-stat-angle").textContent = `${m.angleDeg}°`;
      byId("pid-stat-error").textContent = `${m.steadyStateErrorDeg}°`;
      byId("pid-stat-overshoot").textContent = `${m.overshootPct}%`;
      byId("pid-stat-pwm").textContent = `${m.pwmDutyPct}%`;
    }

    function draw() {
      syncOutputs();
      drawPidOscilloscope(scopeCanvas, pid);
      drawPidRotor(rotorCanvas, pid);
    }

    function applyPreset(key) {
      pausePid();
      pid = createPidState(key);
      spInput.value = String(pid.setpoint);
      kpInput.value = String(pid.kp);
      kiInput.value = String(pid.ki);
      kdInput.value = String(pid.kd);
      for (let i = 0; i < 65; i++) stepPidSimulation(pid, 0.025);
      draw();
    }

    presetSel.addEventListener("change", () => applyPreset(presetSel.value));
    spInput.addEventListener("input", () => {
      setPidSetpoint(pid, Number(spInput.value));
      stepPidSimulation(pid, 0.025);
      draw();
    });
    kpInput.addEventListener("input", () => { pid.kp = Number(kpInput.value); draw(); });
    kiInput.addEventListener("input", () => { pid.ki = Number(kiInput.value); draw(); });
    kdInput.addEventListener("input", () => { pid.kd = Number(kdInput.value); draw(); });

    disturbBtn.addEventListener("click", () => {
      injectPidDisturbance(pid, -75);
      for (let i = 0; i < (reducedMotion.matches ? 45 : 3); i++) stepPidSimulation(pid, 0.025);
      draw();
    });
    resetBtn.addEventListener("click", () => applyPreset(presetSel.value));

    runBtn.addEventListener("click", () => {
      if (running) {
        pausePid();
        return;
      }
      if (reducedMotion.matches) {
        for (let i = 0; i < 40; i++) stepPidSimulation(pid, 0.025);
        draw();
        return;
      }
      running = true;
      runBtn.setAttribute("aria-pressed", "true");
      runBtn.textContent = "Pause Loop";
      const loop = () => {
        rafId = 0;
        if (!running || !labVisible || activeIndex !== 4) {
          pausePid();
          return;
        }
        stepPidSimulation(pid, 0.025);
        draw();
        rafId = requestAnimationFrame(loop);
      };
      rafId = requestAnimationFrame(loop);
    });

    draw();
    return draw;
  }

  function initBench(index) {
    if (initialized[index]) return Promise.resolve();
    if (benchPromises[index]) return benchPromises[index];
    const factories = [setupPipelineBench, setupMlBench, setupCpuBench, setupSecurityBench, setupPidBench];
    const promise = Promise.resolve(factories[index]?.())
      .then(renderer => {
        initialized[index] = true;
        benchRenderers[index] = renderer ?? null;
        if (activeIndex === index) benchRenderers[index]?.();
      })
      .catch(error => {
        benchPromises[index] = null;
        console.error(error);
      });
    benchPromises[index] = promise;
    return promise;
  }

  if (typeof IntersectionObserver === "function") {
    new IntersectionObserver(([entry]) => {
      labVisible = Boolean(entry?.isIntersecting);
      if (!labVisible) pauseOnHide.forEach(fn => fn());
      else renderActiveBench();
    }, { rootMargin: "350px 0px", threshold: 0.01 }).observe(labEl);
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pauseOnHide.forEach(fn => fn());
  });
  if (typeof ResizeObserver === "function") {
    new ResizeObserver(() => {
      if (labVisible) benchRenderers[activeIndex]?.();
    }).observe(labEl);
  }

  tabsEl.hidden = false;
  if (labVisible) selectTab(0);

  return {
    selectTab(index) {
      selectTab(index, true);
      labEl.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "nearest" });
    }
  };
}
