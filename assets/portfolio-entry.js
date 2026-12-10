'use strict';

{
  const name = document.querySelector('[data-portfolio-name]');
  const game = new URL(name ? '../' : './', location.href);
  const home = new URL('portfolio/index.html', game);

  if ('onpageswap' in window && 'onpagereveal' in window) {
    function skipEntry(transition) {
      if (!transition) return;
      transition.ready.catch(() => {});
      transition.skipTransition();
    }

    function prepareEntry(event, activation, peer, expected) {
      const transition = event.viewTransition;
      if (!transition) return;
      const url = peer?.url ? new URL(peer.url) : (document.referrer ? new URL(document.referrer) : null);
      const navType = activation?.navigationType ?? 'push';
      const homeDir = new URL('./', home).pathname;
      const matchingPath = url?.pathname === expected.pathname ||
        (expected === game && url?.pathname === game.pathname + 'index.html') ||
        (expected === home && url?.pathname === homeDir);
      if (navType !== 'push' || url?.origin !== expected.origin || !matchingPath) {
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
      if (!name) prepareEntry(event, event.activation, event.activation?.entry, home);
    });
    window.addEventListener('pagereveal', event => {
      if (!name) skipEntry(event.viewTransition);
      else {
        const activation = window.navigation?.activation;
        const source = activation?.from?.url && new URL(activation.from.url);
        // Project transitions on portfolio Home are handled by project-transition.js.
        if (source?.origin !== game.origin ||
            (source.pathname !== game.pathname && source.pathname !== game.pathname + 'index.html')) return;
        prepareEntry(event, activation, activation?.from, game);
      }
    });
  }
}
