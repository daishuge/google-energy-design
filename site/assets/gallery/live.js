/**
 * live.js — tiny runtime shared by the gallery pages (components, tokens, motion). MIT.
 *
 * - animate(host, spec): registers a demo whose look is a pure function of local time t (s).
 *   Demos only run while visible (IntersectionObserver) and while the page is not paused.
 *   prefers-reduced-motion: nothing autoplays; each demo renders its poster frame, and an
 *   explicit Replay plays it once.
 * - canvas(host, w, h, {world}): a DPR-aware canvas whose 2D context draws in logical px
 *   (or in `world` px scaled to fit), matching what energy.js canvas factories expect.
 * - icons([...]) / ic(name): preload Material Symbols from /assets/energy/icons/ and use them sync.
 * - fit(el): scale a wide specimen down (CSS zoom) so it never overflows its tile.
 * - wireCopy(root): copy buttons for code blocks.
 */
import { loadIcon } from '/assets/energy/energy.js';

const RM = matchMedia('(prefers-reduced-motion: reduce)');
export const reducedMotion = () => RM.matches;

const anims = new Set();
let paused = false;
let rate = 1;
let raf = 0;
const listeners = new Set();

const io = new IntersectionObserver((entries) => {
  for (const e of entries) {
    const a = e.target.__gxAnims;
    if (!a) continue;
    for (const x of a) x.visible = e.isIntersecting;
  }
  kick();
}, { rootMargin: '120px 0px' });

function kick() {
  if (!raf) raf = requestAnimationFrame(loop);
}

function loop(now) {
  raf = 0;
  let any = false;
  for (const a of anims) {
    if (!a.running || !a.visible || paused) { a.t0 = null; continue; }
    if (!a.host.isConnected) { anims.delete(a); continue; }
    if (a.t0 == null) a.t0 = now - (a.t * 1000) / rate;
    let t = ((now - a.t0) / 1000) * rate;
    if (a.continuous && !a.once) {
      // unbounded clock (wraps after an hour to keep numbers small)
      if (t > 3600) { a.t0 = now; t = 0; }
    } else if (a.loop && !a.once) {
      t %= a.period;
    } else if (t >= a.duration) {
      t = a.duration;
      a.running = false;
    }
    a.render(Math.min(t, a.duration));
    any = any || a.running;
  }
  if (any) kick();
}

/**
 * Register a time-driven demo.
 * @param {Element} host element observed for visibility (and used as replay scope)
 * @param {{update:(t:number)=>void, duration:number, hold?:number, loop?:boolean, continuous?:boolean,
 *          poster?:number, autoplay?:boolean}} spec
 *   duration = length of one pass (s); hold = rest after a pass before looping (default 0.9 s);
 *   continuous = time never wraps (orbits, idle spins: the update wraps itself);
 *   poster = frame shown under reduced motion (default = duration, the settled state).
 */
export function animate(host, spec) {
  const duration = spec.continuous ? (spec.duration ?? 4) : spec.duration;
  const a = {
    host, duration, loop: spec.loop !== false, continuous: !!spec.continuous,
    period: duration + (spec.hold ?? 0.9), t: 0, t0: null, visible: false, once: false,
    running: false,
  };
  a.render = (t) => { a.t = t; try { spec.update(t); } catch (err) { console.error(err); a.running = false; } };
  a.restart = () => { a.t = 0; a.t0 = null; a.once = reducedMotion(); a.running = true; kick(); };
  a.reset = () => {
    a.t0 = null;
    if (reducedMotion() || spec.autoplay === false) { a.running = false; a.render(spec.poster ?? Math.min(duration, spec.continuous ? 1.2 : duration)); }
    else { a.once = false; a.running = true; a.render(0); kick(); }
  };
  (host.__gxAnims ||= []).push(a);
  anims.add(a);
  io.observe(host);
  a.reset();
  return a;
}

/** Restart every demo registered on hosts inside `scope`. */
export function replay(scope) {
  for (const a of anims) if (scope.contains(a.host)) a.restart();
}

/** Pause or resume all demos. */
export function setPaused(v) {
  paused = !!v;
  document.documentElement.classList.toggle('gx-paused', paused);
  for (const f of listeners) f(paused);
  if (!paused) kick();
}
export const isPaused = () => paused;

/** Global playback rate for every demo (1 = real time; 0.25 = study speed). */
export function setRate(r) {
  rate = r;
  for (const a of anims) a.t0 = null;
  document.documentElement.classList.toggle('gx-slow', r !== 1);
  kick();
}
export const getRate = () => rate;

/** Wire a speed toggle button (.gx-speed): 1x <-> 0.25x. */
export function wireSpeed(btn) {
  if (!btn) return;
  const sync = () => { btn.setAttribute('aria-pressed', String(rate !== 1)); btn.querySelector('.gx-speed__label').textContent = rate !== 1 ? '0.25\u00d7' : '1\u00d7'; };
  btn.addEventListener('click', () => { setRate(rate === 1 ? 0.25 : 1); sync(); });
  sync();
}
export function onPause(f) { listeners.add(f); }

RM.addEventListener('change', () => { for (const a of anims) a.reset(); });

/**
 * DPR-aware canvas. Draw in logical px (w x h) or, with `world`, in world px scaled to fit.
 * @param {Element} host @param {number} w @param {number} h @param {{world?:{w:number,h:number}, className?:string}} [o]
 */
export function canvas(host, w, h, o = {}) {
  const c = document.createElement('canvas');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  c.width = Math.round(w * dpr);
  c.height = Math.round(h * dpr);
  c.className = o.className || 'gx-canvas';
  c.style.width = `${w}px`;
  c.style.aspectRatio = `${w} / ${h}`;
  c.setAttribute('aria-hidden', 'true');
  host.append(c);
  const g = c.getContext('2d');
  const s = o.world ? w / o.world.w : 1;
  const base = () => g.setTransform(dpr * s, 0, 0, dpr * s, 0, 0);
  base();
  return {
    canvas: c, g, w: o.world ? o.world.w : w, h: o.world ? o.world.h : h,
    clear(fill) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); if (fill) { g.fillStyle = fill; g.fillRect(0, 0, c.width, c.height); } else g.clearRect(0, 0, c.width, c.height); g.restore(); base(); },
    base,
  };
}

/**
 * Re-layout a specimen whenever its host's content width changes (not just a CSS rescale):
 * layout(width) rebuilds the canvas and its renderers at the new size; redraw() then repaints
 * the current frame (pass () => anim?.render(anim.t)). The first layout runs synchronously.
 * Re-layouts are deferred to the next animation frame, so a height change caused by the new
 * layout never re-enters the ResizeObserver in the same frame.
 * @param {Element} host @param {(w:number)=>void} layout @param {{redraw?:()=>void, min?:number}} [o]
 */
export function fluid(host, layout, o = {}) {
  let last = -1, raf = 0;
  const run = () => {
    raf = 0;
    const cs = getComputedStyle(host);
    const w = Math.max(o.min || 0, Math.floor(host.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)));
    if (w <= 0 || w === last) return;
    const first = last < 0;
    last = w;
    layout(w);
    if (!first) o.redraw?.();
  };
  new ResizeObserver(() => { if (!raf) raf = requestAnimationFrame(run); }).observe(host);
  run();
}

/**
 * <radialGradient id="ge-teal-gloss"> for .ge-morph-loader, built from a gradient string: by
 * default energy.css --ge-gradient-teal-gloss (generated from tokens.json gradient.tealGloss,
 * BT.709), so no colour is copied into the page. Call once per page.
 * @param {string} [css] radial-gradient() value (e.g. tokens.json gradient.tealGloss.$value)
 */
export function tealGlossDefs(css) {
  const v = css || getComputedStyle(document.documentElement).getPropertyValue('--ge-gradient-teal-gloss');
  const stops = [...v.matchAll(/(#[0-9a-f]{3,8}|rgba?\([^)]*\))\s+([\d.]+)%?/gi)].map((m) => [m[1], (parseFloat(m[2]) / 100).toFixed(3)]);
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('width', '0'); s.setAttribute('height', '0'); s.setAttribute('aria-hidden', 'true');
  s.style.position = 'absolute';
  s.innerHTML = `<defs><radialGradient id="ge-teal-gloss" cx="50%" cy="45%" r="60%">${stops.map(([c, o]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</radialGradient></defs>`;
  document.body.prepend(s);
  return s;
}

const iconMap = new Map();
/** Preload icons (names as in /assets/energy/icons/, e.g. 'mic', 'star_fill'). */
export async function icons(names) {
  await Promise.all(names.map(async (n) => { if (!iconMap.has(n)) iconMap.set(n, await loadIcon(n)); }));
}
/** Inline SVG markup of a preloaded icon. */
export function ic(name) {
  const s = iconMap.get(name);
  if (!s) throw new Error(`icon not preloaded: ${name}`);
  return s;
}

/** Scale an element down with CSS zoom so its natural width fits its parent's content box. */
export function fit(el) {
  const parent = el.parentElement;
  const measure = () => {
    el.style.zoom = '';
    const cs = getComputedStyle(parent);
    const avail = parent.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const need = Math.max(el.scrollWidth, el.getBoundingClientRect().width);
    const k = need > avail && avail > 0 ? avail / need : 1;
    if (k < 0.999) el.style.zoom = k.toFixed(4);
  };
  new ResizeObserver(measure).observe(parent);
  measure();
}

/** Wire [data-copy] buttons: copies the text of the target selector (or the nearest pre code). */
export function wireCopy(root = document) {
  root.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-copy]');
    if (!b) return;
    const sel = b.getAttribute('data-copy');
    const src = sel ? document.querySelector(sel) : b.closest('.gx-code')?.querySelector('code');
    if (!src) return;
    const text = src.textContent;
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch {
      const r = document.createRange(); r.selectNodeContents(src);
      const s = getSelection(); s.removeAllRanges(); s.addRange(r);
      try { ok = document.execCommand('copy'); } catch { ok = false; }
    }
    const label = b.querySelector('.gx-copy__label') || b;
    const prev = label.textContent;
    label.textContent = ok ? 'Copied' : 'Select and copy';
    b.classList.toggle('is-done', ok);
    setTimeout(() => { label.textContent = prev; b.classList.remove('is-done'); }, 1400);
  });
}

/** Wire [data-replay] buttons: replays demos inside the closest [data-replay-scope]. */
export function wireReplay(root = document) {
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-replay]');
    if (!b) return;
    const scope = b.closest('[data-replay-scope]') || document.querySelector(b.getAttribute('data-replay'));
    if (scope) replay(scope);
  });
}

/** Wire the page-level pause button (.gx-pause). */
export function wirePause(btn) {
  if (!btn) return;
  const icon = btn.querySelector('.gx-pause__icon');
  const sync = (p) => {
    btn.setAttribute('aria-pressed', String(p));
    btn.querySelector('.gx-pause__label').textContent = p ? 'Play motion' : 'Pause motion';
    if (icon) { try { icon.innerHTML = ic(p ? 'play_arrow' : 'pause'); } catch { /* icons not preloaded */ } }
  };
  btn.addEventListener('click', () => setPaused(!isPaused()));
  onPause(sync);
  sync(false);
  if (reducedMotion()) btn.hidden = true;
}

/** HTML-escape. */
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** Build a code block with a copy button. */
export function codeBlock(code, lang = 'html', label = 'Markup') {
  const wrap = document.createElement('div');
  wrap.className = 'gx-code';
  wrap.innerHTML = `<div class="gx-code__bar"><span>${esc(label)}</span><button class="gx-copy" type="button" data-copy=""><span class="gx-copy__label">Copy</span></button></div><pre><code data-lang="${esc(lang)}"></code></pre>`;
  wrap.querySelector('code').textContent = code.trim();
  return wrap;
}
