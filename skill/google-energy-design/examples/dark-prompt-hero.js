/**
 * Dark prompt hero (night mode) — starter for the Energy design skill (MIT).
 *
 * States, driven only by time (principle 2, "glow is state"):
 *   intro   0.00-4.35 s  aurora from below, streak draws the pill, comet orbits (SP1)
 *   idle    after 4.35 s comet retracts, a crisp rim lingers 450 ms, then only a hairline
 *   working Enter        rim comet, linear 1.05 s per lap, clockwise
 *   done    +3.15 s      comet retracts in 160 ms, 2.5 px rim fades over 450 ms
 *
 * URL params for screenshots: ?t=SECONDS freezes the clock; &work=SECONDS simulates Enter at that time.
 * prefers-reduced-motion: no aurora or travel; states switch with a static rim.
 */
import {
  createAurora, createComet, pillPath, progress, clamp, smoothstep, statusDots,
  createBlurReveal, loadIcon, COMET_NEUTRAL_TRAIL,
} from '../assets/energy.js';

const q = new URLSearchParams(location.search);
const fixedT = q.has('t') ? parseFloat(q.get('t')) : null;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let workAt = q.has('work') ? parseFloat(q.get('work')) : null;

const WORK = 3 * 1.05;   // three laps of the rim comet
const RETRACT = 0.16;    // edge-light retract
const RIM_FADE = 0.45;   // crisp rim lingers, then fades
const INTRO_END = 4.35;  // the film cuts at 4.367 with the comet still accelerating

const pill = document.querySelector('.hero-pill');
const text = pill.querySelector('.ge-prompt-pill__text');
const lead = pill.querySelector('.ge-prompt-pill__lead');
const trail = pill.querySelector('.ge-prompt-pill__trail');
const input = pill.querySelector('input');
const status = document.querySelector('.hero-status');
const canvas = document.querySelector('canvas.hero-light');
const g = canvas.getContext('2d');

for (const host of pill.querySelectorAll('[data-icon]')) host.innerHTML = await loadIcon(host.dataset.icon);
// <= 3 words: letter mode (68 ms stagger, 450 ms each). Neutral copy: never "Ask anything" on the comet hero.
const reveal = createBlurReveal(text, { text: 'Describe your idea', mode: 'letter' });

let W = 0, H = 0, aurora, comet, path, box;
function layout() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const r = pill.getBoundingClientRect();
  const dx = parseFloat(pill.style.translate) || 0; // measure the settled position
  box = { cx: r.left + r.width / 2 - dx, cy: r.top + r.height / 2, w: r.width, h: r.height };
  path = pillPath(box.cx, box.cy, box.w, box.h);
  const k = box.h / 185; // the film's hero pill is 185 stage px tall
  aurora = createAurora(g, { width: W, height: H, xFrom: 4099 * W / 1920, xTo: -205 * W / 1920, falloff: 215 * H / 1080 });
  comet = createComet(g, { path, model: 'trail', trail: COMET_NEUTRAL_TRAIL, core: Math.max(2, 4 * k * 1.6) });
}

/** Comet state for the intro (arc-length px). */
function introComet(t) {
  const L = path.length, len = 0.507 * L, kL = L / 2347;
  if (t < 0.9) return null;
  if (t < 1.83) { // streak pops on ~230 px long, head draws with the tail pinned
    const p = progress(t, 0.9, 1.83, 'emphasizedDecel');
    return { tail: 0, head: 230 * kL + (len - 230 * kL) * p };
  }
  const tau = Math.min(t, INTRO_END) - 1.83; // measured slow-middle orbit, scaled to this pill
  const centre = 0.2535 * L + (706.3 * tau - 487.8 * tau ** 2 + 138.5 * tau ** 3) * kL;
  if (t <= INTRO_END) return { head: centre + len / 2, length: len };
  const r = clamp((t - INTRO_END) / RETRACT); // retract: head keeps going, length collapses
  return r >= 1 ? null : { head: centre + len / 2 + (t - INTRO_END) * 1300 * kL, length: len * (1 - r) };
}

function drawRim(alpha) {
  if (alpha <= 0) return;
  g.save();
  g.lineWidth = 2.5;
  g.strokeStyle = `rgba(159, 203, 255, ${(0.85 * alpha).toFixed(3)})`;
  g.shadowColor = 'rgba(124, 196, 255, 0.6)';
  g.shadowBlur = 6;
  g.stroke(path.toPath2D());
  g.restore();
}

/** Pure render of the whole page at time t (seconds since load). */
function render(t) {
  g.clearRect(0, 0, W, H);
  const intro = reduce ? INTRO_END + 1 : t;
  // group slide +443 stage px -> 0 on expoOutLong (scaled to this pill)
  const dx = reduce ? 0 : 443 * (box.h / 185) * (1 - progress(t, 0.9, 3.4, 'expoOutLong'));
  pill.style.translate = `${dx.toFixed(2)}px 0`;
  reveal.setTime(intro - 1.70);
  const deblur = progress(intro, 1.62, 1.95, 'blurReveal');
  for (const icon of [lead, trail]) { // icons de-blur 10 -> 0 px in 330 ms
    icon.style.filter = `blur(${(10 * (1 - deblur)).toFixed(2)}px)`;
    icon.style.opacity = deblur.toFixed(3);
  }
  text.style.visibility = input.value ? 'hidden' : '';

  if (!reduce) aurora.render(t - 0.083); // light rises from below
  g.save();
  g.translate(dx, 0);
  const c = reduce ? null : introComet(t);
  if (c) comet.render(c);
  // after the intro: crisp rim lingers then fades, leaving the idle hairline
  let rim = reduce ? 0 : 1 - clamp((t - INTRO_END - RETRACT) / RIM_FADE);
  if (t < INTRO_END + RETRACT) rim = 0;
  let hair = reduce ? 1 : smoothstep(INTRO_END, INTRO_END + RETRACT + RIM_FADE, t);
  let label = t > INTRO_END ? 'Press Enter to see the working state.' : '';

  if (workAt !== null && t >= workAt) {
    const w = t - workAt, L = path.length;
    if (w < WORK) { // working: linear rim comet, 1.05 s per lap, clockwise, ~40% of the perimeter
      if (reduce) rim = 1; else comet.render({ head: L * (w / 1.05), length: 0.4 * L * smoothstep(0, 0.15, w) });
      hair = 0;
      label = `Working${statusDots(w)}`;
    } else { // done: retract, then the rim fades
      const d = w - WORK;
      if (!reduce && d < RETRACT) comet.render({ head: L * (w / 1.05), length: 0.4 * L * (1 - d / RETRACT) });
      rim = reduce ? (d < RIM_FADE ? 1 : 0) : (d < RETRACT ? 0 : 1 - clamp((d - RETRACT) / RIM_FADE));
      hair = smoothstep(RETRACT, RETRACT + RIM_FADE, d);
      label = d < 1.2 ? 'Done.' : 'Press Enter to see the working state.';
    }
  }
  drawRim(rim);
  g.restore();
  pill.style.setProperty('--hair', hair.toFixed(3));
  if (status.textContent !== label) status.textContent = label;
}

const start = performance.now();
const now = () => (fixedT !== null ? fixedT : (performance.now() - start) / 1000);
input.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || fixedT !== null) return;
  const t = now();
  if (workAt === null || t - workAt > WORK + RETRACT) workAt = t;
});
addEventListener('resize', () => { layout(); render(now()); });

layout();
await document.fonts.ready;
layout();
if (fixedT !== null) render(fixedT);
else (function loop() { render(now()); requestAnimationFrame(loop); })();
document.documentElement.dataset.ready = '1'; // first frame is drawn: screenshot after this and two rAFs
