'use strict';

{
  const study = document.querySelector('[data-showcase-case]');
  const hero = study?.querySelector('.case-hero');
  const caseBack = study?.querySelector('[data-project-back]');
  const stack = document.querySelector('.cut-reel');
  const directory = new URL('./', location.href);
  const game = new URL('../', directory);
  const home = new URL('index.html', directory);
  const current = new URL(location.href);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const HANDOFF_KEY = 'premiere-cover-handoff';
  const LAST_FRAME_KEY = 'premiere-last-frame';
  let clearSharedCover;
  let nativeTransitionStarted = false;

  function parseURL(value) {
    if (!value) return null;
    try { return new URL(value); } catch { return null; }
  }

  function entryURL(entry) {
    return parseURL(entry?.url);
  }

  function sourceKind(url) {
    if (url?.origin !== directory.origin) return null;
    if (url.pathname === home.pathname || url.pathname === directory.pathname) return 'home';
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

  function saveHandoff(payload) {
    try {
      sessionStorage.setItem(HANDOFF_KEY, JSON.stringify(payload));
    } catch { /* ignore storage limits */ }
  }

  function consumeHandoff(dir, expectedKey) {
    try {
      const raw = sessionStorage.getItem(HANDOFF_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (data.dir !== dir || Date.now() - Number(data.ts || 0) > 6000) return null;
      if (expectedKey && data.key !== expectedKey) return null;
      sessionStorage.removeItem(HANDOFF_KEY);
      return data;
    } catch {
      return null;
    }
  }

  function setLastFrame(key, y) {
    try {
      if (key) sessionStorage.setItem(LAST_FRAME_KEY, JSON.stringify({ key, scrollY: Math.round(y || 0), ts: Date.now() }));
    } catch { /* ignore */ }
  }

  function consumeLastFrame() {
    try {
      const raw = sessionStorage.getItem(LAST_FRAME_KEY);
      sessionStorage.removeItem(LAST_FRAME_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return Date.now() - Number(parsed.ts || 0) < 3600000 ? parsed : null;
    } catch {
      return null;
    }
  }

  function runFlip(targetEl, fromRect, { fadeContent = false } = {}) {
    if (!targetEl || !fromRect || reducedMotion.matches) return;
    const to = targetEl.getBoundingClientRect();
    if (!to.width || !to.height || !fromRect.width || !fromRect.height) return;

    const dx = fromRect.left - to.left;
    const dy = fromRect.top - to.top;
    const sx = fromRect.width / to.width;
    const sy = fromRect.height / to.height;
    if (Math.abs(dx) < 2 && Math.abs(dy) < 2 && Math.abs(sx - 1) < 0.02 && Math.abs(sy - 1) < 0.02) return;

    const root = document.documentElement;
    if (fadeContent) root.classList.add('cover-flip-active');
    targetEl.style.position = 'relative';
    targetEl.style.zIndex = '4';
    targetEl.style.willChange = 'transform';
    targetEl.style.transformOrigin = 'top left';
    targetEl.style.transition = 'none';
    targetEl.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`;
    targetEl.getBoundingClientRect();

    let done = false;
    const cleanup = () => {
      if (done) return;
      done = true;
      targetEl.style.removeProperty('position');
      targetEl.style.removeProperty('z-index');
      targetEl.style.removeProperty('will-change');
      targetEl.style.removeProperty('transform-origin');
      targetEl.style.removeProperty('transition');
      targetEl.style.removeProperty('transform');
      if (fadeContent) root.classList.remove('cover-flip-active');
    };

    requestAnimationFrame(() => {
      targetEl.style.transition = 'transform 430ms cubic-bezier(.22, .7, .26, 1)';
      targetEl.style.transform = 'none';
      if (fadeContent) {
        requestAnimationFrame(() => root.classList.remove('cover-flip-active'));
      }
      targetEl.addEventListener('transitionend', cleanup, { once: true });
      setTimeout(cleanup, 520);
    });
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

    stack.addEventListener('click', event => {
      if (!plainActivation(event)) return;
      const link = event.target.closest('.project-card-link');
      const frame = link?.closest('.cut-frame');
      const visual = frame?.querySelector('.project-visual');
      const key = frame?.dataset.project;
      if (!key || !visual) return;
      const rect = visual.getBoundingClientRect();
      setLastFrame(key, window.scrollY);
      saveHandoff({
        dir: 'forward',
        key,
        from: 'home',
        href: link.href,
        scrollY: window.scrollY,
        rect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
        ts: Date.now()
      });
    });

    const restoreGallery = event => {
      const hashKey = location.hash.match(/^#frame-([a-z0-9-]+)$/)?.[1];
      const backData = consumeHandoff('back');
      const navType = performance.getEntriesByType?.('navigation')?.[0]?.type;
      const isBackNav = Boolean(event?.persisted || navType === 'back_forward' || window.navigation?.activation?.navigationType === 'traverse');
      const lastSaved = (isBackNav || caseKey(parseURL(document.referrer))) ? consumeLastFrame() : null;
      const targetKey = backData?.key || hashKey || lastSaved?.key;
      if (!targetKey) return;

      const applyRestore = () => {
        const isCarousel = window.premiereReel?.getMode?.() === 'carousel';
        const activeKey = document.querySelector('.cut-frame.is-active-frame')?.dataset.project;
        const hasRestoredScroll = isBackNav && window.scrollY > 120;
        const needsAlign = isCarousel || !hasRestoredScroll || Boolean(hashKey) || activeKey !== targetKey;
        window.premiereReel?.focusFrame(targetKey, { align: needsAlign });
        if (!nativeTransitionStarted && backData?.rect) {
          const targetVisual = document.getElementById('frame-' + targetKey)?.querySelector('.project-visual');
          runFlip(targetVisual, backData.rect, { fadeContent: false });
        }
      };

      if (window.premiereReel) applyRestore();
      else window.addEventListener('DOMContentLoaded', applyRestore, { once: true });
    };

    window.addEventListener('DOMContentLoaded', () => restoreGallery(null));
    window.addEventListener('pageshow', event => {
      if (event.persisted) restoreGallery(event);
    });
  }

  if (study) {
    const caseGate = study.querySelector('[data-case-gate]');
    if (caseGate) {
      createGate(caseGate, () => {});
      caseGate.hidden = false;
    }

    const key = study.dataset.showcaseCase;
    const origin = current.searchParams.get('from');
    if (caseBack) {
      if (origin === 'home') {
        caseBack.href = new URL('#frame-' + key, home);
      }

      caseBack.addEventListener('click', event => {
        if (!plainActivation(event)) return;
        const rect = hero?.getBoundingClientRect();
        setLastFrame(key, window.scrollY);
        if (rect && origin === 'home') {
          saveHandoff({
            dir: 'back',
            key,
            from: 'home',
            rect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
            ts: Date.now()
          });
        }
        if (!origin) return;
        const nav = window.navigation;
        const previous = nav
          ? entryURL(nav.entries()[nav.currentEntry?.index - 1])
          : parseURL(document.referrer);
        if ((nav ? nav.canGoBack : history.length > 1) && sourceKind(previous) === origin) {
          event.preventDefault();
          history.back();
        }
      });
    }

    window.addEventListener('DOMContentLoaded', () => {
      requestAnimationFrame(() => {
        if (nativeTransitionStarted) return;
        const forward = consumeHandoff('forward', key);
        if (forward?.rect) runFlip(hero, forward.rect, { fadeContent: true });
      });
    });
  }

  function resolvePeerURL(entry, arriving) {
    const explicit = entryURL(entry);
    if (explicit) return explicit;
    if (arriving) {
      const ref = parseURL(document.referrer);
      if (ref) return ref;
    }
    return null;
  }

  function shareProjectArt(event, entry) {
    const transition = event.viewTransition;
    if (!transition) return;
    clearSharedCover?.();
    const arriving = event.type === 'pagereveal';
    const peer = resolvePeerURL(entry, arriving);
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
    }

    if (!art) {
      transition.ready.catch(() => {});
      transition.skipTransition();
      return;
    }

    nativeTransitionStarted = true;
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

  if ('onpageswap' in window && 'onpagereveal' in window) {
    window.addEventListener('pageswap', event => shareProjectArt(event, event.activation?.entry));
    window.addEventListener('pagereveal', event => shareProjectArt(event, window.navigation?.activation?.from));
  }
}
