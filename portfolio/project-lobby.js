'use strict';

const projectPreview = document.querySelector('.project-preview');
const previewCards = [...document.querySelectorAll('.lobby-card')];
const previewHeading = projectPreview.querySelector('#preview-title');
const previewMedia = projectPreview.querySelector('.preview-media');
const previewContribution = projectPreview.querySelector('.preview-contribution');
const previewAction = projectPreview.querySelector('.preview-action');
const previewPosition = projectPreview.querySelector('.preview-position');
const simulatorURL = 'https://alishka5629.github.io/ev3-line-lab/';
let previewIndex = 0;
let previewOpener;

function showProjectPreview(index) {
  previewIndex = index;
  const card = previewCards[index];
  const project = card.id;
  const template = document.getElementById(`preview-${project}`);

  previewHeading.textContent = card.querySelector('h2').textContent;
  previewContribution.textContent = card.querySelector('.lobby-contribution').textContent;
  previewAction.href = project === 'ev3-line-lab' ? simulatorURL : card.querySelector('.lobby-link').href;
  previewAction.textContent = project === 'ev3-line-lab' ? 'Try Simulator'
    : project === 'hour-of-code' ? 'View Session' : 'View Project';
  previewPosition.textContent = `${index + 1} of ${previewCards.length}`;
  previewMedia.replaceChildren(template.content.cloneNode(true));
  projectPreview.scrollTop = 0;

  const gate = previewMedia.querySelector('.lobby-gate');
  if (gate) createGate(gate, () => {});
}

if (typeof projectPreview.showModal === 'function') {
  previewCards.forEach((card, index) => {
    const button = card.querySelector('[data-preview-open]');
    button.hidden = false;
    button.addEventListener('click', () => {
      previewOpener = button;
      showProjectPreview(index);
      projectPreview.showModal();
    });
  });

  projectPreview.querySelectorAll('[data-preview-step]').forEach(button => {
    button.addEventListener('click', () => {
      const offset = Number(button.dataset.previewStep);
      showProjectPreview((previewIndex + offset + previewCards.length) % previewCards.length);
    });
  });

  // The dialog manages its own scrolling while the page header is behind it.
  projectPreview.addEventListener('focusin', event => event.stopPropagation());
  projectPreview.addEventListener('close', () => previewOpener?.focus({ preventScroll: true }));
}
