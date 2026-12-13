/**
 * _example — the minimal scene every builder copies.
 * Window 46.333-48.333 s (the end-mark beat): the C mark cuts in at 266 px, its conic spins
 * ~225deg CCW into rest while it settles to 232 px; a caption develops with the letter
 * blur-reveal. Two primitives: drawCMark (canvas) and createBlurReveal (DOM).
 * Copy this file to scenes/js/<id>.js and scenes/_template.html to scenes/<id>.html.
 */
import { progress, drawCMark, createBlurReveal } from '/assets/energy/energy.js';

const T0 = 46.333; // video time of the cut (frame 2780)
let layer = null;  // stage canvas record from ctx.canvas()
let reveal = null; // blur-reveal controller

export default {
  id: '_example',
  title: 'Example: C end mark',
  t0: T0,
  t1: 48.333,
  mode: 'paper',
  poster: 47.5,

  mount(root, ctx) {
    layer = ctx.canvas(); // full-stage canvas, stage-px coordinates
    const cap = document.createElement('div');
    cap.className = 'ex-caption ge-type-title';
    root.appendChild(cap);
    reveal = createBlurReveal(cap, { text: 'Energy', mode: 'letter' });
  },

  update(t) {
    const local = t - T0;
    layer.clear();
    // size 266 -> 232 on `settle` over 1.08 s; conic +225deg -> 0 (CCW into rest) over 0.55 s
    const size = 266 + (232 - 266) * progress(local, 0, 1.08, 'settle');
    const angle = 225 * (1 - progress(local, 0, 0.55, 'settle'));
    drawCMark(layer.g, { cx: 960, cy: 540, size, angle });
    reveal.setTime(local - 0.9);
  },

  unmount() {
    layer = null;
    reveal = null;
  },
};
