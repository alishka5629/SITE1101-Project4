import {installSectionNav} from "./scroll-nav.mjs?v=2";
import {initSkills} from "./skills.mjs?v=9";
import {initPlayground} from "./playground.mjs?v=10";
import {initAfterHours} from "./after-hours.mjs?v=9";

const links = [...document.querySelectorAll(".site-top nav a")];
installSectionNav(document.querySelector(".site-top"),links,links.map(link => document.getElementById(link.hash.slice(1))));
const playground = initPlayground();
initSkills({
  onSelectLabTab(index) {
    playground?.selectTab(index);
  }
});
try {
  const response = await fetch(new URL("after-hours-data.json?v=5",import.meta.url));
  if (!response.ok) throw new Error("Film data load failed");
  initAfterHours(await response.json());
} catch (error) {
  document.querySelector("#film-info").textContent = "The reel is unavailable. Browse the films on Letterboxd.";
  const link = document.querySelector("#film-link");
  link.href = "https://boxd.it/dHsXT";
  link.textContent = "Open Letterboxd profile ↗";
  link.hidden = false;
  console.error(error);
}
