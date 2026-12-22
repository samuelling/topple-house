// ===SFX START===
// Sound effects, all synthesised. Every domino colour is a note (a C pentatonic that sits on top of the
// soundtrack's chords), so the colours you lay are a tune you hear when the line falls.
const Sfx = (() => {
  let ctx = null, out = null, vol = .8, on = true, B = {}, roll = null, last = 0, count = 0;
  const NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5]; // C5 D5 E5 G5 A5 C6
  const SR = 44100;
  function buf(sec, f) { const n = Math.ceil(sec * SR), d = new Float32Array(n); let mx = 0; for (let i = 0; i < n; i++) { d[i] = f(i / SR, i); mx = Math.max(mx, Math.abs(d[i])); } const e = Math.min(300, n >> 2); for (let i = 0; i < n; i++) { d[i] /= mx || 1; if (n - i < e) d[i] *= (n - i) / e; } return d; }
  const real = d => { if (!d._b) { d._b = ctx.createBuffer(1, d.length, SR); d._b.getChannelData(0).set(d); } return d._b; };
  const W = 2 * Math.PI, sin = Math.sin, ex = Math.exp, noise = () => Math.random() * 2 - 1;
  function bell(f, sec, parts) { return buf(sec, t => parts.reduce((s, [r, a, d]) => s + a * sin(W * f * r * t) * ex(-t * d), 0)); }
  function* render() {
    // wooden tap: a struck bar (its overtones sit at 1, 2.76 and 5.4 times the note) with a bright knock at the front
    B.dom = []; for (const f of NOTES) { let lp = 0; B.dom.push(buf(.24, t => { lp += (noise() - lp) * .55; return sin(W * f * t) * ex(-t * 24) * .8 + sin(W * f * 2.76 * t) * ex(-t * 60) * .34 + sin(W * f * 5.4 * t) * ex(-t * 120) * .16 + lp * ex(-t * 420) * .85; })); yield; }
    yield; let l1 = 0; B.thud = buf(.2, t => { l1 += (noise() - l1) * .12; return sin(W * (120 - t * 200) * t) * ex(-t * 26) + l1 * ex(-t * 40) * 1.4; });
    yield; let l2 = 0; B.creak = buf(.5, t => { l2 += (noise() - l2) * .2; return sin(W * (90 + 260 * ex(-t * 9)) * t) * ex(-t * 10) + l2 * ex(-t * 22) * 1.6 + sin(W * 310 * t) * ex(-Math.max(0, t - .02) * 30) * .4; });
    yield; B.boing = buf(.6, t => sin(W * (150 * t + 9 * sin(t * 30) * ex(-t * 5) + 90 * t * t)) * ex(-t * 6) + .3 * sin(W * 420 * t) * ex(-t * 14));
    yield; let l3 = 0; B.ratchet = buf(.09, t => { l3 += (noise() - l3) * .5; return l3 * ex(-t * 120) + sin(W * 1400 * t) * ex(-t * 90) * .5; });
    yield; B.bell = bell(1318.5, 2.6, [[1, 1, 1.6], [2.01, .55, 2.6], [2.98, .4, 4], [5.2, .2, 9], [.5, .25, 1.4]]);
    yield; B.glass = bell(2093, 1.6, [[1, 1, 3], [2.7, .5, 6], [4.9, .25, 11]]);
    yield; B.trophy = bell(740, 1.7, [[1, .8, 3], [1.52, .7, 4], [2.6, .5, 6], [4.1, .3, 10]]);
    yield; B.ding = bell(784, 1.6, [[1, 1, 2.4], [2, .3, 4], [3, .2, 7]]); B.dong = bell(622.25, 2.2, [[1, 1, 1.9], [2, .3, 3.4], [3, .2, 6]]);
    yield; let l4 = 0, l5 = 0; B.splash = buf(.9, t => { const c = .5 * ex(-t * 5) + .04; l4 += (noise() - l4) * c; return l4 * ex(-t * 4.6) * 2 + sin(W * (260 + 900 * t) * t) * ex(-t * 16) * .5 + (t > .16 ? sin(W * (520 + 1700 * (t - .16)) * (t - .16)) * ex(-(t - .16) * 26) * .3 : 0); });
    yield; B.shake = buf(.9, t => { l5 += (noise() - l5) * .6; return (noise() - l5) * ex(-t * 5) * (.5 + .5 * sin(W * 21 * t)); });
    yield; let l6 = 0; const hits = [0, .05, .11, .16, .24, .33, .41, .5]; B.blocks = buf(.8, t => { let s = 0; hits.forEach((h, k) => { const q = t - h; if (q > 0) s += (sin(W * (420 + (k * 137 % 330)) * q) * ex(-q * 42) + sin(W * (1180 + (k * 211 % 500)) * q) * ex(-q * 80) * .5) * (1 - k * .09); }); l6 += (noise() - l6) * .3; return s + l6 * ex(-t * 12) * .4; });
    yield; B.click = buf(.07, t => sin(W * 1900 * t) * ex(-t * 130) + noise() * ex(-t * 700) * .8);
    yield; B.star = buf(.7, t => [0, .07, .14].reduce((s, h, k) => { const q = t - h; return q > 0 ? s + sin(W * [1046.5, 1318.5, 1568][k] * q) * ex(-q * 9) * .7 + sin(W * [2093, 2637, 3136][k] * q) * ex(-q * 18) * .2 : s; }, 0));
    yield; let b1 = 0, b2 = 0; B.roll = buf(1.4, (t, i) => { b1 += (noise() - b1) * .2; b2 += (b1 - b2) * .04; return (b1 - b2) * (1 + .4 * sin(W * 9 * t / 1.4 * 1.4)); });
  }
  // made while you're looking at the menu, so the first tap doesn't stall
  const job = render(); let ready = false;
  (function next() { const t = performance.now(); while (!ready && performance.now() - t < 6) ready = job.next().done; if (!ready) setTimeout(next, 30); })();
  function start() {
    if (ctx) { if (ctx.state !== 'running') ctx.resume(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ctx = new AC(); while (!ready) ready = job.next().done; const cp = ctx.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 5; out = ctx.createGain(); out.gain.value = on ? vol : 0; out.connect(cp); cp.connect(ctx.destination);
      const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = real(B.roll); s.loop = true; g.gain.value = 0; s.connect(g); g.connect(out); s.start(); roll = { s, g }; ctx.resume();
    } catch (e) { ctx = null; }
  }
  function play(b, v = 1, rate = 1, pan = 0, when = 0) {
    if (!ctx || !on || !b || ctx.state !== 'running') return;
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = real(b); s.playbackRate.value = rate; g.gain.value = v; s.connect(g);
    if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-.8, Math.min(.8, pan)); g.connect(p); p.connect(out); } else g.connect(out);
    s.start(ctx.currentTime + when);
  }
  return {
    start, NOTES,
    domino(c, pan, v = .3) { if (!ctx) return; const now = ctx.currentTime; if (now - last < .012) { if (++count > 2) return; } else { last = now; count = 0; } play(B.dom[c % 6], v * (.8 + Math.random() * .3), 1 + (Math.random() - .5) * .006, pan); },
    place(c) { play(B.dom[c % 6], .13, 1); },
    s(name, v = .5, rate = 1, pan = 0, when = 0) { play(B[name], v, rate, pan, when); },
    rolling(v) { if (roll) roll.g.gain.setTargetAtTime(on ? Math.min(.22, v * .0011) : 0, ctx.currentTime, .05); if (roll) roll.s.playbackRate.value = .7 + Math.min(1, v / 220); },
    volume(v) { vol = v; on = v > 0; if (out) out.gain.value = v; },
  };
})();
document.addEventListener('visibilitychange', () => { if (document.hidden) Sfx.rolling(0); });
// ===SFX END===
