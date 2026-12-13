/**
 * home.js — the home page (/). MIT.
 *  - Hero: scene 01 (spectral night) runs live through stage.js, embedded without chrome and
 *    looping. It pauses when the hero leaves the viewport and when the tab is hidden. With
 *    prefers-reduced-motion the poster still (a render of the same scene at its poster time) stays
 *    up and the scene only boots when the visitor presses Play.
 *  - Mode tiles: print each tile's computed --ge-bg / --ge-accent / --ge-ink values.
 *  - Copy buttons for the install commands.
 */
import { bootStage, timecode, FPS } from '/assets/stage.js';

const HERO_SCENE = '/scenes/js/01-spectral-night.js';

/* ---------------------------------------------------------------- hero */
function initHero() {
  const hero = document.querySelector('.home-hero');
  const host = document.getElementById('hero-stage');
  const toggle = document.querySelector('[data-hero-toggle]');
  const tc = document.querySelector('[data-hero-tc]');
  if (!hero || !host || !toggle) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let api = null;
  let booting = null;
  let userPaused = reduced; // reduced motion: start paused, play only on request
  let visible = true;
  let lastFrame = -1;

  const setToggle = (paused) => {
    toggle.classList.toggle('is-paused', paused);
    toggle.setAttribute('aria-label', paused ? 'Play animation' : 'Pause animation');
  };

  function boot() {
    if (booting) return booting;
    booting = (async () => {
      const mod = await import(HERO_SCENE);
      // A child object so the harness does not rename this page after the scene's title.
      const scene = Object.create(mod.default);
      scene.title = '';
      // copy=c: the hero shows the neutral placeholder "Ask C"; the scene 01 page keeps the film's copy
      const params = new URLSearchParams('chrome=0&copy=c');
      if (reduced) params.set('paused', '1');
      api = await bootStage(scene, { container: host, embed: true, params });
      await api.ready;
      // The hero is not a player: keep it out of the tab order (the toggle button controls it).
      host.removeAttribute('tabindex');
      hero.classList.add('is-live');
      sync();
      requestAnimationFrame(tick);
    })().catch((err) => {
      console.error('[home] hero failed to start', err);
      toggle.hidden = true; // the poster stays up
    });
    return booting;
  }

  // Decide play/pause from the three inputs: visitor choice, viewport, tab visibility.
  function sync() {
    if (!api || !api.play) return;
    const want = !userPaused && visible && !document.hidden;
    if (want && !api.playing) api.play();
    else if (!want && api.playing) api.pause();
  }

  // timecode readout; touches the DOM only when the frame changes
  function tick() {
    requestAnimationFrame(tick);
    if (!api || !tc) return;
    const f = Math.round(api.t * FPS);
    if (f !== lastFrame) { lastFrame = f; tc.textContent = timecode(api.t); }
  }

  toggle.hidden = false;
  setToggle(userPaused);
  if (reduced && tc) tc.textContent = timecode(3); // the poster still is scene 01 at its poster time
  toggle.addEventListener('click', async () => {
    userPaused = !userPaused;
    setToggle(userPaused);
    if (!userPaused) await boot();
    sync();
  });

  new IntersectionObserver((entries) => {
    for (const e of entries) visible = e.isIntersecting;
    sync();
  }, { threshold: 0.1 }).observe(hero);
  document.addEventListener('visibilitychange', sync);

  if (!reduced) {
    // let the poster paint first, then start the live scene
    const start = () => boot();
    if (document.readyState === 'complete') setTimeout(start, 0);
    else addEventListener('load', start, { once: true });
  }
}

/* ---------------------------------------------------------------- mode tiles */
function toHex(c) {
  const m = c.trim().match(/^rgba?\(([^)]+)\)$/);
  if (!m) return c.trim().toUpperCase();
  const [r, g, b, a = '1'] = m[1].split(/[\s,/]+/).filter(Boolean);
  const hx = [r, g, b].map((v) => Math.round(+v).toString(16).padStart(2, '0')).join('').toUpperCase();
  return +a < 1 ? `#${hx} ${Math.round(+a * 100)}%` : `#${hx}`;
}

/** Resolve a colour custom property to rgb() through a probe element (handles var() chains). */
function resolveColor(el, prop) {
  const probe = document.createElement('span');
  probe.style.cssText = `position:absolute;width:0;height:0;overflow:hidden;color:var(${prop})`;
  el.appendChild(probe);
  const c = getComputedStyle(probe).color;
  probe.remove();
  return c;
}

function initModes() {
  for (const tile of document.querySelectorAll('.home-modes > li')) {
    const out = tile.querySelector('[data-hex]');
    if (!out) continue;
    const parts = [['bg', '--ge-bg'], ['accent', '--ge-accent'], ['ink', '--ge-ink']]
      .map(([k, p]) => `${k} ${toHex(resolveColor(tile, p))}`);
    out.textContent = parts.join('  ·  ');
  }
}

/* ---------------------------------------------------------------- copy buttons */
function initCopy() {
  const live = document.createElement('span');
  live.className = 'site-sr';
  live.setAttribute('role', 'status');
  document.querySelector('.home-install')?.after(live);
  for (const btn of document.querySelectorAll('.home-copy')) {
    btn.addEventListener('click', async () => {
      const text = btn.parentElement.querySelector('code').textContent;
      try {
        await navigator.clipboard.writeText(text);
        btn.textContent = 'Copied';
        live.textContent = 'Copied to the clipboard';
      } catch {
        // clipboard blocked: select the text so the visitor can copy it by hand
        const r = document.createRange();
        r.selectNodeContents(btn.parentElement.querySelector('code'));
        getSelection().removeAllRanges();
        getSelection().addRange(r);
        btn.textContent = 'Selected';
        live.textContent = 'Copying is blocked; the text is selected';
      }
      btn.classList.add('is-done');
      setTimeout(() => { btn.textContent = 'Copy'; btn.classList.remove('is-done'); live.textContent = ''; }, 1600);
    });
  }
}

initHero();
initModes();
initCopy();
