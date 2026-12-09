const byId = id => document.getElementById(id);

export function train(epochs, rate) {
  const points = [[-2,-1,0],[-1,-2,0],[-1,.8,0],[-.5,-.1,0],[.5,.3,1],[1,1.5,1],[1,-.4,1],[2,0,1]];
  const sigmoid = x => 1 / (1 + Math.exp(-x));
  const history = [];
  let wx = -.25, wy = .4, bias = -.6;
  for (let epoch = 0; epoch < epochs; epoch++) {
    let dx = 0, dy = 0, db = 0, loss = 0, right = 0;
    for (const [x,y,label] of points) {
      const probability = sigmoid(x * wx + y * wy + bias);
      const error = probability - label;
      dx += error * x;
      dy += error * y;
      db += error;
      loss -= Math.log(Math.max(1e-9, label ? probability : 1 - probability));
      if (Number(probability >= .5) === label) right++;
    }
    history.push({loss:loss / points.length,accuracy:right / points.length});
    wx -= rate * dx / points.length;
    wy -= rate * dy / points.length;
    bias -= rate * db / points.length;
  }
  return history;
}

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
    const options = {ArrowLeft:index ? index - 1 : last,ArrowRight:(index + 1) % buttons.length,Home:0,End:last};
    if (!Object.hasOwn(options,event.key)) return;
    event.preventDefault();
    select(options[event.key],true);
  });
  tabs.hidden = false;
  select(0);

  byId("run-cinema").addEventListener("click", () => {
    const previous = '[{"id":"01","title":"Retro Night","presale":true}]';
    const current = '[{"id":"01","title":"Retro Night","presale":true},{"id":"02","title":"Midnight Screening","presale":true}]';
    const existing = new Set(JSON.parse(previous).filter(item => item.presale).map(item => item.id));
    const added = JSON.parse(current).filter(item => item.presale && !existing.has(item.id));
    byId("cinema-output").textContent = added.map(item => "DEMO · Telegram alert\nPresale is open: " + item.title).join("\n");
  });

  const epochs = byId("epochs"), rate = byId("learning-rate");
  const chart = byId("loss-chart");
  const graph = chart.getContext("2d");
  function renderChart() {
    const iterations = Number(epochs.value);
    const speed = Number(rate.value);
    byId("epochs-value").value = String(iterations);
    byId("rate-value").value = speed.toFixed(2);
    const results = train(iterations,speed);
    const last = results.at(-1);
    byId("training-results").value = last.loss.toFixed(3) + " loss · " + Math.round(last.accuracy * 100) + "% training accuracy";
    if (!graph) return;
    graph.clearRect(0,0,chart.width,chart.height);
    graph.strokeStyle = "#443e50";
    graph.lineWidth = 1;
    for (let line = 0; line <= 4; line++) {
      const y = 15 + line * (chart.height - 30) / 4;
      graph.beginPath(); graph.moveTo(12,y); graph.lineTo(chart.width - 12,y); graph.stroke();
    }
    for (const [metric,color] of [["loss","#f1a773"],["accuracy","#9ac5ec"]]) {
      graph.beginPath();
      graph.strokeStyle = color;
      graph.lineWidth = 3;
      results.forEach((sample,index) => {
        const x = 12 + index / (results.length - 1) * (chart.width - 24);
        const y = chart.height - 15 - Math.min(1,sample[metric]) * (chart.height - 30);
        if (index === 0) graph.moveTo(x,y);
        else graph.lineTo(x,y);
      });
      graph.stroke();
    }
  }
  epochs.addEventListener("input",renderChart);
  rate.addEventListener("input",renderChart);

  byId("run-shell").addEventListener("click", () => {
    const bytes = [65,68,65,10];
    const text = byId("shell-mode").value === "hex"
      ? bytes.map(byte => byte.toString(16).padStart(2,"0")).join(" ")
      : String.fromCharCode(...bytes);
    byId("shell-output").textContent = text;
  });

  panels[3].addEventListener("click", event => {
    const choice = event.target.closest("[data-safe]");
    if (!choice) return;
    byId("security-output").textContent = choice.dataset.safe === "no"
      ? "Patched ✓ Keep the token in a secret binding and read it at runtime."
      : "This line is ordinary configuration. Look for the fake token.";
  });
}
