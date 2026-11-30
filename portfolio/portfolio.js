'use strict';

const header = document.querySelector('.site-top');
const headerSlot = document.createElement('div');
headerSlot.className = 'site-top-slot';
header.before(headerSlot);
headerSlot.append(header);

function setHeaderSize(compact) {
  header.classList.toggle('is-compact', compact);
  document.documentElement.style.setProperty('--portfolio-header-height', `${header.getBoundingClientRect().height}px`);
}

function measureHeader() {
  header.classList.remove('is-compact');
  // Keep the expanded header's space in the page so shrinking cannot shift the content.
  headerSlot.style.minHeight = `${header.getBoundingClientRect().height}px`;
  setHeaderSize(window.scrollY >= 24);
}

window.addEventListener('resize', measureHeader, { passive: true });
window.addEventListener('scroll', () => {
  const compact = window.scrollY >= 24;
  if (compact !== header.classList.contains('is-compact')) setHeaderSize(compact);
}, { passive: true });

document.addEventListener('focusin', ({ target }) => {
  if (!header.contains(target) && target.matches(':focus-visible') &&
      target.getBoundingClientRect().top < header.getBoundingClientRect().bottom + 8) {
    target.scrollIntoView({ block: 'start' });
  }
});

measureHeader();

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
