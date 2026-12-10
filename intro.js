'use strict';

(() => {
  const ASSET_W = 1448;
  const ASSET_H = 1086;
  const OVERSCAN = 1.08;
  const CHAR_HEIGHT_SCALE = 1.02;
  const STORAGE_KEY = 'premiere-intro-seen';
  const AUDIO_SRC =
    document.querySelector('meta[name="intro-audio"]')?.content ||
    window.INTRO_AUDIO_SRC ||
    './assets/intro/soundtrack.mp3';

  // Exact timeline synced to Soviet Connection (25.660s excerpt, downbeats every ~3.29s)
  const SCENES = [
    {
      id: '01_white_shirt',
      label: 'rainy Baku boulevard',
      bg: './assets/intro/01_white_shirt/background.webp',
      char: './assets/intro/01_white_shirt/character.png',
      start: 0.0,
      end: 6.5,
      fadeIn: 0.55,
      fadeOut: 0.6,
      focusX: 0.46,
      charTx: [-0.013, 0.013],
      charScale: [1.0, 1.028],
      bgTx: [0.01, -0.01],
      bgScale: [1.024, 1.0],
    },
    {
      id: '02_long_hair',
      label: 'historic Baku architecture',
      bg: './assets/intro/02_long_hair/background.webp',
      char: './assets/intro/02_long_hair/character.png',
      start: 6.65,
      end: 13.05,
      fadeIn: 0.55,
      fadeOut: 0.6,
      focusX: 0.44,
      anchorLeft: true,
      charTx: [0.009, -0.012],
      charScale: [1.0, 1.026],
      bgTx: [-0.007, 0.009],
      bgScale: [1.022, 1.0],
    },
    {
      id: '03_black_jacket',
      label: 'industrial waterfront and steel bridge',
      bg: './assets/intro/03_black_jacket/background.webp',
      char: './assets/intro/03_black_jacket/character.png',
      start: 13.2,
      end: 18.05,
      fadeIn: 0.5,
      fadeOut: 0.55,
      focusX: 0.46,
      charTx: [-0.011, 0.011],
      charScale: [1.0, 1.028],
      bgTx: [0.008, -0.008],
      bgScale: [1.024, 1.0],
    },
    {
      id: '04_duran_duran',
      label: 'Baku waterfront',
      bg: './assets/intro/04_duran_duran/background.webp',
      char: './assets/intro/04_duran_duran/character.png',
      start: 18.2,
      end: 22.95,
      fadeIn: 0.5,
      fadeOut: 0.55,
      focusX: 0.58,
      charTx: [0.013, -0.012],
      charScale: [1.0, 1.028],
      bgTx: [-0.01, 0.009],
      bgScale: [1.024, 1.0],
    },
  ];

  const TITLE_START = 23.1;
  const TITLE_FADE_IN = 0.65;
  const TITLE_SCALE_END = 25.66;
  const OUTRO_START = 25.35;
  const OUTRO_END = 26.25;

  const journey = document.getElementById('journey');
  const chapterMenu = document.querySelector('.chapter-menu');
  const replayBtn = document.querySelector('.intro-replay-btn');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  let activeInstance = null;

  function clamp(value, low, high) {
    return Math.min(Math.max(value, low), high);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function hasSeenIntro() {
    try {
      return sessionStorage.getItem(STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  }

  function markIntroSeen() {
    try {
      sessionStorage.setItem(STORAGE_KEY, 'true');
    } catch {
      /* Ignore storage errors in private contexts. */
    }
  }

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = 'async';
      img.alt = '';
      img.setAttribute('aria-hidden', 'true');
      img.addEventListener('load', () => {
        if (typeof img.decode === 'function') {
          img.decode().then(() => resolve(img), () => resolve(img));
        } else {
          resolve(img);
        }
      }, { once: true });
      img.addEventListener('error', () => reject(new Error(`Failed to load ${src}`)), { once: true });
      img.src = src;
    });
  }

  function preloadScene(scene) {
    return Promise.all([loadImage(scene.bg), loadImage(scene.char)]);
  }

  function startIntro(isReplay = false) {
    if (activeInstance) return;
    if (chapterMenu) chapterMenu.open = false;

    const root = document.documentElement;
    root.classList.add('intro-active');
    if (journey) journey.inert = true;

    const overlay = document.createElement('div');
    overlay.className = 'intro-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'After the Premiere opening sequence');

    const frame = document.createElement('div');
    frame.className = 'intro-frame';

    const sceneRefs = SCENES.map(scene => {
      const wrap = document.createElement('div');
      wrap.className = 'intro-scene';
      wrap.dataset.scene = scene.id;
      frame.append(wrap);
      return { cfg: scene, wrap, bg: null, char: null, bgGeom: null, charGeom: null, ready: false };
    });

    const vignette = document.createElement('div');
    vignette.className = 'intro-vignette';
    vignette.setAttribute('aria-hidden', 'true');

    const titleCard = document.createElement('div');
    titleCard.className = 'intro-title-card';
    titleCard.innerHTML =
      '<div class="intro-title-inner">' +
      '<h2 class="intro-title-heading">After the <em>Premiere</em></h2>' +
      '<p class="intro-title-byline">Ali Dzhafarov</p>' +
      '</div>';
    const titleInner = titleCard.querySelector('.intro-title-inner');

    const hud = document.createElement('div');
    hud.className = 'intro-hud';
    hud.hidden = true;
    const muteBtn = document.createElement('button');
    muteBtn.type = 'button';
    muteBtn.className = 'intro-hud-btn';
    muteBtn.textContent = 'Mute';
    muteBtn.setAttribute('aria-pressed', 'false');
    muteBtn.setAttribute('aria-label', 'Mute intro soundtrack');

    const skipBtn = document.createElement('button');
    skipBtn.type = 'button';
    skipBtn.className = 'intro-hud-btn';
    skipBtn.textContent = 'Skip Intro';
    skipBtn.setAttribute('aria-label', 'Skip intro sequence');
    hud.append(muteBtn, skipBtn);

    const gate = document.createElement('div');
    gate.className = 'intro-gate';
    gate.hidden = true;
    gate.innerHTML =
      '<div class="intro-gate-inner">' +
      '<p class="intro-gate-title">After the <em>Premiere</em></p>' +
      '<p class="intro-gate-prompt">Press any key or click to begin</p>' +
      '<button type="button" class="intro-gate-skip">Skip Intro</button>' +
      '</div>';
    const gateSkip = gate.querySelector('.intro-gate-skip');

    frame.append(vignette, titleCard);
    overlay.append(frame, hud, gate);
    document.body.append(overlay);

    const audio = new Audio();
    audio.preload = 'auto';
    audio.src = AUDIO_SRC;

    let destroyed = false;
    let rafId = 0;
    let fallbackTimer = 0;
    let mode = 'loading'; // 'loading' | 'gate' | 'playing' | 'skipping'
    let audioBroken = false;
    let audioPlaying = false;
    let useAudioClock = false;
    let clockStart = 0;
    let lastAudioTime = -1;
    let lastAudioStamp = 0;
    let skipStart = 0;
    let skipStartVol = 1;
    let currentSceneIndex = -1;
    let lastOpacityByScene = new Array(SCENES.length).fill(-1);
    let lastTitleOpacity = -1;
    let lastOverlayOpacity = 1;

    function computeGeometries() {
      const sw = frame.clientWidth || window.innerWidth;
      const sh = frame.clientHeight || window.innerHeight;
      for (const ref of sceneRefs) {
        // 1. Background full-screen cover geometry
        const bgBaseScale = Math.max(sw / ASSET_W, sh / ASSET_H) * OVERSCAN;
        const bgW = ASSET_W * bgBaseScale;
        const bgH = ASSET_H * bgBaseScale;

        const maxBgShiftX = Math.max(Math.abs(ref.cfg.bgTx[0]), Math.abs(ref.cfg.bgTx[1])) * bgW;
        const bgBleedX = Math.max(0, (bgW - sw) * 0.5);
        const bgMarginX = Math.min(bgBleedX, maxBgShiftX + 2);

        let bgBaseX = sw * 0.5 - ref.cfg.focusX * bgW;
        if (bgW > sw) {
          const minX = sw - bgW + bgMarginX;
          const maxX = -bgMarginX;
          if (minX <= maxX) bgBaseX = clamp(bgBaseX, minX, maxX);
          else bgBaseX = (sw - bgW) * 0.5;
        } else {
          bgBaseX = (sw - bgW) * 0.5;
        }

        const bgOverflowY = bgH - sh;
        let bgBaseY = 0;
        let bgOrigin = '50% 0%';
        if (bgOverflowY > 180) {
          bgBaseY = -Math.min(bgOverflowY * 0.055, bgH * 0.012);
          bgOrigin = '50% 2%';
        } else if (bgOverflowY <= 40) {
          bgBaseY = -Math.max(0, bgOverflowY) * 0.1;
          bgOrigin = '50% 15%';
        }

        ref.bgGeom = { rw: bgW, rh: bgH, baseX: bgBaseX, baseY: bgBaseY, origin: bgOrigin };
        if (ref.bg) {
          ref.bg.style.width = `${bgW}px`;
          ref.bg.style.height = `${bgH}px`;
          ref.bg.style.transformOrigin = bgOrigin;
        }

        // 2. Character poster-preserving framing geometry (less zoomed-in on wide viewports)
        const charBaseScale = (sh / ASSET_H) * CHAR_HEIGHT_SCALE;
        const charW = ASSET_W * charBaseScale;
        const charH = ASSET_H * charBaseScale;

        let charBaseX;
        if (charW < sw) {
          if (ref.cfg.anchorLeft) {
            const maxPosShift = Math.max(0, ref.cfg.charTx[0], ref.cfg.charTx[1]);
            charBaseX = -Math.ceil(charW * (maxPosShift + 0.012));
          } else {
            charBaseX = (sw - charW) * 0.5;
          }
        } else {
          const maxCharShiftX = Math.max(Math.abs(ref.cfg.charTx[0]), Math.abs(ref.cfg.charTx[1])) * charW;
          const charBleedX = Math.max(0, (charW - sw) * 0.5);
          const charMarginX = Math.min(charBleedX, maxCharShiftX + 2);
          charBaseX = sw * 0.5 - ref.cfg.focusX * charW;
          const minX = sw - charW + charMarginX;
          const maxX = -charMarginX;
          if (minX <= maxX) charBaseX = clamp(charBaseX, minX, maxX);
          else charBaseX = (sw - charW) * 0.5;
        }

        const charBaseY = 0;
        const charOrigin = '50% 0%';

        ref.charGeom = { rw: charW, rh: charH, baseX: charBaseX, baseY: charBaseY, origin: charOrigin };
        if (ref.char) {
          ref.char.style.width = `${charW}px`;
          ref.char.style.height = `${charH}px`;
          ref.char.style.transformOrigin = charOrigin;
        }
      }
    }

    function attachSceneLayers(index, bgImg, charImg) {
      const ref = sceneRefs[index];
      if (ref.ready || destroyed) return;
      ref.bg = bgImg;
      ref.char = charImg;
      bgImg.className = 'intro-layer intro-bg';
      charImg.className = 'intro-layer intro-char';
      ref.wrap.append(bgImg, charImg);
      ref.ready = true;
      computeGeometries();
    }

    function setMute(muted) {
      audio.muted = muted;
      muteBtn.setAttribute('aria-pressed', String(muted));
      muteBtn.textContent = muted ? 'Unmute' : 'Mute';
      muteBtn.setAttribute('aria-label', muted ? 'Unmute intro soundtrack' : 'Mute intro soundtrack');
    }

    function getTimelineTime(now) {
      if (useAudioClock && audioPlaying && !audio.ended) {
        const ct = audio.currentTime;
        if (ct !== lastAudioTime) {
          lastAudioTime = ct;
          lastAudioStamp = now;
        }
        // Smooth sub-frame interpolation clamped to avoid drifting ahead of audio
        const interp = ct + Math.min(0.05, Math.max(0, (now - lastAudioStamp) / 1000));
        return interp;
      }
      return (now - clockStart) / 1000;
    }

    function renderAt(t) {
      const reduce = reducedMotion.matches;
      let activeIdx = -1;

      for (let i = 0; i < sceneRefs.length; i++) {
        const ref = sceneRefs[i];
        const s = ref.cfg;
        let opacity = 0;

        if (t >= s.start && t <= s.end) {
          activeIdx = i;
          if (!ref.ready) {
            // Do not reveal an unready scene; stay black until ready
            opacity = 0;
          } else {
            const elapsed = t - s.start;
            const remaining = s.end - t;
            const alphaIn = s.fadeIn > 0 ? clamp(elapsed / s.fadeIn, 0, 1) : 1;
            const alphaOut = s.fadeOut > 0 ? clamp(remaining / s.fadeOut, 0, 1) : 1;
            opacity = Math.min(alphaIn, alphaOut);

            const p = clamp(elapsed / (s.end - s.start), 0, 1);
            const bgG = ref.bgGeom;
            const chG = ref.charGeom;
            if (bgG && chG) {
              const bTx = reduce ? 0 : lerp(s.bgTx[0], s.bgTx[1], p) * bgG.rw;
              const bSc = reduce ? 1 : lerp(s.bgScale[0], s.bgScale[1], p);
              const cTx = reduce ? 0 : lerp(s.charTx[0], s.charTx[1], p) * chG.rw;
              const cSc = reduce ? 1 : lerp(s.charScale[0], s.charScale[1], p);

              ref.bg.style.transform = `translate3d(${(bgG.baseX + bTx).toFixed(2)}px, ${bgG.baseY.toFixed(2)}px, 0) scale(${bSc.toFixed(5)})`;
              ref.char.style.transform = `translate3d(${(chG.baseX + cTx).toFixed(2)}px, ${chG.baseY.toFixed(2)}px, 0) scale(${cSc.toFixed(5)})`;
            }
          }
        }

        if (lastOpacityByScene[i] !== opacity) {
          lastOpacityByScene[i] = opacity;
          ref.wrap.style.opacity = opacity.toFixed(4);
        }
      }

      if (activeIdx !== currentSceneIndex) {
        currentSceneIndex = activeIdx;
      }

      // Title Finale card
      let titleOpacity = 0;
      if (t >= TITLE_START) {
        titleOpacity = clamp((t - TITLE_START) / TITLE_FADE_IN, 0, 1);
        const tp = clamp((t - TITLE_START) / (TITLE_SCALE_END - TITLE_START), 0, 1);
        const tScale = reduce ? 1 : lerp(1.024, 1.0, tp);
        titleInner.style.transform = `scale(${tScale.toFixed(5)})`;
      }
      if (lastTitleOpacity !== titleOpacity) {
        lastTitleOpacity = titleOpacity;
        titleCard.style.opacity = titleOpacity.toFixed(4);
      }

      // Final dissolve into the live game
      let overlayOpacity = 1;
      if (t >= OUTRO_START) {
        overlayOpacity = 1 - clamp((t - OUTRO_START) / (OUTRO_END - OUTRO_START), 0, 1);
      }
      if (lastOverlayOpacity !== overlayOpacity) {
        lastOverlayOpacity = overlayOpacity;
        overlay.style.opacity = overlayOpacity.toFixed(4);
      }

      return t >= OUTRO_END;
    }

    function cleanup() {
      if (destroyed) return;
      destroyed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(fallbackTimer);

      try {
        audio.pause();
        audio.removeAttribute('src');
        audio.load();
      } catch {
        /* Ignore media teardown errors. */
      }

      window.removeEventListener('resize', computeGeometries);
      window.removeEventListener('keydown', onKeyDown, true);
      audio.removeEventListener('ended', onAudioEnded);
      audio.removeEventListener('error', onAudioError);

      markIntroSeen();
      root.classList.remove('intro-active');
      if (journey) journey.inert = false;
      overlay.remove();
      activeInstance = null;

      if (isReplay) {
        const cue = document.querySelector('.scroll-cue');
        cue?.focus({ preventScroll: true });
      }
    }

    function beginSkip() {
      if (destroyed || mode === 'skipping') return;
      mode = 'skipping';
      gate.hidden = true;
      skipStart = performance.now();
      skipStartVol = audio.volume;
      cancelAnimationFrame(rafId);

      function stepSkip(now) {
        if (destroyed) return;
        const p = clamp((now - skipStart) / 280, 0, 1);
        if (!audioBroken && audioPlaying) {
          audio.volume = clamp(skipStartVol * (1 - clamp((now - skipStart) / 180, 0, 1)), 0, 1);
        }
        overlay.style.opacity = String(1 - p);
        if (p < 1) {
          rafId = requestAnimationFrame(stepSkip);
        } else {
          cleanup();
        }
      }
      rafId = requestAnimationFrame(stepSkip);
    }

    function onAudioEnded() {
      // Switch smoothly to performance clock so the final 0.59s dissolve finishes cleanly
      if (useAudioClock) {
        const t = lastAudioTime > TITLE_START ? lastAudioTime : TITLE_SCALE_END;
        clockStart = performance.now() - t * 1000;
        useAudioClock = false;
        audioPlaying = false;
      }
    }

    function onAudioError() {
      audioBroken = true;
      muteBtn.hidden = true;
      if (mode === 'gate') {
        startPlayback(false);
      } else if (useAudioClock) {
        const t = Math.max(0, lastAudioTime);
        clockStart = performance.now() - t * 1000;
        useAudioClock = false;
        audioPlaying = false;
      }
    }

    function tick(now) {
      if (destroyed || mode !== 'playing') return;
      const t = getTimelineTime(now);
      const done = renderAt(t);
      if (done) {
        cleanup();
      } else {
        rafId = requestAnimationFrame(tick);
      }
    }

    function startPlayback(fromUserGesture) {
      if (destroyed || mode === 'playing' || mode === 'skipping') return;
      gate.hidden = true;
      hud.hidden = false;
      mode = 'playing';

      const now = performance.now();
      clockStart = now;
      lastAudioTime = 0;
      lastAudioStamp = now;

      if (!audioBroken) {
        try {
          audio.currentTime = 0;
          audio.volume = 1;
          const playPromise = audio.play();
          if (playPromise && typeof playPromise.then === 'function') {
            playPromise.then(() => {
              if (destroyed || mode !== 'playing') return;
              audioPlaying = true;
              useAudioClock = true;
              lastAudioTime = audio.currentTime;
              lastAudioStamp = performance.now();
            }, err => {
              if (destroyed || mode !== 'playing') return;
              if (err && err.name === 'NotAllowedError' && !fromUserGesture) {
                // Autoplay blocked mid-start: pause and show minimal entry gate
                mode = 'gate';
                hud.hidden = true;
                gate.hidden = false;
                cancelAnimationFrame(rafId);
              } else {
                audioBroken = true;
                muteBtn.hidden = true;
              }
            });
          }
        } catch {
          audioBroken = true;
          muteBtn.hidden = true;
        }
      } else {
        muteBtn.hidden = true;
      }

      renderAt(0);
      rafId = requestAnimationFrame(tick);
    }

    function showEntryGate() {
      if (destroyed || mode === 'playing' || mode === 'skipping') return;
      mode = 'gate';
      hud.hidden = true;
      gate.hidden = false;
    }

    function onGateActivate(event) {
      if (event.target.closest('.intro-gate-skip')) {
        beginSkip();
        return;
      }
      startPlayback(true);
    }

    function onKeyDown(event) {
      if (destroyed) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        beginSkip();
        return;
      }
      if (mode === 'gate') {
        if (event.metaKey || event.ctrlKey || event.altKey) return;
        if (event.key === 'Tab') return;
        const onSkip = event.target?.closest?.('.intro-gate-skip') || document.activeElement?.closest?.('.intro-gate-skip');
        if (onSkip && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault();
          beginSkip();
          return;
        }
        event.preventDefault();
        startPlayback(true);
        return;
      }
      if (mode === 'playing' && (event.key === 'm' || event.key === 'M') && !event.metaKey && !event.ctrlKey && !event.altKey) {
        event.preventDefault();
        setMute(!audio.muted);
      }
    }

    gate.addEventListener('click', onGateActivate);
    muteBtn.addEventListener('click', () => setMute(!audio.muted));
    skipBtn.addEventListener('click', beginSkip);
    audio.addEventListener('ended', onAudioEnded);
    audio.addEventListener('error', onAudioError);
    window.addEventListener('resize', computeGeometries, { passive: true });
    window.addEventListener('keydown', onKeyDown, true);

    activeInstance = {
      beginSkip,
      cleanup,
      getState() {
        return {
          active: !destroyed,
          mode,
          useAudioClock,
          audioPlaying,
          audioCurrentTime: Number(audio.currentTime || 0),
          audioDuration: Number.isFinite(audio.duration) ? Number(audio.duration.toFixed(3)) : 0,
        };
      },
    };

    // Preload Scene 1 first; fall back cleanly if Scene 1 assets fail
    const scene1Promise = preloadScene(SCENES[0]);
    for (let i = 1; i < SCENES.length; i++) {
      preloadScene(SCENES[i])
        .then(([bg, ch]) => attachSceneLayers(i, bg, ch))
        .catch(() => { /* Scene stays hidden if its image fails. */ });
    }

    fallbackTimer = setTimeout(() => {
      if (!sceneRefs[0].ready && !destroyed) cleanup();
    }, 8000);

    scene1Promise.then(([bg, ch]) => {
      if (destroyed) return;
      clearTimeout(fallbackTimer);
      attachSceneLayers(0, bg, ch);

      // Test autoplay immediately; if blocked, show minimal entry gate
      if (audioBroken) {
        startPlayback(false);
        return;
      }

      if (isReplay) {
        startPlayback(true);
        return;
      }

      try {
        audio.currentTime = 0;
        const probe = audio.play();
        if (probe && typeof probe.then === 'function') {
          probe.then(() => {
            if (destroyed) return;
            audioPlaying = true;
            useAudioClock = true;
            mode = 'playing';
            hud.hidden = false;
            gate.hidden = true;
            const now = performance.now();
            clockStart = now - audio.currentTime * 1000;
            lastAudioTime = audio.currentTime;
            lastAudioStamp = now;
            renderAt(audio.currentTime);
            rafId = requestAnimationFrame(tick);
          }, err => {
            if (destroyed) return;
            if (err && err.name === 'NotAllowedError') {
              showEntryGate();
            } else {
              audioBroken = true;
              muteBtn.hidden = true;
              startPlayback(false);
            }
          });
        } else {
          startPlayback(false);
        }
      } catch {
        audioBroken = true;
        muteBtn.hidden = true;
        startPlayback(false);
      }
    }).catch(() => {
      cleanup();
    });
  }

  window.premiereIntro = {
    replay() {
      startIntro(true);
    },
    getState() {
      return activeInstance ? activeInstance.getState() : { active: false };
    },
  };

  if (replayBtn) {
    replayBtn.addEventListener('click', () => startIntro(true));
  }

  const params = new URLSearchParams(location.search);
  const forceIntro = params.get('intro') === '1';
  const skipOnEntry = !forceIntro && (Boolean(location.hash) || hasSeenIntro());

  if (!skipOnEntry) {
    startIntro(false);
  }
})();
