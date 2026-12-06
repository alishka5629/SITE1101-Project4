'use strict';

{
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = matchMedia('(hover: hover) and (pointer: fine)');
  const controls = document.querySelector('.catalog-controls');

  if (controls) {
    const cards = [...document.querySelectorAll('.catalog-card')];
    const filterButtons = [...controls.querySelectorAll('[data-category]')];
    const clear = controls.querySelector('[data-clear-filter]');
    const count = controls.querySelector('#catalog-count');
    // Every filter uses the topics already visible on the static project cards.
    const skills = new Map(cards.flatMap(card =>
      [...card.querySelectorAll('[data-tag]')].map(tag => [tag.dataset.tag, tag.textContent])));
    const params = new URLSearchParams(location.search);
    let category = filterButtons.find(button => button.dataset.category === params.get('category'))?.dataset.category ?? 'all';
    let skill = skills.has(params.get('skill')) ? params.get('skill') : '';
    if (skill) category = 'all';

    function showResults() {
      let visible = 0;
      for (const card of cards) {
        const matches = skill ? Boolean(card.querySelector('[data-tag="' + skill + '"]')) :
          category === 'all' || card.dataset.categories.split(' ').includes(category);
        card.hidden = !matches;
        if (matches) visible++;
      }
      filterButtons.forEach(button => button.setAttribute('aria-pressed', String(!skill && button.dataset.category === category)));
      clear.hidden = !skill && category === 'all';
      count.textContent = (skill ? skills.get(skill) + ' · ' : '') + visible + ' of ' + cards.length + ' projects';
    }

    function selectCategory(value) {
      category = value;
      skill = '';
      const address = new URL(location.href);
      address.searchParams.delete('skill');
      if (category === 'all') address.searchParams.delete('category');
      else address.searchParams.set('category', category);
      history.replaceState(history.state, '', address);
      showResults();
    }

    filterButtons.forEach(button => button.addEventListener('click', () => selectCategory(button.dataset.category)));
    clear.addEventListener('click', () => {
      selectCategory('all');
      filterButtons[0].focus();
    });
    controls.hidden = false;
    showResults();

    const marker = document.createElement('span');
    marker.className = 'view-marker';
    marker.textContent = 'VIEW';
    marker.hidden = true;
    marker.setAttribute('aria-hidden', 'true');
    document.body.append(marker);
    function hideMarker() { marker.hidden = true; }
    for (const media of document.querySelectorAll('[data-view-media]')) {
      media.addEventListener('pointermove', event => {
        if (event.pointerType !== 'mouse' || reduced.matches || !pointer.matches) return;
        marker.hidden = false;
        marker.style.setProperty('--x', Math.min(event.clientX + 12, innerWidth - marker.offsetWidth - 8) + 'px');
        marker.style.setProperty('--y', Math.min(event.clientY + 12, innerHeight - marker.offsetHeight - 8) + 'px');
      });
      media.addEventListener('pointerleave', hideMarker);
    }
    reduced.addEventListener('change', hideMarker);
  }

  const gate = document.querySelector('[data-home-gate]');
  if (gate) {
    const sound = document.querySelector('[data-lab-sound]');
    let context;
    let audible = false;

    async function clickSound() {
      if (!audible) return;
      try {
        context ??= new AudioContext();
        await context.resume();
        if (!audible) return;
        const tone = context.createOscillator();
        const volume = context.createGain();
        const now = context.currentTime;
        tone.frequency.setValueAtTime(520, now);
        tone.frequency.exponentialRampToValueAtTime(240, now + .05);
        volume.gain.setValueAtTime(.04, now);
        volume.gain.exponentialRampToValueAtTime(.001, now + .06);
        tone.connect(volume);
        volume.connect(context.destination);
        tone.start(now);
        tone.stop(now + .065);
        tone.addEventListener('ended', () => { tone.disconnect(); volume.disconnect(); }, { once: true });
      } catch {
        audible = false;
        sound.setAttribute('aria-pressed', 'false');
        sound.textContent = 'Sound off';
      }
    }

    if ('AudioContext' in window) {
      sound.hidden = false;
      sound.addEventListener('click', () => {
        audible = !audible;
        sound.setAttribute('aria-pressed', String(audible));
        sound.textContent = audible ? 'Sound on' : 'Sound off';
        clickSound();
      });
    }
    createGate(gate, clickSound);
    gate.hidden = false;
  }

  const run = document.querySelector('[data-robot-run]');
  if (run) {
    const line = document.querySelector('[data-lab-line]');
    const robot = document.querySelector('[data-lab-robot]');
    const status = document.querySelector('[data-robot-status]');
    const length = line.getTotalLength();
    const lapDuration = 4600;
    let frame;

    function stop(message) {
      cancelAnimationFrame(frame);
      frame = undefined;
      run.textContent = 'Run preview';
      status.textContent = message;
    }

    run.hidden = false;
    run.addEventListener('click', () => {
      if (frame) {
        stop('Preview stopped.');
        return;
      }
      if (reduced.matches) {
        status.textContent = 'Still preview. Open Simulator to explore the track.';
        return;
      }
      const start = performance.now();
      run.textContent = 'Stop preview';
      status.textContent = 'Running one illustrated lap.';
      function advance(now) {
        const progress = Math.min(1, (now - start) / lapDuration);
        const distance = progress * length;
        const point = line.getPointAtLength(distance);
        const ahead = line.getPointAtLength((distance + 1) % length);
        const direction = Math.atan2(ahead.y - point.y, ahead.x - point.x) * 180 / Math.PI;
        robot.setAttribute('transform', 'translate(' + point.x + ' ' + point.y + ') rotate(' + direction + ')');
        if (progress < 1) frame = requestAnimationFrame(advance);
        else stop('Preview complete.');
      }
      frame = requestAnimationFrame(advance);
    });
    reduced.addEventListener('change', () => { if (reduced.matches && frame) stop('Preview stopped.'); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && frame) stop('Preview stopped.'); });
  }

  if ('IntersectionObserver' in window && !reduced.matches) {
    const observer = new IntersectionObserver((entries, watch) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('entered');
        watch.unobserve(entry.target);
      }
    }, { threshold: .25 });
    document.querySelectorAll('[data-timeline]').forEach(item => observer.observe(item));
  }

  for (const card of document.querySelectorAll('.film-card')) {
    card.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || reduced.matches || !pointer.matches) return;
      const bounds = card.getBoundingClientRect();
      card.style.setProperty('--tilt-x', (-5 * ((event.clientY - bounds.top) / bounds.height - .5)) + 'deg');
      card.style.setProperty('--tilt-y', (7 * ((event.clientX - bounds.left) / bounds.width - .5)) + 'deg');
    });
    card.addEventListener('pointerleave', () => {
      card.style.removeProperty('--tilt-x');
      card.style.removeProperty('--tilt-y');
    });
  }

  const record = document.querySelector('[data-record]');
  if (record) {
    const panel = document.querySelector('.record-controls');
    const play = panel.querySelector('[data-record-play]');
    const track = panel.querySelector('select');
    const status = panel.querySelector('[data-record-status]');
    panel.hidden = false;
    play.addEventListener('click', () => {
      const playing = record.classList.toggle('playing');
      play.textContent = playing ? 'Pause' : 'Play';
      play.setAttribute('aria-pressed', String(playing));
      status.textContent = playing ? track.value + ' · visual playback' : 'Paused';
    });
    track.addEventListener('change', () => {
      status.textContent = record.classList.contains('playing') ? track.value + ' · visual playback' : track.value + ' · selected';
    });
  }
}
