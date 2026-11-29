'use strict';

function createCaption(panel) {
  const card = panel.querySelector('.projection, .project-card');
  const body = card.querySelector('.intro-copy, .project-copy');
  const complete = document.createElement('span');
  const animated = document.createElement('span');
  const pending = document.createElement('span');
  const visible = document.createTextNode('');
  const tail = document.createTextNode('');
  const text = body.textContent;
  complete.className = 'caption-complete';
  complete.textContent = text;
  animated.className = 'caption-animated';
  animated.setAttribute('aria-hidden', 'true');
  pending.className = 'caption-pending';
  pending.append(tail);
  animated.append(visible, pending);
  body.classList.add('caption-body');
  body.replaceChildren(complete, animated);

  const label = card.querySelector('.room-label');
  const labelRow = document.createElement('div');
  labelRow.className = 'caption-label';
  const skip = document.createElement('button');
  skip.type = 'button';
  skip.className = 'caption-skip';
  skip.textContent = 'Show full text';
  label.before(labelRow);
  labelRow.append(label, skip);
  panel.classList.add('caption-panel');
  card.classList.add('scene-card');

  let frame = 0;
  let seen = false;

  function finish() {
    if (!panel.hasAttribute('data-typing')) return;
    cancelAnimationFrame(frame);
    panel.removeAttribute('data-typing');
    visible.data = tail.data = '';
    if (document.activeElement === skip) {
      body.tabIndex = -1;
      body.focus({ preventScroll: true });
    }
  }

  skip.addEventListener('click', finish);

  return {
    panel,
    enter(animate) {
      const first = !seen && animate;
      seen = true;
      panel.dataset.cardState = 'active';
      panel.inert = false;
      panel.toggleAttribute('data-card-arrival', first);
      if (!first) return;

      const duration = Math.min(1850, text.length * 13);
      const started = performance.now();
      let count = 0;
      tail.data = text;
      panel.setAttribute('data-typing', '');
      function step(now) {
        const next = Math.min(text.length, Math.floor(Math.max(0, now - started) / duration * text.length));
        if (next === text.length) {
          finish();
          return;
        }
        if (next !== count) {
          count = next;
          visible.data = text.slice(0, count);
          tail.data = text.slice(count);
        }
        frame = requestAnimationFrame(step);
      }
      frame = requestAnimationFrame(step);
    },
    finish,
  };
}

function createCaptionSequence(panels) {
  const captions = new Map([...panels].map(([scene, panel]) => [scene, createCaption(panel)]));
  let active;
  let outgoing;
  let exitTimer;

  function clearOutgoing() {
    clearTimeout(exitTimer);
    if (!outgoing) return;
    outgoing.panel.removeAttribute('data-card-state');
    outgoing = undefined;
  }

  return {
    reset(playing) {
      clearOutgoing();
      active = undefined;
      for (const { panel, finish } of captions.values()) {
        finish();
        panel.inert = playing;
        panel.removeAttribute('data-card-state');
        panel.removeAttribute('data-card-arrival');
      }
    },
    update(scene, animate, reverse) {
      const next = captions.get(scene);
      if (active === next) {
        if (reverse) active?.finish();
        return;
      }
      clearOutgoing();
      if (active) {
        active.finish();
        active.panel.inert = true;
        active.panel.dataset.cardState = 'leaving';
        active.panel.removeAttribute('data-card-arrival');
        outgoing = active;
        exitTimer = setTimeout(clearOutgoing, 135);
      }
      active = next;
      active?.enter(animate);
    },
  };
}
