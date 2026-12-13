/**
 * stage.js — scene harness for Google Energy Design (MIT; unofficial study, not affiliated with Google).
 *
 * A scene is an ES module whose default export is:
 *   {
 *     id: 'aurora-comet',          // unique, matches the page name
 *     title: 'Aurora bloom to comet pill',
 *     t0: 0.0, t1: 4.367,          // window in TRUE VIDEO TIME (seconds, t = frame / 60)
 *     mode: 'night',               // night|paper|navy|ember|field|underglow|teal|light|lavender
 *     poster: 3.0,                 // video time shown paused under prefers-reduced-motion
 *     mount(root, ctx),            // build DOM/canvases once; may be async (awaited)
 *     update(t, ctx),              // t in [t0, t1]; MUST be a pure function of t
 *     unmount(root, ctx)           // optional cleanup
 *   }
 *
 * update(t) rules: no Date.now()/performance.now(), no Math.random(), no CSS transitions or
 * animations, no self-running WAAPI. Set canvas pixels, DOM text and styles from t only. The
 * harness disables CSS transitions/animations inside the stage to enforce this.
 *
 * Page usage (CSP-safe, no inline script):
 *   <div id="ge-stage" data-scene="/scenes/js/<id>.js"></div>
 *   <script type="module" src="/assets/stage.js"></script>
 *
 * URL parameters: ?t=SECONDS (video time) &paused=1 &chrome=0 &loop=0 &rate=0.25
 * Keyboard: Space/K play-pause, J/L play backward/forward (press again to speed up),
 *   Left/Right or ,/. step one frame (Shift = 1 s), Home/End jump to t0/t1, C toggles the UI.
 * Automation: window.__stage = { ready, seek(t), play(), pause(), t0, t1, t, scene, error }.
 *
 * Frame grid. Every seek lands on the 60 fps grid: ?t=, the scrubber, seek(), the frame keys and
 * Home/End all use t = Math.round(t * 60) / 60 (then clamped to [t0, t1]; a window edge that is not
 * on the grid, e.g. t0 = 4.367, stays as written, which is still the same frame index). So
 * ?t=16.033 and seek(16.0333) render the identical frame 962. Continuous playback is NOT snapped
 * (update() still receives fractional times between frames), so scenes must stay continuous in t.
 *
 * Canvases. ctx.canvas(o) creates a stage-space canvas. Options besides geometry:
 *   maxPixelRatio (default 1.5, the project build rule): cap on backing-store px per stage px.
 *     Replaces the old per-scene `rec.resize` patches. Pass 2 for hairline art that must stay crisp
 *     on 2x screens, 1 for big soft fields.
 *   willReadFrequently (default false): true asks for a software-backed 2D context. Use it when the
 *     canvas is read back (getImageData) or when its `filter: blur()` must be bit-for-bit
 *     deterministic across GPUs and seek histories (GPU blur differs slightly between runs).
 *
 * Gotchas (all found while building scenes 01-09):
 *   - Culled children: hide with visibility 'hidden' and show with '' (inherit), never 'visible':
 *     'visible' overrides a hidden ancestor, so a culled child of a hidden scene layer shows up.
 *   - Never put will-change: transform on stage elements that move by sub-pixel amounts. The
 *     compositor then rasterises them once and their pixels depend on the seek history.
 *   - Avoid mix-blend-mode: screen inside rounded, overflow-clipped containers (Chromium renders
 *     the clip edge wrongly); use mix-blend-mode: plus-lighter there.
 *   - Headless screenshots straight after seek() can show the previous compositor frame for
 *     opacity / blend changes. tools/compare.py handles this; ad-hoc scripts should wait
 *     150-200 ms after seek() before screenshotting.
 */

export const STAGE_W = 1920;
export const STAGE_H = 1080;
export const FPS = 60;
/** Default cap on canvas backing-store px per stage px (project build rule). */
export const DEFAULT_MAX_PIXEL_RATIO = 1.5;
/** Snap a video time to the 60 fps frame grid. */
export const snapToFrame = (t) => Math.round(t * FPS) / FPS;

const MODES = ['night', 'paper', 'navy', 'ember', 'field', 'underglow', 'teal', 'light', 'lavender'];
const raf2 = () => new Promise((res) => {
  let done = false;
  const finish = () => { if (!done) { done = true; res(); } };
  requestAnimationFrame(() => requestAnimationFrame(finish));
  setTimeout(finish, 300); // background tabs throttle rAF; never hang automation
});

/** Format video time as mm:ss.mmm. */
export function timecode(t) {
  const s = Math.max(0, t), m = Math.floor(s / 60), r = s - m * 60;
  return `${String(m).padStart(2, '0')}:${r.toFixed(3).padStart(6, '0')}`;
}

/** Wait until every <img> under el has decoded (errors are ignored). */
export function waitImages(el) {
  const imgs = [...el.querySelectorAll('img')];
  return Promise.all(imgs.map((img) => (img.decode ? img.decode().catch(() => {}) : Promise.resolve())));
}

/** Load the Energy font weights used by scenes, then wait for document.fonts.ready. */
export async function waitFonts() {
  if (!document.fonts) return;
  try {
    await Promise.all(['400 16px "Google Sans Flex"', '500 16px "Google Sans Flex"'].map((f) => document.fonts.load(f)));
  } catch { /* fallback fonts are fine */ }
  await document.fonts.ready;
}

/** Yield to the main thread: scheduler.yield() where available, else a 0 ms timeout. */
export function yieldToMain() {
  return globalThis.scheduler?.yield ? globalThis.scheduler.yield() : new Promise((res) => setTimeout(res, 0));
}

/** Resolve when the main thread is idle (requestIdleCallback with a deadline; timeout fallback). */
const whenIdle = (timeout) => new Promise((res) => {
  if (typeof requestIdleCallback === 'function') requestIdleCallback(() => res(), { timeout });
  else setTimeout(res, 16);
});

/**
 * Build the context object passed to mount/update.
 * @param {HTMLElement} root element the scene owns (1920x1080 stage px)
 * @param {object} scene scene module default export
 * @param {object} h harness hooks {pixelRatio(), invalidate(), params, reducedMotion}
 */
function makeCtx(root, scene, h) {
  const canvases = h.canvases;
  const pending = [];
  const ctx = {
    W: STAGE_W, H: STAGE_H, fps: FPS,
    root, scene,
    t0: scene.t0, t1: scene.t1,
    params: h.params,
    reducedMotion: h.reducedMotion,
    assets: '/assets/energy/',
    /** Device px per stage px used for canvas backing stores. */
    get pixelRatio() { return h.pixelRatio(); },
    /** Frame index of a video time. */
    frame: (t) => Math.round(t * FPS),
    /** Snap a time to the nearest frame. */
    snap: (t) => Math.round(t * FPS) / FPS,
    /** Seconds since this scene's t0. */
    local: (t) => t - scene.t0,
    /** Ask the harness to re-render the current time (e.g. after an async load). */
    invalidate: () => h.invalidate(),
    /**
     * Create a stage-space canvas. Drawing coordinates are stage px; the backing store follows
     * the display scale (crisp at any window size), capped at maxPixelRatio, and is rebuilt on resize.
     * @param {{w?:number,h?:number,x?:number,y?:number,parent?:HTMLElement,className?:string,z?:number,
     *   maxPixelRatio?:number, willReadFrequently?:boolean}} [o]
     *   maxPixelRatio: cap on backing px per stage px (default 1.5).
     *   willReadFrequently: software-backed context (deterministic filter blur, fast getImageData).
     * @returns {{canvas:HTMLCanvasElement, g:CanvasRenderingContext2D, clear:()=>void, k:number, resize:()=>void}}
     */
    canvas(o = {}) {
      const w = o.w ?? STAGE_W, hh = o.h ?? STAGE_H;
      const maxK = o.maxPixelRatio ?? DEFAULT_MAX_PIXEL_RATIO;
      const c = document.createElement('canvas');
      c.className = o.className || 'ge-stage-canvas';
      Object.assign(c.style, { position: 'absolute', left: `${o.x ?? 0}px`, top: `${o.y ?? 0}px`, width: `${w}px`, height: `${hh}px` });
      if (o.z != null) c.style.zIndex = String(o.z);
      (o.parent || root).appendChild(c);
      const g2d = o.willReadFrequently ? c.getContext('2d', { willReadFrequently: true }) : c.getContext('2d');
      const rec = { canvas: c, g: g2d, w, h: hh, k: 1, clear() { this.g.save(); this.g.setTransform(1, 0, 0, 1, 0, 0); this.g.clearRect(0, 0, c.width, c.height); this.g.restore(); } };
      rec.resize = () => {
        const k = Math.min(maxK, h.pixelRatio());
        rec.k = k;
        const W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(hh * k));
        if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
        rec.g.setTransform(W / w, 0, 0, H / hh, 0, 0);
      };
      rec.resize();
      canvases.add(rec);
      return rec;
    },
    /**
     * Load and decode an image (tracked: the harness waits for it before first paint).
     * @param {string} src @returns {Promise<HTMLImageElement>}
     */
    loadImage(src) {
      const img = new Image();
      img.decoding = 'async';
      img.src = src;
      const p = (img.decode ? img.decode() : new Promise((res, rej) => { img.onload = res; img.onerror = rej; })).then(() => img);
      pending.push(p.catch(() => {}));
      return p;
    },
    /** Promise for everything loaded through loadImage so far. */
    loaded: () => Promise.all(pending),
    /**
     * Yield to the main thread (scheduler.yield, else a macrotask). Await it between heavy steps of
     * an async mount() (field bakes, warm-up renders) so a chapter that preloads during /film
     * playback never blocks a frame for long. Never call it from update().
     */
    yield: yieldToMain,
    /** Child context for a nested scene (used by playlist()). */
    fork: (host, sub) => makeCtx(host, sub, h),
  };
  return ctx;
}

/**
 * Compose several scenes on one master timeline (used by the /film page).
 * By default scenes play back to back (master time starts at 0). With {absolute: true} the
 * master time IS video time and each scene is active inside its own [t0, t1] window.
 * Scenes are mounted lazily (and `prefetch` seconds early, hidden) and unmounted when far away,
 * unless {keep: true}. warm() mounts and pre-paints every scene (see there).
 * @param {Array<object|{scene:object, at?:number, from?:number, to?:number, warm?:number[]}>} entries scene modules (default exports) or descriptors
 *   at = master start (sequential mode); from/to = sub-window of the scene's own time; warm = scene times warm() paints
 * @param {{absolute?:boolean, prefetch?:number, keep?:boolean, id?:string, title?:string, poster?:number, mode?:string}} [opts]
 * @returns {object} a scene object (same contract) that can be passed to bootStage()
 */
export function playlist(entries, opts = {}) {
  let cursor = 0;
  const items = entries.map((e) => {
    const d = e && e.scene ? e : { scene: e };
    const s = d.scene, from = d.from ?? s.t0, to = d.to ?? s.t1;
    const start = opts.absolute ? from : d.at ?? cursor;
    const end = start + (to - from);
    cursor = end;
    return { s, from, to, start, end, warm: d.warm || [], host: null, ctx: null, mounting: null, mounted: false, warming: false };
  });
  const t0 = Math.min(...items.map((i) => i.start)), t1 = Math.max(...items.map((i) => i.end));
  const prefetch = opts.prefetch ?? 1;
  const keep = !!opts.keep; // once mounted, a scene stays mounted (no unmount when far away)
  let root = null, base = null;
  const last = items[items.length - 1];

  // early = preloading a chapter that is not on screen yet: start its mount in idle time, not inside
  // the playback frame that noticed it (a chapter needed now mounts at once)
  const mountItem = (it, early = false) => {
    if (it.host) return it.mounting;
    const host = document.createElement('div');
    host.className = `ge-stage-layer ge-mode-${it.s.mode || 'night'}`;
    host.dataset.scene = it.s.id || '';
    host.style.visibility = 'hidden';
    root.appendChild(host);
    it.host = host;
    it.ctx = base.fork(host, it.s);
    it.mounting = (async () => {
      if (early) await whenIdle(Math.max(50, prefetch * 400));
      if (it.host !== host) return; // unmounted while waiting
      await it.s.mount(host, it.ctx);
      await Promise.all([waitImages(host), it.ctx.loaded()]);
      await waitFonts();
      it.mounted = true;
      base.invalidate();
    })().catch((err) => { console.error(`playlist: mount failed for ${it.s.id}`, err); });
    return it.mounting;
  };
  const unmountItem = (it) => {
    if (!it.host) return;
    try { it.s.unmount && it.s.unmount(it.host, it.ctx); } catch (err) { console.error(err); }
    it.host.remove();
    it.host = null; it.ctx = null; it.mounting = null; it.mounted = false;
  };
  const isActive = (it, t) => t >= it.start && (t < it.end || (it === last && t <= it.end));

  return {
    id: opts.id || 'playlist',
    title: opts.title || 'Playlist',
    t0, t1,
    mode: opts.mode || items[0].s.mode,
    poster: opts.poster ?? t0,
    items,
    /** Map master time to {item, sceneTime} for every active scene. */
    at(t) { return items.filter((it) => isActive(it, t)).map((it) => ({ scene: it.s, sceneTime: it.from + (t - it.start) })); },
    mount(r, ctx) { root = r; base = ctx; },
    update(t) {
      for (const it of items) {
        const active = isActive(it, t);
        const near = !active && it.start > t && it.start - t <= prefetch;
        if (active || near) mountItem(it, !active);
        else if (it.host && !keep) unmountItem(it);
        if (!it.host || it.warming) continue;
        it.host.style.visibility = active && it.mounted ? '' : 'hidden';
        if (active && it.mounted) it.s.update(Math.min(it.to, Math.max(it.from, it.from + (t - it.start))), it.ctx);
      }
    },
    /** Resolves when every scene active at time t is mounted (the harness awaits this on seek). */
    pending(t) { return Promise.all(items.filter((it) => isActive(it, t) && it.mounting).map((it) => it.mounting)); },
    /**
     * Mount every scene and paint each one, visible, at its first frame and its `warm` times (two
     * frames each), so first-show GPU work (raster, image upload, shader compiles) is paid before
     * playback rather than as a stall at the cut. Paint happens on screen: the caller must cover the
     * stage with an opaque element (a near-transparent layer compiles different shaders and does
     * not help). Use with {keep: true}, or the next update() unmounts what was warmed. Call while
     * paused; resolves when done.
     */
    async warm() {
      items.forEach((it) => mountItem(it));
      await Promise.all(items.map((it) => it.mounting));
      const frame = () => new Promise((res) => requestAnimationFrame(() => res()));
      for (const it of items) {
        if (!it.mounted || !it.host) continue;
        it.warming = true;
        it.host.classList.add('is-warming');
        it.host.style.visibility = '';
        try {
          for (const w of [it.from, ...it.warm]) {
            it.s.update(Math.min(it.to, Math.max(it.from, w)), it.ctx);
            await frame(); await frame();
          }
        } catch (err) {
          console.error(`playlist: warm-up failed for ${it.s.id}`, err);
        } finally {
          it.warming = false;
          if (it.host) { it.host.classList.remove('is-warming'); it.host.style.visibility = 'hidden'; }
        }
      }
      base.invalidate();
    },
    unmount() { items.forEach(unmountItem); },
  };
}

/**
 * Boot the harness inside a container.
 * @param {object|string} sceneOrUrl scene object or module URL (default export is the scene)
 * @param {{container?:HTMLElement, params?:URLSearchParams, embed?:boolean}} [opts]
 *   embed: render as a 16:9 box inside a normal page (keyboard only while the box has focus;
 *   URL parameters are ignored unless opts.params is given). The page must load /assets/stage.css.
 * @returns {Promise<object>} the stage API (also stored on window.__stage, last boot wins)
 */
export async function bootStage(sceneOrUrl, opts = {}) {
  const embed = !!opts.embed;
  const params = opts.params || (embed ? new URLSearchParams() : new URLSearchParams(location.search));
  const container = opts.container || document.getElementById('ge-stage') || document.body.appendChild(document.createElement('div'));
  container.classList.add('ge-stage-host');
  if (embed) { container.classList.add('is-embedded'); container.tabIndex = 0; }
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const chromeOn = params.get('chrome') !== '0';
  let loop = params.get('loop') !== '0';
  const baseRate = Math.max(0.05, Math.min(4, parseFloat(params.get('rate') || '1') || 1));

  let resolveReady, rejectReady;
  const ready = new Promise((res, rej) => { resolveReady = res; rejectReady = rej; });
  const api = { ready, t0: 0, t1: 0, t: 0, scene: null, error: null, seek: null, play: null, pause: null };
  window.__stage = api;
  ready.catch(() => {});

  // ---- DOM
  container.innerHTML = '';
  if (!chromeOn) container.classList.add('is-chromeless');
  const viewport = document.createElement('div');
  viewport.className = 'ge-stage-viewport';
  const frame = document.createElement('div');
  frame.className = 'ge-stage-frame';
  const root = document.createElement('div');
  root.className = 'ge-stage-root';
  frame.appendChild(root);
  viewport.appendChild(frame);
  container.appendChild(viewport);

  let scale = 1;
  const canvases = new Set();
  let dirty = true;
  const hooks = {
    params, reducedMotion, canvases,
    pixelRatio: () => Math.max(0.5, Math.min(2, scale * (window.devicePixelRatio || 1))),
    invalidate: () => { dirty = true; },
  };

  // ---- chrome UI
  const ui = {};
  if (chromeOn) {
    const bar = document.createElement('div');
    bar.className = 'ge-stage-chrome';
    bar.innerHTML = `
      <button type="button" class="ge-stage-btn" data-act="play" aria-label="Play">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path class="i-play" d="M8 5.5v13l10.5-6.5z"/><path class="i-pause" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>
      </button>
      <span class="ge-stage-time" aria-live="off"><b data-k="tc">00:00.000</b><i data-k="fr">f0</i></span>
      <input class="ge-stage-scrub" type="range" min="0" max="1" step="${1 / FPS}" value="0" aria-label="Video time">
      <button type="button" class="ge-stage-btn ge-stage-loop" data-act="loop" aria-pressed="${loop}" aria-label="Loop">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7h10v3l4-4-4-4v3H5v6h2zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2z"/></svg>
      </button>
      <span class="ge-stage-title" data-k="title"></span>`;
    container.appendChild(bar);
    ui.bar = bar;
    ui.play = bar.querySelector('[data-act="play"]');
    ui.loop = bar.querySelector('[data-act="loop"]');
    ui.scrub = bar.querySelector('.ge-stage-scrub');
    ui.tc = bar.querySelector('[data-k="tc"]');
    ui.fr = bar.querySelector('[data-k="fr"]');
    ui.title = bar.querySelector('[data-k="title"]');
  }

  const layout = () => {
    const vw = viewport.clientWidth || window.innerWidth, vh = viewport.clientHeight || window.innerHeight;
    scale = Math.min(vw / STAGE_W, vh / STAGE_H);
    const fw = Math.round(STAGE_W * scale), fh = Math.round(STAGE_H * scale);
    frame.style.width = `${fw}px`;
    frame.style.height = `${fh}px`;
    root.style.transform = `scale(${fw / STAGE_W}, ${fh / STAGE_H})`;
    for (const c of canvases) c.resize();
    dirty = true;
  };

  // ---- load scene
  let scene;
  try {
    if (typeof sceneOrUrl === 'string') {
      const url = new URL(sceneOrUrl, location.href).href;
      scene = (await import(url)).default;
    } else scene = sceneOrUrl;
    if (!scene || typeof scene.update !== 'function' || typeof scene.mount !== 'function') throw new Error('scene module must default-export {id, t0, t1, mode, mount, update}');
  } catch (err) {
    showError(err);
    return api;
  }
  api.scene = scene;
  api.t0 = scene.t0;
  api.t1 = scene.t1;
  if (scene.mode && MODES.includes(scene.mode)) root.classList.add(`ge-mode-${scene.mode}`);
  root.dataset.scene = scene.id || '';
  // the page's own <title> wins (scene pages set one title pattern); only untitled pages take the scene's
  if (scene.title && !document.title.trim()) document.title = `${scene.title} · Energy`;
  if (ui.title) ui.title.textContent = scene.title || scene.id || '';
  if (ui.scrub) { ui.scrub.min = String(scene.t0); ui.scrub.max = String(scene.t1); }

  const ctx = makeCtx(root, scene, hooks);
  const clampT = (t) => Math.min(scene.t1, Math.max(scene.t0, t));
  // every seek lands on the frame grid (playback does not); see the header comment
  const seekT = (t) => clampT(snapToFrame(t));

  // ---- clock state
  const pT = params.get('t');
  const hasT = pT !== null && pT !== '' && !Number.isNaN(parseFloat(pT));
  let t = hasT ? seekT(parseFloat(pT)) : reducedMotion ? seekT(scene.poster ?? scene.t0) : seekT(scene.t0);
  let playing = !(params.get('paused') === '1' || reducedMotion);
  let rate = baseRate, dir = 1;
  let lastNow = null;
  let renderedT = NaN;

  function render(force = false) {
    if (!mounted) return;
    if (!force && !dirty && t === renderedT) return;
    try {
      scene.update(t, ctx);
    } catch (err) {
      showError(err);
      playing = false;
    }
    renderedT = t;
    dirty = false;
    api.t = t;
    if (ui.tc) {
      ui.tc.textContent = timecode(t);
      ui.fr.textContent = `f${Math.round(t * FPS)}`;
      if (document.activeElement !== ui.scrub) ui.scrub.value = String(t);
      ui.play.classList.toggle('is-playing', playing);
      ui.play.setAttribute('aria-label', playing ? 'Pause' : 'Play');
    }
  }

  function tick(now) {
    requestAnimationFrame(tick);
    if (!booted) return;
    if (playing) {
      if (lastNow != null) {
        const dt = Math.min(0.1, (now - lastNow) / 1000);
        let nt = t + dt * rate * dir;
        if (nt > scene.t1) {
          if (loop) nt = scene.t0 + ((nt - scene.t0) % (scene.t1 - scene.t0 || 1));
          else { nt = scene.t1; playing = false; }
        } else if (nt < scene.t0) {
          if (loop) nt = scene.t1 - ((scene.t0 - nt) % (scene.t1 - scene.t0 || 1));
          else { nt = scene.t0; playing = false; }
        }
        t = nt;
      }
      lastNow = now;
    } else lastNow = null;
    render();
  }

  function setPlaying(p, d = dir) {
    playing = p;
    dir = d;
    lastNow = null;
    dirty = true;
  }

  api.seek = async (nt) => {
    await ready;
    t = seekT(+nt);
    dirty = true;
    render(true);
    if (scene.pending) { await scene.pending(t); render(true); }
    await raf2();
    return t;
  };
  api.play = () => { if (t >= scene.t1 && !loop) t = scene.t0; rate = baseRate; setPlaying(true, 1); };
  api.pause = () => { setPlaying(false); render(true); };
  Object.defineProperty(api, 'playing', { get: () => playing });

  // ---- input
  if (ui.bar) {
    ui.play.addEventListener('click', () => (playing ? api.pause() : api.play()));
    ui.loop.addEventListener('click', () => { loop = !loop; ui.loop.setAttribute('aria-pressed', String(loop)); });
    ui.scrub.addEventListener('input', () => { setPlaying(false); t = seekT(parseFloat(ui.scrub.value)); dirty = true; render(true); });
  }
  (embed ? container : document).addEventListener('keydown', (e) => {
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target !== ui.scrub) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const step = e.shiftKey ? 1 : 1 / FPS;
    const k = e.key.toLowerCase();
    if (k === ' ' || k === 'k') { e.preventDefault(); playing ? api.pause() : api.play(); }
    else if (k === 'l') { e.preventDefault(); if (playing && dir === 1) rate = Math.min(4, rate * 2); else rate = baseRate; setPlaying(true, 1); }
    else if (k === 'j') { e.preventDefault(); if (playing && dir === -1) rate = Math.min(4, rate * 2); else rate = baseRate; setPlaying(true, -1); }
    else if (k === 'arrowright' || k === '.') { e.preventDefault(); setPlaying(false); t = seekT(t + step); render(true); }
    else if (k === 'arrowleft' || k === ',') { e.preventDefault(); setPlaying(false); t = seekT(t - step); render(true); }
    else if (k === 'home') { e.preventDefault(); t = seekT(scene.t0); render(true); }
    else if (k === 'end') { e.preventDefault(); t = seekT(scene.t1); render(true); }
    else if (k === 'c' && ui.bar) { container.classList.toggle('is-chromeless'); layout(); render(true); }
  });
  let resumeOnShow = false;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { resumeOnShow = playing; if (playing) setPlaying(false); }
    else if (resumeOnShow) { resumeOnShow = false; setPlaying(true); }
  });
  new ResizeObserver(() => { layout(); if (booted) render(true); }).observe(viewport);

  // ---- boot
  let booted = false;
  let mounted = false;
  try {
    layout();
    await waitFonts();
    await scene.mount(root, ctx);
    mounted = true;
    await Promise.all([waitImages(root), ctx.loaded()]);
    await waitFonts();
    layout();
    render(true);
    if (scene.pending) { await scene.pending(t); render(true); }
    await raf2();
    booted = true;
    requestAnimationFrame(tick);
    container.classList.add('is-ready');
    resolveReady(api);
  } catch (err) {
    showError(err);
    rejectReady(err);
  }
  return api;

  function showError(err) {
    console.error('[stage]', err);
    api.error = String(err && err.stack ? err.stack : err);
    const box = document.createElement('pre');
    box.className = 'ge-stage-error';
    box.textContent = `Scene error\n${err && err.message ? err.message : err}`;
    container.appendChild(box);
  }
}

// Auto-boot when the page declares a scene: <div id="ge-stage" data-scene="/scenes/js/x.js">
const host = typeof document !== 'undefined' && document.querySelector('#ge-stage[data-scene]');
if (host) bootStage(host.dataset.scene, { container: host });
