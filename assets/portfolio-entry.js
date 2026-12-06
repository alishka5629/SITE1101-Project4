'use strict';

{
  const name = document.querySelector('[data-portfolio-name]');
  const game = new URL(name ? '../' : './', location.href);
  const home = new URL('portfolio/index.html', game);

  if ('onpageswap' in window && 'onpagereveal' in window) {
    // Opt in only while the native bridge can select and style the correct route.
    const optIn = document.createElement('style');
    optIn.textContent = '@media (prefers-reduced-motion: no-preference) { @view-transition { navigation: auto; } }';
    document.head.append(optIn);

    function skipEntry(transition) {
      if (!transition) return;
      transition.ready.catch(() => {});
      transition.skipTransition();
    }

    function prepareEntry(event, activation, peer, expected) {
      const transition = event.viewTransition;
      if (!transition) return;
      const url = peer?.url && new URL(peer.url);
      const matchingPath = url?.pathname === expected.pathname ||
        (expected === game && url?.pathname === game.pathname + 'index.html');
      if (activation?.navigationType !== 'push' || url?.origin !== expected.origin || !matchingPath) {
        skipEntry(transition);
        return;
      }

      document.documentElement.classList.add('portfolio-entry');
      if (name) name.style.viewTransitionName = 'portfolio-name';
      function clean() {
        document.documentElement.classList.remove('portfolio-entry');
        name?.style.removeProperty('view-transition-name');
      }
      transition.finished.then(clean, clean);
    }

    window.addEventListener('pageswap', event => {
      if (name) skipEntry(event.viewTransition);
      else prepareEntry(event, event.activation, event.activation?.entry, home);
    });
    window.addEventListener('pagereveal', event => {
      if (!name) skipEntry(event.viewTransition);
      else {
        const activation = window.navigation?.activation;
        prepareEntry(event, activation, activation?.from, game);
      }
    });
  }
}
