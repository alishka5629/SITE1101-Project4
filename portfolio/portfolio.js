'use strict';

const header = document.querySelector('.site-top');

function updateHeaderOffset() {
  document.documentElement.style.setProperty('--portfolio-header-height', `${header.getBoundingClientRect().height}px`);
}

updateHeaderOffset();
new ResizeObserver(updateHeaderOffset).observe(header, { box: 'border-box' });

document.addEventListener('focusin', ({ target }) => {
  if (!header.contains(target) && target.matches(':focus-visible') &&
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
