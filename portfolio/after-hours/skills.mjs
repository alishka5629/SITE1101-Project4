const domains = [
  { id: "web", label: "Web & Cloud", cx: 28, cy: 42, wmX: 6, wmY: 10 },
  { id: "sim", label: "Simulation & 3D", cx: 25, cy: 14, wmX: 6, wmY: 4 },
  { id: "systems", label: "Systems & Low-Level", cx: 76, cy: 73, wmX: 59, wmY: 93 },
  { id: "data", label: "Data & Security", cx: 80, cy: 33, wmX: 62, wmY: 10 }
];

const topics = [
  {
    name: "Python",
    group: "core",
    domain: "data",
    pos: [70, 26],
    labTab: 1,
    labLabel: "Open Python · ML Workbench",
    fact: "I use Python to write scripts and work through programming exercises.",
    links: ["Machine Learning", "Cybersecurity", "Git"],
    proofs: [{ href: "#projects", label: "Projects" }]
  },
  {
    name: "JavaScript",
    group: "core",
    domain: "web",
    pos: [24, 42],
    labTab: 0,
    labLabel: "Open JS · Workers Workbench",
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
    pos: [10, 30],
    labTab: 0,
    labLabel: "Open JS · Workers Workbench",
    fact: "HTML gives the portfolio and case pages their semantic structure.",
    links: ["JavaScript", "Three.js", "Git"],
    proofs: [{ href: "#projects", label: "Portfolio & Case Pages" }]
  },
  {
    name: "Cloudflare Workers",
    group: "core",
    domain: "web",
    pos: [45, 19],
    labTab: 0,
    labLabel: "Simulate Worker Diff",
    fact: "A Worker checks cinema listings on a schedule and triggers presale notices.",
    links: ["JavaScript", "Wrangler", "Telegram Bot API"],
    proofs: [{ href: "cinema-monitor-az.html", label: "Cinema Monitor AZ" }]
  },
  {
    name: "Telegram Bot API",
    group: "core",
    domain: "web",
    pos: [48, 44],
    labTab: 0,
    labLabel: "Preview Telegram Alert",
    fact: "The cinema monitor formats and dispatches presale notices directly to Telegram.",
    links: ["JavaScript", "Cloudflare Workers", "Wrangler"],
    proofs: [{ href: "cinema-monitor-az.html", label: "Cinema Monitor AZ" }]
  },
  {
    name: "Wrangler",
    group: "core",
    domain: "web",
    pos: [35, 70],
    labTab: 0,
    labLabel: "Open JS · Workers Workbench",
    fact: "I develop and deploy the Cinema Monitor Worker and secrets via Wrangler.",
    links: ["JavaScript", "Cloudflare Workers", "Telegram Bot API"],
    proofs: [{ href: "cinema-monitor-az.html", label: "Deployment details" }]
  },
  {
    name: "Three.js",
    group: "core",
    domain: "sim",
    pos: [26, 14],
    labTab: 0,
    labLabel: "Open JS · Workers Workbench",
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
    pos: [13, 66],
    labTab: 2,
    labLabel: "Open C++ · Linux Workbench",
    fact: "I use Git checkpoints and branches to track and publish portfolio and project changes.",
    links: ["JavaScript", "HTML", "Python", "Linux"],
    proofs: [{ href: "#projects", label: "Projects" }]
  },
  {
    name: "C",
    group: "exploring",
    domain: "systems",
    pos: [91, 74],
    labTab: 2,
    labLabel: "Inspect Byte Memory",
    fact: "I’m learning how C represents memory, pointers, and low-level data.",
    links: ["C++", "Linux"],
    proofs: [{ href: "hardware.html", label: "How Does Hardware Work?" }]
  },
  {
    name: "C++",
    group: "exploring",
    domain: "systems",
    pos: [76, 84],
    labTab: 2,
    labLabel: "Run C++ Byte Inspector",
    fact: "I’m learning how types, arrays, and memory layout shape program behavior.",
    links: ["C", "Linux"],
    proofs: []
  },
  {
    name: "Linux",
    group: "exploring",
    domain: "systems",
    pos: [61, 70],
    labTab: 2,
    labLabel: "Open C++ · Linux Workbench",
    fact: "I’m exploring the command line, filesystems, permissions, and processes.",
    links: ["C", "C++", "Git", "Cybersecurity"],
    proofs: []
  },
  {
    name: "Machine Learning",
    group: "exploring",
    domain: "data",
    pos: [89, 18],
    labTab: 1,
    labLabel: "Train Live Classifier",
    fact: "I’m learning how gradient descent minimizes loss and shapes decision boundaries.",
    links: ["Python"],
    proofs: []
  },
  {
    name: "Cybersecurity",
    group: "exploring",
    domain: "data",
    pos: [86, 50],
    labTab: 3,
    labLabel: "Run Secret Audit",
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
  const desktopSpatial = matchMedia("(min-width: 760px)");
  let group = "all";
  let selected = topics[1]; // JavaScript hub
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
      const isCurrent = topic.name === selected.name;
      const isPreview = preview ? topic.name === preview.name : false;
      const isLinked = related.has(topic.name);
      button.classList.toggle("current", isCurrent);
      button.classList.toggle("previewed", isPreview);
      button.classList.toggle("linked", isLinked);
      button.classList.toggle("dimmed", !isCurrent && !isPreview && !isLinked && topic.name !== active.name);
      button.setAttribute("aria-pressed", String(isCurrent));
    }

    if (!ctx) return;
    const rect = map.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const scale = Math.min(devicePixelRatio || 1, 2);
    const W = Math.round(rect.width * scale);
    const H = Math.round(rect.height * scale);
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    } else {
      ctx.clearRect(0, 0, W, H);
    }

    // 1. Drafting grid & architectural orbit guides (desktop spatial atlas)
    if (desktopSpatial.matches) {
      ctx.strokeStyle = "rgba(190, 181, 201, 0.045)";
      ctx.lineWidth = 1 * scale;
      const step = 48 * scale;
      for (let x = step; x < W; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
      }
      for (let y = step; y < H; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }

      // Soft territory atmospheric washes
      for (const dom of domains) {
        const x = (dom.cx / 100) * W;
        const y = (dom.cy / 100) * H;
        const radius = Math.min(W, H) * 0.42;
        const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
        const tint = dom.id === "systems" || dom.id === "data" ? "184, 93, 107" : "239, 197, 139";
        grad.addColorStop(0, `rgba(${tint}, 0.055)`);
        grad.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Domain coordinate watermarks
      ctx.font = `500 ${10 * scale}px 'JetBrains Mono', monospace`;
      ctx.fillStyle = "rgba(190, 181, 201, 0.36)";
      const watermarks = [
        ["01 · WEB & CLOUD", 0.03 * W, 0.93 * H],
        ["02 · SIMULATION & 3D", 0.03 * W, 0.07 * H],
        ["03 · SYSTEMS & LOW-LEVEL", 0.56 * W, 0.93 * H],
        ["04 · DATA & SECURITY", 0.72 * W, 0.07 * H]
      ];
      for (const [label, lx, ly] of watermarks) {
        ctx.fillText(label, lx, ly);
      }
    }

    const pinCenter = button => {
      const pin = button.querySelector(".node-pin") ?? button;
      const box = pin.getBoundingClientRect();
      return [(box.x + box.width / 2 - rect.x) * scale, (box.y + box.height / 2 - rect.y) * scale];
    };

    // 2. Ambient constellation mesh between all visible linked technologies
    ctx.lineWidth = 1 * scale;
    ctx.strokeStyle = "rgba(210, 198, 224, 0.13)";
    const drawnPairs = new Set();
    for (const t of topics) {
      const b1 = buttons.get(t.name);
      if (!b1 || b1.hidden) continue;
      const [x1, y1] = pinCenter(b1);
      for (const peer of t.links) {
        const key = t.name < peer ? `${t.name}|${peer}` : `${peer}|${t.name}`;
        if (drawnPairs.has(key)) continue;
        drawnPairs.add(key);
        const b2 = buttons.get(peer);
        if (!b2 || b2.hidden) continue;
        const [x2, y2] = pinCenter(b2);
        const cx = (x1 + x2) / 2;
        const cy = (y1 + y2) / 2 - Math.abs(x2 - x1) * 0.1;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(cx, cy, x2, y2);
        ctx.stroke();
      }
    }

    // 3. Active signal arcs & animated pulses from active pin
    const originBtn = buttons.get(active.name);
    if (!originBtn || originBtn.hidden) return;
    const [ox, oy] = pinCenter(originBtn);

    if (now) {
      const dt = Math.min(50, now - (lastTick || now));
      lastTick = now;
      pulsePhase = (pulsePhase + dt * 0.00072) % 1;
    }

    // Active reticle halo ring
    ctx.strokeStyle = "rgba(239, 197, 139, 0.35)";
    ctx.lineWidth = 1.2 * scale;
    ctx.beginPath();
    ctx.arc(ox, oy, 18 * scale, 0, Math.PI * 2);
    ctx.stroke();

    for (const peerName of related) {
      const targetBtn = buttons.get(peerName);
      if (!targetBtn || targetBtn.hidden) continue;
      const [tx, ty] = pinCenter(targetBtn);
      const ctrlX = (ox + tx) / 2 + (oy - ty) * 0.14;
      const ctrlY = (oy + ty) / 2 - Math.abs(tx - ox) * 0.12;

      const grad = ctx.createLinearGradient(ox, oy, tx, ty);
      grad.addColorStop(0, "rgba(239, 197, 139, 0.92)");
      grad.addColorStop(1, "rgba(184, 93, 107, 0.65)");

      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.8 * scale;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.quadraticCurveTo(ctrlX, ctrlY, tx, ty);
      ctx.stroke();

      // Target node pulse halo
      ctx.strokeStyle = "rgba(239, 197, 139, 0.48)";
      ctx.lineWidth = 1 * scale;
      ctx.beginPath();
      ctx.arc(tx, ty, 11 * scale, 0, Math.PI * 2);
      ctx.stroke();

      if (!reduced.matches) {
        const u = pulsePhase;
        const inv = 1 - u;
        const px = inv * inv * ox + 2 * inv * u * ctrlX + u * u * tx;
        const py = inv * inv * oy + 2 * inv * u * ctrlY + u * u * ty;
        ctx.fillStyle = "#fff5e2";
        ctx.beginPath();
        ctx.arc(px, py, 2.8 * scale, 0, Math.PI * 2);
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
        if (now - lastTick >= 32) {
          lastTick = now;
          paintStatic(now);
        }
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
      labJump.textContent = (topic.labLabel ?? "Open Live Workbench") + " →";
      labJump.onclick = () => onSelectLabTab(topic.labTab);
    }

    if (focusBtn) buttons.get(topic.name)?.focus({ preventScroll: true });
    paintStatic(0);
  }

  // Create spatial constellation beacon buttons (keeps accessible textContent === topic.name cleanly?
  // Note: some tests read button.textContent, so keep clean text inside a span or keep accessible label!)
  for (const topic of topics) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "constellation-node";
    button.dataset.tier = topic.group;
    button.dataset.domain = topic.domain;
    if (topic.pos[0] >= 75) button.dataset.edge = "right";
    button.style.setProperty("--nx", topic.pos[0] + "%");
    button.style.setProperty("--ny", topic.pos[1] + "%");

    const pin = document.createElement("span");
    pin.className = "node-pin";
    pin.setAttribute("aria-hidden", "true");

    const labelEl = document.createElement("span");
    labelEl.className = "node-label";
    labelEl.textContent = topic.name;

    button.append(pin, labelEl);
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
    nodes.append(button);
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
    const targetTopic = topicMap.get(targetBtn.textContent.trim());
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
  desktopSpatial.addEventListener("change", () => paintStatic(0));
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
