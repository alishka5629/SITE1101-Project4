export function installSectionNav(header, links, sections) {
  let requested = false;
  const list = Array.from(links);
  const rail = [...document.querySelectorAll(".cut-rail a")];
  if (!header || !list.length || sections.some(section => !section)) return;

  function update() {
    requested = false;
    const bottom = header.getBoundingClientRect().bottom;
    const activeY = bottom + 24;
    let index = 0;
    for (const [position, section] of sections.entries()) {
      if (section.getBoundingClientRect().top <= activeY) index = position;
    }
    const maxScroll = document.documentElement.scrollHeight - innerHeight;
    if (maxScroll > 0 && scrollY >= maxScroll - 2) index = sections.length - 1;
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
  addEventListener("resize", schedule);
  addEventListener("hashchange", schedule);
  addEventListener("pageshow", schedule);
  if (typeof ResizeObserver === "function") {
    const observer = new ResizeObserver(schedule);
    observer.observe(header);
    observer.observe(document.querySelector("main"));
  }
  update();
}
