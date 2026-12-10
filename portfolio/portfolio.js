'use strict';

const header = document.querySelector('.site-top');

function updateHeaderOffset() {
  document.documentElement.style.setProperty('--portfolio-header-height', `${header.getBoundingClientRect().height}px`);
}

if (header) {
  updateHeaderOffset();
  new ResizeObserver(updateHeaderOffset).observe(header, { box: 'border-box' });

  if (document.documentElement.classList.contains('directors-cut')) {
    let isFloating = null;
    const setHeaderMode = () => {
      const next = scrollY > 28;
      if (next === isFloating) return;
      isFloating = next;
      header.classList.toggle('is-floating', next);
    };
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
}

const player = document.querySelector('.video-frame');
const poster = player?.querySelector('.video-poster');

poster?.addEventListener('click', () => {
  const existing = player.querySelector('.video-embed-wrap');
  if (existing) existing.remove();

  const wrap = document.createElement('div');
  wrap.className = 'video-embed-wrap';
  const video = document.createElement('iframe');
  video.src = `https://www.youtube-nocookie.com/embed/${player.dataset.video}?autoplay=1&playsinline=1&rel=0`;
  video.title = `${player.dataset.title} on YouTube`;
  video.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  video.allowFullscreen = true;
  video.referrerPolicy = 'strict-origin-when-cross-origin';

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'button video-close-btn';
  closeBtn.textContent = 'Close video';
  closeBtn.addEventListener('click', () => {
    wrap.remove();
    poster.hidden = false;
    poster.focus({ preventScroll: true });
  });

  video.addEventListener('error', () => {
    wrap.remove();
    poster.hidden = false;
  }, { once: true });

  wrap.append(video, closeBtn);
  poster.hidden = true;
  player.append(wrap);
  video.focus({ preventScroll: true });
});

{
  const trigger = document.querySelector('[data-search]');
  if (trigger && typeof HTMLDialogElement !== 'undefined' && 'showModal' in HTMLDialogElement.prototype) {
    const destinations = [
      ['Home', './index.html', 'portfolio ali', 'Page'],
      ['Project Reel', './index.html#projects', 'catalog filters reel', 'Act'],
      ['How Does Hardware Work?', './hardware.html', 'or gate circuit breadboard', 'Project'],
      ['Hour of Code', './hour-of-code.html', 'teaching classroom bug arena', 'Project'],
      ['LEGO EV3 Line-Following Robot', './robotics.html', 'robot hardware lego ev3', 'Project'],
      ['EV3 Line Lab', './ev3-line-lab.html', 'robot browser simulator three.js', 'Project'],
      ['Cinema Monitor AZ', './cinema-monitor-az.html', 'cloudflare telegram bot presale', 'Project'],
      ['Skills Topology', './index.html#skills', 'skill map architecture graph', 'Interactive'],
      ['Engineering Laboratory', './index.html#lab', 'ml neural worker pipeline cpu 8-bit firewall sha-256 pid sandbox', 'Interactive'],
      ['After Hours & Vibe Match', './index.html#after-hours', 'movies music midnight reel vibe match turntable', 'Interactive'],
      ['About Section', './index.html#about', 'bio portrait gatsby', 'Act'],
      ['Contact', './index.html#contact', 'social github instagram letterboxd email', 'Act'],
      ['Play Interactive About', '../index.html', 'game film chapters after the premiere', 'Interactive'],
    ];
    const dialog = document.createElement('dialog');
    dialog.className = 'quick-search';
    dialog.setAttribute('aria-labelledby', 'search-title');
    dialog.innerHTML =
      '<header><h2 id="search-title">Quick Search</h2><form method="dialog"><button class="button">Close</button></form></header>' +
      '<label for="search-query">Find a page, project, or interactive lab</label>' +
      '<input id="search-query" type="search" autocomplete="off" placeholder="Try “vibe”, “ev3”, or “worker”…">' +
      '<ul class="search-results"></ul>' +
      '<p data-search-empty role="status" hidden>No results. Try a project name, “skills”, “vibe”, or “game”.</p>' +
      '<p class="search-hints" aria-hidden="true"><span><kbd>↑</kbd><kbd>↓</kbd> Navigate</span><span><kbd>↵</kbd> Open</span><span><kbd>Esc</kbd> Close</span></p>';
    const input = dialog.querySelector('input');
    const empty = dialog.querySelector('[data-search-empty]');
    const list = dialog.querySelector('ul');
    const normalize = text => text.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
    const items = destinations.map(([label, href, terms, kind]) => {
      const item = document.createElement('li');
      const anchor = document.createElement('a');
      anchor.href = href;
      const textSpan = document.createElement('span');
      textSpan.className = 'search-item-label';
      textSpan.textContent = label;
      const kindSpan = document.createElement('span');
      kindSpan.className = 'search-item-kind';
      kindSpan.textContent = kind;
      anchor.append(textSpan, kindSpan);
      item.append(anchor);
      list.append(item);
      return { item, anchor, text: normalize(label + ' ' + terms + ' ' + kind) };
    });
    document.body.append(dialog);
    trigger.hidden = false;
    let opener;

    function filter() {
      const words = normalize(input.value).trim().split(/\s+/).filter(Boolean);
      for (const entry of items) {
        entry.item.hidden = words.length ? !words.every(word => entry.text.includes(word)) : false;
      }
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
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close();
    });
    list.addEventListener('click', event => {
      if (event.target.closest('a') && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) dialog.close();
    });
    dialog.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        event.preventDefault();
        dialog.close();
        return;
      }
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
