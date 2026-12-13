/**
 * Light search + answer + sources (light mode) — starter for the Energy design skill (MIT).
 *
 * Timeline (seconds after load, deterministic in t):
 *   0.00-0.40  wordmark and search bar lift 27/53 px (2:1 parallax, `lift`)
 *   0.50       the user's query pops in instantly (user input never animates in)
 *   0.55-1.90  edge-light sweep: 1.13 laps in 720 ms (`cometSweep`), retract 160 ms, rim fades 450 ms
 *   1.00+      answer: sparkle chip, then words at 110 ms each (AI cadence)
 *   end+0.15   sources card: fade + de-blur 150 ms, row rises 430 ms, answer pushed up (`emphasizedDecel`)
 * URL: ?t=SECONDS freezes the clock (screenshots). prefers-reduced-motion shows the end state.
 */
import { progress, edgeLightAt, applyEdgeLight, createWordPop, sparkSVG, loadIcon } from '../assets/energy.js';

const q = new URLSearchParams(location.search);
const fixedT = q.has('t') ? parseFloat(q.get('t')) : null;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

const QUERY = 'Plan my northern lights trip to Fairbanks';
const ANSWER = 'Your trip is set for March 15 to 22. Northstar Air lands you in Fairbanks on the 15th, ' +
  'and your Trailhead lodge is booked for seven nights, with aurora wake-up calls on clear nights.';

const $ = (s) => document.querySelector(s);
const brand = $('.brand'), search = $('.search'), queryText = search.querySelector('.ge-prompt-pill__text');
const chip = $('.answer .ge-sparkle-chip'), bubble = $('.answer .ge-chat-bubble'), answer = $('.answer');
const sources = $('.ge-sources-card'), rows = [...sources.querySelectorAll('.ge-sources-card__row')];
const replay = $('.replay');

// Icons (loadIcon reads ../assets/icons/, next to energy.js): a slot with its own class keeps the class
// and receives the svg (.ge-sources-card__icon is the row's icon cell); a bare slot is replaced by it.
for (const host of document.querySelectorAll('[data-icon]')) {
  const svg = await loadIcon(host.dataset.icon);
  if (host.className) host.innerHTML = svg; else host.outerHTML = svg;
}
// The AI glyph is the 6-point spark (never a 4-point star, never multicolour); at <= 24 px use the
// 'bold' preset, the default's short diagonals vanish at small sizes and it reads as a 4-point cross.
for (const slot of document.querySelectorAll('.spark-slot')) slot.insertAdjacentHTML('afterbegin', sparkSVG({ size: 18, preset: 'bold' }));

search.style.setProperty('--ge-short', '60px'); // glow radii follow the control's short side
const words = createWordPop(bubble, { text: ANSWER, cadence: 0.11 });
const A0 = 1.0;                                // answer start
const S0 = A0 + 0.25 + words.duration + 0.15;  // sources start
const END = S0 + 0.6;

/** Pure render at time t. */
function render(t) {
  if (reduce) t = END + 1;
  const lift = progress(t, 0, 0.4, 'lift');      // 2:1 parallax: wordmark 27 px, bar 53 px
  brand.style.translate = `0 ${(27 * (1 - lift)).toFixed(2)}px`;
  search.style.translate = `0 ${(53 * (1 - lift)).toFixed(2)}px`;
  brand.style.opacity = search.style.opacity = Math.min(1, lift * 3).toFixed(3);

  const typed = t >= 0.5;
  queryText.textContent = typed ? QUERY : 'Ask anything';
  queryText.classList.toggle('is-typed', typed);
  applyEdgeLight(search, edgeLightAt(t - 0.55)); // working -> retract -> rim fade, then unlit

  const c = progress(t, A0, A0 + 0.2, 'emphasizedDecel'); // chip, then words
  chip.style.opacity = c.toFixed(3);
  chip.style.translate = `0 ${(8 * (1 - c)).toFixed(2)}px`;
  bubble.style.visibility = t >= A0 + 0.25 ? '' : 'hidden'; // never 'visible' (it overrides a hidden ancestor)
  words.setTime(t - (A0 + 0.25));

  const fade = progress(t, S0, S0 + 0.15, 'linear');
  const push = progress(t, S0, S0 + 0.5, 'emphasizedDecel');
  sources.style.opacity = fade.toFixed(3);
  sources.style.filter = `blur(${(8 * (1 - fade)).toFixed(2)}px)`;
  rows.forEach((r, i) => { r.style.translate = `0 ${(21.5 * (1 - progress(t, S0 + i * 0.033, S0 + 0.43 + i * 0.033, 'emphasizedDecel'))).toFixed(2)}px`; });
  answer.style.translate = `0 ${(65 * (1 - push)).toFixed(2)}px`; // the card pushes the answer up
  replay.hidden = reduce || t < END;
}

let start = performance.now();
const now = () => (fixedT !== null ? fixedT : (performance.now() - start) / 1000);
replay.addEventListener('click', () => { start = performance.now(); });
await document.fonts.ready;
if (fixedT !== null || reduce) render(now());
else (function loop() { render(now()); requestAnimationFrame(loop); })();
document.documentElement.dataset.ready = '1'; // first frame is drawn: screenshot after this and two rAFs
