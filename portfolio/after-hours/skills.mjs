const web = ["JavaScript","HTML","Three.js","Git"];
const worker = ["JavaScript","Wrangler","Telegram Bot API","Cloudflare Workers"];
const topics = [
  ["Python","core","I use Python to write scripts and work through programming exercises.",["Machine Learning","Cybersecurity","Git"]],
  ["JavaScript","core","JavaScript powers the interactive portfolio, the simulator, and the cinema bot.",[...worker,"HTML","Three.js"],"ev3-line-lab.html","EV3 Line Lab"],
  ["HTML","core","HTML gives the portfolio and case pages their structure.",web],
  ["Cloudflare Workers","core","A Worker checks listings for new cinema presales.",worker,"cinema-monitor-az.html","Cinema Monitor AZ"],
  ["Telegram Bot API","core","The cinema monitor sends presale notices to Telegram.",worker,"cinema-monitor-az.html","Cinema Monitor AZ"],
  ["Wrangler","core","I deploy the Cinema Monitor Worker using Wrangler.",worker,"cinema-monitor-az.html","Deployment details"],
  ["Three.js","core","Three.js renders the tracks and robot in my browser simulator.",web,"ev3-line-lab.html","EV3 Line Lab"],
  ["Git","core","I use Git to track and publish changes to the portfolio.",[...web,"Python","Linux"]],
  ["C","exploring","I’m learning how C represents and stores data.",["C++","Linux"]],
  ["C++","exploring","I’m learning how memory and types shape program behavior.",["C","Linux"]],
  ["Linux","exploring","I’m exploring the command line, files, and processes.",["C","C++","Git"]],
  ["Machine Learning","exploring","I’m learning to train models and read loss and accuracy curves.",["Python"]],
  ["Cybersecurity","exploring","I’m learning why credentials need separate storage and how software handles them.",["Python","Linux"]]
];

export function initSkills() {
  const map = document.querySelector("#skill-map");
  const nodes = document.querySelector("#skill-nodes");
  const filters = document.querySelector("#skill-filters");
  const fact = document.querySelector("#skill-fact");
  const proof = document.querySelector("#skill-proof");
  const canvas = map.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const buttons = new Map();
  let group = "all";
  let selected = topics[0];

  function paint() {
    const topic = selected;
    const origin = buttons.get(topic[0]);
    const related = new Set(topic[3].filter(name => name !== topic[0]));
    for (const [name, button] of buttons) {
      button.classList.toggle("current", name === topic[0]);
      button.classList.toggle("linked", related.has(name));
      button.setAttribute("aria-pressed", String(name === selected[0]));
    }
    if (!ctx) return;
    const rect = map.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const scale = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(rect.width * scale);
    canvas.height = Math.round(rect.height * scale);
    const center = element => {
      const box = element.getBoundingClientRect();
      return [(box.x + box.width / 2 - rect.x) * scale, (box.y + box.height / 2 - rect.y) * scale];
    };
    ctx.lineWidth = 1.5 * scale;
    ctx.strokeStyle = "#efc58b74";
    const [x,y] = center(origin);
    for (const key of related) {
      const button = buttons.get(key);
      if (!button || button.hidden) continue;
      const [endX,endY] = center(button);
      ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.quadraticCurveTo(x,endY,endX,endY);
      ctx.stroke();
    }
  }

  function select(topic) {
    selected = topic;
    fact.textContent = topic[2];
    proof.replaceChildren();
    if (topic[4]) {
      const link = document.createElement("a");
      link.href = "./" + topic[4];
      link.textContent = topic[5] + " ↗";
      proof.append(link);
    }
    paint();
  }

  for (const topic of topics) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = topic[0];
    button.addEventListener("click", () => select(topic));
    buttons.set(topic[0],button);
    nodes.append(button);
  }

  filters.addEventListener("click", event => {
    const target = event.target.closest("[data-group]");
    if (!target) return;
    group = target.dataset.group;
    for (const button of filters.querySelectorAll("button")) button.setAttribute("aria-pressed", String(button === target));
    for (const topic of topics) buttons.get(topic[0]).hidden = group !== "all" && topic[1] !== group;
    if (buttons.get(selected[0]).hidden) select(topics.find(topic => topic[1] === group));
    else paint();
  });
  map.hidden = filters.hidden = false;
  const aliases = {workers:"cloudflare workers",telegram:"telegram bot api",three:"three.js"};
  const requested = new URLSearchParams(location.search).get("skill")?.trim().toLowerCase();
  const linkedTopic = requested ? topics.find(topic => topic[0].toLowerCase() === (aliases[requested] ?? requested)) : undefined;
  select(linkedTopic ?? selected);
  if (typeof ResizeObserver === "function") new ResizeObserver(paint).observe(map);
}
