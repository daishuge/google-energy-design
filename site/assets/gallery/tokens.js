/**
 * tokens.js — renders /tokens entirely from /assets/energy/tokens.json at runtime, so the
 * page cannot drift from the skill's tokens. Every swatch, curve and specimen reads its
 * value from the JSON; only the choice of specimen per token key lives here. MIT.
 */
import * as E from '/assets/energy/energy.js';
import { animate, canvas, icons, ic, fit, fluid, wireCopy, wireReplay, wirePause, wireSpeed, esc, tealGlossDefs } from './live.js';

const { keyframes, clamp, mod } = E;
const $ = (r, s) => r.querySelector(s);
const $$ = (r, s) => [...r.querySelectorAll(s)];
const isMeta = (k) => k.startsWith('$') || k === 'src';
const val = (t) => (t && typeof t === 'object' && '$value' in t ? t.$value : t);
/** Colour literals in a token string ('#265656 on #01080C', '#79F1DA +10px', '#A7C9FF 37.2s'). */
const hexes = (v) => String(v).match(/#[0-9a-f]{3,8}\b/gi) || [];
const kebab = (s) => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/([a-z])([0-9])/g, '$1-$2').toLowerCase();

const MODE_CLASS = { spectralNight: 'night', paper: 'paper', navyField: 'navy', emberHalftone: 'ember', colorField: 'field', underglowNight: 'underglow', tealAgentic: 'teal', lightSearch: 'light', lavenderVoice: 'lavender' };
const MODE_TITLE = { spectralNight: 'Spectral Night', paper: 'Paper Spectrum', navyField: 'Navy Field', emberHalftone: 'Ember Halftone', colorField: 'Colour Field', underglowNight: 'Underglow Night', tealAgentic: 'Teal Agentic', lightSearch: 'Light Search', lavenderVoice: 'Lavender Voice' };

function section(root, id, title, line) {
  const s = document.createElement('section');
  s.className = 'gx-section';
  s.id = id;
  s.innerHTML = `<header class="gx-section__head"><span class="gx-section__key" aria-hidden="true">${esc(title[0])}</span><h2 class="site-h2">${esc(title)}</h2>${line ? `<p>${esc(line)}</p>` : ''}</header>`;
  root.append(s);
  document.querySelector('.gx-index').insertAdjacentHTML('beforeend', `<a href="#${id}" data-title="${esc(title)}">${esc(title)}</a>`);
  return s;
}
function panel(parent, title, line) {
  const p = document.createElement('div');
  p.className = 'gx-panel';
  p.dataset.replayScope = '';
  p.innerHTML = `${title ? `<h3 class="site-h3">${esc(title)}</h3>` : ''}${line ? `<p>${esc(line)}</p>` : ''}`;
  parent.append(p);
  return p;
}
function swatch(name, v, sub) {
  return `<div class="gx-swatch"><div class="gx-swatch__chip" style="--gx-c:${esc(v)}"></div><div class="gx-swatch__body"><span class="gx-swatch__name">${esc(name)}</span><span class="gx-swatch__hex">${esc(v)}</span>${sub ? `<span class="gx-swatch__src">${esc(sub)}</span>` : ''}</div></div>`;
}
function card(parent, { title, tag, value, src, view, viewCls = '', viewStyle = '', extra = '' }) {
  const c = document.createElement('div');
  c.className = 'gx-card';
  c.dataset.replayScope = '';
  c.innerHTML = `<div class="gx-card__view ${viewCls}" style="${viewStyle}">${view || ''}</div><div class="gx-card__body"><div class="gx-card__title"><span>${esc(title)}</span>${tag ? `<code>${esc(tag)}</code>` : ''}</div>${value ? `<div class="gx-card__val">${esc(value)}</div>` : ''}${extra}${src ? `<div class="gx-card__src">${esc(src)}</div>` : ''}</div>`;
  parent.append(c);
  return c;
}
const kv = (o) => `<dl class="gx-kv">${Object.entries(o).filter(([k]) => !isMeta(k)).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(typeof v === 'object' ? JSON.stringify(v) : v)}</dd>`).join('')}</dl>`;
const grid = (parent, min = 240) => { const g = document.createElement('div'); g.className = 'gx-grid'; g.style.setProperty('--gx-min', `${min}px`); parent.append(g); return g; };

/* ================================================================== spectrum */
function renderSpectrum(root, T) {
  const s = section(root, 'spectrum', 'Spectrum', T.color.spectrum.$description);
  const wheel = panel(s, 'Hue wheel', T.gradient.spectrumConic.$description);
  const ring = val(T.gradient.spectrumConic);
  const cm = T.color.cmark;
  wheel.insertAdjacentHTML('beforeend', `<div class="gx-wheel">
    <div class="gx-row" style="gap:24px; justify-content:flex-start">
      <div style="width:200px; height:200px; border-radius:50%; background:${esc(ring)}; -webkit-mask:radial-gradient(closest-side, transparent 55%, #000 55.5%); mask:radial-gradient(closest-side, transparent 55%, #000 55.5%)" role="img" aria-label="Settled ring, hue increases clockwise"></div>
    </div>
    <div class="gx-stack" style="justify-items:start; gap:16px">
      <div class="gx-row" style="gap:20px; justify-content:flex-start; flex-wrap:nowrap">
        <span class="ge-cmark" style="--ge-cmark-size:96px; background:conic-gradient(from 0deg, ${esc(cm.stops)})" role="img" aria-label="C mark at rest"></span>
        <span class="ge-cmark gx-cmark-spin" style="--ge-cmark-size:96px; background:conic-gradient(from var(--ge-cmark-angle), ${esc(cm.stops)})" role="img" aria-label="C mark, conic rotating"></span>
      </div>
      <p class="site-muted" style="margin:0; font-size:14px; max-width:56ch">${esc(cm.$description)}</p>
      <code class="gx-card__val">color.cmark.stops: ${esc(cm.stops)}</code>
    </div>
  </div>`);
  const spin = $(wheel, '.gx-cmark-spin');
  animate(spin, { continuous: true, update: (t) => spin.style.setProperty('--ge-cmark-angle', `${(-t * 80) % 360}deg`) });

  const op = panel(s, 'Tier 1 · opaque fills', 'color.spectrum: glyphs, icons, particles, bubbles. Plateaus and the bright bridges between them.');
  const sw = Object.entries(T.color.spectrum).filter(([k]) => !isMeta(k) && k !== 'satellite');
  op.insertAdjacentHTML('beforeend', `<div class="gx-swatches">${sw.map(([k, v]) => swatch(k, val(v), `${v.role || ''}${v.role ? ' · ' : ''}${v.src || ''}`)).join('')}</div>`);
  const sat = T.color.spectrum.satellite;
  op.insertAdjacentHTML('beforeend', `<h4 class="site-h3" style="margin:20px 0 8px; font-size:15px">Satellites</h4><p class="site-muted" style="margin:0 0 12px; font-size:14px">${esc(sat.$description || '')}</p><div class="gx-swatches">${Object.entries(sat).filter(([k]) => !isMeta(k)).map(([k, v]) => swatch(k, val(v), v.src)).join('')}</div>`);

  const lb = panel(s, 'Tier 2 · light on black', T.color.spectrumLight.$description);
  lb.insertAdjacentHTML('beforeend', `<div class="gx-tier gx-tier--black">${Object.entries(T.color.spectrumLight).filter(([k]) => !isMeta(k)).map(([k, v]) => `<div class="gx-tier__item"><span class="gx-glowdot" style="--gx-c:${esc(val(v))}"></span><span>${esc(k)}</span><code>${esc(val(v))}</code></div>`).join('')}</div>`);

  const lw = panel(s, 'Tier 3 · light on white', T.color.edgeLightSource.$description);
  lw.insertAdjacentHTML('beforeend', `<div class="gx-tier gx-tier--white">${Object.entries(T.color.edgeLightSource).filter(([k]) => !isMeta(k)).map(([k, v]) => `<div class="gx-tier__item"><span class="gx-edgedot" style="--gx-c:${esc(val(v))}"></span><span>${esc(k)}</span><code>${esc(val(v))}</code><code style="opacity:.7">blended ${esc(v.blended || '')}</code></div>`).join('')}</div>`);
}

/* ================================================================== modes */
function modePreview(cls) {
  return `<div class="gx-stack" style="gap:14px">
    <div class="ge-prompt-pill" style="--ge-h:44px; background:var(--ge-surface-3); --ge-fill:var(--ge-surface-3)"><span class="ge-prompt-pill__lead">${ic('add')}</span><span class="ge-prompt-pill__text">Ask anything</span><span class="ge-prompt-pill__trail">${ic('mic')}</span></div>
    <div class="gx-row gx-row--tight"><span class="ge-icon-button" style="--ge-size:40px; --ge-fill:var(--ge-chip)">${ic('image')}</span><span class="ge-icon-button" style="--ge-size:40px; --ge-fill:var(--ge-accent); color:var(--ge-on-accent)">${ic('arrow_upward')}</span><span style="font:500 15px/1 var(--ge-font-sans); color:var(--ge-ink)">Ink</span><span style="font:400 15px/1 var(--ge-font-sans); color:var(--ge-ink-2)">secondary</span></div>
  </div>`;
}
function renderModes(root, T) {
  const s = section(root, 'modes', 'Surface modes', 'Nine surfaces in three families: dark light (thinking, working), paper (the brand) and light aura (asking, answering). Each preview uses only the semantic variables its .ge-mode-* class sets.');
  for (const [key, m] of Object.entries(T.color.mode)) {
    const cls = MODE_CLASS[key] || 'night';
    const p = document.createElement('div');
    p.className = 'gx-palette';
    p.id = `mode-${cls}`;
    const entries = Object.entries(m).filter(([k]) => !isMeta(k));
    const extra = cls === 'field' ? entries.map(([k]) => k).filter((k) => k !== 'sky').map((k) => ({ signalRed: 'ge-field--red', lilac: 'ge-field--lilac' }[k] || '')) : [];
    p.innerHTML = `<div class="gx-palette__head">
        <h3 class="site-h3">${esc(MODE_TITLE[key] || key)} <code style="font-size:12px">.ge-mode-${cls}</code></h3>
        <p>${esc(m.$description || '')}</p>
        <div class="gx-palette__ground ge-mode-${cls}">${cls === 'field' ? `<div class="gx-row" style="gap:6px">${['', ...extra].map((x) => `<span class="ge-mode-field ${x}" style="width:64px; height:64px; border-radius:12px; display:block"></span>`).join('')}</div>` : modePreview(cls)}</div>
      </div>
      <div class="gx-swatches">${entries.map(([k, v]) => swatch(k, val(v), v.src)).join('')}</div>`;
    s.append(p);
  }
}

/* ================================================================== gradients */
function renderGradients(root, T) {
  const s = section(root, 'gradients', 'Gradients', 'Named gradients, rendered from their token values. Conic stop lists are separate CSS variables so the angle can vary per element.');
  const g = grid(s, 260);
  for (const [k, v] of Object.entries(T.gradient)) {
    if (isMeta(k)) continue;
    const value = val(v);
    let view = `<div class="gx-abs" style="background:${esc(value)}"></div>`;
    let viewStyle = '--gx-view-h:150px;';
    if (/^conic/.test(value)) view = `<div style="width:120px; height:120px; border-radius:50%; background:${esc(value)}; -webkit-mask:radial-gradient(closest-side, transparent 52%, #000 53%); mask:radial-gradient(closest-side, transparent 52%, #000 53%)"></div>`;
    if (k === 'underlight') view = `<div style="width:150px; height:110px; border-radius:24px; background:${esc(value)} bottom / 100% 120px no-repeat, #16151A"></div>`, viewStyle += 'background:#000;';
    if (k === 'screenAura') { const a = hexes((v.auraKeyframes || [])[0])[0] || ''; view = `<div class="gx-abs" style="--aura:${esc(a)}; --ge-aura:${esc(a)}; background:${esc(value)}"></div>`; }
    if (k === 'statusShimmer') view = `<span style="font:500 26px/1 var(--ge-font-sans); background:${esc(value)}; background-size:${esc(v['background-size'] || '300% 100%')}; background-position:60% 0; -webkit-background-clip:text; background-clip:text; color:transparent">Reviewing your request.</span>`, viewStyle += 'background:#fff;';
    if (k === 'nameShimmer') view = `<span style="font:500 34px/1 var(--ge-font-sans); background:${esc(value)}; background-size:200% 100%; -webkit-background-clip:text; background-clip:text; color:transparent">Jordan</span>`, viewStyle += 'background:#fff;';
    if (k === 'auroraStrip') view = `<div class="gx-abs" style="background:#000"></div><div class="gx-abs" style="background:${esc(value)}; -webkit-mask:${esc(v.mask || 'none')}; mask:${esc(v.mask || 'none')}; filter:blur(6px); mix-blend-mode:screen"></div>`;
    const extra = `${v.$description ? `<div class="site-muted" style="font-size:12.5px">${esc(v.$description)}</div>` : ''}<details><summary class="site-muted" style="font-size:12px; cursor:pointer">CSS value</summary><code class="gx-card__val" style="display:block; margin-top:6px">${esc(value)}</code></details>`;
    card(g, { title: k, tag: `--ge-gradient-${kebab(k)}`, src: v.src, view, viewStyle, extra });
  }
}

/* ================================================================== glows */
function glowView(k, c, T) {
  const lv = T.color.mode.lavenderVoice;
  const view = $(c, '.gx-card__view');
  const set = (cls, html) => { view.classList.add(...cls.split(' ')); view.innerHTML = html; };
  switch (k) {
    case 'cometNight': {
      view.classList.add('ge-mode-night');
      const cv = canvas(view, 260, 130);
      const path = E.pillPath(130, 65, 210, 56);
      const comet = E.createComet(cv.g, { path, core: 3, taper: 80, fade: 30, halo: { width: 8, blur: 5, alpha: 0.5 }, flare: { width: 26, blur: 16, alpha: 0.85 }, wash: { width: 18, blur: 12, alpha: 0.22 } });
      animate(c, { continuous: true, update: (t) => { cv.clear(); comet.render({ head: path.length * t / 1.6, length: path.length * 0.507 }); } });
      break;
    }
    case 'edgeLightPill': set('ge-mode-light', `<span class="ge-mode-chip ge-edge-light ge-edge-light--hover is-hover" style="--ge-h:40px">${ic('search')}C Mode</span>`); break;
    case 'edgeLightCard': set('ge-mode-light', `<div class="ge-prompt-card ge-edge-light" style="--ge-w:220px; --ge-h:80px; --ge-edge-intensity:1; --ge-edge-len:300deg; --ge-edge-head:330deg"><div class="ge-prompt-card__text">Ask anything</div></div>`); break;
    case 'rimComet': {
      set('ge-mode-navy', `<div class="ge-status-pill ge-status-pill--generating ge-comet-border ge-comet-border--rim" style="--ge-h:48px"><span class="ge-comet-border__glow"></span>Generating</div>`);
      const p = $(view, '.ge-comet-border');
      animate(c, { continuous: true, update: (t) => p.style.setProperty('--ge-comet-head', `${((t / 1.05) * 360) % 360}deg`) });
      break;
    }
    case 'underlight': set('ge-mode-underglow', `<div class="ge-slab ge-slab--underglow ge-underlight" style="--ge-slab-w:96px; --ge-slab-h:110px; width:96px; height:110px"></div>`); break;
    case 'insetRimPill': set('ge-mode-underglow', `<div class="ge-pill-button ge-pill-button--glow ge-underlight ge-underlight--pill" style="--ge-h:56px; min-width:150px">Create</div>`); break;
    case 'heroFocus': {
      set('ge-mode-navy', `<div class="ge-hero-button is-hero" style="--ge-size:80px">${E.sparkSVG({ size: 28 })}</div>`);
      const b = $(view, '.ge-hero-button');
      animate(c, { duration: 1.2, hold: 0.8, update: (t) => b.style.setProperty('--ge-flash', (0.9 * E.bell(clamp((t - 0.2) / 0.35))).toFixed(3)) });
      break;
    }
    case 'tealEdge': set('ge-mode-teal', `<div class="gx-stack" style="gap:0"><div class="ge-slab ge-slab--teal-glass" style="--ge-slab-w:190px; --ge-slab-h:72px; width:190px; height:72px; border-radius:22px"></div><div class="ge-halftone-fine" style="width:180px; height:30px; -webkit-mask:linear-gradient(#000,transparent); mask:linear-gradient(#000,transparent)"></div></div>`); break;
    case 'tealMicDisc': set('ge-mode-teal', `<span class="ge-icon-button" style="--ge-size:64px; --ge-fill:radial-gradient(closest-side, var(--ge-glow-teal-mic-disc-core), transparent); color:var(--ge-teal-text)">${ic('mic')}</span>`); break;
    case 'tealStopDisc': set('ge-mode-teal', '<span class="ge-stop-disc" style="--ge-stop-size:64px"></span>'); break;
    case 'spectrumHalo': set('ge-mode-lavender', `<div class="gx-photo" style="width:220px; height:120px"><img loading="lazy" decoding="async" src="/assets/img/sm/aurora-forest.webp" alt=""><div class="ge-selection-brackets ge-selection-brackets--halo" style="--ge-sel-w:96px; --ge-sel-h:74px"><i></i><i></i><i></i><i></i></div></div>`); break;
    case 'tipGlow': {
      // the ramp is read from glow.tipGlow.colors (BT.709) and handed to .ge-stroke-draw__tip
      const [a, b, d] = (c.__tok.colors || []).map((x) => hexes(x)[0]);
      set('ge-mode-paper', `<div class="ge-stroke-draw" style="--ge-stroke-w:200px; --ge-stroke-h:110px; --ge-draw:.72; --ge-tip:1; --ge-tip-x:123px; --ge-tip-y:50px"><svg class="ge-stroke-draw__svg" viewBox="0 0 240 132" aria-hidden="true"><path class="ge-stroke-draw__path" pathLength="1" d="M64 70 L104 102 L178 32"/></svg><span class="ge-stroke-draw__tip" style="background:radial-gradient(closest-side, ${a} 0, ${b} 34%, color-mix(in srgb, ${d} 50%, transparent) 66%, transparent)"></span></div>`);
      break;
    }
    case 'aura': set('ge-mode-lavender', `<div class="ge-aura"><span class="ge-aura__blob" style="--x:25%; --y:110%; --s:80%; --c:${esc(val(lv.auraSky))}"></span><span class="ge-aura__blob" style="--x:75%; --y:110%; --s:80%; --c:${esc(val(lv.auraPeriwinkle))}"></span></div>`); break;
    case 'additiveFlash': {
      set('ge-mode-navy', `<div class="ge-hero-button" style="--ge-size:72px">${E.sparkSVG({ size: 26 })}</div><div class="ge-flash"></div>`);
      const f = $(view, '.ge-flash');
      animate(c, { duration: 0.6, hold: 1.0, poster: 0.05, update: (t) => { f.style.opacity = E.flashAlpha(t - 0.1).toFixed(3); } });
      break;
    }
    case 'glassRim': set('ge-mode-ember', `<div class="ge-prompt-pill ge-prompt-pill--glass" style="--ge-h:48px"><span class="ge-prompt-pill__lead">${ic('add')}</span><span class="ge-prompt-pill__text">Ask anything</span><span class="ge-prompt-pill__trail">${ic('mic')}</span></div>`); break;
    default: view.style.display = 'none';
  }
}
function renderGlows(root, T) {
  const s = section(root, 'glows', 'Glow recipes', T.glow.$description);
  const g = grid(s, 280);
  for (const [k, v] of Object.entries(T.glow)) {
    if (isMeta(k)) continue;
    const c = card(g, { title: k, src: v.src, extra: kv(v), viewStyle: '--gx-view-h:150px' });
    c.__tok = v;
    glowView(k, c, T);
    fit($(c, '.gx-card__view').firstElementChild || $(c, '.gx-card__view'));
  }
}

/* ================================================================== shape */
function renderShape(root, T) {
  const s = section(root, 'shape', 'Radius, spacing, elevation', T.radius.$description);
  const r = panel(s, 'Radius');
  const rg = grid(r, 120);
  for (const [k, v] of Object.entries(T.radius)) {
    if (isMeta(k) || k === 'rule') continue;
    card(rg, { title: k, tag: val(v), src: v.src, view: `<div class="gx-radius-box" style="border-radius:${esc(val(v))}${val(v) === '9999px' ? '; width:120px' : ''}"></div>`, viewStyle: '--gx-view-h:110px' });
  }
  r.insertAdjacentHTML('beforeend', `<h4 class="site-h3" style="margin:20px 0 6px; font-size:15px">Relative rules</h4>${kv(T.radius.rule)}`);
  const sp = panel(s, 'Spacing', T.spacing.$description);
  sp.insertAdjacentHTML('beforeend', Object.entries(T.spacing).filter(([k]) => !isMeta(k) && k !== 'rules').map(([k, v]) => `<div class="gx-space-row"><span>--ge-space-${esc(k)}</span><span>${esc(val(v))}</span><span><span class="gx-space-bar" style="display:block; width:${esc(val(v))}"></span></span></div>`).join('') + `<h4 class="site-h3" style="margin:20px 0 6px; font-size:15px">Placement rules</h4>${kv(T.spacing.rules || {})}`);
  const el = panel(s, 'Elevation', T.elevation.$description);
  const eg = grid(el, 180);
  for (const [k, v] of Object.entries(T.elevation)) {
    if (isMeta(k)) continue;
    const value = val(v);
    const isShadow = typeof value === 'string' && (value === 'none' || /\d+px/.test(value)) && !/layers/.test(value);
    card(eg, { title: k, value: Array.isArray(value) ? value.join(' · ') : value, src: v.src, view: isShadow ? `<div class="gx-elev" style="box-shadow:${esc(value)}${v.border ? `; border:${esc(v.border)}` : ''}"></div>` : `<span class="site-muted" style="font-size:13px">${esc(String(value))}</span>`, viewStyle: `--gx-view-h:120px; background:${isShadow ? '#F6F8F8' : 'transparent'}` });
  }
}

/* ================================================================== type */
const TYPE_SAMPLE = { stageHero: 'Ask anything', displayL: 'Hi Jordan,', headline: 'start talking to Mail', headlineName: 'Jordan', titleL: 'Crafting your itinerary...', title: 'Northstar Air reservations', bodyL: 'Your trip is set for March 15 to 22.', body: 'Three local guides are free that week.', list: 'Hiking Boots', labelL: '3 sources', label: '11:35 AM', labelS: 'Suggestion', placeholder: 'Ask anything' };
function renderType(root, T) {
  const ty = { ...T.typography, ...T.typography.family };
  const s = section(root, 'type', 'Typography', `${ty.rule.weights} ${ty.rule.tracking}.`);
  const fam = panel(s, 'Google Sans Flex', `${ty.axesNote || ''} ${ty.weightCheck || ''}`);
  const ax = ty.axes;
  fam.insertAdjacentHTML('beforeend', `<div class="gx-axes">
    <div class="gx-axes__sample" contenteditable="true" spellcheck="false" aria-label="Type sample, editable">Ask anything</div>
    <div class="gx-axes__ctl">
      <label>wght <input type="range" data-axis="wght" min="${ax.wght[0]}" max="${ax.wght[2]}" value="${ax.wght[1]}"><output>${ax.wght[1]}</output></label>
      <label>opsz <input type="range" data-axis="opsz" min="${ax.opsz[0]}" max="${ax.opsz[2]}" value="${ax.opsz[1]}"><output>${ax.opsz[1]}</output></label>
      <label>ROND <input type="range" data-axis="ROND" min="${ax.ROND[0]}" max="${ax.ROND[2]}" value="${ax.ROND[1]}"><output>${ax.ROND[1]}</output></label>
      <span class="site-muted" style="font-size:12px">wdth ${esc(ax.wdth)} · slant ${esc(ax.slnt)}</span>
    </div>
  </div>`);
  const sample = $(fam, '.gx-axes__sample');
  const upd = () => { const v = $$(fam, 'input').map((i) => { i.nextElementSibling.textContent = i.value; return `'${i.dataset.axis}' ${i.value}`; }); sample.style.fontVariationSettings = v.join(', '); sample.style.fontWeight = $(fam, '[data-axis=wght]').value; };
  $$(fam, 'input').forEach((i) => i.addEventListener('input', upd)); upd();

  const cap = panel(s, 'Size from cap height', `${ty.rule.sizeFromCap}. Cap height ${ty.metrics.capHeight} em, x-height ${ty.metrics.xHeight} em (${ty.metrics.src}).`);
  // laid out at the panel width (re-laid out on resize); type size follows the width
  const capHost = document.createElement('div');
  cap.append(capHost);
  let cc = null, W = 560;
  const drawCap = () => {
    if (!cc) return;
    const g = cc.g; cc.clear();
    const size = Math.min(110, Math.round(W * 0.2)), base = 125, capY = base - ty.metrics.capHeight * size, xY = base - ty.metrics.xHeight * size;
    g.font = `400 ${size}px 'Google Sans Flex'`; g.fillStyle = getComputedStyle(document.body).color; g.fillText('Hxg Ask', 10, base);
    const line = (y, c, label) => { g.strokeStyle = c; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(0, y + 0.5); g.lineTo(W, y + 0.5); g.stroke(); g.setLineDash([]); g.fillStyle = c; g.font = "500 11px 'Google Sans Flex'"; g.fillText(label, W - 90, y - 4); g.font = `400 ${size}px 'Google Sans Flex'`; };
    line(base, '#7CC4FF', 'baseline'); line(capY, '#FC7768', `cap ${ty.metrics.capHeight}`); line(xY, '#28B47A', `x ${ty.metrics.xHeight}`);
  };
  fluid(capHost, (w) => { capHost.replaceChildren(); W = Math.min(560, w); cc = canvas(capHost, W, 150); drawCap(); });
  document.fonts.ready.then(drawCap);
  new MutationObserver(drawCap).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  const roles = panel(s, 'Type scale', `${ty.rule.promptText}.`);
  roles.insertAdjacentHTML('beforeend', Object.entries(ty.role).map(([k, r]) => `<div class="gx-type-row"><div class="gx-type-row__meta"><b>${esc(k)}</b><span>${r.size} / ${r.lineHeight}${typeof r.lineHeight === 'number' && r.lineHeight < 4 ? '' : ' px'} · ${r.weight}</span><code style="font-size:11px; background:transparent; padding:0">.ge-type-${kebab(k)}</code><span>${esc(r.use)}</span></div><div class="gx-type-row__sample" style="font-size:${r.size}px; line-height:${typeof r.lineHeight === 'number' && r.lineHeight < 4 ? r.lineHeight : `${r.lineHeight}px`}; font-weight:${r.weight}">${esc(TYPE_SAMPLE[k] || k)}</div></div>`).join(''));
}

/* ================================================================== motion */
function plotCurve(host, fn, { w = 200, h = 150, dur = 1, color = '#7CC4FF', over = false, label = '' } = {}) {
  const c = canvas(host, w, h);
  const pad = 14, top = over ? 26 : 14;
  const X = (p) => pad + p * (w - 2 * pad), Y = (v) => h - pad - v * (h - top - pad);
  const N = 120, pts = [];
  for (let i = 0; i <= N; i++) pts.push([X(i / N), Y(fn(i / N))]);
  return (p) => {
    const g = c.g; c.clear('#000');
    g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(X(0), Y(0)); g.lineTo(X(1), Y(0)); g.moveTo(X(0), Y(1)); g.lineTo(X(1), Y(1)); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
    const q = clamp(p);
    g.strokeStyle = color; g.lineWidth = 2.5; g.beginPath(); pts.slice(0, Math.round(q * N) + 1).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
    const v = fn(q);
    g.fillStyle = color; g.beginPath(); g.arc(X(q), Y(v), 5, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(w - 6, Y(v), 3.5, 0, Math.PI * 2); g.fill();
    if (label) { g.fillStyle = 'rgba(255,255,255,.55)'; g.font = "500 10.5px 'Google Sans Flex'"; g.fillText(label, pad, 12); }
  };
}
function renderMotion(root, T) {
  const M = T.motion;
  const s = section(root, 'motion', 'Motion', M.$description);
  const ep = panel(s, 'Easing curves', 'Plot with a moving dot; the dot at the right edge is the eased value. Canonical curves are marked; the rest are named aliases for set pieces.');
  const eg = grid(ep, 210);
  for (const [k, v] of Object.entries(M.easing)) {
    const m = /cubic-bezier\(([^)]+)\)/.exec(val(v));
    const fn = m ? E.cubicBezier(...m[1].split(',').map(Number)) : (p) => p;
    const dur = (v.duration || 500) / 1000;
    const canon = E.CANONICAL_EASINGS.includes(k);
    const c = card(eg, { title: k, tag: v.duration ? `${v.duration} ms` : '', value: val(v), src: v.src, viewStyle: '--gx-view-h:150px; background:#000', extra: `${canon ? '<span><span class="gx-badge">canonical</span></span>' : ''}${v.note ? `<div class="site-muted" style="font-size:12px">${esc(v.note)}</div>` : ''}` });
    const draw = plotCurve($(c, '.gx-card__view'), fn, { color: canon ? '#F9CD35' : '#7CC4FF' });
    animate(c, { duration: dur, hold: 0.7, poster: dur, update: (t) => draw(t / dur) });
  }
  const spp = panel(s, 'Springs', 'Closed-form damped springs (ω rad/s, ζ). Cameras and layout never overshoot; shapes may.');
  const sg = grid(spp, 210);
  for (const [k, v] of Object.entries(M.spring)) {
    const spec = { omega: v.omega, zeta: v.zeta };
    const span = Math.max(0.5, Math.min(1.6, 7 / (v.zeta * v.omega)));
    const peak = Math.max(...Array.from({ length: 200 }, (_, i) => E.springStep((i / 199) * span, spec)));
    const fn = (p) => E.springStep(p * span, spec);
    const c = card(sg, { title: k, tag: `ω ${v.omega} · ζ ${v.zeta}`, src: v.src, viewStyle: '--gx-view-h:150px; background:#000', extra: kv({ stiffness: v.stiffness, damping: v.damping, ...(v.overshoot ? { overshoot: v.overshoot } : {}), ...(v.delayMs ? { delayMs: v.delayMs } : {}), ...(v.note ? { note: v.note } : {}) }) });
    const draw = plotCurve($(c, '.gx-card__view'), fn, { color: v.zeta < 1 ? '#FC7768' : '#28B47A', over: true, label: `${span.toFixed(2)} s window${peak > 1.001 ? ` · peak ${(peak * 100 - 100).toFixed(0)}% over` : ''}` });
    animate(c, { duration: span, hold: 0.7, poster: span, update: (t) => draw(t / span) });
  }
  const dp = panel(s, 'Durations', 'motion.duration in ms.');
  const ds = Object.entries(M.duration).filter(([k]) => !isMeta(k) && typeof M.duration[k] === 'number');
  const max = Math.max(...ds.map(([, v]) => v));
  dp.insertAdjacentHTML('beforeend', ds.map(([k, v]) => `<div class="gx-space-row" style="grid-template-columns:110px 60px minmax(0,1fr)"><span>${esc(k)}</span><span>${v} ms</span><span><span class="gx-space-bar" style="display:block; width:${(100 * v) / max}%; min-width:2px; background:linear-gradient(90deg, var(--ge-spectrum-teal), var(--ge-spectrum-green))"></span></span></div>`).join(''));
}

/* ================================================================== rhythm */
function cadenceDemo(k, v, host, c, T) {
  const n = typeof val(v) === 'number' ? val(v) / 1000 : null;
  const H = (html) => { host.innerHTML = html; };
  switch (k) {
    case 'typeChar': { H('<span style="font:400 18px/1 var(--ge-font-sans)"></span>'); const tw = E.createTypewriter($(host, 'span'), { text: 'Help me imagine Alaska', cadence: n, accent: val(T.color.mode.emberHalftone.accentEarly), ink: getComputedStyle(document.body).color }); animate(c, { duration: tw.duration + 0.8, hold: 0.4, update: (t) => tw.setTime(t) }); break; }
    case 'typeWordUser': case 'typeWordAI': { H('<span style="font:400 16px/1.4 var(--ge-font-sans); max-width:240px; display:block"></span>'); const wp = E.createWordPop($(host, 'span'), { text: k === 'typeWordAI' ? 'Your trip is set for March 15 to 22.' : 'What date is my flight to Fairbanks?', cadence: n, jitter: (v.jitter || 0) / 1000 }); animate(c, { duration: wp.duration + 0.3, hold: 0.8, update: (t) => wp.setTime(t) }); break; }
    case 'statusDot': { H('<span style="font:500 16px/1 var(--ge-font-sans)"></span>'); const sp = $(host, 'span'); animate(c, { continuous: true, update: (t) => { sp.textContent = `Reviewing your request${E.statusDots(t, n)}`; } }); break; }
    case 'avatarStep': { H('<span class="ge-avatar-carousel" style="--ge-avatar-size:30px; --ge-fill:var(--site-card)"></span>'); const car = $(host, '.ge-avatar-carousel'); const av = [0, 1, 2].map((i) => { const a = E.el('span', { class: 'ge-avatar', html: ic(['image', 'mail', 'calendar_today'][i]) }); car.append(a); return a; }); animate(c, { continuous: true, update: (t) => { const s = E.avatarCarousel(t, { step: n, fade: (v.fade || 60) / 1000 }); av.forEach((a, i) => { a.innerHTML = ic(['image', 'mail', 'calendar_today', 'location_on', 'chat_bubble'][mod(s.index - i, 5)]); a.style.left = `${i * 26}px`; a.style.zIndex = String(3 - i); }); av[0].style.opacity = s.enter.toFixed(2); } }); break; }
    case 'counterTick': { H('<span class="ge-progress-counter" style="font-size:18px; color:inherit"></span>'); const ct = E.createCounter($(host, 'span'), { from: 14, to: 57, tick: n }); animate(c, { duration: 43 * n + 0.2, hold: 0.8, update: (t) => ct.setTime(t) }); break; }
    case 'caret': { H(`<span style="font:400 18px/1 var(--ge-font-sans); --ge-h:64px; --ge-caret:currentColor"><span class="ge-caret"></span>Ask anything</span>`); const cr = $(host, '.ge-caret'); animate(c, { continuous: true, update: (t) => { cr.style.opacity = mod(t, (v.on + v.off) / 1000) < v.on / 1000 ? '1' : '0'; } }); break; }
    case 'rimCometPeriod': { H('<div class="ge-status-pill ge-status-pill--generating ge-comet-border ge-comet-border--rim" style="--ge-h:44px"><span class="ge-comet-border__glow"></span>Generating</div>'); const p = $(host, '.ge-comet-border'); animate(c, { continuous: true, update: (t) => p.style.setProperty('--ge-comet-head', `${((t / n) * 360) % 360}deg`) }); host.classList.add('ge-mode-navy'); break; }
    case 'shapeIdleSpin': { H(`<svg class="ge-morph-loader" viewBox="-60 -60 120 120" style="--ge-loader-size:72px" aria-hidden="true"><path d="${E.shapePath('clover', { radius: 50 })}"/></svg>`); const sv = $(host, 'svg'); host.classList.add('ge-mode-teal'); animate(c, { continuous: true, update: (t) => { sv.style.transform = `rotate(${(t * 23) % 360}deg)`; } }); break; }
    case 'waveJitter': { H('<span class="ge-wave" style="--ge-wave-h:44px; color:var(--ge-underglow-glow-ice)"><i></i><i></i><i></i><i></i><i></i></span>'); const b = $$(host, 'i'); host.classList.add('ge-mode-underglow'); animate(c, { continuous: true, update: (t) => E.waveGlyphHeights(t, { base: [10, 32, 40, 21, 8] }).forEach((h, i) => { b[i].style.height = `${h}px`; }) }); break; }
    case 'waveScroll': { const cv = canvas(host, 240, 70, { world: { w: 480, h: 140 } }); host.classList.add('ge-mode-light'); const tr = E.createVoiceTrack(cv.g, { x: 0, y: 70, width: 480, height: 200 }); animate(c, { duration: 3, hold: 0.2, update: (t) => { cv.clear(); tr.render(t); } }); break; }
    case 'hueDrift': { const hue = T.texture.halftoneSparkle.hue; H('<div style="width:200px; height:60px; border-radius:14px"></div>'); const d = $(host, 'div'); animate(c, { duration: 3, hold: 0, update: (t) => { d.style.background = keyframes(mod(t, 1), hue.map((h, i) => [i / (hue.length - 1), h])); } }); break; }
    case 'cameraDrift': { H('<div class="ge-image-card" style="--ge-aspect:4/3; --ge-hgt:90px; --ge-r:14px"><img loading="lazy" decoding="async" src="/assets/img/sm/dusk-ridge.webp" alt=""></div>'); const im = $(host, 'img'); animate(c, { duration: 4, hold: 0, update: (t) => { im.style.transform = `scale(${(1 + 0.025 * t).toFixed(4)})`; } }); break; }
    case 'parade': { const holds = val(v); H(`<div class="gx-bars" style="width:240px">${holds.map((h) => `<i style="height:${(h / holds[0]) * 100}%"></i>`).join('')}</div>`); const bars = $$(host, 'i'); const starts = []; let acc = 0; holds.forEach((h) => { starts.push(acc); acc += h / 1000; }); animate(c, { duration: acc, hold: 0.5, update: (t) => bars.forEach((b, i) => b.classList.toggle('is-on', t >= starts[i] && t < starts[i] + holds[i] / 1000)) }); break; }
    case 'statusHold': { H('<span style="font:500 16px/1 var(--ge-font-sans)"></span>'); const sp = $(host, 'span'); const msgs = ['Reviewing your request.', 'Scanning your inbox.']; animate(c, { continuous: true, update: (t) => { sp.textContent = msgs[Math.floor(t / (n + 0.6)) % 2]; } }); break; }
    default: H(`<span class="site-muted" style="font-size:13px">${esc(JSON.stringify(val(v)))}</span>`);
  }
}
function renderRhythm(root, T) {
  const M = T.motion;
  const s = section(root, 'rhythm', 'Rhythm', 'Metronomic cadences and the stagger ladder. Each demo runs at the token value.');
  const st = panel(s, 'Stagger ladder', 'Each row lights ten units at its stagger.');
  st.insertAdjacentHTML('beforeend', `<div class="gx-ladder">${Object.entries(M.stagger).filter(([k, v]) => typeof val(v) === 'number').map(([k, v]) => `<div class="gx-ladder__row" data-ms="${val(v)}"><code>${esc(k)}</code><span>${val(v)} ms</span><span class="gx-ladder__dots">${'<i></i>'.repeat(10)}</span></div>`).join('')}</div>`);
  const rows = $$(st, '.gx-ladder__row');
  animate(st, { duration: 1.2, hold: 0.6, update: (t) => rows.forEach((r) => { const ms = +r.dataset.ms / 1000; $$(r, 'i').forEach((d, i) => d.classList.toggle('is-on', t >= 0.1 + i * ms)); }) });
  const cp = panel(s, 'Cadences');
  const g = grid(cp, 250);
  for (const [k, v] of Object.entries(M.cadence)) {
    const value = val(v);
    const label = typeof value === 'number' ? `${value} ms` : Array.isArray(value) ? `${value.join(' · ')} ms` : typeof value === 'string' ? value : `on ${v.on} / off ${v.off} ms`;
    const c = card(g, { title: k, tag: '', value: label, src: v.src, viewStyle: '--gx-view-h:110px', extra: v.note || v.then ? `<div class="site-muted" style="font-size:12px">${esc(v.note || v.then)}</div>` : '' });
    cadenceDemo(k, v, $(c, '.gx-card__view'), c, T);
  }
}

/* ================================================================== textures, blur, layout */
function renderTextures(root, T) {
  const X = T.texture;
  const s = section(root, 'textures', 'Textures and blur', 'Halftone atmospheres, construction lines and the voice track, drawn by energy.js from these values.');
  const g = grid(s, 300);
  for (const [k, v] of Object.entries(X)) {
    const c = card(g, { title: k, src: v.src, extra: `${v.$description ? `<div class="site-muted" style="font-size:12.5px">${esc(v.$description)}</div>` : ''}${kv(v)}`, viewStyle: '--gx-view-h:170px' });
    const view = $(c, '.gx-card__view');
    if (k === 'halftoneSparkle') { view.classList.add('ge-mode-ember'); const cv = canvas(view, 300, 170); const hs = E.createHalftoneSparkle(cv.g, { width: 300, height: 170, colors: v.hue, hole: { x: 150, y: 85, r: 70, dark: 0.55 } }); animate(c, { duration: 1.2, hold: 0, update: (t) => { cv.clear('#000'); hs.render(t); } }); }
    else if (k === 'halftoneDot') { view.classList.add('ge-mode-teal'); const cv = canvas(view, 300, 170); const [dot, ground] = hexes(v.color); const hd = E.createHalftoneDots(cv.g, { width: 300, height: 170, color: dot, hole: { x: 150, y: 85, r: 60 } }); animate(c, { continuous: true, update: (t) => { cv.clear(ground || '#000'); hd.render(t * 2); } }); }
    else if (k === 'keylineGrid') { view.classList.add('ge-mode-underglow'); const rects = [{ x: 70, y: 82, w: 40, h: 60 }, { x: 126, y: 52, w: 52, h: 90 }, { x: 194, y: 22, w: 64, h: 120 }]; view.innerHTML = E.keylineSVG(rects, { width: 300, height: 170, baseline: 142 }) + rects.map((r) => `<div class="ge-slab ge-slab--underglow ge-underlight" style="position:absolute; left:${r.x}px; top:${r.y}px; width:${r.w}px; height:${r.h}px; --ge-slab-w:${r.w}px; --ge-slab-h:${r.h}px"></div>`).join(''); const svg = $(view, 'svg'); svg.style.width = '300px'; svg.style.left = '50%'; svg.style.marginLeft = '-150px'; view.style.position = 'relative'; $$(view, '.ge-slab').forEach((d) => { d.style.marginLeft = 'calc(50% - 150px)'; }); }
    else if (k === 'voiceTrack') { view.classList.add('ge-mode-light'); const cv = canvas(view, 280, 90, { world: { w: 560, h: 180 } }); const tr = E.createVoiceTrack(cv.g, { x: 0, y: 90, width: 560, height: 260 }); animate(c, { duration: 3, hold: 0.2, update: (t) => { cv.clear(); tr.render(t); } }); }
    else if (k === 'bubbleGrid') { view.classList.add('ge-mode-paper'); const d = 238 / 6, px = 274 / 6, py = 236.5 / 6; let h = ''; for (let r = 0; r < 4; r++) for (let i = -1; i < 7; i++) h += `<span style="position:absolute; left:${i * px + (r % 2 ? px / 2 : 0) + 10}px; top:${r * py + 6}px; width:${d}px; height:${d}px; border-radius:50%; background:${E.spectrum((i * 40 + r * 25) % 360)}"></span>`; view.innerHTML = `<div style="position:relative; width:300px; height:150px; overflow:hidden">${h}</div>`; }
    else view.style.display = 'none';
  }
  const bp = panel(s, 'Blur', 'Softness comes from defocus, reveals and dissolves, never from a feathered resting edge.');
  const bg = grid(bp, 170);
  for (const [k, v] of Object.entries(T.blur)) {
    const value = val(v);
    const n = parseFloat(value);
    card(bg, { title: k, value: `${value}${v.duration ? ` · ${v.duration} ms` : ''}${v.with ? ` · ${v.with}` : ''}`, src: v.src, view: `<span class="gx-blurdemo" style="filter:blur(${Number.isFinite(n) ? n / 2 : 0}px)">Ask</span>`, viewStyle: '--gx-view-h:90px' });
  }
  const lp = panel(s, 'Layout rules');
  lp.insertAdjacentHTML('beforeend', kv(Object.fromEntries(Object.entries(T.layout).map(([k, v]) => [k, typeof v === 'object' ? Object.entries(v).filter(([kk]) => kk !== 'src').map(([kk, vv]) => `${kk} ${vv}`).join(' · ') : v]))));
}

async function main() {
  await icons(['add', 'mic', 'image', 'arrow_upward', 'search', 'mail', 'calendar_today', 'location_on', 'chat_bubble', 'pause', 'play_arrow', 'replay']);
  const res = await fetch('/assets/energy/tokens.json');
  if (!res.ok) throw new Error(`tokens.json: ${res.status}`);
  const T = await res.json();
  tealGlossDefs(val(T.gradient.tealGloss));
  const root = document.getElementById('gx-tokens');
  document.querySelector('.gx-tokens-meta').textContent = `${T.$meta.name} v${T.$meta.version} · Colour: ${T.$meta.colorSpace || 'sRGB'}. Source notes (src) quote the original readings. · ${T.$meta.units}`;
  renderSpectrum(root, T);
  renderModes(root, T);
  renderGradients(root, T);
  renderGlows(root, T);
  renderShape(root, T);
  renderType(root, T);
  renderMotion(root, T);
  renderRhythm(root, T);
  renderTextures(root, T);
  const dl = document.querySelector('.gx-tokens-download');
  if (dl) dl.hidden = false;
  wireCopy(); wireReplay();
  wirePause(document.querySelector('.gx-pause'));
  wireSpeed(document.querySelector('.gx-speed'));
  const links = [...document.querySelectorAll('.gx-index a')];
  const io = new IntersectionObserver((es) => { for (const e of es) { const h = `#${e.target.id}`; links.forEach((a) => { if (e.isIntersecting) a.classList.toggle('is-current', a.getAttribute('href') === h); else if (a.getAttribute('href') === h) a.classList.remove('is-current'); }); } }, { rootMargin: '-30% 0px -60% 0px' });
  document.querySelectorAll('.gx-section').forEach((s) => io.observe(s));
  document.documentElement.classList.add('gx-ready');
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

main().catch((err) => { console.error(err); document.getElementById('gx-tokens')?.insertAdjacentHTML('afterbegin', '<p class="gx-note">The tokens failed to load. Reload the page to try again.</p>'); });
