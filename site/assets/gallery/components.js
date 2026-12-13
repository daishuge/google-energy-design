/**
 * components.js — renders /components: every catalogue entry (A-K) with live specimens,
 * surfaces, film timecodes, tokens and copyable markup. MIT.
 */
import * as E from '/assets/energy/energy.js';
import { icons, fit, wireCopy, wireReplay, wirePause, wireSpeed, codeBlock, esc, reducedMotion, animate, tealGlossDefs } from './live.js';
import { SECTIONS, MODE_NAMES, MODES, fillAll, snipAll, iconsIn, EXTRA_ICONS } from './specimens.js';
import { K } from './kdemos.js';
import { SECTION_L, SECTION_M, FX_ICONS } from './fxspecimens.js';

// Soft line breaks at camelCase humps and after separators, so long mono identifiers in the narrow
// info column wrap between words instead of mid-word (overflow-wrap: anywhere is only a fallback).
const breakable = (name) => esc(name).replace(/([a-z0-9])([A-Z])/g, '$1<wbr>$2').replace(/([-_.\/·])/g, '$1<wbr>');

const K_TOKENS = {
  K1: ['--ge-ease-accelerate-into-cut', 'expDecay()'], K2: ['--ge-ease-settle-camera', '--ge-glow-additive-flash-color'], K3: ['--ge-duration-color-wash', '--ge-field-*'],
  K4: ['--ge-blur-defocus-out', '--ge-blur-defocus-out-duration'], K5: ['--ge-blur-blur-dissolve-out', '--ge-blur-blur-dissolve-in', '--ge-ease-emphasized-accel'],
  K6: ['--ge-gradient-live-surface'], K7: ['--ge-ease-exit-recede', '--ge-blur-exit-recede'], K8: ['--ge-ease-tilt-settle'], K9: ['radius.rule.cardImageStart'],
  K10: ['--ge-ease-emphasized-decel'], K11: ['--ge-ease-settle-camera', '--ge-ease-push', '--ge-spring-camera-pan', 'elevation.parallax', 'motion.cadence.cameraDrift'],
  K12: ['--ge-stagger-row', '--ge-stagger-word', '--ge-stagger-letter', '--ge-ease-row-reveal', '--ge-ease-blur-reveal'], K13: ['--ge-ease-linear'], K14: ['--ge-blur-ghost-smear'],
  K15: [], K16: ['--ge-stagger-glow-ignite', '--ge-glow'], K17: ['motion.cadence.hueDrift', 'texture.halftoneSparkle'],
};

const sectionK = {
  key: 'K', title: 'Motion and transition utilities', line: 'Cuts on motion, exponential settles, exits that accelerate. Every seam is hidden in motion or light.',
  entries: K.map((k) => ({ id: k.id, name: k.name, line: k.spec, modes: [k.mode], origin: k.origin, tokens: K_TOKENS[k.id] || [], tileMin: 300, tiles: [{ label: '', mode: k.mode, html: k.html, build: k.build }] })),
};
const ALL = [...SECTIONS, sectionK, SECTION_L, SECTION_M];

function defs() {
  // teal gloss stops are read from energy.css (generated from tokens.json); the spark ramp is a gallery choice
  const g = tealGlossDefs();
  g.querySelector('defs').insertAdjacentHTML('beforeend', '<linearGradient id="gx-spark-ramp" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7AA2FF"/><stop offset=".5" stop-color="#B48CFF"/><stop offset="1" stop-color="#FF9FD1"/></linearGradient>');
}

function modeChip(m) {
  return `<span class="gx-chip" data-gx-mode="${m}"><span class="gx-dot"></span>${esc(MODE_NAMES[m])}</span>`;
}

function renderTile(entry, spec) {
  const tile = document.createElement('div');
  tile.className = `gx-tile ge-mode-${spec.mode}${spec.cls ? ` ${spec.cls}` : ''}`;
  tile.dataset.gxMode = spec.mode;
  tile.dataset.native = spec.mode;
  if (spec.semantic) tile.dataset.semantic = '';
  if (spec.bg) tile.style.background = spec.bg;
  const view = document.createElement('div');
  view.className = 'gx-fitbox';
  if (spec.html) view.innerHTML = fillAll(spec.html);
  tile.append(view);
  const cap = document.createElement('div');
  cap.className = 'gx-tile__cap';
  cap.innerHTML = `<span class="gx-tile__state">${esc(spec.label || '')}</span><span class="gx-tile__mode">${spec.semantic ? '<span class="gx-tile__semantic"></span>' : ''}${esc(MODE_NAMES[spec.mode])}</span>`;
  tile.append(cap);
  return { tile, view };
}

function renderEntry(entry) {
  const art = document.createElement('article');
  art.className = 'gx-entry';
  art.id = entry.id;
  art.dataset.replayScope = '';
  art.setAttribute('aria-labelledby', `${entry.id}-name`);
  const tiles = document.createElement('div');
  tiles.className = 'gx-tiles';
  if (entry.tileMin) tiles.style.setProperty('--gx-tile-min', `${entry.tileMin}px`);
  if (entry.tileH) tiles.style.setProperty('--gx-tile-h', `${entry.tileH}px`);
  art.append(tiles);
  const built = entry.tiles.map((t) => { const r = renderTile(entry, t); tiles.append(r.tile); return { ...r, spec: t }; });

  const meta = document.createElement('div');
  meta.className = 'gx-entry__meta';
  meta.innerHTML = `
    <h3 class="gx-entry__title"><span class="gx-entry__id">${entry.id}</span><span class="gx-entry__name${entry.name.length > 16 ? ' gx-entry__name--long' : ''}" id="${entry.id}-name">${breakable(entry.name)}</span></h3>
    <p class="gx-entry__line">${esc(entry.line)}</p>
    <dl class="gx-dl">
      <dt>Surfaces</dt><dd class="gx-chips">${entry.modes.map(modeChip).join('')}</dd>
      <dt>In the film</dt><dd class="gx-time">${esc(entry.origin)}</dd>
      ${entry.tokens.length ? `<dt>Tokens</dt><dd class="gx-toks">${entry.tokens.map((t) => `<code class="gx-tok">${esc(t)}</code>`).join('')}</dd>` : ''}
    </dl>
    ${entry.local ? `<p class="gx-note"><b>Local build.</b> ${esc(entry.local)}</p>` : ''}`;
  art.append(meta);

  const markup = entry.tiles.filter((t) => t.html).map((t) => `<!-- ${t.label || entry.name} · ${MODE_NAMES[t.mode]} -->\n<div class="ge-mode-${t.mode}${t.cls && t.cls.includes('ge-field--') ? ` ${t.cls.match(/ge-field--\w+/)[0]}` : ''}">\n  ${snipAll(t.html).replace(/\n/g, '\n  ')}\n</div>`);
  const uniq = [...new Set(markup)];
  if (uniq.length || entry.js) {
    const det = document.createElement('details');
    det.className = 'gx-entry__code';
    det.innerHTML = `<summary>${uniq.length ? 'Markup' : ''}${uniq.length && entry.js ? ' and ' : ''}${entry.js ? 'JavaScript' : ''}</summary>`;
    if (uniq.length) det.append(codeBlock(uniq.join('\n\n'), 'html', 'HTML · energy.css'));
    if (entry.js) det.append(codeBlock(entry.js, 'js', entry.jsLabel || 'JavaScript · energy.js'));
    art.append(det);
  }
  return { art, built };
}

// Build in slices of about 12 ms and yield between them, so loading the catalogue never blocks
// input for long (it used to be one 300-540 ms task). scheduler.yield keeps our place in the queue.
const yieldNow = () => (globalThis.scheduler?.yield ? globalThis.scheduler.yield() : new Promise((r) => setTimeout(r, 0)));
let sliceStart = 0;
async function slice() {
  if (performance.now() - sliceStart < 12) return;
  await yieldNow();
  sliceStart = performance.now();
}

async function render() {
  sliceStart = performance.now();
  const root = document.getElementById('gx-catalogue');
  const index = document.querySelector('.gx-index');
  const queue = [];
  index.insertAdjacentHTML('afterend', '<span class="gx-index__now" aria-live="off"></span>');
  for (const sec of ALL) {
    const s = document.createElement('section');
    s.className = 'gx-section';
    s.id = `section-${sec.key}`;
    s.setAttribute('aria-labelledby', `section-${sec.key}-h`);
    s.innerHTML = `<header class="gx-section__head"><span class="gx-section__key" aria-hidden="true">${sec.key}</span><h2 class="site-h2" id="section-${sec.key}-h">${esc(sec.title)}</h2><p>${esc(sec.line)} <span class="site-muted">${sec.entries.length} ${sec.key === 'K' ? 'utilities' : sec.key === 'L' ? 'primitives' : sec.key === 'M' ? 'options' : 'entries'}</span></p></header>`;
    for (const e of sec.entries) { const r = renderEntry(e); s.append(r.art); queue.push(r); await slice(); }
    root.append(s);
    index.insertAdjacentHTML('beforeend', `<a href="#section-${sec.key}" title="${esc(sec.title)}" aria-label="${sec.key}: ${esc(sec.title)}" data-title="${esc(sec.title)}">${sec.key}</a>`);
  }
  // build after insertion so sizes are measurable
  for (const r of queue) {
    for (const b of r.built) {
      try { b.spec.build?.(b.view, b.tile, r); } catch (err) { console.error(r.art.id, err); }
      fit(b.view);
      await slice();
    }
    if (!r.built.some((b) => b.tile.__gxAnims)) continue;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'gx-btn gx-btn--quiet';
    btn.dataset.replay = '';
    btn.setAttribute('aria-label', `Replay ${r.art.id}`);
    btn.innerHTML = `${iconCache.replay}<span>Replay</span>`;
    r.art.querySelector('.gx-entry__title').append(btn);
  }
}

const iconCache = {};

function wireModes() {
  const sel = document.getElementById('gx-mode');
  const wrap = sel.closest('.gx-select');
  sel.innerHTML = `<option value="">Native surfaces</option>${MODES.map((m) => `<option value="${m}">${esc(MODE_NAMES[m])}</option>`).join('')}`;
  const apply = (m) => {
    wrap.dataset.gxMode = m || '';
    wrap.style.removeProperty('--gx-dot');
    document.querySelectorAll('.gx-tile[data-semantic]').forEach((t) => {
      const mode = m || t.dataset.native;
      t.className = t.className.replace(/\bge-mode-\w+/, `ge-mode-${mode}`);
      t.dataset.gxMode = mode;
      t.querySelector('.gx-tile__mode').innerHTML = `<span class="gx-tile__semantic"></span>${esc(MODE_NAMES[mode])}`;
    });
    const u = new URL(location.href);
    if (m) u.searchParams.set('surface', m); else u.searchParams.delete('surface');
    history.replaceState(null, '', u);
  };
  sel.addEventListener('change', () => apply(sel.value));
  const q = new URLSearchParams(location.search).get('surface');
  if (q && MODES.includes(q)) { sel.value = q; apply(q); }
}

function wireIndex() {
  const links = [...document.querySelectorAll('.gx-index a')];
  const now = document.querySelector('.gx-index__now');
  const io = new IntersectionObserver((es) => {
    for (const e of es) {
      const href = `#${e.target.id}`;
      if (e.isIntersecting) links.forEach((a) => a.classList.toggle('is-current', a.getAttribute('href') === href));
      else links.forEach((a) => { if (a.getAttribute('href') === href) a.classList.remove('is-current'); });
      const cur = links.find((a) => a.classList.contains('is-current'));
      if (now) now.textContent = cur ? cur.dataset.title : '';
    }
  }, { rootMargin: '-30% 0px -60% 0px' });
  document.querySelectorAll('.gx-section').forEach((s) => io.observe(s));
}

function heroMark() {
  const m = document.querySelector('.gx-hero__mark .ge-cmark');
  if (!m) return;
  // Calm until active: the conic spins once when the pointer arrives, then settles at rest.
  let a = null;
  m.parentElement.addEventListener('pointerenter', () => {
    if (reducedMotion()) return;
    a ||= animate(m, { duration: 1.4, loop: false, autoplay: false, poster: 1.4, update: (t) => m.style.setProperty('--ge-cmark-angle', `${(-360 * (1 - E.EASE.settle(Math.min(1, t / 1.3)))).toFixed(2)}deg`) });
    a.restart();
    a.once = true;
  });
}

async function main() {
  defs();
  const names = new Set([...EXTRA_ICONS, ...FX_ICONS, 'replay', 'pause', 'play_arrow']);
  for (const sec of ALL) for (const e of sec.entries) for (const t of e.tiles) iconsIn(t.html || '').forEach((n) => names.add(n));
  await icons([...names]);
  const { ic } = await import('./live.js');
  iconCache.replay = ic('replay');
  await render();
  wireModes();
  wireIndex();
  wireCopy();
  wireReplay();
  wirePause(document.querySelector('.gx-pause'));
  wireSpeed(document.querySelector('.gx-speed'));
  heroMark();
  document.documentElement.classList.add('gx-ready');
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

main().catch((err) => { console.error(err); const r = document.getElementById('gx-catalogue'); if (r) r.insertAdjacentHTML('afterbegin', '<p class="gx-note">The gallery failed to load. Reload the page to try again.</p>'); });
