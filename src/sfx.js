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
    // out of the house
    yield; let r1 = 0, r2 = 0; B.slam = buf(1.3, t => { r1 += (noise() - r1) * (.03 + .3 * ex(-t * 16)); r2 += (r1 - r2) * .4; return sin(W * (52 * t + 3.2 * (1 - ex(-t * 20)))) * ex(-t * 4.6) * 1.2 + r2 * ex(-t * 5) * 2.6 + noise() * ex(-t * 130) * .7; });
    yield; let r3 = 0, r4 = 0; const bits = Array.from({ length: 26 }, (_, k) => [.02 + k * .034 + (k * 37 % 11) * .004, 150 + (k * 173 % 420), 1 - k * .03]); B.rubble = buf(1.6, t => { r3 += (noise() - r3) * (.05 + .25 * ex(-t * 5)); r4 += (r3 - r4) * .5; let c = 0; for (const [h, f, a] of bits) { const q = t - h; if (q > 0 && q < .16) c += sin(W * f * q) * ex(-q * 38) * a; } return r4 * (ex(-t * 2.6) * 2.4) + c * .55 + sin(W * 44 * t) * ex(-t * 5) * .8; });
    yield; let r5 = 0; const sh = Array.from({ length: 16 }, (_, k) => [k * .021 + (k * 29 % 7) * .006, 2100 + (k * 977 % 3900), 1 - k * .05]); B.shatter = buf(.85, t => { r5 = noise() - r5 * .5; let c = 0; for (const [h, f, a] of sh) { const q = t - h; if (q > 0 && q < .3) c += sin(W * f * q) * ex(-q * 22) * a; } return c * .5 + r5 * ex(-t * 26) * .8; });
    yield; let r6 = 0; B.crunch = buf(.7, t => { r6 += (noise() - r6) * (.2 + .25 * Math.abs(sin(W * 13 * t))); const g = Math.random() < .5 + .5 * ex(-t * 5) ? 1 : .3; return r6 * ex(-t * 6.5) * 2 * g + sin(W * (210 - 130 * t) * t) * ex(-t * 11) + sin(W * 1370 * t) * ex(-t * 30) * .4 + sin(W * 893 * t) * ex(-t * 18) * .3; });
    yield; B.alarm = buf(1.5, t => { const k = Math.floor(t / .25) % 2; return (sin(W * (k ? 880 : 660) * t) + .4 * sin(W * (k ? 880 : 660) * 3 * t)) * Math.min(1, t * 30) * ex(-Math.max(0, t - 1) * 5); });
    yield; let r7 = 0, r8 = 0; B.cheer = buf(2.4, t => { const w = noise(); r7 += (w - r7) * .24; r8 += (r7 - r8) * .1; let c = 0; for (let k = 0; k < 9; k++) c += sin(W * (420 + k * 71 + 60 * sin(W * (1.3 + k * .21) * t + k)) * t + k * 2) * (.5 + .5 * sin(W * (2.1 + k * .37) * t + k)); return ((r7 - r8) * 1.5 + c * .05) * Math.min(1, t * 5) * ex(-Math.max(0, t - .7) * 1.9); });
    yield; let r9 = 0; B.strain = buf(1.2, t => { r9 += (noise() - r9) * .12; const f = 58 + 40 * t + 7 * sin(W * 5 * t), p = f * t, k = ((p * 1.0) % 1); return ((k < .12 ? 1 : -.1) * .8 + sin(W * p * 2) * .35 + r9 * 1.2) * Math.min(1, t * 9) * ex(-Math.max(0, t - .5) * 3); });
    yield; B.baa = buf(.62, t => { const f = 300 - 50 * t, am = .55 + .45 * sin(W * 15 * t), p = f * t; return (((p % 1) * 2 - 1) * .5 + sin(W * p * 3) * .5 + sin(W * p * 5) * .3) * am * Math.min(1, t * 24) * ex(-Math.max(0, t - .38) * 12); });
    yield; let q1 = 0, q2 = 0; B.flush = buf(2.2, t => { q1 += (noise() - q1) * (.12 + .1 * sin(W * 1.1 * t)); q2 += (q1 - q2) * .3; return (q2 * 1.8 + (q1 - q2) * .7) * Math.min(1, t * 8) * ex(-Math.max(0, t - 1) * 2.2) * (1 + .35 * sin(W * (5 + 6 * t) * t)) + sin(W * (160 + 60 * sin(W * 7 * t)) * t) * .12 * ex(-t * 2); });
    // the heavy end: something enormous arriving, and then the sound of it coming back off the hills
    yield; let g1 = 0, g2 = 0, g3 = 0; B.quake = buf(3.4, t => { g1 += (noise() - g1) * (.012 + .16 * ex(-t * 7)); g2 += (g1 - g2) * .3; g3 += (noise() - g3) * .5; const e = q => q > 0 ? sin(W * (29 * q + 2.6 * (1 - ex(-q * 9)))) * ex(-q * 2.6) : 0; return e(t) * 1.5 + e(t - .34) * .5 + e(t - .78) * .26 + g2 * (ex(-t * 1.5) * 3.2) * (1 + .4 * sin(W * 7 * t)) + g3 * ex(-t * 46) * .8; });
    yield; let g4 = 0; B.stone = [0, 1, 2].map(k => { const f = [196, 233, 174][k]; return buf(.3, t => { g4 += (noise() - g4) * .35; return sin(W * f * t) * ex(-t * 26) + sin(W * f * 2.32 * t) * ex(-t * 44) * .5 + sin(W * f * 4.1 * t) * ex(-t * 90) * .3 + g4 * ex(-t * 90) * 1.5 + sin(W * 62 * t) * ex(-t * 18) * .9; }); });
    yield; let g5 = 0, g6 = 0; B.whoosh = buf(1.8, t => { const u = t / 1.8, e = Math.pow(u, 1.8) * (u > .94 ? (1 - u) / .06 : 1); g5 += (noise() - g5) * (.02 + .1 * u); g6 += (g5 - g6) * .12; return (g5 - g6) * e * 3; });
    yield; { const V = Array.from({ length: 9 }, (_, k) => ({ at: k * .085 + (k * 37 % 5) * .03, f: 330 + (k * 173 % 420), d: .42 + (k % 3) * .16, v: 5 + k % 4, a: 1 - k * .06 })); let h1 = 0, h2 = 0; B.panic = buf(1.7, t => { let c = 0; for (const o of V) { const q = t - o.at; if (q < 0 || q > o.d) continue; const u = q / o.d, p = o.f * (q * (1.22 - .34 * u)) + .012 * o.f * sin(W * o.v * q), w = (p % 1) * 2 - 1; c += (w * .5 + sin(W * p * 2) * .5 + sin(W * p * 3) * .4) * Math.sin(Math.PI * Math.min(1, u * 3) / 2) * Math.pow(1 - u, .6) * o.a; } h1 += (c - h1) * .22; h2 += (h1 - h2) * .03; return h1 - h2; }); }
    yield; let g7 = 0; B.bark = buf(.62, t => [0, .24].reduce((s, h) => { const q = t - h; if (q < 0 || q > .2) return s; g7 += (noise() - g7) * .5; const f = 520 - 900 * q, p = f * q; return s + (((p % 1) * 2 - 1) * .8 + sin(W * p * 2) * .5 + g7 * .5) * Math.min(1, q * 90) * ex(-q * 17); }, 0));
    // the other domino sets
    yield; { let c1 = 0, gate = 0; B.toast = buf(.2, t => { if (Math.random() < .09) gate = Math.random(); c1 += (noise() - c1) * .5; return c1 * gate * ex(-t * 26) * 2.2 + sin(W * 240 * t) * ex(-t * 46) * .5 + c1 * ex(-t * 190); }); }
    yield; { let c2 = 0, c3 = 0; B.book = buf(.34, t => { c2 += (noise() - c2) * .16; c3 += (noise() - c3) * .5; return sin(W * (118 - 90 * t) * t) * ex(-t * 24) + c2 * ex(-t * 30) * 1.8 + (t > .05 ? c3 * ex(-(t - .05) * 34) * .35 : 0); }); }
    yield; { const H2 = [[1, 1, 2.6], [2.001, .62, 3.4], [3.004, .34, 4.6], [4.01, .2, 6.2], [5.02, .12, 8], [6.04, .07, 10], [8.1, .03, 14]]; let c4 = 0; B.key = buf(1.7, t => { c4 += (noise() - c4) * .3; const f = 261.63; return H2.reduce((s, [r, a, d]) => s + a * (sin(W * f * r * t) + .5 * sin(W * f * r * 1.0012 * t)) * (ex(-t * d * 2.6) * .7 + ex(-t * d * .8) * .3), 0) * Math.min(1, t * 900) + c4 * ex(-t * 130) * .7; }); }
    yield; B.clink = bell(1567.98, .8, [[1, 1, 8], [2.32, .55, 13], [4.18, .34, 20], [6.6, .18, 34]]); B.coin = bell(1046.5, 1, [[1, .7, 7], [1.506, .6, 8], [2.71, .6, 10], [4.16, .4, 14], [6.27, .2, 22]]);
    yield; B.blip = buf(.4, t => { const f = 261.63, p = f * t, q = Math.min(1, t * 400); let s = 0; for (let k = 1; k < 12; k += 2) s += sin(W * p * k) / k * ex(-t * k * 3.2); return s * ex(-t * 8) * q + sin(W * p * .5) * .4 * ex(-t * 9) * q; });
    yield; { let c5 = 0; B.knock = buf(.24, t => { c5 += (noise() - c5) * .4; return sin(W * 196 * t) * ex(-t * 34) + sin(W * 452 * t) * ex(-t * 52) * .6 + sin(W * 980 * t) * ex(-t * 120) * .3 + c5 * ex(-t * 150) * .9; }); }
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
  // A piano set plays this when things fall slowly enough to follow (Grieg, "In the Hall of the Mountain King", 1875),
  // and runs up and down the white keys when they don't.
  const TUNE = [-3, -1, 0, 2, 4, 0, 4, 3, -1, 3, 2, -2, 2, -3, -1, 0, 2, 4, 0, 4, 9, 7, 4, 0, 4, 7], RUN = Array.from({ length: 42 }, (_, k) => { const i = k < 21 ? k : 42 - k; return [0, 2, 4, 5, 7, 9, 11][i % 7] + 12 * Math.floor(i / 7); });
  return {
    start, NOTES,
    // one piece of another set going over: c is its colour, n how many went before it, k its size
    piece(set, c, n, pan, v = .3, k = 1, slow = false) {
      if (!ctx) return; const now = ctx.currentTime; if (now - last < .012) { if (++count > 2) return; } else { last = now; count = 0; }
      const r = 1 / Math.pow(Math.max(1, k), .3), near = (1 + (Math.random() - .5) * .22) * r, note = NOTES[(c || 0) % 6] / NOTES[0];
      if (set === 'piano') play(B.key, v * (slow ? .95 : .7), Math.pow(2, (slow ? TUNE[n % 26] + 12 * (Math.floor(n / 26) % 3) : RUN[n % 42]) / 12), pan); else if (set === 'toast') play(B.toast, v * 1.5, near, pan); else if (set === 'books') play(B.book, v * 1.4, near, pan); else if (set === 'ice') play(B.clink, v * .58, note * r, pan); else if (set === 'gold') play(B.coin, v * .6, note * r, pan); else if (set === 'neon') play(B.blip, v * .74, note * r, pan); else play(B.knock, v * 1.4, near, pan);
      if (slow) play(B.stone[(c || 0) % 3], v * (set === 'piano' ? .25 : .55), 1.5 / Math.pow(k, .34), pan); // big ones still land like big ones
    },
    domino(c, pan, v = .3, rate = 1) { if (!ctx) return; const now = ctx.currentTime; if (now - last < .012) { if (++count > 2) return; } else { last = now; count = 0; } play(B.dom[c % 6], v * (.8 + Math.random() * .3) / Math.sqrt(rate), rate * (1 + (Math.random() - .5) * .006), pan); },
    slab(c, pan, v = .4, rate = 1) { if (!ctx) return; const now = ctx.currentTime; if (now - last < .012) { if (++count > 2) return; } else { last = now; count = 0; } play(B.stone[c % 3], v, rate * (1 + (Math.random() - .5) * .05), pan); }, // the same, for stone
    place(c, stone) { if (stone) play(B.stone[c % 3], .2, 1.5); else play(B.dom[c % 6], .13, 1); },
    s(name, v = .5, rate = 1, pan = 0, when = 0) { play(B[name], v, rate, pan, when); },
    rolling(v) { if (roll) roll.g.gain.setTargetAtTime(on ? Math.min(.22, v * .0011) : 0, ctx.currentTime, .05); if (roll) roll.s.playbackRate.value = .7 + Math.min(1, v / 220); },
    volume(v) { vol = v; on = v > 0; if (out) out.gain.value = v; },
  };
})();
document.addEventListener('visibilitychange', () => { if (document.hidden) Sfx.rolling(0); });
// ===SFX END===
