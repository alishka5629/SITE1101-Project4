const SPOTIFY_API_URL = "https://open.spotify.com/embed/iframe-api/v1";

let apiPromise = null;

function loadSpotifyIframeApi(timeoutMs = 8000) {
  if (window.__spotifyIframeApi) return Promise.resolve(window.__spotifyIframeApi);
  if (apiPromise) return apiPromise;

  apiPromise = new Promise((resolve, reject) => {
    let settled = false;
    const prevReady = window.onSpotifyIframeApiReady;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(new Error("Spotify Embed API load timed out"));
    }, timeoutMs);

    window.onSpotifyIframeApiReady = IFrameAPI => {
      window.__spotifyIframeApi = IFrameAPI;
      if (typeof prevReady === "function") {
        try {
          prevReady(IFrameAPI);
        } catch {
          /* ignore previous handler */
        }
      }
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolve(IFrameAPI);
      }
    };

    const existing = document.querySelector(`script[src="${SPOTIFY_API_URL}"]`);
    if (existing) {
      existing.addEventListener("error", () => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          reject(new Error("Spotify Embed script failed to load"));
        }
      }, { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = SPOTIFY_API_URL;
    script.async = true;
    script.addEventListener("error", () => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(new Error("Spotify Embed script failed to load"));
      }
    }, { once: true });
    document.head.append(script);
  });

  return apiPromise;
}

export function createSpotifyDeck({ mountEl, onStateChange }) {
  let controller = null;
  let initPromise = null;
  let desiredUri = null;
  let latestSeq = 0;
  let state = {
    status: "idle", // idle | loading | ready | playing | paused | buffering | ended | unavailable
    uri: null,
    position: 0,
    duration: 0,
    reason: null
  };

  function emit(patch) {
    state = { ...state, ...patch };
    onStateChange?.(state);
  }

  function handlePlaybackUpdate(event) {
    const data = event?.data || {};
    const pos = Number(data.position) || 0;
    const dur = Number(data.duration) || 0;
    const ended = dur > 0 && data.isPaused && pos >= dur - 250;
    let status = "paused";
    if (ended) status = "ended";
    else if (data.isBuffering) status = "buffering";
    else if (!data.isPaused) status = "playing";
    emit({
      status,
      uri: data.playingURI || desiredUri || state.uri,
      position: pos,
      duration: dur
    });
  }

  async function ensureInitialized(initialUri) {
    desiredUri = initialUri || desiredUri;
    if (controller) return controller;
    if (initPromise) return initPromise;
    if (!mountEl) {
      emit({ status: "unavailable", reason: "No mount element" });
      return null;
    }

    emit({ status: "loading", uri: desiredUri });
    initPromise = (async () => {
      try {
        const IFrameAPI = await loadSpotifyIframeApi();
        const created = await new Promise((resolve, reject) => {
          const target = document.createElement("div");
          target.className = "spotify-frame-slot";
          mountEl.replaceChildren(target);
          const timeout = setTimeout(() => reject(new Error("Spotify controller ready timeout")), 8000);
          IFrameAPI.createController(
            target,
            { uri: desiredUri, width: "100%", height: 152, theme: "0" },
            ctrl => {
              clearTimeout(timeout);
              resolve(ctrl);
            }
          );
        });

        controller = created;
        controller.addListener("ready", () => {
          emit({ status: "ready", uri: desiredUri });
        });
        controller.addListener("playback_started", event => {
          const playingURI = event?.data?.playingURI || desiredUri;
          emit({ status: "playing", uri: playingURI });
        });
        controller.addListener("playback_update", handlePlaybackUpdate);

        // If desiredUri changed while initializing, sync cleanly to latest track
        if (desiredUri && controller.loadUri) {
          emit({ status: "ready", uri: desiredUri });
        }
        return controller;
      } catch (err) {
        apiPromise = null;
        initPromise = null;
        emit({ status: "unavailable", reason: err?.message || "Spotify embed unavailable" });
        return null;
      }
    })();

    return initPromise;
  }

  async function loadTrack(uri) {
    const seq = ++latestSeq;
    const changed = uri !== desiredUri;
    desiredUri = uri;

    if (!controller) {
      await ensureInitialized(uri);
      if (seq !== latestSeq || !controller) return;
      // Controller may have initialized with an older desiredUri
      if (changed && controller.loadUri) {
        try {
          controller.loadUri(uri);
        } catch {
          /* ignore */
        }
      }
      return;
    }

    try {
      if (typeof controller.pause === "function" && (state.status === "playing" || state.status === "buffering")) {
        controller.pause();
      }
    } catch {
      /* ignore pause error during track switch */
    }

    emit({ status: "ready", uri, position: 0, duration: 0 });
    try {
      controller.loadUri(uri);
    } catch (err) {
      emit({ status: "unavailable", reason: err?.message || "Failed to load track" });
    }
  }

  function pause() {
    if (!controller || typeof controller.pause !== "function") return;
    try {
      controller.pause();
    } catch {
      /* ignore */
    }
  }

  function destroy() {
    pause();
    try {
      controller?.destroy?.();
    } catch {
      /* ignore */
    }
    controller = null;
    initPromise = null;
  }

  return {
    ensureInitialized,
    loadTrack,
    pause,
    destroy,
    getState: () => state
  };
}
