/**
 * Teal agent status (teal mode) — starter for the Energy design skill (MIT).
 * Working -> done in place: a task checklist ticks over, then the progress becomes the result.
 *
 * One looping 10 s cycle, deterministic in t:
 *   0.00-0.45  task card pushes in 0.80 -> 1 (cubic-bezier(.25,.6,.4,1)); rows reveal 33 ms apart (250 ms, rise 9 px)
 *   0.50-6.52  counter 14 -> 100 % with hard swaps every 70 ms; split progress follows linearly.
 *              Step i is done when the counter reaches its milestone (from + (to - from) * (i + 1) / N);
 *              its check pops 0.64 -> 1 in 170 ms (`pop`). The morph loader changes shape only at milestones
 *              (100 ms per morph, +40 deg kick, idle spin 22 deg/s).
 *   6.52       done (DONE): the running light retracts (bottom light 160 ms, stop-disc glow 450 ms), a mint check
 *              pops in 170 ms, the loader morphs to a circle and its spin settles (600 ms, `settle`)
 *   6.77-7.15  progress becomes result in place (card keeps its size): the checklist blur-dissolves out
 *              (0 -> 30 px, 380 ms `emphasizedAccel`); the result blurs in (16 -> 0 px, scale 1.04 -> 1, 120 ms,
 *              starting 60 ms in); the new head title develops word by word (50 ms stagger, 350 ms each)
 *   9.40-10.0  fade out, loop
 * URL: ?t=SECONDS freezes the clock. prefers-reduced-motion: the finished state (t = 9), no travel, no drift.
 */
import {
  progress, clamp, counterValue, morphShapePath, morphLoaderAt, smoothstep, cubicBezier, mixOklab,
  createHalftoneDots, createBlurReveal, sparkSVG, loadIcon,
} from '../assets/energy.js';

const q = new URLSearchParams(location.search);
const fixedT = q.has('t') ? parseFloat(q.get('t')) : null;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

const $ = (s) => document.querySelector(s);
const card = $('.task'), split = $('.ge-split-progress'), counter = $('.ge-progress-counter');
const titleRun = $('#title-run'), titleDone = $('#title-done'), cardTitle = $('#card-title');
const loaderPath = $('.ge-morph-loader path'), stack = $('.stack'), steps = $('.steps');
const progressPart = $('.progress-part'), result = $('.result'), resultRows = [...result.children];
const actStop = $('.act-stop'), actSteps = $('.act-steps'), cta = $('.cta');
const run = $('.run'), runLight = $('.run__light'), runText = run.querySelector('.ge-prompt-pill__text');
const stop = $('.ge-stop-disc'), check = $('.done-check');
const canvas = $('canvas.field'), g = canvas.getContext('2d');

for (const host of document.querySelectorAll('[data-icon]')) host.innerHTML = await loadIcon(host.dataset.icon);
// Monochrome spark badge; below ~24 px use the 'bold' preset so it reads as six tips, not a 4-point cross.
$('.spark-slot').innerHTML = sparkSVG({ size: 22, preset: 'bold', title: 'Agent' });
const checkSVG = await loadIcon('check');

const LABELS = ['Checking flights from Seattle', 'Comparing aurora lodges', 'Matching tours to your dates',
  'Checking weather and moon phase', 'Building the day-by-day plan'];
const rows = LABELS.map((label) => {
  const li = document.createElement('li');
  li.className = 'step';
  li.innerHTML = `<span class="step__mark">${checkSVG}</span><span>${label}</span>`;
  steps.append(li);
  return li;
});

const PERIOD = 10, C0 = 0.5, TICK = 0.07, FROM = 14, TO = 100;
const DONE = C0 + (TO - FROM) * TICK;                          // 6.52 s
const at = (pct) => C0 + (pct - FROM) * TICK;                   // time the counter reaches pct
const MILESTONES = rows.map((_, i) => Math.round(FROM + ((TO - FROM) * (i + 1)) / rows.length));
const STEP_DONE = MILESTONES.map(at);                           // the last one equals DONE
const KEYS = [[0, 'cookie'], [STEP_DONE[0], 'roundedSquare'], [STEP_DONE[1], 'pebble'], [STEP_DONE[3], 'clover'], [DONE, 'circle']];
const SWAP = DONE + 0.25;                                       // progress -> result
const pushIn = cubicBezier(0.25, 0.6, 0.4, 1);                 // F4 measured push-in (component curve)

const doneTitle = createBlurReveal(titleDone, { text: 'Your trip is set for March 15 to 22.', mode: 'word' });

let W = 0, H = 0, field;
function layout() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  // Rebuild on resize: the hole follows the hero (loader + card), never the whole viewport.
  const r = stack.getBoundingClientRect();
  field = createHalftoneDots(g, { width: W, height: H, hole: { x: r.left + r.width / 2, y: r.top + r.height / 2, r: Math.max(r.width, r.height) * 0.62 } });
}

const show = (node, on) => { node.style.visibility = on ? '' : 'hidden'; };   // never 'visible'
let lastState = '';
/** Pure render at time T (seconds). */
function render(T) {
  const t = reduce ? 9 : ((T % PERIOD) + PERIOD) % PERIOD;
  const fade = 1 - smoothstep(9.4, 10, t);
  g.clearRect(0, 0, W, H);
  field.render(reduce ? 0 : T, { gain: smoothstep(0, 0.5, t) * fade });
  stack.style.opacity = (Math.min(1, t / 0.25) * fade).toFixed(3);

  // working
  card.style.scale = (0.8 + 0.2 * pushIn(clamp(t / 0.45))).toFixed(4);
  const pct = counterValue(t - C0, { from: FROM, to: TO, tick: TICK });
  counter.textContent = `${pct}% complete`;
  split.style.setProperty('--ge-progress', (pct / 100).toFixed(3));
  rows.forEach((li, i) => {
    const r = progress(t, 0.15 + i * 0.033, 0.4 + i * 0.033, 'rowReveal');
    li.style.opacity = (0.1 + 0.9 * r).toFixed(3);
    li.style.translate = `0 ${(9 * (1 - r)).toFixed(2)}px`;
    const done = t >= STEP_DONE[i], active = !done && (i === 0 || t >= STEP_DONE[i - 1]);
    li.classList.toggle('is-done', done);
    li.classList.toggle('is-active', active);
    li.firstChild.style.scale = done ? (0.64 + 0.36 * progress(t, STEP_DONE[i], STEP_DONE[i] + 0.17, 'pop')).toFixed(3) : '';
  });

  const m = morphLoaderAt(t, KEYS);
  // Settling the spin to a multiple of 90 deg is seamless only because the end shape (circle) is round.
  const settle = progress(t, DONE, DONE + 0.6, 'settle');
  loaderPath.setAttribute('d', morphShapePath(m.from, m.to, m.p, { radius: 50, rotation: m.rotation - settle * (m.rotation % 90) }));

  // done: light retracts, rim-free idle afterwards
  const done = t >= DONE;
  const retract = progress(t, DONE, DONE + 0.16, 'linear');
  runLight.style.opacity = (1 - retract).toFixed(3);
  run.style.setProperty('--ge-fill', mixOklab('#0A3232', '#012521', retract)); // running fill -> idle fill
  stop.style.opacity = (1 - progress(t, DONE, DONE + 0.45, 'linear')).toFixed(3);
  const c = progress(t, DONE, DONE + 0.17, 'pop');
  check.style.opacity = done ? '1' : '0';
  check.style.scale = (0.64 + 0.36 * c).toFixed(3);

  // progress becomes result (K5 blur dissolve inside the card)
  const out = progress(t, SWAP, SWAP + 0.38, 'emphasizedAccel');
  progressPart.style.opacity = (1 - out).toFixed(3);
  progressPart.style.filter = out > 0 ? `blur(${(30 * out).toFixed(2)}px)` : '';
  show(progressPart, out < 1);
  const inn = progress(t, SWAP + 0.06, SWAP + 0.18, 'emphasizedDecel');
  result.style.opacity = inn.toFixed(3);
  result.style.filter = inn < 1 ? `blur(${(16 * (1 - inn)).toFixed(2)}px)` : '';
  result.style.scale = (1.04 - 0.04 * inn).toFixed(4);
  show(result, inn > 0);
  resultRows.forEach((row, i) => {
    const r = progress(t, SWAP + 0.06 + i * 0.033, SWAP + 0.31 + i * 0.033, 'rowReveal');
    row.style.translate = `0 ${(9 * (1 - r)).toFixed(2)}px`;
  });
  show(titleRun, t < SWAP);
  show(titleDone, t >= SWAP);
  doneTitle.setTime(t - SWAP);

  const state = t >= SWAP ? 'result' : done ? 'done' : 'running';
  if (state !== lastState) { // swap text and controls on the frame the state changes (no tween)
    run.classList.toggle('is-running', !done);
    runText.textContent = done ? 'Itinerary ready' : 'Estimating task...';
    cardTitle.textContent = state === 'result' ? 'Your trip is ready' : 'Fairbanks, March 15 to 22';
    // .ge-pill-button sets display, so the [hidden] attribute would not hide it
    actStop.style.display = state === 'result' ? 'none' : '';
    actSteps.style.display = cta.style.display = state === 'result' ? '' : 'none';
    lastState = state;
  }
  const a = progress(t, SWAP + 0.1, SWAP + 0.27, 'pop');            // actions pop in with the result
  for (const b of [actSteps, cta]) { b.style.opacity = a.toFixed(3); b.style.scale = (0.64 + 0.36 * a).toFixed(3); }
}

const start = performance.now();
const now = () => (fixedT !== null ? fixedT : (performance.now() - start) / 1000);
await document.fonts.ready;
layout();
addEventListener('resize', () => { layout(); render(now()); });
if (fixedT !== null || reduce) render(now());
else (function loop() { render(now()); requestAnimationFrame(loop); })();
document.documentElement.dataset.ready = '1'; // first frame is drawn: screenshot after this and two rAFs
