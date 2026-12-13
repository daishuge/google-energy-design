/**
 * skill.js — /skill page: animated specimen + copy buttons (MIT).
 * The specimen is a pure function of time: C mark arrives (or re-settles), then the prompt pill
 * runs idle -> working (comet, 1.05 s per lap) -> done (retract 160 ms, rim fades 450 ms) -> idle.
 * ?t=SECONDS freezes it (screenshots). prefers-reduced-motion shows the resting frame.
 */
import { drawCMark, createComet, pillPath, progress, clamp, smoothstep, statusDots, loadIcon, COMET_NEUTRAL_TRAIL } from '/assets/energy/energy.js';

const fig = document.querySelector('.skill-specimen');
if (fig) {
  const canvas = fig.querySelector('canvas');
  const g = canvas.getContext('2d');
  const pill = fig.querySelector('.skill-specimen__pill');
  const state = fig.querySelector('.skill-specimen__state');
  const dot = fig.querySelector('.skill-specimen__dot');
  const label = fig.querySelector('.skill-specimen__label');
  const lead = fig.querySelector('[data-icon]');
  loadIcon(lead.dataset.icon).then((svg) => { lead.innerHTML = svg; });

  const q = new URLSearchParams(location.search);
  const fixedT = q.has('t') ? parseFloat(q.get('t')) : null;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PERIOD = 7.2, W0 = 1.5, WORK = 3 * 1.05, RET = 0.16, RIM = 0.45;

  let W = 0, H = 0, path = null, comet = null;
  const layout = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const r = fig.getBoundingClientRect();
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const p = pill.getBoundingClientRect();
    path = pillPath(p.left - r.left + p.width / 2, p.top - r.top + p.height / 2, p.width, p.height);
    comet = createComet(g, { path, trail: COMET_NEUTRAL_TRAIL, core: 3, flare: { width: 28, blur: 20, alpha: 0.8 } });
  };

  let lastLabel = '';
  const render = (T) => {
    if (!path) return;
    const first = T < PERIOD;
    const t = reduce ? PERIOD - 0.5 : ((T % PERIOD) + PERIOD) % PERIOD;
    g.clearRect(0, 0, W, H);
    // C mark: first cycle arrives (150 -> 233 on `arrive`, conic +75 -> 0); later cycles re-settle (+225 -> 0)
    const rest = Math.min(W, H) * 0.3;
    const a = progress(t, 0, 0.87, 'arrive');
    const size = first ? rest * (0.64 + 0.36 * a) : rest;
    const angle = first ? 75 * (1 - a) : 225 * (1 - progress(t, 0, 0.55, 'settle'));
    drawCMark(g, { cx: W / 2, cy: H * 0.31, size: reduce ? rest : size, angle: reduce ? 0 : angle, alpha: reduce ? 1 : Math.min(1, t / 0.12 + (first ? 0 : 1)) });

    const L = path.length, w = t - W0;
    let hair = 1, rim = 0, mode = 'idle';
    if (!reduce && w >= 0 && w < WORK) {
      comet.render({ head: L * (w / 1.05), length: 0.42 * L * smoothstep(0, 0.15, w) });
      hair = 0; mode = 'working';
    } else if (!reduce && w >= WORK && w < WORK + RET + RIM) {
      const d = w - WORK;
      if (d < RET) comet.render({ head: L * (w / 1.05), length: 0.42 * L * (1 - d / RET) });
      rim = d < RET ? 0 : 1 - clamp((d - RET) / RIM);
      hair = smoothstep(RET, RET + RIM, d); mode = 'done';
    }
    if (rim > 0) {
      g.save(); g.lineWidth = 2.5; g.strokeStyle = `rgba(159,203,255,${(0.85 * rim).toFixed(3)})`;
      g.shadowColor = 'rgba(124,196,255,.6)'; g.shadowBlur = 6; g.stroke(path.toPath2D()); g.restore();
    }
    pill.style.setProperty('--hair', hair.toFixed(3));
    const text = mode === 'working' ? `Working${statusDots(w)}` : mode === 'done' ? 'Done' : '';
    if (state.textContent !== text) state.textContent = text;
    const cap = { idle: 'idle: unlit', working: 'working: moving light, 1.05 s per lap', done: 'done: retract 160 ms, rim fades 450 ms' }[mode];
    if (cap !== lastLabel) { label.textContent = cap; dot.dataset.state = mode; lastLabel = cap; }
  };

  const start = performance.now();
  const now = () => (fixedT !== null ? fixedT : (performance.now() - start) / 1000);
  let raf = 0, visible = true;
  const loop = () => { render(now()); raf = visible ? requestAnimationFrame(loop) : 0; };
  new ResizeObserver(() => { layout(); render(now()); }).observe(fig);
  document.fonts.ready.then(() => {
    layout();
    if (fixedT !== null || reduce) { render(now()); return; }
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(loop); }).observe(fig);
  });
}

// Copy buttons for install snippets.
for (const btn of document.querySelectorAll('.skill-copy')) {
  btn.addEventListener('click', async () => {
    const code = btn.parentElement.querySelector('code').textContent;
    try { await navigator.clipboard.writeText(code); btn.textContent = 'Copied'; } catch { btn.textContent = 'Select and copy'; }
    setTimeout(() => { btn.textContent = 'Copy'; }, 1600);
  });
}
