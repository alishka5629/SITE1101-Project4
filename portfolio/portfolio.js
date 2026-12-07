'use strict';

const header = document.querySelector('.site-top');

function updateHeaderOffset() {
  document.documentElement.style.setProperty('--portfolio-header-height', `${header.getBoundingClientRect().height}px`);
}

updateHeaderOffset();
new ResizeObserver(updateHeaderOffset).observe(header, { box: 'border-box' });

if (document.documentElement.classList.contains('directors-cut')) {
  const setHeaderMode = () => header.classList.toggle('is-floating', scrollY > 60);
  setHeaderMode();
  window.addEventListener('scroll', setHeaderMode, { passive: true });
  window.addEventListener('pageshow', setHeaderMode);
}

document.addEventListener('focusin', ({ target }) => {
  if (!header.contains(target) && !target.closest('dialog') && target.matches(':focus-visible') &&
      target.getBoundingClientRect().top < header.getBoundingClientRect().bottom + 8) {
    target.scrollIntoView({ block: 'start' });
  }
});

const player = document.querySelector('.video-frame');
const poster = player?.querySelector('.video-poster');

poster?.addEventListener('click', () => {
  const video = document.createElement('iframe');
  video.src = `https://www.youtube-nocookie.com/embed/${player.dataset.video}?autoplay=1&playsinline=1&rel=0`;
  video.title = `${player.dataset.title} on YouTube`;
  video.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  video.allowFullscreen = true;
  video.referrerPolicy = 'strict-origin-when-cross-origin';
  poster.replaceWith(video);
  video.focus({ preventScroll: true });
});

{
  const printButton = document.querySelector('[data-print]');
  if (printButton) {
    printButton.hidden = false;
    printButton.addEventListener('click', () => window.print());
  }

  const trigger = document.querySelector('[data-search]');
  if (trigger && typeof HTMLDialogElement !== 'undefined' && 'showModal' in HTMLDialogElement.prototype) {
    const destinations = [
      ['Home', './index.html', 'portfolio ali'],
      ['Projects', './projects.html', 'showcase carousel'],
      ['Project catalog', './index.html#projects', 'filters'],
      ['How Does Hardware Work?', './hardware.html', 'or gate circuit'],
      ['Hour of Code', './hour-of-code.html', 'teaching classroom bug arena'],
      ['LEGO EV3 Line-Following Robot', './robotics.html', 'robot hardware'],
      ['EV3 Line Lab', './ev3-line-lab.html', 'robot browser simulator'],
      ['Cinema Monitor AZ', './cinema-monitor-az.html', 'cloudflare telegram bot presale'],
      ['Skills', './index.html#skills', 'skill map live playground demos'],
      ['After Hours', './index.html#after-hours', 'movies music midnight reel vibe match'],
      ['About', './index.html#about', 'bio cue sheet'],
      ['Résumé', './resume.html', 'cv print resume'],
      ['Contact', './index.html#contact', 'social github instagram letterboxd'],
      ['Play Interactive About', '../index.html', 'game film chapters'],
    ];
    const dialog = document.createElement('dialog');
    dialog.className = 'quick-search';
    dialog.setAttribute('aria-labelledby', 'search-title');
    dialog.innerHTML = '<header><h2 id="search-title">Search</h2><form method="dialog"><button class="button">Close</button></form></header>' +
      '<label for="search-query">Find a page or project</label><input id="search-query" type="search" autocomplete="off">' +
      '<ul class="search-results"></ul><p data-search-empty role="status" hidden>No results. Try a project name, “CV”, or “game”.</p>';
    const input = dialog.querySelector('input');
    const empty = dialog.querySelector('[data-search-empty]');
    const list = dialog.querySelector('ul');
    const normalize = text => text.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
    const items = destinations.map(([label, href, terms]) => {
      const item = document.createElement('li');
      const anchor = document.createElement('a');
      anchor.href = href;
      anchor.textContent = label;
      item.append(anchor);
      list.append(item);
      return { item, anchor, text: normalize(label + ' ' + terms) };
    });
    document.body.append(dialog);
    trigger.hidden = false;
    let opener;

    function filter() {
      const words = normalize(input.value).trim().split(/\s+/);
      for (const entry of items) entry.item.hidden = !words.every(word => entry.text.includes(word));
      empty.hidden = items.some(entry => !entry.item.hidden);
    }

    function openSearch() {
      if (dialog.open) return;
      opener = document.activeElement === document.body ? trigger : document.activeElement;
      input.value = '';
      filter();
      dialog.showModal();
      input.focus();
    }

    trigger.addEventListener('click', openSearch);
    input.addEventListener('input', filter);
    dialog.addEventListener('close', () => opener?.focus({ preventScroll: true }));
    list.addEventListener('click', event => {
      if (event.target.closest('a') && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) dialog.close();
    });
    dialog.addEventListener('keydown', event => {
      const visible = items.filter(entry => !entry.item.hidden).map(entry => entry.anchor);
      if (!visible.length) return;
      if (event.key === 'Enter' && document.activeElement === input) {
        event.preventDefault();
        visible[0].click();
      }
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        event.preventDefault();
        const direction = event.key === 'ArrowDown' ? 1 : -1;
        const current = visible.indexOf(document.activeElement);
        const next = current === -1 ? (direction === 1 ? 0 : visible.length - 1) :
          (current + direction + visible.length) % visible.length;
        visible[next].focus();
      }
    });
    document.addEventListener('keydown', event => {
      if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        openSearch();
      }
    });
  }
}
