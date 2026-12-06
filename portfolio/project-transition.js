'use strict';

{
  const study = document.querySelector('[data-showcase-case]');
  const hero = study?.querySelector('.case-hero');
  const caseBack = study?.querySelector('[data-project-back]');
  const gallery = document.querySelector('.project-desk');
  const stack = document.querySelector('.cut-reel');
  const directory = new URL('./', location.href);
  const game = new URL('../', directory);
  const home = new URL('index.html', directory);
  const showcase = new URL('projects.html', directory);
  const current = new URL(location.href);
  let clearSharedCover;

  function entryURL(entry) {
    return entry?.url ? new URL(entry.url) : null;
  }

  function sourceKind(url) {
    if (url?.origin !== directory.origin) return null;
    if (url.pathname === home.pathname || url.pathname === directory.pathname) return 'home';
    if (url.pathname === showcase.pathname) return 'showcase';
    return null;
  }

  function caseKey(url) {
    if (url?.origin !== directory.origin || !url.pathname.startsWith(directory.pathname)) return null;
    const filename = url.pathname.slice(directory.pathname.length);
    return filename.match(/^([a-z0-9-]+)\.html$/)?.[1];
  }

  function plainActivation(event) {
    return event.button === 0 && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
  }

  if (stack) {
    // Keep previously shared dossier addresses useful after retiring the drawer.
    const legacy = current.searchParams.get('case');
    const match = Array.from(stack.querySelectorAll('[data-project]')).find(frame => frame.dataset.project === legacy);
    if (match) {
      const fullCase = new URL(match.querySelector('a').href);
      fullCase.searchParams.delete('from');
      location.replace(fullCase);
    }
  }

  if (study) {
    const caseGate = study.querySelector('[data-case-gate]');
    if (caseGate) {
      createGate(caseGate, () => {});
      caseGate.hidden = false;
    }

    const key = study.dataset.showcaseCase;
    const origin = current.searchParams.get('from');
    const showMenu = key === 'cinema-monitor-az' && current.searchParams.get('view') === 'menu';
    if (showMenu) {
      for (const image of hero.querySelectorAll('[data-desk-media]')) {
        image.hidden = image.dataset.deskMedia !== 'menu';
      }
    }

    const fallback = new URL(caseBack.href);
    if (origin === 'home') {
      caseBack.href = new URL('#frame-' + key, home);
    } else if (showMenu) {
      fallback.searchParams.set('view', 'menu');
      caseBack.href = fallback;
    }

    caseBack.addEventListener('click', event => {
      if (!plainActivation(event) || !origin) return;
      const nav = window.navigation;
      // Traverse the original entry to keep the browser's scroll and focus restoration.
      const previous = nav
        ? entryURL(nav.entries()[nav.currentEntry?.index - 1])
        : document.referrer && new URL(document.referrer);
      if ((nav ? nav.canGoBack : history.length > 1) && sourceKind(previous) === origin) {
        event.preventDefault();
        history.back();
      }
    });
  }

  function shareProjectArt(event, entry) {
    const transition = event.viewTransition;
    if (!transition) return;
    clearSharedCover?.();
    const peer = entryURL(entry);
    const arriving = event.type === 'pagereveal';
    if (stack && arriving && peer?.origin === game.origin &&
        (peer.pathname === game.pathname || peer.pathname === game.pathname + 'index.html')) return;

    const caseURL = study ? current : peer;
    const sourceURL = study ? peer : current;
    const key = caseKey(caseURL);
    const origin = sourceKind(sourceURL);
    let art;

    if (key && origin && origin === caseURL.searchParams.get('from')) {
      if (study && key === study.dataset.showcaseCase) art = hero;
      else if (stack) art = document.getElementById('frame-' + key)?.querySelector('.project-visual');
      else if (gallery) {
        const panel = document.getElementById('desk-' + key);
        if (panel && !panel.hidden) art = panel.querySelector('.project-visual');
      }
    }

    if (!art) {
      transition.ready.catch(() => {});
      transition.skipTransition();
      return;
    }

    art.style.viewTransitionName = 'project-' + key;
    document.documentElement.classList.add('project-arrival');

    function clean() {
      if (clearSharedCover !== clean) return;
      clearSharedCover = undefined;
      art.style.removeProperty('view-transition-name');
      document.documentElement.classList.remove('project-arrival');
    }
    clearSharedCover = clean;
    transition.finished.then(clean, clean);
    transition.ready.catch(() => {});
  }

  window.addEventListener('pageswap', event => shareProjectArt(event, event.activation?.entry));
  window.addEventListener('pagereveal', event => shareProjectArt(event, window.navigation?.activation?.from));
}
