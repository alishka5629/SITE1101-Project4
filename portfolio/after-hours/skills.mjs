const domains = [
  { id: "web", label: "Web & Cloud" },
  { id: "sim", label: "Simulation & 3D" },
  { id: "systems", label: "Systems & Low-Level" },
  { id: "data", label: "Data & Security" }
];

const topics = [
  {
    name: "Python",
    group: "core",
    domain: "data",
    labTab: 1,
    labLabel: "Open Python · ML demo",
    fact: "I use Python to write scripts and work through programming exercises.",
    links: ["Machine Learning", "Cybersecurity", "Git"],
    proofs: [{ href: "projects.html", label: "Projects Showcase" }]
  },
  {
    name: "JavaScript",
    group: "core",
    domain: "web",
    labTab: 0,
    labLabel: "Open JS · Workers demo",
    fact: "JavaScript powers the interactive portfolio, the simulator, and the cinema bot.",
    links: ["Cloudflare Workers", "Telegram Bot API", "Wrangler", "HTML", "Three.js"],
    proofs: [
      { href: "ev3-line-lab.html", label: "EV3 Line Lab" },
      { href: "cinema-monitor-az.html", label: "Cinema Monitor AZ" }
    ]
  },
  {
    name: "HTML",
    group: "core",
    domain: "web",
    labTab: 0,
    labLabel: "Open JS · Workers demo",
    fact: "HTML gives the portfolio and case pages their semantic structure.",
    links: ["JavaScript", "Three.js", "Git"],
    proofs: [{ href: "projects.html", label: "Portfolio & Case Pages" }]
  },
  {
    name: "Cloudflare Workers",
    group: "core",
    domain: "web",
    labTab: 0,
    labLabel: "Simulate Worker diff",
    fact: "A Worker checks cinema listings on a schedule and triggers presale notices.",
    links: ["JavaScript", "Wrangler", "Telegram Bot API"],
    proofs: [{ href: "cinema-monitor-az.html", label: "Cinema Monitor AZ" }]
  },
  {
    name: "Telegram Bot API",
    group: "core",
    domain: "web",
    labTab: 0,
    labLabel: "Preview Telegram alert",
    fact: "The cinema monitor formats and dispatches presale notices directly to Telegram.",
    links: ["JavaScript", "Cloudflare Workers", "Wrangler"],
    proofs: [{ href: "cinema-monitor-az.html", label: "Cinema Monitor AZ" }]
  },
  {
    name: "Wrangler",
    group: "core",
    domain: "web",
    labTab: 0,
    labLabel: "Open JS · Workers demo",
    fact: "I develop and deploy the Cinema Monitor Worker and secrets via Wrangler.",
    links: ["JavaScript", "Cloudflare Workers", "Telegram Bot API"],
    proofs: [{ href: "cinema-monitor-az.html", label: "Deployment details" }]
  },
  {
    name: "Three.js",
    group: "core",
    domain: "sim",
    labTab: 0,
    labLabel: "Open JS · Workers demo",
    fact: "Three.js renders the 3D tracks and LEGO EV3 robot inside my browser simulator.",
    links: ["JavaScript", "HTML", "Git"],
    proofs: [
      { href: "ev3-line-lab.html", label: "EV3 Line Lab" },
      { href: "robotics.html", label: "LEGO EV3 Robot" }
    ]
  },
  {
    name: "Git",
    group: "core",
    domain: "web",
    labTab: 2,
    labLabel: "Open C++ · Linux demo",
    fact: "I use Git checkpoints and branches to track and publish portfolio and project changes.",
    links: ["JavaScript", "HTML", "Python", "Linux"],
    proofs: [{ href: "projects.html", label: "Projects Showcase" }]
  },
  {
    name: "C",
    group: "exploring",
    domain: "systems",
    labTab: 2,
    labLabel: "Inspect byte memory",
    fact: "I’m learning how C represents memory, pointers, and low-level data.",
    links: ["C++", "Linux"],
    proofs: [{ href: "hardware.html", label: "How Does Hardware Work?" }]
  },
  {
    name: "C++",
    group: "exploring",
    domain: "systems",
    labTab: 2,
    labLabel: "Run C++ byte inspector",
    fact: "I’m learning how types, arrays, and memory layout shape program behavior.",
    links: ["C", "Linux"],
    proofs: []
  },
  {
    name: "Linux",
    group: "exploring",
    domain: "systems",
    labTab: 2,
    labLabel: "Open C++ · Linux demo",
    fact: "I’m exploring the command line, filesystems, permissions, and processes.",
    links: ["C", "C++", "Git", "Cybersecurity"],
    proofs: []
  },
  {
    name: "Machine Learning",
    group: "exploring",
    domain: "data",
    labTab: 1,
    labLabel: "Train live classifier",
    fact: "I’m learning how gradient descent minimizes loss and shapes decision boundaries.",
    links: ["Python"],
    proofs: []
  },
  {
    name: "Cybersecurity",
    group: "exploring",
    domain: "data",
    labTab: 3,
    labLabel: "Run secret audit",
    fact: "I’m learning why credentials require runtime secret bindings rather than source literals.",
    links: ["Python", "Linux", "Cloudflare Workers"],
    proofs: [{ href: "cinema-monitor-az.html", label: "Cinema Monitor AZ" }]
  }
];

const topicMap = new Map(topics.map(t => [t.name, t]));
const domainMap = new Map(domains.map(d => [d.id, d.label]));

export function initSkills({ onSelectLabTab } = {}) {
  const map = document.querySelector("#skill-map");
  const nodes = document.querySelector("#skill-nodes");
  const filters = document.querySelector("#skill-filters");
  const fact = document.querySelector("#skill-fact");
  const proof = document.querySelector("#skill-proof");
  const linksRow = document.querySelector("#skill-links-row");
  const activeName = document.querySelector("#skill-active-name");
  const activeBadge = document.querySelector("#skill-active-badge");
  const activeDomain = document.querySelector("#skill-active-domain");
  const labJump = document.querySelector("#skill-lab-jump");
  const canvas = map.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const buttons = new Map();
  const orderedButtons = [];

  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let group = "all";
  let selected = topics[1]; // Start on JavaScript as rich hub
  let preview = null;
  let visible = false;
  let rafId = 0;
  let pulsePhase = 0;
  let lastTick = 0;

  function makeChip(text, onClick) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "conn-chip";
    btn.textContent = text;
    btn.addEventListener("click", onClick);
    return btn;
  }

  function paintStatic(now = 0) {
    const active = preview ?? selected;
    const related = new Set(active.links.filter(name => name !== active.name));

    for (const topic of topics) {
      const button = buttons.get(topic.name);
      button.classList.toggle("current", topic.name === selected.name);
      button.classList.toggle("previewed", preview ? topic.name === preview.name : false);
      button.classList.toggle("linked", related.has(topic.name));
      button.setAttribute("aria-pressed", String(topic.name === selected.name));
    }

    if (!ctx) return;
    const rect = map.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const scale = Math.min(devicePixelRatio || 1, 2);
    const targetW = Math.round(rect.width * scale);
    const targetH = Math.round(rect.height * scale);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    } else {
      ctx.clearRect(0, 0, targetW, targetH);
    }

    const center = el => {
      const box = el.getBoundingClientRect();
      return [(box.x + box.width / 2 - rect.x) * scale, (box.y + box.height / 2 - rect.y) * scale];
    };

    // 1. Subtle ambient base constellation mesh
    ctx.lineWidth = 1 * scale;
    ctx.strokeStyle = "rgba(190, 181, 201, 0.08)";
    const drawnPairs = new Set();
    for (const t of topics) {
      const b1 = buttons.get(t.name);
      if (!b1 || b1.hidden) continue;
      const [x1, y1] = center(b1);
      for (const peer of t.links) {
        const key = t.name < peer ? `${t.name}|${peer}` : `${peer}|${t.name}`;
        if (drawnPairs.has(key)) continue;
        drawnPairs.add(key);
        const b2 = buttons.get(peer);
        if (!b2 || b2.hidden) continue;
        const [x2, y2] = center(b2);
        const cx = (x1 + x2) / 2;
        const cy = Math.min(y1, y2) - Math.abs(x2 - x1) * 0.08;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(cx, cy, x2, y2);
        ctx.stroke();
      }
    }

    // 2. Highlighted active traces & animated signal pulses
    const originBtn = buttons.get(active.name);
    if (!originBtn || originBtn.hidden) return;
    const [ox, oy] = center(originBtn);

    if (now) {
      const dt = Math.min(50, now - (lastTick || now));
      lastTick = now;
      pulsePhase = (pulsePhase + dt * 0.00075) % 1;
    }

    for (const peerName of related) {
      const targetBtn = buttons.get(peerName);
      if (!targetBtn || targetBtn.hidden) continue;
      const [tx, ty] = center(targetBtn);
      const ctrlX = ox + (tx - ox) * 0.35;
      const ctrlY = ty + (oy - ty) * 0.15;

      const grad = ctx.createLinearGradient(ox, oy, tx, ty);
      grad.addColorStop(0, "rgba(239, 197, 139, 0.85)");
      grad.addColorStop(1, "rgba(184, 93, 107, 0.55)");

      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.7 * scale;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.quadraticCurveTo(ctrlX, ctrlY, tx, ty);
      ctx.stroke();

      // Target terminal dot
      ctx.fillStyle = "rgba(239, 197, 139, 0.72)";
      ctx.beginPath();
      ctx.arc(tx, ty, 2.4 * scale, 0, Math.PI * 2);
      ctx.fill();

      // Animated pulse packet along quadratic Bezier
      if (!reduced.matches) {
        const u = pulsePhase;
        const inv = 1 - u;
        const px = inv * inv * ox + 2 * inv * u * ctrlX + u * u * tx;
        const py = inv * inv * oy + 2 * inv * u * ctrlY + u * u * ty;
        ctx.fillStyle = "#fff4df";
        ctx.beginPath();
        ctx.arc(px, py, 2.6 * scale, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function syncLoop() {
    const shouldAnimate = visible && !reduced.matches && !document.hidden;
    if (shouldAnimate && !rafId) {
      lastTick = performance.now();
      const tick = now => {
        rafId = 0;
        if (!visible || reduced.matches || document.hidden) return;
        paintStatic(now);
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    } else if (!shouldAnimate && rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
      paintStatic(0);
    }
  }

  function select(topic, { focusBtn = false } = {}) {
    selected = topic;
    preview = null;
    if (activeName) activeName.textContent = topic.name;
    if (activeBadge) {
      activeBadge.textContent = topic.group === "core" ? "Core Stack" : "Exploring";
      activeBadge.dataset.tier = topic.group;
    }
    if (activeDomain) activeDomain.textContent = domainMap.get(topic.domain) ?? "";
    fact.textContent = topic.fact;

    if (linksRow) {
      linksRow.replaceChildren();
      const title = document.createElement("span");
      title.className = "inspector-label";
      title.textContent = "Connects with";
      linksRow.append(title);
      for (const peerName of topic.links) {
        const peer = topicMap.get(peerName);
        if (!peer) continue;
        linksRow.append(
          makeChip(peer.name, () => {
            if (buttons.get(peer.name).hidden) {
              group = "all";
              for (const b of filters.querySelectorAll("button")) {
                b.setAttribute("aria-pressed", String(b.dataset.group === "all"));
              }
              for (const t of topics) buttons.get(t.name).hidden = false;
            }
            select(peer, { focusBtn: true });
          })
        );
      }
    }

    proof.replaceChildren();
    if (topic.proofs?.length) {
      const title = document.createElement("span");
      title.className = "inspector-label";
      title.textContent = "Applied in";
      proof.append(title);
      for (const item of topic.proofs) {
        const link = document.createElement("a");
        link.href = "./" + item.href;
        link.textContent = item.label + " ↗";
        proof.append(link);
      }
    }

    if (labJump && onSelectLabTab) {
      labJump.hidden = false;
      labJump.textContent = (topic.labLabel ?? "Open in Live Playground") + " →";
      labJump.onclick = () => onSelectLabTab(topic.labTab);
    }

    if (focusBtn) buttons.get(topic.name)?.focus({ preventScroll: true });
    paintStatic(0);
  }

  // Group nodes cleanly inside domain clusters so topology feels architectural
  const byDomain = new Map(domains.map(d => [d.id, []]));
  for (const topic of topics) byDomain.get(topic.domain).push(topic);

  for (const domain of domains) {
    const cluster = document.createElement("div");
    cluster.className = "node-cluster";
    cluster.dataset.domain = domain.id;
    const heading = document.createElement("span");
    heading.className = "cluster-title";
    heading.textContent = domain.label;
    const tray = document.createElement("div");
    tray.className = "cluster-tray";
    for (const topic of byDomain.get(domain.id)) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = topic.name;
      button.dataset.tier = topic.group;
      button.addEventListener("click", () => select(topic));
      button.addEventListener("pointerenter", () => {
        if (!buttons.get(topic.name).hidden) {
          preview = topic;
          paintStatic(0);
        }
      });
      button.addEventListener("pointerleave", () => {
        if (preview === topic) {
          preview = null;
          paintStatic(0);
        }
      });
      buttons.set(topic.name, button);
      orderedButtons.push(button);
      tray.append(button);
    }
    cluster.append(heading, tray);
    nodes.append(cluster);
  }

  nodes.addEventListener("keydown", event => {
    const visibleButtons = orderedButtons.filter(b => !b.hidden);
    const idx = visibleButtons.indexOf(document.activeElement);
    if (idx === -1) return;
    let nextIdx = -1;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") nextIdx = (idx + 1) % visibleButtons.length;
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") nextIdx = (idx - 1 + visibleButtons.length) % visibleButtons.length;
    else if (event.key === "Home") nextIdx = 0;
    else if (event.key === "End") nextIdx = visibleButtons.length - 1;
    if (nextIdx === -1) return;
    event.preventDefault();
    const targetBtn = visibleButtons[nextIdx];
    const targetTopic = topicMap.get(targetBtn.textContent);
    if (targetTopic) select(targetTopic, { focusBtn: true });
  });

  filters.addEventListener("click", event => {
    const target = event.target.closest("[data-group]");
    if (!target) return;
    group = target.dataset.group;
    for (const button of filters.querySelectorAll("button")) {
      button.setAttribute("aria-pressed", String(button === target));
    }
    for (const topic of topics) {
      buttons.get(topic.name).hidden = group !== "all" && topic.group !== group;
    }
    for (const cluster of nodes.querySelectorAll(".node-cluster")) {
      const anyVisible = [...cluster.querySelectorAll("button")].some(b => !b.hidden);
      cluster.hidden = !anyVisible;
    }
    if (buttons.get(selected.name).hidden) {
      const fallback = topics.find(topic => topic.group === group);
      if (fallback) select(fallback);
    } else {
      paintStatic(0);
    }
  });

  map.hidden = filters.hidden = false;
  const aliases = { workers: "cloudflare workers", telegram: "telegram bot api", three: "three.js" };
  const requested = new URLSearchParams(location.search).get("skill")?.trim().toLowerCase();
  const linkedTopic = requested
    ? topics.find(topic => topic.name.toLowerCase() === (aliases[requested] ?? requested))
    : undefined;

  select(linkedTopic ?? selected);
  if (typeof ResizeObserver === "function") new ResizeObserver(() => paintStatic(0)).observe(map);
  if (typeof IntersectionObserver === "function") {
    new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      syncLoop();
    }, { threshold: 0.05 }).observe(map);
  }
  document.addEventListener("visibilitychange", syncLoop);
  reduced.addEventListener("change", syncLoop);
}
