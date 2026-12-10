export function installSectionNav(header, links, sections) {
  let requested = false;
  let lastIndex = -1;
  let cachedBottom = header?.getBoundingClientRect().bottom ?? 0;
  const list = Array.from(links);
  const rail = [...document.querySelectorAll(".cut-rail a")];
  if (!header || !list.length || sections.some(section => !section)) return;

  function measureHeader() {
    cachedBottom = header.getBoundingClientRect().bottom;
  }

  function update() {
    requested = false;
    const activeY = cachedBottom + 24;
    let index = 0;
    for (const [position, section] of sections.entries()) {
      if (section.getBoundingClientRect().top <= activeY) index = position;
    }
    const maxScroll = document.documentElement.scrollHeight - innerHeight;
    if (maxScroll > 0 && scrollY >= maxScroll - 2) index = sections.length - 1;
    if (index === lastIndex) return;
    lastIndex = index;
    list.forEach((link, position) => {
      if (position === index) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
    rail.forEach(link => {
      const current = link.hash === list[index].hash;
      link.classList.toggle("is-current", current);
      if (current) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }

  function schedule() {
    if (requested) return;
    requested = true;
    requestAnimationFrame(update);
  }

  addEventListener("scroll", schedule, {passive:true});
  addEventListener("resize", () => { measureHeader(); schedule(); }, {passive:true});
  addEventListener("hashchange", schedule);
  addEventListener("pageshow", () => { measureHeader(); schedule(); });
  if (typeof ResizeObserver === "function") {
    const observer = new ResizeObserver(() => { measureHeader(); schedule(); });
    observer.observe(header);
    observer.observe(document.querySelector("main"));
  }
  update();
}
