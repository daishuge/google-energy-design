/**
 * Lavender voice (lavender mode) — starter for the Energy design skill (MIT).
 * Listening -> thinking -> answering -> answered with sources (film s08, 36.4-42.1, condensed).
 *
 * One looping cycle, deterministic in t:
 *   0.20  greeting develops word by word (50 ms stagger, 350 ms, blur 10 -> 0) with an ink shift
 *         #A6BBF3 -> #436AD1 -> black over 600 ms, starting 300 ms after the first word; block rises 14 px
 *   1.30  quote and "Listening" (dots pulse 0.3 -> 1 on a 600 ms loop, 150 ms stagger)
 *   3.00  the user's transcript pops in word by word (150 ms per word, no tween), right-anchored
 *   5.60  blur dissolve: voice screen blurs 0 -> 30 px on `emphasizedAccel` (380 ms) into #E9F3FD
 *   5.75  status shimmer pill blurs in (100 ms); two messages, 200 ms dot ticks, 400 ms sweep per message
 *   7.90  pill exits (blur 0.8 -> 6.2 px, opacity -> 40%, 130 ms), hard cut at 8.05 to the reply,
 *         which resolves from blur 22 -> 0 px in 120 ms
 *   8.05  answer bubble: words pop at 110 ms (AI cadence, no tween); the chip's spark drifts blue -> #92A2FA
 *   +0.4  after the last word: sources card fades in from blur 8 px (150 ms), its row rises 22 px (430 ms,
 *         `emphasizedDecel`), and the answer above slides up the 65 px it was drawn low (500 ms, same curve)
 * Aura hue drifts sky -> periwinkle -> lavender across the cycle; it pools at the bottom and up the sides.
 * URL: ?t=SECONDS freezes the clock. prefers-reduced-motion: the answered end state, no travel.
 */
import {
  progress, keyframes, clamp, smoothstep, createBlurReveal, createWordPop, listeningDots, statusDots,
  sparkSVG, loadIcon,
} from '../assets/energy.js';

const q = new URLSearchParams(location.search);
const fixedT = q.has('t') ? parseFloat(q.get('t')) : null;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
// The film dissolves the call controls with the phone during the thinking screen. In a real call the
// controls must stay usable: set LIVE_CALL = true to keep the dock on screen through every state.
const LIVE_CALL = false;

const $ = (s) => document.querySelector(s);
const greetLayer = $('.greet-layer'), greet = $('.greet'), heading = $('.ge-greeting'), quote = $('.quote');
const listening = $('.ge-listening'), dots = [...listening.querySelectorAll('i')];
const bubble = $('.ge-chat-bubble--transcript'), field = $('.status-field'), dock = $('.dock');
const status = $('.status'), statusText = status.querySelector('.ge-status-pill__text');
const replyLayer = $('.reply-layer'), chip = $('.reply .ge-sparkle-chip'), answer = $('.ge-chat-bubble--answer');
const sources = $('.ge-sources-card'), srcRows = [...sources.querySelectorAll('.ge-sources-card__row')];
const blobs = [...document.querySelectorAll('.ge-aura__blob')];

for (const host of document.querySelectorAll('[data-icon]')) host.innerHTML = await loadIcon(host.dataset.icon);
status.querySelector('.spark-slot').outerHTML = sparkSVG({ size: 24 });
chip.innerHTML = sparkSVG({ size: 18, preset: 'bold' });          // small spark: 'bold' keeps six readable tips
const chipSpark = chip.querySelector('svg');

const G0 = 0.2;
const reveal = createBlurReveal(heading, {
  text: 'Hi Jordan,\nstart talking to Mail', mode: 'word',
  ink: [[0, '#A6BBF3'], [0.3, '#A6BBF3'], [0.6, '#436AD1'], [0.9, '#0B0B0B']],
});
const T0 = 3.0;
const words = createWordPop(bubble, { text: 'What date is my flight to Fairbanks?', cadence: 0.15 });
const D0 = 5.6, S0 = 5.75, M2 = 6.75, S1 = 7.9, A0 = 8.05;
const reply = createWordPop(answer, { text: 'Your flight leaves Friday, March 15 at 9:40 AM.', cadence: 0.11 });
const R0 = A0 + reply.duration + 0.4;                           // sources card arrives
const END = R0 + 0.6, PERIOD = END + 2.2;
const AURA = ['#A7C9FF', '#A5BFFF', '#B8BEFE']; // sky -> periwinkle -> lavender, measured s08 37.2 / 38.3 / 41.8 (BT.709)

const show = (node, on) => { node.style.visibility = on ? '' : 'hidden'; };   // never 'visible'
let lastLabel = '';
/** Pure render at time T. */
function render(T) {
  const t = reduce ? END : ((T % PERIOD) + PERIOD) % PERIOD;

  // aura: slow hue drift, blobs anchored at the bottom
  const aura = keyframes(clamp(t / PERIOD) * 2, AURA.map((c, k) => [k, c]));
  document.body.style.setProperty('--ge-aura', aura);
  blobs.forEach((b, i) => b.style.setProperty('--c', keyframes(clamp((t + i * 0.8) / PERIOD) * 2, AURA.map((c, k) => [k, c]))));

  // greeting
  const g = t - G0;
  reveal.setTime(g);
  greet.style.translate = `0 ${(14 * (1 - progress(g, 0, 0.6, 'emphasizedDecel'))).toFixed(2)}px`;
  const extra = progress(t, 1.3, 1.65, 'blurReveal');
  for (const node of [quote, listening]) {
    node.style.opacity = extra.toFixed(3);
    node.style.filter = extra < 1 ? `blur(${(10 * (1 - extra)).toFixed(2)}px)` : '';
  }
  listeningDots(t).forEach((o, i) => { dots[i].style.opacity = o.toFixed(3); });

  // transcript: user words pop, the bubble grows leftward from its right anchor
  show(bubble, t >= T0);
  words.setTime(t - T0);

  // blur dissolve into the status field (the controls go with the screen)
  const out = progress(t, D0, D0 + 0.38, 'emphasizedAccel');
  const inGreet = t < A0;
  for (const node of LIVE_CALL ? [greetLayer] : [greetLayer, dock]) {
    node.style.filter = inGreet && out > 0 ? `blur(${(30 * out).toFixed(2)}px)` : '';
    node.style.opacity = inGreet ? (1 - out).toFixed(3) : '1';
  }
  show(greetLayer, inGreet && out < 1);
  field.style.opacity = (inGreet ? out : 0).toFixed(3);

  // status shimmer pill
  const inP = progress(t, S0, S0 + 0.1, 'linear');
  const outP = progress(t, S1, S1 + 0.13, 'linear');
  status.style.opacity = (t >= A0 ? 0 : inP * (1 - 0.6 * outP)).toFixed(3);
  status.style.filter = `blur(${(t < S1 ? 15 * (1 - inP) : 0.8 + 5.4 * outP).toFixed(2)}px)`;
  const second = t >= M2;
  const label = (second ? 'Scanning your inbox' : 'Reviewing your request') + statusDots(t - (second ? M2 : S0));
  if (label !== lastLabel) { statusText.textContent = label; lastLabel = label; } // hard swaps, no tween
  const sweep = progress(t - (second ? M2 : S0), 0, 0.4, 'linear');            // each message restarts the sweep
  status.style.setProperty('--ge-sweep', `${(sweep * 100).toFixed(1)}%`);

  // reply: hard cut in at A0, resolving from blur 22 px in 120 ms
  show(replyLayer, t >= A0);
  const rb = 1 - progress(t, A0, A0 + 0.12, 'emphasizedDecel');
  const loopOut = smoothstep(PERIOD - 0.6, PERIOD, t);
  replyLayer.style.filter = t >= A0 && rb > 0.01 ? `blur(${(22 * rb).toFixed(2)}px)` : '';
  replyLayer.style.opacity = (1 - loopOut).toFixed(3);
  if (t >= A0 && !LIVE_CALL) { dock.style.filter = replyLayer.style.filter; dock.style.opacity = (1 - loopOut).toFixed(3); }
  reply.setTime(t - A0);
  chipSpark.style.color = keyframes(t, [[A0, '#558EF7'], [A0 + 1.8, '#92A2FA']]);

  // sources card rises and pushes the answer up 65 px (the card's space was reserved in the layout)
  const ce = progress(t, R0, R0 + 0.15, 'linear');
  show(sources, ce > 0);
  sources.style.opacity = ce.toFixed(3);
  sources.style.filter = ce < 1 ? `blur(${(8 * (1 - ce)).toFixed(2)}px)` : '';
  const re = progress(t, R0 + 0.15, R0 + 0.58, 'emphasizedDecel');
  srcRows.forEach((r) => { r.style.translate = `0 ${(22 * (1 - re)).toFixed(2)}px`; r.style.opacity = re.toFixed(3); });
  const push = progress(t, R0 - 0.03, R0 + 0.47, 'emphasizedDecel');
  for (const node of [chip, answer]) node.style.translate = `0 ${(65 * (1 - push)).toFixed(2)}px`;
}

const start = performance.now();
const now = () => (fixedT !== null ? fixedT : (performance.now() - start) / 1000);
await document.fonts.ready;
if (fixedT !== null || reduce) render(now());
else (function loop() { render(now()); requestAnimationFrame(loop); })();
document.documentElement.dataset.ready = '1'; // first frame is drawn: screenshot after this and two rAFs
