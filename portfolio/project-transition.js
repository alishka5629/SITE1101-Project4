'use strict';

{
  const study = document.querySelector('[data-showcase-case]');
  const gallery = document.querySelector('.project-desk');
  const caseBack = study?.querySelector('[data-project-back]');
  const caseHero = study?.querySelector('.case-hero');
  const caseGate = study?.querySelector('[data-case-gate]');

  if (caseGate) {
    createGate(caseGate, () => {});
    caseGate.hidden = false;
  }

  if (study?.dataset.showcaseCase === 'cinema-monitor-az' &&
      new URLSearchParams(location.search).get('view') === 'menu') {
    for (const image of caseHero.querySelectorAll('[data-desk-media]')) {
      image.hidden = image.dataset.deskMedia !== 'menu';
    }
    caseBack.href += '&view=menu';
  }

  function localPage(entry) {
    if (!entry?.url) return null;
    const url = new URL(entry.url);
    const directory = new URL('./', location.href);
    if (!url.href.startsWith(directory.href)) return null;
    return url.pathname.slice(directory.pathname.length);
  }

  function transitionProject(entry) {
    const other = localPage(entry);
    if (study && other === 'projects.html') return caseHero;
    if (!gallery) return null;
    const activeTab = gallery.querySelector('.desk-thumb[aria-selected="true"]');
    if (!activeTab || localPage({ url: activeTab.href }) !== other) return null;
    return document.getElementById(activeTab.dataset.panel).querySelector('.project-visual');
  }

  function shareProjectArt(event, entry) {
    const transition = event.viewTransition;
    if (!transition) return;
    const art = transitionProject(entry);
    if (!art) {
      transition.skipTransition();
      return;
    }
    if (gallery) {
      setDeskPreview(false);
      clearDeskExposure();
    }
    art.style.viewTransitionName = 'project-art';
    document.documentElement.classList.toggle('project-arrival', Boolean(study && event.type === 'pagereveal'));
    function clean() {
      art.style.removeProperty('view-transition-name');
      document.documentElement.classList.remove('project-arrival');
    }
    transition.finished.then(clean, clean);
  }

  window.addEventListener('pageswap', event => shareProjectArt(event, event.activation?.entry));
  window.addEventListener('pagereveal', event => shareProjectArt(event, window.navigation?.activation?.from));
}
