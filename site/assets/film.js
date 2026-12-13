/**
 * film.js — /film: the whole 0-50 s rebuild on one clock (MIT).
 *
 * The nine scene modules are composed with stage.js playlist({ absolute: true }), so master time
 * IS video time. Chapter windows run from each module's t0 to the next module's t0, both snapped
 * to the 60 fps grid (03 starts at 9.617 = frame 577, which is 9.6167 on the grid). Inside its
 * window a module receives t clamped to its own [t0, t1]; this fills one-frame gaps between
 * windows (02 ends at 9.6 = frame 576) by holding the last frame, exactly as each scene page does.
 *
 * Preloading: on desktop-class devices every chapter is mounted and pre-painted under the loading
 * cover before the player opens, and stays mounted (see WARM). Elsewhere the playlist mounts the
 * next chapter `PREFETCH` seconds before its cut (hidden). If a chapter is still mounting when
 * playback reaches its cut, the player holds the current frame and resumes once the mount
 * finishes, so a cut never shows a blank or a stale layer.
 *
 * URL: ?t=SECONDS opens at that frame, &paused=1 starts paused, &rate=0.25 slows playback.
 * Automation: window.__film = { api, playlist, chapters, chapterAt(t) } once ready.
 */
import { bootStage, playlist, timecode, snapToFrame, FPS } from '/assets/stage.js';
import { icon } from '/assets/site.js';

export const PREFETCH = 3; // seconds

/**
 * Warm-up before the first play (desktop-class devices): every chapter is mounted and painted once
 * at full opacity under the opaque loading cover, at the times below, and stays mounted. Real-time
 * playback otherwise stalls 100-340 ms at these points: first-show GPU raster, image upload and
 * shader compiles (measured in real-time playthroughs on ANGLE D3D11). Each chapter is also
 * painted every WARM_STEP seconds. Times are video seconds inside the chapter's window.
 */
const WARM = {
  '03-component-cloud': [10.867],
  '04-ember-colour-field': [15.583],
  '05-underglow-lineup': [20.4, 20.483],
  '06-teal-agentic': [23.717, 23.75, 23.783, 23.8, 24.583, 25.133, 25.2, 26.8],
  '08-lavender-voice': [31.95, 32.017, 32.05, 32.1, 33.75, 33.8, 35.067, 37.3, 37.317, 37.35, 38.967],
  '09-parade-end': [42.15, 42.167, 42.183],
};
const WARM_STEP = 1;
// Low-memory and touch devices keep the lazy path (mount 3 s ahead, unmount behind): keeping all
// nine chapters mounted costs about 300 MB more.
const WARM_ALL = typeof matchMedia === 'function' && !matchMedia('(pointer: coarse)').matches && (navigator.deviceMemory || 8) >= 4;

/** Chapter list in film order (scene ids match site/scenes/<id>.html and js/<id>.js). */
export const CHAPTERS = [
  { id: '01-spectral-night', title: 'Spectral night', mode: 'Night' },
  { id: '02-brand-c', title: 'Brand C', mode: 'Paper' },
  { id: '03-component-cloud', title: 'Component cloud', mode: 'Navy' },
  { id: '04-ember-colour-field', title: 'Ember to colour field', mode: 'Ember, Field' },
  { id: '05-underglow-lineup', title: 'Underglow lineup', mode: 'Underglow' },
  { id: '06-teal-agentic', title: 'Teal agent', mode: 'Teal' },
  { id: '07-light-search', title: 'Light search', mode: 'Light' },
  { id: '08-lavender-voice', title: 'Lavender voice', mode: 'Lavender' },
  { id: '09-parade-end', title: 'Parade and end mark', mode: 'Paper' },
];

/**
 * Build the film playlist from the loaded scene modules.
 * @param {object[]} scenes default exports, in film order
 */
export function buildFilm(scenes) {
  const entries = scenes.map((s, i) => {
    const next = scenes[i + 1];
    // A child object keeps the module's own state and `this`; only update() is wrapped.
    const w = Object.create(s);
    w.update = function update(t, ctx) { return s.update.call(this, Math.min(s.t1, Math.max(s.t0, t)), ctx); };
    const from = snapToFrame(s.t0), to = next ? snapToFrame(next.t0) : s.t1;
    const warm = [...(WARM[s.id] || [])];
    for (let x = from + WARM_STEP; x < to; x += WARM_STEP) warm.push(x);
    return { scene: w, from, to, warm: WARM_ALL ? warm.sort((a, b) => a - b) : [] };
  });
  return playlist(entries, { absolute: true, prefetch: PREFETCH, keep: WARM_ALL, id: 'film', title: 'The film, rebuilt', poster: 3.0, mode: 'night' });
}

async function initFilm(root) {
  const $ = (sel) => root.querySelector(sel);
  const stageEl = $('#film-stage');
  const wait = $('[data-film-wait]');
  const waitText = $('[data-film-wait-text]');
  const scrub = $('[data-film-scrub]');
  const segs = $('[data-film-segs]');
  const played = $('[data-film-played]');
  const marks = $('[data-film-marks]');
  const btnPlay = $('[data-film-play]');
  const btnPrev = $('[data-film-prev]');
  const btnNext = $('[data-film-next]');
  const tcEl = $('[data-film-tc]');
  const frEl = $('[data-film-frame]');
  const nowEl = $('[data-film-now]');
  const sceneLink = $('[data-film-scene]');
  const notesBtn = $('[data-film-notes]');
  const list = $('.film-chapters');
  const rows = [...list.querySelectorAll('li[data-ch]')];

  btnPrev.innerHTML = icon('skip_previous');
  btnNext.innerHTML = icon('skip_next');
  btnPlay.innerHTML = icon('play', 'site-i i-play') + icon('pause', 'site-i i-pause') + icon('replay', 'site-i i-replay');

  // ---- notes toggle works before the player is ready
  const setNotes = (on) => {
    list.classList.toggle('is-notes', on);
    notesBtn.setAttribute('aria-expanded', String(on));
    notesBtn.textContent = on ? 'Hide substitutions' : 'Show substitutions';
  };
  notesBtn.addEventListener('click', () => setNotes(!list.classList.contains('is-notes')));

  // ---- load the nine scene modules
  let scenes;
  try {
    scenes = (await Promise.all(CHAPTERS.map((c) => import(`/scenes/js/${c.id}.js`)))).map((m) => m.default);
  } catch (err) {
    console.error('[film] scene modules failed to load', err);
    waitText.textContent = 'The scenes could not be loaded. Reload the page to try again.';
    wait.querySelector('.ge-cmark')?.remove();
    return;
  }
  const pl = buildFilm(scenes);
  const items = pl.items;
  const T0 = pl.t0, T1 = pl.t1, DUR = T1 - T0;
  const chapterAt = (t) => {
    let i = 0;
    for (let k = 0; k < items.length; k++) if (t >= items[k].start) i = k;
    return i;
  };

  // ---- scrubber segments and chapter marks
  const pct = (t) => `${((t - T0) / DUR) * 100}%`;
  const segHTML = items.map((it, i) => `<span class="film-seg film-seg--${i + 1}" style="left:${pct(it.start)};width:calc(${pct(it.end)} - ${pct(it.start)})"></span>`).join('');
  segs.innerHTML = segHTML;
  played.innerHTML = segHTML;
  marks.innerHTML = items.map((it, i) => `<span style="left:${pct(it.start)}">${String(i + 1).padStart(2, '0')}</span>`).join('');
  scrub.min = String(T0);
  scrub.max = String(T1);
  scrub.step = String(1 / FPS);

  // ---- boot the stage (URL params pass through: t, paused, rate)
  const params = new URLSearchParams(location.search);
  params.set('chrome', '0');
  params.set('loop', '0');
  const api = await bootStage(pl, { container: stageEl, embed: true, params });
  try { await api.ready; } catch (err) {
    waitText.textContent = 'A scene failed to start. Reload the page to try again.';
    wait.querySelector('.ge-cmark')?.remove();
    return;
  }
  if (WARM_ALL) {
    waitText.textContent = 'Preparing the film';
    wait.classList.add('is-warming');
    await pl.warm();
    wait.classList.remove('is-warming');
  }
  // The control bar drives the player; the stage box itself is not a separate focus stop.
  stageEl.removeAttribute('tabindex');
  wait.hidden = true;
  for (const el of [scrub, btnPlay, btnPrev, btnNext]) el.disabled = false;
  window.__film = { api, playlist: pl, chapters: CHAPTERS, chapterAt };

  // ---- seeking
  let stall = null; // { item } while playback holds a frame for a chapter that is still mounting
  let seekToken = 0;
  const seek = async (t, { keepPlaying = true } = {}) => {
    const resume = keepPlaying && api.playing;
    stall = null;
    if (api.playing) api.pause();
    const token = ++seekToken;
    await api.seek(t);
    if (token !== seekToken) return;
    if (resume) api.play();
    writeURL();
  };
  const step = (dt) => seek(snapToFrame(api.t) + dt, { keepPlaying: false });
  const goChapter = (i) => seek(items[Math.max(0, Math.min(items.length - 1, i))].start);
  const prevChapter = () => {
    const i = chapterAt(api.t);
    goChapter(api.t - items[i].start > 1 || i === 0 ? i : i - 1);
  };
  const nextChapter = () => { const i = chapterAt(api.t); if (i < items.length - 1) goChapter(i + 1); };
  const togglePlay = () => {
    stall = null;
    if (api.playing) { api.pause(); writeURL(); } else api.play();
  };

  // ---- URL: remember the paused frame so a link opens exactly there
  let lastURLT = NaN;
  function writeURL() {
    if (api.playing) return;
    const t = snapToFrame(api.t);
    if (t === lastURLT) return;
    lastURLT = t;
    const u = new URL(location.href);
    if (t <= T0) u.searchParams.delete('t'); else u.searchParams.set('t', t.toFixed(3));
    u.searchParams.delete('paused');
    history.replaceState(null, '', u);
  }

  // ---- input
  let scrubResume = false, scrubbing = false;
  scrub.addEventListener('pointerdown', () => { scrubbing = true; scrubResume = api.playing; if (api.playing) api.pause(); });
  scrub.addEventListener('input', () => { seek(parseFloat(scrub.value), { keepPlaying: false }); });
  scrub.addEventListener('change', () => {
    scrubbing = false;
    if (scrubResume) { scrubResume = false; api.seek(parseFloat(scrub.value)).then(() => api.play()); }
  });
  btnPlay.addEventListener('click', togglePlay);
  btnPrev.addEventListener('click', prevChapter);
  btnNext.addEventListener('click', nextChapter);
  stageEl.addEventListener('click', togglePlay);
  rows.forEach((row, i) => row.querySelector('.film-ch').addEventListener('click', () => {
    goChapter(i);
    root.querySelector('.film-player').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }));

  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = e.target && e.target.tagName;
    const onScrub = e.target === scrub;
    if (!onScrub && /^(INPUT|TEXTAREA|SELECT)$/.test(tag)) return;
    if (e.target && e.target.isContentEditable) return;
    const k = e.key;
    // let focused buttons, links and summaries handle their own activation keys
    if ((k === ' ' || k === 'Enter') && /^(BUTTON|A|SUMMARY)$/.test(tag)) return;
    // the range input handles its own arrows, Home/End and PageUp/PageDown
    if (onScrub && /^(Arrow|Home|End|Page)/.test(k) && !e.shiftKey) return;
    const kl = k.toLowerCase();
    if (k === ' ' || kl === 'k') { e.preventDefault(); togglePlay(); }
    else if (k === 'ArrowRight' || k === '.') { e.preventDefault(); step(e.shiftKey ? 1 : 1 / FPS); }
    else if (k === 'ArrowLeft' || k === ',') { e.preventDefault(); step(e.shiftKey ? -1 : -1 / FPS); }
    else if (k === ']' || k === 'PageDown') { e.preventDefault(); nextChapter(); }
    else if (k === '[' || k === 'PageUp') { e.preventDefault(); prevChapter(); }
    else if (k === 'Home') { e.preventDefault(); seek(T0); }
    else if (k === 'End') { e.preventDefault(); seek(T1, { keepPlaying: false }); }
    else if (/^[1-9]$/.test(k)) { e.preventDefault(); goChapter(+k - 1); }
    else if (kl === 'n') { e.preventDefault(); setNotes(!list.classList.contains('is-notes')); }
  });

  // ---- render loop for the controls (reads the stage clock; never drives a scene)
  let shown = { frame: -1, ch: -1, playing: null, ended: null, stalled: null };
  function loop() {
    requestAnimationFrame(loop);
    const t = api.t;
    const playing = api.playing;

    // hold the frame before a cut whose chapter is still mounting
    if (playing && !stall) {
      const i = chapterAt(t);
      const nx = items[i + 1];
      if (nx && !nx.mounted && nx.start - t < 0.15) {
        api.pause();
        const s = stall = { item: nx };
        Promise.resolve(nx.mounting).then(() => {
          if (stall === s) { stall = null; api.play(); }
        });
      }
    }

    const frame = Math.round(t * FPS);
    const ch = chapterAt(t);
    const ended = !playing && t >= T1 - 1e-6;
    if (frame !== shown.frame) {
      shown.frame = frame;
      tcEl.textContent = timecode(t);
      frEl.textContent = `f${frame}`;
      if (!scrubbing && document.activeElement !== scrub) scrub.value = String(t);
      played.style.clipPath = `inset(0 calc(100% - ${pct(t)}) 0 0)`;
      if (!playing) scrub.setAttribute('aria-valuetext', `${timecode(t)}, chapter ${String(ch + 1).padStart(2, '0')} ${CHAPTERS[ch].title}`);
    }
    if (ch !== shown.ch) {
      shown.ch = ch;
      nowEl.textContent = `${String(ch + 1).padStart(2, '0')} ${CHAPTERS[ch].title}`;
      sceneLink.href = `/scenes/${CHAPTERS[ch].id}.html`;
      sceneLink.setAttribute('aria-label', `Scene page: ${CHAPTERS[ch].title}`);
      rows.forEach((r, i) => { if (i === ch) r.setAttribute('aria-current', 'true'); else r.removeAttribute('aria-current'); });
      btnPrev.disabled = false;
      btnNext.disabled = ch >= items.length - 1;
    }
    const stalled = !!stall;
    if (playing !== shown.playing || ended !== shown.ended || stalled !== shown.stalled) {
      shown.playing = playing; shown.ended = ended; shown.stalled = stalled;
      const on = playing || stalled;
      btnPlay.classList.toggle('is-playing', on);
      btnPlay.classList.toggle('is-ended', ended);
      btnPlay.setAttribute('aria-label', on ? 'Pause' : ended ? 'Play again' : 'Play');
      wait.hidden = !stalled;
      if (stalled) waitText.textContent = 'Loading the next chapter';
      if (!on) { writeURL(); scrub.setAttribute('aria-valuetext', `${timecode(t)}, chapter ${String(ch + 1).padStart(2, '0')} ${CHAPTERS[ch].title}`); }
    }
  }
  requestAnimationFrame(loop);
}

const filmRoot = typeof document !== 'undefined' && document.querySelector('[data-film]');
if (filmRoot) initFilm(filmRoot).catch((err) => console.error('[film]', err));
