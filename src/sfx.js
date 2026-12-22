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
    // next door
    yield; let n1 = 0, n2 = 0; B.boom = buf(1.5, t => { n1 += (noise() - n1) * (.02 + .5 * ex(-t * 9)); n2 += (n1 - n2) * .5; return sin(W * (34 * t + 26 * (1 - ex(-t * 9)) / 9 * 2)) * ex(-t * 3.4) * 1.1 + n2 * ex(-t * 3.2) * 3 + noise() * ex(-t * 60) * .9; });
    yield; let n3 = 0; B.fuse = buf(.85, t => { n3 = noise() - n3 * .7; return n3 * (.5 + .5 * Math.random()) * (Math.random() < .08 ? 2 : .7) * (.6 + t); });
    yield; let n4 = 0; B.motor = buf(1.7, t => { const f = 62 + 40 * Math.min(1, t * 3); n4 += (noise() - n4) * .3; return (((t * f) % 1) * 2 - 1) * .5 * ex(-t * 1.5) + sin(W * f * 2 * t) * .3 * ex(-t * 1.6) + n4 * .25 * ex(-t * 2) * (sin(W * 24 * t) > 0 ? 1 : .3); });
    yield; B.gong = bell(98, 3.6, [[1, 1, .9], [1.48, .8, 1.2], [2.07, .7, 1.5], [2.74, .6, 1.9], [3.76, .45, 2.4], [5.1, .35, 3.4], [6.9, .25, 4.6]]);
    yield; let n5 = 0; B.crash = buf(2, t => { const w = noise(); n5 += (w - n5) * .45; return (w - n5) * ex(-t * 2.6) + (sin(W * 3110 * t) + sin(W * 4270 * t) + sin(W * 5393 * t)) * .12 * ex(-t * 3); });
    yield; let n6 = 0; B.drum = buf(.8, t => { n6 += (noise() - n6) * .3; return sin(W * (74 * t + 5 * (1 - ex(-t * 24)))) * ex(-t * 6.5) + n6 * ex(-t * 60) * .9; });
    yield; B.scratch = buf(.75, t => { const p = .5 - .5 * Math.cos(W * 2.6 * Math.min(t, .5)), v = Math.abs(sin(W * 2.6 * Math.min(t, .5))); return (sin(W * 900 * p * .4) * .6 + noise() * .5) * v * (t < .5 ? 1 : 0) + (t > .5 ? sin(W * 82 * (t - .5)) * ex(-(t - .5) * 14) * 1.2 : 0); });
    yield; let n7 = 0; B.squish = buf(.5, t => { n7 += (noise() - n7) * (.05 + .2 * Math.abs(sin(W * 9 * t))); return n7 * ex(-t * 7) * 3 + sin(W * (190 - 240 * t) * t) * ex(-t * 13) * .7; });
    yield; let n8 = 0; B.pop = buf(.7, t => { n8 += (noise() - n8) * .7; let c = 0; for (let k = 0; k < 7; k++) { const q = t - .06 - k * .06; if (q > 0) c += sin(W * (900 + k * 173 % 700) * q) * ex(-q * 60) * .22; } return n8 * ex(-t * 38) * 1.3 + sin(W * (300 - 700 * t) * t) * ex(-t * 30) + c; });
    yield; let n9 = 0; B.clunk = buf(.4, t => { n9 += (noise() - n9) * .4; return sin(W * 165 * t) * ex(-t * 20) + sin(W * 412 * t) * ex(-t * 26) * .6 + n9 * ex(-t * 70) * 1.2 + (t > .07 ? sin(W * 250 * (t - .07)) * ex(-(t - .07) * 30) * .7 : 0); });
    yield; let m1 = 0; B.steam = buf(1.2, t => { const w = noise(); m1 += (w - m1) * .25; return (w - m1) * Math.min(1, t * 20) * ex(-t * 3); });
    yield; let m2 = 0; B.zap = buf(.5, t => { m2 += (noise() - m2) * .6; const g = Math.random() < .5 + .4 * sin(W * 30 * t) ? 1 : .15; return ((((t * 118) % 1) * 2 - 1) * .7 + m2) * g * ex(-t * 6); });
    yield; let m3 = 0, m4 = 0; B.liftoff = buf(4, t => { m3 += (noise() - m3) * .11; m4 += (m3 - m4) * .35; return m4 * Math.min(1, t * 2.4) * ex(-Math.max(0, t - 1.5) * 1.1) * (1 + .3 * sin(W * 17 * t)) * 3 + m3 * .5 * Math.min(1, t * 2) * ex(-Math.max(0, t - 1) * 1.5); });
    yield; B.horn = buf(.75, t => { const on = t < .16 || (t > .26 && t < .7) ? 1 : 0; return on * [370, 466].reduce((a, f) => a + sin(W * f * t) + .5 * sin(W * f * 2 * t) + .3 * sin(W * f * 3 * t), 0); });
    yield; B.groan = buf(1.1, t => { const f = 105 + 55 * sin(Math.PI * Math.min(1, t / .8)), p = f * t; return (((p % 1) * 2 - 1) * .5 + sin(W * p) + .5 * sin(W * p * 3)) * Math.min(1, t * 14) * ex(-Math.max(0, t - .6) * 6) * (1 + .3 * sin(W * 6 * t)); });
    yield; B.cans = buf(1.1, t => { let s = 0; [0, .08, .15, .27, .36, .5].forEach((h, k) => { const q = t - h; if (q > 0) s += (sin(W * (640 + k * 219 % 500) * q) * ex(-q * 17) + sin(W * (1720 + k * 377 % 900) * q) * ex(-q * 26) * .6 + sin(W * 160 * q) * ex(-q * 40)) * (1 - k * .13); }); return s; });
    yield; B.pot = buf(.4, t => sin(W * 980 * t) * ex(-t * 24) + sin(W * 2370 * t) * ex(-t * 40) * .5 + sin(W * 210 * t) * ex(-t * 50) * .8 + (t > .13 ? sin(W * 1130 * (t - .13)) * ex(-(t - .13) * 34) * .5 : 0));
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
