// =====================================================================
// The world around the board. From the playroom wall on there's no tray, no box and no table: each board is a patch of
// open country, a street or a city that runs to the horizon at its own true scale, with the people who live there in it.
// Drops in after town.js and uses the same helpers.
// =====================================================================
const seeded = s => () => (s = s * 16807 % 2147483647) / 2147483647;
// The sun out of doors stands at the upper left, behind you. The scenery's shadows are painted on the ground to match.
const SUND = new T3.Vector3(-.6, .66, .45).normalize(), CAST = [-SUND.x / SUND.y, -SUND.z / SUND.y];
const isWide = W => !!(W && W.wide && !W.sandbox);

// ---------- the ground ----------
// A board's ground is a list of drawing steps in board units, run twice: once sharp for the board, once coarse for everything round it.
function hull(P) { // convex outline of a handful of points
  P = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const x = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = Q => { const h = []; for (const p of Q) { while (h.length > 1 && x(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
  return half(P).concat(half(P.slice().reverse()));
}
function penOf(c, V, U) {
  const r = seeded(91), pick = a => a[Math.floor(r() * a.length)], out = (x, y, w, h) => x > V.x1 || y > V.y1 || x + w < V.x0 || y + h < V.y0;
  const inside = (x, y, w, h, f) => { if (out(x, y, w, h)) return; const a = Math.max(x, V.x0), b = Math.max(y, V.y0), p = Math.min(x + w, V.x1) - a, q = Math.min(y + h, V.y1) - b; c.save(); c.beginPath(); c.rect(a, b, p, q); c.clip(); f(a, b, p, q); c.restore(); };
  const path = (pts, loop) => { c.beginPath(); pts.forEach((p, i) => p.length === 4 ? c.quadraticCurveTo(...p) : c[i ? 'lineTo' : 'moveTo'](...p)); if (loop) c.closePath(); };
  const P = {
    c, V, U, r, pick, near: V.near, inside, path,
    rect(x, y, w, h, col) { if (out(x, y, w, h)) return; c.fillStyle = col; c.fillRect(x, y, w, h); },
    poly(pts, col) { path(pts, true); c.fillStyle = col; c.fill(); },
    dot(x, y, rx, ry, col, a = 0) { if (out(x - rx, y - ry, rx * 2, ry * 2)) return; c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, 7); c.fill(); },
    line(pts, w, col, o = {}) { c.lineJoin = 'round'; c.lineCap = o.cap || 'butt'; c.strokeStyle = col; c.lineWidth = w; if (o.dash) c.setLineDash(o.dash); path(pts, o.loop); c.stroke(); c.setLineDash([]); },
    speck(x, y, w, h, den, cols, s) { inside(x, y, w, h, (a, b, p, q) => { const n = Math.min(V.near ? 16000 : 9000, p * q * den * (V.near ? 1 : .2)), k = V.near ? 1 : 1.9; for (let i = 0; i < n; i++) { c.fillStyle = pick(cols); const z = s * k * (.5 + r()); c.fillRect(a + r() * p, b + r() * q, z, z); } }); },
    // big soft patches, so a field or a stretch of tarmac isn't one flat colour
    mottle(x, y, w, h, cols, size, den = 1) { inside(x, y, w, h, (a, b, p, q) => { const n = Math.min(160, Math.ceil(p * q / size / size * 1.6 * den)); for (let i = 0; i < n; i++) { const X = a + r() * p, Y = b + r() * q, R0 = size * (.5 + r()), g = c.createRadialGradient(X, Y, 0, X, Y, R0); const k = pick(cols); g.addColorStop(0, k); g.addColorStop(1, k.replace(/[\d.]+\)$/, '0)')); c.fillStyle = g; c.fillRect(X - R0, Y - R0, R0 * 2, R0 * 2); } }); },
    grass(x, y, w, h, base = '#7cb850', o = {}) {
      inside(x, y, w, h, (a, b, p, q) => {
        c.fillStyle = base; c.fillRect(a, b, p, q); if (o.mow) for (let k = Math.floor(a / o.mow); k * o.mow < a + p; k++) if (k % 2) { c.fillStyle = 'rgba(255,255,200,.1)'; c.fillRect(k * o.mow, b, o.mow, q); }
        P.mottle(a, b, p, q, ['rgba(40,100,30,.13)', 'rgba(235,240,140,.13)', 'rgba(120,150,40,.1)'], o.size || 46);
        if (V.near && !o.plain) { const n = Math.min(20000, p * q / (o.blade ? o.blade * 9 : 9)), L = o.blade || 1; for (let k = 0; k < n; k++) { c.strokeStyle = k % 2 ? 'rgba(200,235,120,.26)' : 'rgba(40,110,40,.24)'; c.lineWidth = .35 * L; const X = a + r() * p, Y = b + r() * q; c.beginPath(); c.moveTo(X, Y); c.lineTo(X + (r() - .5) * L, Y - (1.2 + r()) * L); c.stroke(); } }
      });
    },
    pave(x, y, w, h, u = 7, a = '#d9d3c6', b = '#cdc6b6') { inside(x, y, w, h, (X, Y, p, q) => { c.fillStyle = a; c.fillRect(X, Y, p, q); if (!V.near && u * V.px < 3) return; for (let j = Math.floor((Y - y) / u); y + j * u < Y + q; j++) for (let i = Math.floor((X - x) / u) - 1; x + i * u < X + p; i++) { c.fillStyle = (((i * 7 + j * 5) % 4) + 4) % 4 ? a : b; c.fillRect(x + i * u + (j & 1) * u / 2 + u * .03, y + j * u + u * .03, u * .94, u * .94); } }); P.mottle(x, y, w, h, ['rgba(90,70,40,.08)', 'rgba(255,255,255,.1)'], 40, .5); },
    tar(x, y, w, h, col = '#5d626d') { P.rect(x, y, w, h, col); P.mottle(x, y, w, h, ['rgba(20,20,35,.14)', 'rgba(255,255,255,.07)'], 38); P.speck(x, y, w, h, .1, ['rgba(255,255,255,.08)', 'rgba(20,20,40,.1)'], .8); },
    // a road with pavements, edge lines and a dashed middle, all at true size
    road(pts, w, o = {}) {
      const walk = o.walk == null ? 2 * U : o.walk * U, L = Math.max(.35, .14 * U); if (walk) { P.line(pts, w + walk * 2, o.kerb || '#d8d2c4', o); P.line(pts, w + Math.max(.6, .3 * U), 'rgba(70,60,50,.35)', o); } P.line(pts, w, o.col || '#5d626d', o);
      if (o.plain) return; P.line(pts, L * 1.3, o.paint || '#f4ecd0', { dash: [3 * U, 3.4 * U], ...o }); if (o.edge) { c.save(); P.line(pts, w - 1.1 * U, o.paint || '#f4ecd0', o); P.line(pts, w - 1.1 * U - L * 2, o.col || '#5d626d', o); P.line(pts, L * 1.3, o.mid || '#f2c14e', { ...o }); c.restore(); }
    },
    cross(x, y, s, col = '#5d626d') { P.rect(x - s / 2, y - s / 2, s, s, col); },
    zebra(x, y, w, h, n) { c.fillStyle = '#f4f0e4'; for (let i = 0; i < n; i++) w > h ? c.fillRect(x + (i + .25) * w / n, y, w / n * .5, h) : c.fillRect(x, y + (i + .25) * h / n, w, h / n * .5); },
    shade(x, y, w, h, b = 20) { if (out(x - b, y - b, w + 2 * b, h + 2 * b)) return; c.save(); c.shadowColor = 'rgba(30,20,40,.5)'; c.shadowBlur = b * V.px; c.fillStyle = 'rgba(30,20,40,.16)'; c.fillRect(x, y, w, h); c.restore(); },
    hole(pts) { c.save(); c.globalCompositeOperation = 'destination-out'; path(pts, true); c.fillStyle = '#000'; c.fill(); c.restore(); },
  };
  return P;
}

// ---------- what stands round the board ----------
const ROOFS = ['#b5523f', '#7a5a6a', '#8a4a3a', '#5f6a80', '#a8684a', '#6a6f7a'], WALLS = ['#f4ead8', '#e8d8c0', '#dfe6ea', '#f2d9b8', '#d8c8b0', '#f0e2e0', '#c9d8d0', '#e6c8a8', '#fff6e6', '#d9b8a0'], CARS = ['#e2402a', '#3f7fd6', '#f3b63a', '#fffaf0', '#2fa36b', '#2f3540', '#aab4bc', '#7fb7c9', '#8a3a44'];
function sceneOf(id, W) {
  const L = levelDef(id), U = 100 / (L.unit || 1), r = seeded(1000 + id.length * 77 + L.w), steps = [], inst = { box: [], gable: [], cyl: [], cone: [], tree: [], pine: [], car: [], boat: [] }, groups = [], roads = [], folk = [], extra = [], dark = [], pick = a => a[Math.floor(r() * a.length)];
  let cur = null; const bare = (x, y, R) => x > -R - 4 && x < L.w + R + 4 && y > -R - 4 && y < L.h + R + 4; // on the board itself
  const S = {
    id, L, U, w: L.w, h: L.h, r, pick, steps, inst, groups, roads, folk, extra, dark, region: [-620, -780, L.w + 620, L.h + 480], far: { col: '#86ae62', kind: 'fields' }, fog: [700, 5200], sky: {}, hills: null, sea: null, clouds: null, roof: '#d9d2c6',
    m: v => v * U, ri: (a, b) => a + r() * (b - a),
    draw(f) { steps.push(f); return S; },
    group(x, y, R, H) { cur = groups.length; groups.push({ x, y, R, H, f: 1, want: 1, n: [] }); return cur; },
    put(kind, o) { if (!o.over && bare(o.x, o.y, 0)) return null; if (o.g == null) o.g = cur == null ? S.group(o.x, o.y, Math.max(o.w || 1, o.d || 1) / 2, (o.z || 0) + (o.h || 1)) : cur; inst[kind].push(o); return o; },
    // a plain block of building: windows repeat at their true size
    box(x, y, w, d, h, o = {}) { const solo = o.g == null && cur == null; if (o.solo !== false && o.g == null) S.group(x, y, Math.hypot(w, d) / 2, (o.z || 0) + h); const q = S.put('box', { x, y, w, d, h, side: 'sash', top: 'flat', col: '#f4ead8', ...o, rep: o.rep || [Math.max(1, Math.round(Math.min(w / U / (o.bay || 3.6), w / 1.9))), Math.max(1, Math.round(Math.min(d / U / (o.bay || 3.6), d / 1.9))), Math.max(1, Math.round(Math.min(h / U / (o.floor || 3.1), h / 2)))] }); if (q && !o.z && !o.noShade) dark.push([x, y, w, d, h, o.rot || 0]); return q; },
    gable(x, y, w, d, h, z, o = {}) { return S.put('gable', { x, y, w, d, h, z, side: 'plain', top: 'tiles', col: '#b5523f', end: '#f4ead8', ...o, rep: [Math.max(1, d / 7), Math.max(1, d / 7), 1] }); },
    cyl(x, y, w, h, o = {}) { if (o.solo !== false && o.g == null) S.group(x, y, w / 2, h); const q = S.put('cyl', { x, y, w, d: w, h, side: 'metal', top: 'plain', col: '#dfe4e6', ...o, rep: o.rep || [3, 3, 1] }); if (q && !o.z) dark.push([x, y, w * .8, w * .8, h, 0]); return q; },
    tree(x, y, m, o = {}) { const H = m * U; if (bare(x, y, H * .3)) return; S.group(x, y, H * .28, H); S.put(o.pine ? 'pine' : 'tree', { x, y, h: H, w: H * (o.fat || 1), rot: r() * 6, col: o.col || pick(['#5a9a48', '#6bb052', '#4a8a44', '#7ab858', '#5f9e3f']) }); dark.push([x, y, H * .34, H * .34, H * .8, 0, 1]); },
    car(x, y, rot, o = {}) { const k = (o.len || 4.5) * U; S.group(x, y, k / 2, k * .34); S.put('car', { x, y, w: k, h: k * (o.tall || 1), rot, col: o.col || pick(CARS) }); dark.push([x, y, k * .96, k * .42, k * .22, rot]); },
    // a detached house: two floors, a roof and a chimney
    house(x, y, rot = 0, o = {}) {
      const w = (o.w || S.ri(10, 13)) * U, d = (o.d || S.ri(8, 9.4)) * U, h = (o.h || 5.4) * U, q = (o.q || S.ri(2.4, 3.2)) * U, c = o.col || pick(WALLS), rc = o.roof || pick(ROOFS); if (bare(x, y, Math.max(w, d) / 2)) return;
      const g = S.group(x, y, Math.hypot(w, d) / 2, h + q), C = Math.cos(rot), N = Math.sin(rot), at = (u, v) => [x + u * C - v * N, y + u * N + v * C];
      S.box(x, y, w, d, h, { g, rot, col: c, side: o.side || pick(['sash', 'sash', 'brickWin', 'siding']), bay: 3 }); S.gable(x, y, d + .8 * U, w + .8 * U, q, h, { g, rot: rot + Math.PI / 2, col: rc, end: c }); { const [a, b] = at(w * .3, -d * .12); S.put('box', { g, x: a, y: b, w: .9 * U, d: .9 * U, h: q * 1.25, z: h, rot, side: 'brick', top: 'plain', col: '#b9553f', rep: [1, 1, 1] }); }
      if (o.garage !== false && r() < .55) { const [a, b] = at(-w / 2 - 2.2 * U, d * .1); S.put('box', { g, x: a, y: b, w: 4.4 * U, d: 6 * U, h: 2.6 * U, rot, side: 'shutter', top: 'flat', col: c, rep: [1, 1, 1] }); dark.push([a, b, 4.4 * U, 6 * U, 2.6 * U, rot]); }
    },
    // a terrace from one point to another: a few houses to a block, so the colours change along it
    row(x0, y0, x1, y1, o = {}) {
      const len = Math.hypot(x1 - x0, y1 - y0), rot = Math.atan2(y1 - y0, x1 - x0), n = Math.max(1, Math.round(len / U / (o.each || 11))), d = (o.d || 8) * U, h = (o.h || 6) * U, q = (o.q || 2.6) * U, C = Math.cos(rot), N = Math.sin(rot), one = len / n;
      for (let k = 0; k < n; k++) { const t = (k + .5) * one, x = x0 + C * t, y = y0 + N * t; if (bare(x, y, Math.max(one, d) / 2)) continue; const c = o.cols ? pick(o.cols) : pick(['#c96a4a', '#b9553f', '#d98a5a', '#a84c44', '#e0a070', '#c0704e', '#f2e2c4', '#e6c8a8']), g = S.group(x, y, one / 2, h + q); S.box(x, y, one - .1, d, h, { g, rot, col: c, side: k % 3 ? 'brickWin' : 'sash', bay: 2.8 }); S.gable(x, y, d + .6 * U, one, q, h, { g, rot: rot + Math.PI / 2, col: pick(ROOFS), end: c }); S.put('box', { g, x: x + C * one * .42, y: y + N * one * .42, w: 1.1 * U, d: .9 * U, h: q * 1.3, z: h, rot, side: 'brick', top: 'plain', col: '#a84c44', rep: [1, 1, 1] }); }
    },
    // a grid of city blocks. Each is one building, sometimes two, with something on its roof
    blocks(x0, y0, x1, y1, px, py, gap, hi, o = {}) {
      for (let y = y0; y + py <= y1 + 1; y += py) for (let x = x0; x + px <= x1 + 1; x += px) {
        const cx = x + px / 2, cy = y + py / 2, w = px - gap, d = py - gap; if (bare(cx, cy, Math.max(w, d) / 2) || (o.skip && o.skip(cx, cy))) continue; const far = Math.hypot(Math.max(0, -cx, cx - L.w), Math.max(0, -cy, cy - L.h)), t = typeof hi === 'function' ? hi(cx, cy, far) : hi; if (t <= 0) continue;
        const split = o.split !== 0 && far < 420 && r() < .45, H = t * S.ri(.55, 1.25), kind = pick(o.tiles || ['ribbon', 'grid', 'sash', 'brickWin', 'balcony']), c = pick(o.cols || WALLS);
        if (split) { const a = S.ri(.38, .6), h2 = t * S.ri(.45, 1.2); S.box(cx - w / 2 + w * a / 2, cy, w * a - gap * .15, d, H, { side: kind, col: c }); S.box(cx + w / 2 - w * (1 - a) / 2, cy, w * (1 - a) - gap * .15, d, h2, { side: pick(o.tiles || ['ribbon', 'grid', 'sash', 'brickWin']), col: pick(o.cols || WALLS) }); }
        else { const q = S.box(cx, cy, w, d, H, { side: kind, col: c }); if (q && far < 300 && r() < .6) S.put('box', { g: q.g, x: cx + w * .12, y: cy - d * .1, w: w * .35, d: d * .3, h: Math.max(1, H * .1), z: H, side: 'metal', top: 'flat', col: '#aeb6bd', rep: [2, 2, 1] }); }
      }
    },
    fence(pts, m, o = {}) { const h = m * U; for (let i = 0; i + 1 < pts.length; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(len / Math.max(8, (o.each || 2) * U))), a = Math.atan2(y1 - y0, x1 - x0); for (let k = 0; k < n; k++) { const t = (k + .5) / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; S.group(x, y, len / n / 2, h); S.put('box', { over: true, x, y, w: len / n * .97, d: Math.max(.8, .05 * U), h: h * (k % 2 ? 1 : .98), rot: a, side: o.side || 'plank', top: 'plain', col: o.col || '#c49a68', rep: [Math.max(1, Math.round(len / n / U / .9)), 1, 1] }); dark.push([x, y, len / n, .1 * U, h, a]); } } },
    road(pts, w, o = {}) { roads.push({ pts, w, ...o }); steps.push(p => p.road(pts, w, o)); return S; },
    traffic(pts, n, kmh = 40, o = {}) { let s = 0; const at = pts.map((p, i) => i ? s += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0); for (let k = 0; k < n; k++) { const q = { x: -999, y: -999, w: (o.len || S.ri(4.2, 5)) * U, h: (o.len || 4.5) * U * (o.tall || 1), rot: 0, col: o.col || pick(CARS), g: -1, kind: o.boat ? 'boat' : 'car' }; inst[q.kind].push(q); S.movers.push({ q, pts, at, len: s, s: (k + r() * .6) / n * s, v: kmh / 3.6 * U * S.ri(.85, 1.1) }); } },
    movers: [],
    people(n, x, y, w, h, o = {}) { folk.push({ n, x, y, w, h, ...o }); },
  };
  (SCENE[id] || (() => {}))(S, W); return S;
}

// ---------- drawing it ----------
const WORLD = (() => {
  const m4 = new T3.Matrix4(), q1 = new T3.Quaternion(), v1 = new T3.Vector3(), v2 = new T3.Vector3(), eu = new T3.Euler(), Y = new T3.Vector3(0, 1, 0);
  let N = null; // what belongs to the board on show
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(4, Math.round(w)); c.height = Math.max(4, Math.round(h)); return c; }
  function texOf(c) { const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; t.anisotropy = 8; R.free.push(() => { t.dispose(); c.width = c.height = 1; }); return t; }
  // The daily board on the moon: the same streets, in grey dust, with craters
  const onMoon = () => !!DAY.on && DAY.on.rule === 'moon';
  function crater(q, x, y, R0) {
    const L = Math.hypot(CAST[0], CAST[1]), ux = CAST[0] / L, uy = CAST[1] / L; let g = q.createRadialGradient(x, y, R0 * .9, x, y, R0 * 1.9); g.addColorStop(0, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = g; q.beginPath(); q.arc(x, y, R0 * 1.9, 0, 7); q.fill();
    g = q.createLinearGradient(x - ux * R0, y - uy * R0, x + ux * R0, y + uy * R0); g.addColorStop(0, 'rgba(18,18,38,.5)'); g.addColorStop(.45, 'rgba(30,30,50,.16)'); g.addColorStop(1, 'rgba(255,255,255,.38)'); q.fillStyle = g; q.beginPath(); q.arc(x, y, R0, 0, 7); q.fill();
    const a = Math.atan2(-uy, -ux); q.lineWidth = Math.max(.5, R0 * .11); q.strokeStyle = 'rgba(255,255,255,.5)'; q.beginPath(); q.arc(x, y, R0, a - 1.1, a + 1.1); q.stroke(); q.strokeStyle = 'rgba(20,20,40,.26)'; q.beginPath(); q.arc(x, y, R0 * 1.08, a + Math.PI - 1, a + Math.PI + 1); q.stroke();
  }
  function lunar(c, q, n, x0, y0, x1, y1, lo, hi, keep) {
    const was = keep && canvas(c.width, c.height), r = seeded(41); if (was) was.getContext('2d').drawImage(c, 0, 0);
    q.save(); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'saturation'; q.fillStyle = '#777'; q.fillRect(0, 0, c.width, c.height); q.globalCompositeOperation = 'multiply'; q.fillStyle = '#d2cdc8'; q.fillRect(0, 0, c.width, c.height); q.restore();
    for (let k = 0; k < n; k++) crater(q, x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), lo + (r() < .05 ? hi : hi * .32) * Math.pow(r(), 2.2));
    if (was) { q.save(); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'destination-in'; q.drawImage(was, 0, 0); q.restore(); } // the sea stays where it was
  }
  // run a scene's drawing steps over one rectangle
  function paintLand(S, x0, y0, x1, y1, px, near) {
    const c = canvas((x1 - x0) * px, (y1 - y0) * px), q = c.getContext('2d'), P = penOf(q, { x0, y0, x1, y1, px, near }, S.U); q.scale(c.width / (x1 - x0), c.height / (y1 - y0)); q.translate(-x0, -y0); for (const f of S.steps) f(P);
    for (const [x, y, w, d, h, a, soft] of S.dark) { // where the scenery's shadow falls
      const sx = CAST[0] * h, sy = CAST[1] * h, R0 = Math.hypot(w, d) / 2 + Math.abs(sx) + Math.abs(sy); if (x + R0 < x0 || x - R0 > x1 || y + R0 < y0 || y - R0 > y1) continue;
      if (soft) { for (const [k, al] of [[1, .13], [.72, .13]]) { q.fillStyle = `rgba(24,20,50,${al})`; q.beginPath(); q.ellipse(x + sx * .72, y + sy * .72, h * .42 * k, h * .3 * k, Math.atan2(sy, sx), 0, 7); q.fill(); } continue; }
      const B = turnedRect(x, y, w, d, a), H = hull([...B, ...B.map(([u, v]) => [u + sx, v + sy])]); q.fillStyle = 'rgba(24,20,50,.27)'; q.beginPath(); H.forEach((p, i) => q[i ? 'lineTo' : 'moveTo'](...p)); q.fill();
    }
    if (onMoon()) lunar(c, q, 1500, ...S.region, 1.6, 70, !!S.sea);
    return c;
  }
  const flatMesh = (g, x0, y0, x1, y1, y, mt) => { const m = new T3.Mesh(new T3.PlaneGeometry(x1 - x0, y1 - y0), mt); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, y, (y0 + y1) / 2); m.receiveShadow = true; m.userData.flat = true; g.add(m); return m; };
  // ---------- the sky: a gradient, the sun's glow and drifting cloud, drawn on a dome that moves with the camera
  function sky(g, S) {
    const u = { top: { value: new T3.Color() }, hor: { value: new T3.Color() }, sunC: { value: new T3.Color() }, sunD: { value: SUND.clone() }, now: { value: 0 }, cl: { value: onMoon() ? 0 : S.sky.clouds == null ? .5 : S.sky.clouds }, star: { value: 0 }, moon: { value: onMoon() ? 1 : 0 } };
    const m = new T3.ShaderMaterial({ uniforms: u, side: T3.BackSide, depthWrite: false, depthTest: false, toneMapped: false, fog: false,
      vertexShader: 'varying vec3 d; void main() { d = position; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; }',
      fragmentShader: `varying vec3 d; uniform vec3 top, hor, sunC, sunD; uniform float now, cl, star, moon;
        float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + vec2(1., 1.)), f.x), f.y); }
        float fb(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * n2(p); p = p * 2.03 + 11.7; a *= .5; } return s; }
        void main() { vec3 v = normalize(d); float t = clamp(v.y, 0., 1.), k = pow(t, .46); vec3 c = mix(hor, top, smoothstep(0., 1., k * 1.1));
          float s = max(dot(v, sunD), 0.); c += sunC * (pow(s, 6.) * .16 + pow(s, 60.) * .3 + smoothstep(.9994, .9997, s) * .8);
          if (star > .01 && t > .02) { vec2 q = v.xz / (v.y + .3) * 90.; float z = h2(floor(q)); c += star * step(.985, z) * smoothstep(.35, .0, length(fract(q) - .5)) * .8; }
          if (cl > .01 && v.y > .005) { vec2 q = v.xz / (v.y + .16) * 1.5 + vec2(now * .006, now * .002); float f = fb(q + fb(q * 1.7) * .5), e = smoothstep(.62 - cl * .24, .86 - cl * .16, f) * smoothstep(.0, .14, v.y); vec3 lit = mix(mix(hor, vec3(1.), .72), sunC * .35 + .75, .3), sh = mix(hor, top, .35); c = mix(c, mix(lit, sh, smoothstep(.4, 1., fb(q * 1.3 + vec2(.13, -.1))) * .7), e * .92); }
          if (moon > .5) { // home, hanging over the houses
            vec3 e = normalize(vec3(-.3, .235, -.93)), x = normalize(cross(vec3(0., 1., 0.), e)), y = cross(e, x); vec2 p = vec2(dot(v, x), dot(v, y)) / .165; float q = dot(p, p);
            if (dot(v, e) > 0.) { c += vec3(.25, .5, 1.) * .35 * smoothstep(1.5, .9, q); if (q < 1.) { vec3 n = vec3(p, sqrt(1. - q)), w = vec3(n.x * .94 + n.z * .34, n.y, n.z); w.x += now * .004; float l = smoothstep(.5, .56, fb(w.xy * 2.1 + 4.)), k2 = smoothstep(.5, .78, fb(w.xy * 3.4 + vec2(now * .006, 9.))); vec3 g = mix(mix(vec3(.05, .2, .55), vec3(.1, .36, .74), n.z), mix(vec3(.2, .46, .18), vec3(.7, .6, .36), fb(w.xy * 5.)), l); g = mix(g, vec3(1.), k2 * .9); c = mix(c, g * (.1 + 1.05 * max(0., dot(n, normalize(vec3(.62, .42, .6))))) + vec3(.2, .4, .8) * pow(1. - n.z, 3.) * .6, smoothstep(1., .965, q)); } }
          }
          gl_FragColor = vec4(c, 1.); }` });
    const d = new T3.Mesh(new T3.SphereGeometry(900, 40, 20), m); d.frustumCulled = false; d.renderOrder = -50; d.onBeforeRender = (r, s, cam) => { d.position.setFromMatrixPosition(cam.matrixWorld); d.updateMatrixWorld(); d.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse, d.matrixWorld); }; g.add(d); R.mats.push(m); return u;
  }
  // ---------- scenery: one draw call for all the blocks, one for the roofs, one for the trees
  function facadeMat() {
    const m = withEnv(new T3.MeshStandardMaterial({ map: facade.map, emissiveMap: facade.lit, emissive: new T3.Color(1, 1, 1), emissiveIntensity: 0, roughness: .8 }), .55), gl2 = renderer.capabilities.isWebGL2, tap = t => gl2 ? `texture2DGradEXT(${t}, at, gx, gy)` : `texture2D(${t}, at)`;
    m.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aCell; attribute vec3 aSide; attribute vec3 aRep; varying vec2 vRep; varying float vTile; varying float vSeed;').replace('#include <uv_vertex>', '#include <uv_vertex>\nfloat up = step(.4, abs(normal.y)); vTile = mix(aCell.x, aCell.y, up); vSeed = aCell.z * (1. - up) - up; vRep = uv * mix(vec2(abs(normal.x) > .5 ? aRep.y : aRep.x, aRep.z), mix(vec2(1.), vec2(aRep.x, aRep.y), step(.5, abs(aCell.y - 8.))), up);').replace('#include <color_vertex>', 'vColor = abs(normal.y) > .4 ? instanceColor.xyz : aSide;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vRep; varying float vTile; varying float vSeed;').replace('#include <map_fragment>', `vec2 cell = vec2(mod(vTile + .5, ${COLS}.), floor((vTile + .5) / ${COLS}.)); cell.x = floor(cell.x); vec2 fr = fract(vRep), sc = vec2(.93 / ${COLS}., .93 / ${ROWS}.), at = vec2((cell.x + .035 + fr.x * .93) / ${COLS}., 1. - (cell.y + .965 - fr.y * .93) / ${ROWS}.);
        ${gl2 ? 'vec2 gx = dFdx(vRep) * sc, gy = dFdy(vRep) * sc; float big = max(max(abs(gx.x), abs(gx.y)), max(abs(gy.x), abs(gy.y))) * 1024.; gx *= min(1., 26. / big); gy *= min(1., 26. / big);' : ''}
        vec4 tc = mapTexelToLinear(${tap('map')}); diffuseColor *= tc;`).replace('#include <emissivemap_fragment>', `float on = vSeed < 0. ? 0. : step(.46, fract(sin(dot(floor(vRep) + vSeed, vec2(12.9898, 78.233))) * 43758.5)); totalEmissiveRadiance *= emissiveMapTexelToLinear(${tap('emissiveMap')}).rgb * on;`);
    }; return m;
  }
  const merged = parts => { // little models made of a few shapes, with their colours in the corners
    const P = [], NN = [], C = []; for (const [geo, x, y, z, sx, sy, sz, col, ry] of parts) { const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, n = g.attributes.normal; m4.compose(v1.set(x, y, z), q1.setFromAxisAngle(Y, ry || 0), v2.set(sx, sy, sz)); const nm = new T3.Matrix3().getNormalMatrix(m4), c = lin(col); for (let i = 0; i < p.count; i++) { const a = new T3.Vector3().fromBufferAttribute(p, i).applyMatrix4(m4), b = new T3.Vector3().fromBufferAttribute(n, i).applyMatrix3(nm).normalize(), k = 1; P.push(a.x, a.y, a.z); NN.push(b.x, b.y, b.z); C.push(c.r * k, c.g * k, c.b * k); } }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(NN, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(C, 3)); return g;
  };
  const BRICK = new Set(['box', 'gable', 'cyl', 'cone']), GEO = {
    cone: () => new T3.ConeGeometry(.5, 1, 16),
    box: () => new T3.BoxGeometry(1, 1, 1), cyl: () => { const g = new T3.CylinderGeometry(.5, .5, 1, 14); return g; },
    gable: () => { const g = new T3.BufferGeometry(), P = [], UV = [], tri = (...v) => v.forEach(([x, y, z, u, w]) => { P.push(x, y, z); UV.push(u, w); }); for (const s of [1, -1]) { const e = .5 * s, q = [[e, -.5, .5 * s, 0, 0], [e, -.5, -.5 * s, 1, 0], [0, .5, -.5 * s, 1, 1], [0, .5, .5 * s, 0, 1]]; tri(q[0], q[1], q[2], q[0], q[2], q[3]); } tri([-.5, -.5, .5, 0, 0], [.5, -.5, .5, 1, 0], [0, .5, .5, .5, 1]); tri([.5, -.5, -.5, 0, 0], [-.5, -.5, -.5, 1, 0], [0, .5, -.5, .5, 1]); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(UV, 2)); g.computeVertexNormals(); return g; },
    tree: () => { const b = new T3.IcosahedronGeometry(1, 1); return merged([[new T3.CylinderGeometry(.6, 1, 1, 6), 0, .2, 0, .035, .42, .035, '#8a6a50'], [b, 0, .62, 0, .27, .25, .27, '#e8f0d8'], [b, .15, .5, .08, .18, .17, .18, '#c8d8b0', 1], [b, -.14, .53, -.06, .19, .18, .19, '#d4e2bc', 2], [b, .02, .82, -.04, .17, .16, .17, '#ffffff', 3]]); },
    pine: () => { const c = new T3.ConeGeometry(1, 1, 8); return merged([[new T3.CylinderGeometry(.6, 1, 1, 6), 0, .1, 0, .03, .22, .03, '#8a6a50'], [c, 0, .36, 0, .22, .42, .22, '#b8c8a8'], [c, 0, .58, 0, .17, .4, .17, '#d8e2c8'], [c, 0, .8, 0, .11, .4, .11, '#ffffff']]); },
    car: () => { const b = new T3.BoxGeometry(1, 1, 1), w = new T3.CylinderGeometry(.5, .5, 1, 10).rotateX(Math.PI / 2); return merged([[b, 0, .135, 0, 1, .13, .4, '#ffffff'], [b, -.04, .245, 0, .54, .12, .35, '#26323e'], [b, -.05, .312, 0, .44, .025, .33, '#ffffff'], [b, .495, .15, .13, .02, .04, .08, '#fff6c8'], [b, .495, .15, -.13, .02, .04, .08, '#fff6c8'], [b, -.495, .15, .13, .02, .04, .08, '#ff3a2a'], [b, -.495, .15, -.13, .02, .04, .08, '#ff3a2a'], ...[[.3, .17], [.3, -.17], [-.3, .17], [-.3, -.17]].map(([x, z]) => [w, x, .075, z, .15, .15, .09, '#1c1e24'])]); },
    boat: () => { const b = new T3.BoxGeometry(1, 1, 1); return merged([[b, -.06, .06, 0, .8, .14, .3, '#ffffff'], [b, .36, .08, 0, .21, .1, .21, '#ffffff', Math.PI / 4], [b, -.16, .19, 0, .36, .14, .22, '#e8eef2'], [b, -.12, .28, 0, .18, .06, .18, '#30404c']]); },
  };
  function scenery(g, S) {
    N.im = {}; const fm = facadeMat(); R.mats.push(fm); N.fm = fm; const vc = withEnv(new T3.MeshStandardMaterial({ vertexColors: true, roughness: .85 }), .5), leaf = withEnv(new T3.MeshStandardMaterial({ vertexColors: true, roughness: .95, flatShading: true }), .35); R.mats.push(vc, leaf);
    for (const k in S.inst) {
      const L = S.inst[k], n = L.length; if (!n) continue; const brick = BRICK.has(k), geo = GEO[k](), m = new T3.InstancedMesh(geo, brick ? fm : k === 'tree' || k === 'pine' ? leaf : vc, n);
      if (brick) { const cell = new Float32Array(n * 3), side = new Float32Array(n * 3), rep = new Float32Array(n * 3); L.forEach((o, i) => { cell.set([TILE[o.side] || 0, TILE[o.top] || 0, 1 + (i * 37) % 91], i * 3); const c = lin(o.end || o.col); side.set([c.r, c.g, c.b], i * 3); rep.set(o.rep, i * 3); m.setColorAt(i, lin(k === 'gable' ? o.col : o.topCol || (o.top === 'flat' ? S.roof : o.col))); }); geo.setAttribute('aCell', new T3.InstancedBufferAttribute(cell, 3)); geo.setAttribute('aSide', new T3.InstancedBufferAttribute(side, 3)); geo.setAttribute('aRep', new T3.InstancedBufferAttribute(rep, 3)); }
      else L.forEach((o, i) => m.setColorAt(i, lin(o.col)));
      L.forEach((o, i) => { o.k = k; o.i = i; o.mesh = m; if (o.g >= 0) S.groups[o.g].n.push(o); set(o, 1); }); m.frustumCulled = false; m.castShadow = false; m.receiveShadow = brick; g.add(m); N.im[k] = m;
    }
  }
  // one piece of scenery, f of its way out of the ground
  function set(o, f) {
    const z = o.z || 0, brick = BRICK.has(o.k); if (f < .002) f = .002; q1.setFromAxisAngle(Y, -(o.rot || 0));
    if (brick) m4.compose(v1.set(o.x, (z + o.h / 2) * f, o.y), q1, v2.set(o.w, o.h * f, o.d)); else if (o.k === 'tree' || o.k === 'pine') m4.compose(v1.set(o.x, 0, o.y), q1, v2.set(o.w, o.h * f, o.w)); else m4.compose(v1.set(o.x, o.z || 0, o.y), q1, v2.set(o.w, o.h * f, o.w));
    o.mesh.setMatrixAt(o.i, m4); o.mesh.instanceMatrix.needsUpdate = true;
  }
  // Whatever would stand between you and the board sinks out of the way, and comes back when you've moved on
  function makeWay(dt, now) {
    const S = N.S, [x0, y0, x1, y1] = [0, 0, S.w, S.h], cx = camera.position.x, cy = camera.position.y, cz = camera.position.z, over = cx > x0 && cx < x1 && cz > y0 && cz < y1;
    for (const q of S.groups) {
      let want = 1; const dx = q.x - cx, dz = q.y - cz, D = Math.hypot(dx, dz); if ((D < q.R + 10 && q.H > cy - 6) || (D < q.R * 1.3 + cam.dist * .3 && q.H > cy * .45)) want = 0;
      else if (!over) { // along the sight line over its top: does it land on the board?
        const ux = dx / D, uz = dz / D; let a = 0, b = 1e9; for (const [o, u, l, h] of [[cx, ux, x0 - q.R * .7, x1 + q.R * .7], [cz, uz, y0 - q.R * .7, y1 + q.R * .7]]) { if (Math.abs(u) < 1e-5) { if (o < l || o > h) b = -1; continue; } const p = (l - o) / u, r = (h - o) / u; a = Math.max(a, Math.min(p, r)); b = Math.min(b, Math.max(p, r)); }
        if (b > a && D < a + q.R * .5 && q.H > cy * (1 - (D - q.R * .6) / (b + .01)) * .97 && q.H > cy * (1 - D / Math.max(1, a + 30))) want = 0;
      }
      q.want = want; if (q.f !== want) { q.f = N.fresh ? want : want > q.f ? Math.min(1, q.f + dt * 3.2) : Math.max(0, q.f - dt * 4.5); const e = q.f * q.f * (3 - 2 * q.f); for (const o of q.n) set(o, e); }
    }
    N.fresh = false;
  }
  function build(g, W, id) {
    N = null; R.free = R.free || []; if (!isWide(W)) { scene.fog = null; camera.near = 4; camera.far = 6000; camera.updateProjectionMatrix(); return; }
    const S = sceneOf(id, W); N = { S, g, W, id, t: 0, fresh: true }; camera.near = 5; camera.far = 15000; camera.updateProjectionMatrix();
    N.sky = sky(g, S); scene.fog = new T3.Fog(0xffffff, S.fog[0], S.fog[1]);
    const [X0, Y0, X1, Y1] = S.region, mg = 80, small = TOUCH || Math.min(innerWidth, innerHeight) < 600, gm = (c, o) => { const m = withEnv(new T3.MeshStandardMaterial({ map: texOf(c), roughness: .95, ...o }), .3); R.mats.push(m); return m; };
    // beyond the drawn land, the same country in general
    { const c = canvas(512, 512), q = c.getContext('2d'); FAR[S.far.kind](q, 512, seeded(5), S.far); if (onMoon()) lunar(c, q, 26, 30, 30, 482, 482, 2, 40); const t = texOf(c); t.wrapS = t.wrapT = T3.RepeatWrapping; const k = S.far.tile || 620; t.repeat.set(24000 / k, 24000 / k); const m = withEnv(new T3.MeshStandardMaterial({ map: t, roughness: 1 }), .3); R.mats.push(m); const f = new T3.Mesh(new T3.PlaneGeometry(24000, 24000), m); f.rotation.x = -Math.PI / 2; f.position.set(S.w / 2, S.far.y || -2.2, S.h / 2); f.renderOrder = -3; if (!S.far.none) g.add(f); }
    if (S.sea) water(g, S);
    const rim = (cv, e) => { const q = cv.getContext('2d'), w = cv.width, h = cv.height; q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'destination-out'; for (const [a, b, c, d, x, y, ww, hh] of [[0, 0, e, 0, 0, 0, e, h], [w, 0, w - e, 0, w - e, 0, e, h], [0, 0, 0, e, 0, 0, w, e], [0, h, 0, h - e, 0, h - e, w, e]]) { const gr = q.createLinearGradient(a, b, c, d); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = gr; q.fillRect(x, y, ww, hh); } };
    const wide = paintLand(S, X0, Y0, X1, Y1, Math.min(2048, small ? 1500 : 2048) / Math.max(X1 - X0, Y1 - Y0), false); rim(wide, wide.width * .1); // fades into what's beyond
    const far = flatMesh(g, X0, Y0, X1, Y1, -.5, gm(wide, { transparent: true })); far.renderOrder = -2; far.material.polygonOffset = true; far.material.polygonOffsetFactor = 1; far.material.polygonOffsetUnits = 4; far.userData.layer = 'g';
    const px = Math.min(small ? 3.4 : 4.4, 1900 / Math.max(S.w + 2 * mg, S.h + 2 * mg)), own = paintLand(S, -mg, -mg, S.w + mg, S.h + mg, px, true); own.getContext('2d').setTransform(1, 0, 0, 1, 0, 0); rim(own, (mg - 8) * px); { const q = own.getContext('2d'), kx = wide.width / (X1 - X0), ky = wide.height / (Y1 - Y0); q.globalCompositeOperation = 'destination-over'; q.drawImage(wide, (-mg - X0) * kx, (-mg - Y0) * ky, (S.w + 2 * mg) * kx, (S.h + 2 * mg) * ky, 0, 0, own.width, own.height); } // its edge is the same picture as the land it lies on, so you can't see where it stops
    const near = flatMesh(g, -mg, -mg, S.w + mg, S.h + mg, 0, gm(own, S.sea ? { alphaTest: .5 } : {})); near.userData.layer = 'g'; R.pick.push(near); N.near = near;
    if (S.hills) hills(g, S); scenery(g, S); for (const f of S.extra) f(g, S); if (S.clouds && !onMoon()) clouds(g, S);
    FOLK.make(g, W, S); edge(g, S);
  }
  // how far you can build: a dashed line that only shows while you're laying something
  function edge(g, S) { const w = S.w, h = S.h, q = WT, P = [[q, q], [w - q, q], [w - q, h - q], [q, h - q], [q, q]].map(([x, y]) => new T3.Vector3(x, .5, y)), l = new T3.Line(new T3.BufferGeometry().setFromPoints(P), new T3.LineDashedMaterial({ color: 0xffffff, dashSize: 5, gapSize: 4, transparent: true, opacity: 0, toneMapped: false, fog: false })); l.computeLineDistances(); l.renderOrder = 3; g.add(l); N.edge = l; R.mats.push(l.material); }
  function hills(g, S) { // a ring of country that rises toward the horizon
    const H = S.hills, a = 120, b = 16, P = [], C = [], I = [], cx = S.w / 2, cz = S.h / 2, r = seeded(H.seed || 9), ph = [0, 1, 2, 3, 4, 5].map(() => r() * 6.28), cols = (H.cols || ['#7fae5c', '#93b866', '#6f9f55', '#a8b868']).map(lin), sand = lin(H.top || '#8fae7a'), q = new T3.Color();
    for (let j = 0; j <= b; j++) for (let i = 0; i < a; i++) { const t = i / a * Math.PI * 2, u = j / b, R0 = H.from + (H.to - H.from) * Math.pow(u, 1.7), n = .5 + .5 * (Math.sin(t * 3 + ph[0]) * .4 + Math.sin(t * 7 + ph[1] + u * 5) * .3 + Math.sin(t * 13 + ph[2] + u * 9) * .2 + Math.sin(t * 29 + ph[3]) * .1), y = H.h * Math.pow(u, 1.25) * n * (H.sharp ? 1 + .5 * Math.abs(Math.sin(t * 17 + ph[4])) : 1); P.push(cx + Math.cos(t) * R0, y - 2.6, cz + Math.sin(t) * R0); q.copy(cols[Math.floor((Math.sin(i * 1.7 + j * 2.9) * .5 + .5) * 3.99)]).lerp(sand, Math.min(1, y / H.h)); if (onMoon()) { const v = (q.r * .3 + q.g * .6 + q.b * .1) * .8; q.setRGB(v, v * .98, v * .96); } C.push(q.r, q.g, q.b); }
    for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const p = j * a + i, k = j * a + (i + 1) % a; I.push(p, k, p + a, k, k + a, p + a); } const geo = new T3.BufferGeometry(); geo.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new T3.Float32BufferAttribute(C, 3)); geo.setIndex(I); geo.computeVertexNormals(); const f = geo.attributes.normal; if (f.getY(a * 2) < 0) { geo.setIndex(I.map((v, i) => I[i - i % 3 + [0, 2, 1][i % 3]])); geo.computeVertexNormals(); }
    const m = withEnv(new T3.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: !H.smooth }), .3); R.mats.push(m); const h = new T3.Mesh(geo, m); h.frustumCulled = false; g.add(h);
  }
  function water(g, S) {
    const t = texOf((() => { const c = canvas(512, 512), q = c.getContext('2d'), r = seeded(3); q.fillStyle = S.sea.col || '#3f8fb8'; q.fillRect(0, 0, 512, 512); for (let k = 0; k < 520; k++) { const x = r() * 512, y = r() * 512, w = 8 + r() * 30, a = .05 + r() * .16; for (const dx of [-512, 0, 512]) { q.strokeStyle = r() < .6 ? `rgba(255,255,255,${a})` : `rgba(10,40,90,${a})`; q.lineWidth = 1 + r() * 2.4; q.beginPath(); q.ellipse(x + dx, y, w, 1.5 + r() * 3, 0, .2, 2.9); q.stroke(); } } return c; })()); t.wrapS = t.wrapT = T3.RepeatWrapping; const k = S.sea.tile || 90; t.repeat.set(24000 / k, 24000 / k);
    const m = withEnv(new T3.MeshStandardMaterial({ map: t, roughness: .16, metalness: .05 }), 1); R.mats.push(m); const w = new T3.Mesh(new T3.PlaneGeometry(24000, 24000), m); w.rotation.x = -Math.PI / 2; w.position.set(S.w / 2, S.sea.y, S.h / 2); w.receiveShadow = true; w.renderOrder = -4; g.add(w); R.anim.push(now => t.offset.set(Math.sin(now * .1) * .05, now * .02 % 1)); N.water = w;
  }
  function clouds(g, S) { // real ones, for when the slabs are taller than the weather
    const r = seeded(8), L = [], C = S.clouds; for (let k = 0; k < C.n; k++) { const x = S.w / 2 + (r() - .5) * C.span, y = S.h / 2 + (r() - .55) * C.span, h = C.h + (r() - .5) * C.h * .3, s = C.size * (.6 + r() * .9); for (let i = 0; i < 8; i++) { const a = r() * 6.28, d = s * r() * 1.5; L.push([x + Math.cos(a) * d * 1.3, h + (r() - .3) * s * .45, y + Math.sin(a) * d * .8, s * (.5 + r() * .6)]); } }
    const m = new T3.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, depthWrite: false, opacity: C.a || .8, emissive: lin('#8f9ab8'), emissiveIntensity: .25 }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\ndiffuseColor.a *= smoothstep( .1, .95, dot( normalize( normal ), normalize( vViewPosition ) ) );'); }; R.mats.push(m);
    const q = new T3.InstancedMesh(new T3.IcosahedronGeometry(1, 2), m, L.length); q.renderOrder = 9; q.frustumCulled = false; g.add(q); R.anim.push(now => { L.forEach(([x, y, z, s], i) => { const X = S.w / 2 + ((x - S.w / 2 + now * 1.6 + C.span / 2) % C.span + C.span) % C.span - C.span / 2; q.setMatrixAt(i, m4.makeScale(s, s * .5, s).setPosition(X, y, z)); }); q.instanceMatrix.needsUpdate = true; }); N.cloudM = m;
  }
  function frame(dt, now, o) {
    if (!N) return; N.t += dt; N.sky.now.value = now; makeWay(dt, now); if (N.fm) N.fm.emissiveIntensity = R.mood.lit * 1.5; const e = N.edge.material, a = o.drawing ? .8 : 0; if (e.opacity !== a) { e.opacity += (a - e.opacity) * Math.min(1, dt * 8); if (Math.abs(e.opacity - a) < .02) e.opacity = a; N.edge.visible = e.opacity > .01; }
    for (const q of N.S.movers) { // everyone else going about their day
      q.s = (q.s + q.v * dt * (o.panic ? 1.5 : 1)) % q.len; let i = 1; while (i < q.at.length - 1 && q.at[i] < q.s) i++; const t = (q.s - q.at[i - 1]) / Math.max(.01, q.at[i] - q.at[i - 1]), a = q.pts[i - 1], b = q.pts[i]; q.q.x = a[0] + (b[0] - a[0]) * t; q.q.y = a[1] + (b[1] - a[1]) * t; q.q.rot = Math.atan2(b[1] - a[1], b[0] - a[0]); if (q.q.kind === 'boat') q.q.z = N.S.sea.y; set(q.q, Math.min(1, q.s / 12, (q.len - q.s) / 12)); }
    FOLK.step(dt, now, o);
  }
  // colours of the air: called whenever the light changes
  function mood(m) { if (!N) { return; } const u = N.sky; u.top.value.copy(m.top); u.hor.value.copy(m.hor); u.sunC.value.copy(m.sun); u.star.value = Math.max(0, m.lit - .6); scene.fog.color.copy(m.hor); scene.background.copy(m.hor); if (N.cloudM) { N.cloudM.color.copy(m.sun).lerp(_mc.setRGB(1, 1, 1), .5).convertSRGBToLinear(); N.cloudM.emissive.copy(m.hor).convertSRGBToLinear(); } }
  const wet = (x, z) => !!(N && N.S.sea && x < 92 && z < 214); // over open water?
  return { build, frame, mood, paintLand, wet, get N() { return N; } };
})();

// A room on the moon: stars all the way round the house, and home in the distance. Placed for the view you start with.
function space(g) {
  const r = seeded(12), P = [], C = []; for (let k = 0; k < 1100; k++) { const u = r() * 2 - 1, a = r() * 6.283, s = Math.sqrt(1 - u * u), b = .3 + r() * r(); P.push(Math.cos(a) * s * 3600, u * 3600, Math.sin(a) * s * 3600); C.push(b, b * (.92 + r() * .08), b * (.88 + r() * .2)); }
  const geo = new T3.BufferGeometry(); geo.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new T3.Float32BufferAttribute(C, 3));
  const m = new T3.PointsMaterial({ size: 2.1, sizeAttenuation: false, vertexColors: true, depthWrite: false, toneMapped: false, fog: false }), stars = new T3.Points(geo, m); stars.frustumCulled = false; stars.renderOrder = -40; R.mats.push(m); g.add(stars);
  const tex = canvasTex('earth', 256, 256, c => {
    let q = c.createRadialGradient(128, 128, 96, 128, 128, 126); q.addColorStop(0, 'rgba(120,180,255,.75)'); q.addColorStop(1, 'rgba(120,180,255,0)'); c.fillStyle = q; c.fillRect(0, 0, 256, 256); c.beginPath(); c.arc(128, 128, 102, 0, 7); c.clip(); q = c.createRadialGradient(92, 88, 10, 128, 128, 120); q.addColorStop(0, '#4f9be8'); q.addColorStop(1, '#123a86'); c.fillStyle = q; c.fillRect(0, 0, 256, 256);
    const s = seeded(23), blob = (x, y, z, n, col) => { c.fillStyle = col; c.beginPath(); for (let k = 0; k <= 18; k++) { const a = k / 18 * 6.283, d = z * (.62 + .5 * Math.sin(a * 2 + n) * Math.sin(a * 3 + n * 2) + s() * .24); c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d * 1.15); } c.fill(); };
    blob(84, 92, 46, 1, '#5d9a48'); blob(104, 166, 34, 2.4, '#4f8c46'); blob(178, 104, 40, 4, '#b79a5c'); blob(184, 172, 24, 5, '#6a9a4a'); blob(128, 32, 26, 3, '#f4f8ff'); blob(128, 226, 30, 1.5, '#f4f8ff');
    for (let k = 0; k < 26; k++) { c.strokeStyle = `rgba(255,255,255,${.3 + s() * .45})`; c.lineWidth = 2 + s() * 7; c.lineCap = 'round'; const y = 40 + s() * 176, x = 20 + s() * 180; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 24, y - 10 + s() * 20, x + 30 + s() * 40, y + s() * 12 - 6); c.stroke(); }
    q = c.createRadialGradient(70, 62, 50, 92, 86, 138); q.addColorStop(0, 'rgba(4,8,26,0)'); q.addColorStop(.5, 'rgba(4,8,26,.3)'); q.addColorStop(.86, 'rgba(4,8,26,.9)'); q.addColorStop(1, 'rgba(4,8,26,.95)'); c.fillStyle = q; c.fillRect(0, 0, 256, 256);
  });
  const e = new T3.Sprite(new T3.SpriteMaterial({ map: tex, depthWrite: false, toneMapped: false, fog: false })), D = 2800, v = new T3.Vector3(), k = Math.tan(camera.fov * Math.PI / 360) * D, tall = camera.aspect < 1; R.mats.push(e.material); camera.updateMatrixWorld(); v.set((tall ? .6 : -.74) * k * camera.aspect, (tall ? -.36 : .18) * k, -D).applyMatrix4(camera.matrixWorld); e.position.copy(v); e.scale.setScalar(k * (tall ? .34 : .5)); e.renderOrder = -39; g.add(e);
}

// what the land looks like past the edge of the drawn part: one tile, repeated to the horizon
const FAR = {
  fields(c, s, r, o) { c.fillStyle = o.col; c.fillRect(0, 0, s, s); const C = o.cols || ['#8fb862', '#7aa851', '#a9bf6a', '#c4b866', '#6f9c4e', '#98b45c']; let y = 0; while (y < s) { const h = Math.min(s - y, 50 + r() * 80); let x = 0; while (x < s) { const w = Math.min(s - x, 50 + r() * 110); c.fillStyle = C[Math.floor(r() * C.length)]; c.fillRect(x, y, w, h); if (r() < .5) { c.fillStyle = 'rgba(40,60,20,.08)'; for (let k = 0; k < w; k += 8) c.fillRect(x + k, y, 3, h); } c.strokeStyle = 'rgba(40,80,35,.5)'; c.lineWidth = 2.5; c.strokeRect(x, y, w, h); x += w; } y += h; } },
  lawn(c, s, r, o) { c.fillStyle = o.col; c.fillRect(0, 0, s, s); for (let k = 0; k < 2600; k++) { c.fillStyle = k % 2 ? 'rgba(40,110,40,.1)' : 'rgba(220,240,140,.1)'; c.fillRect(r() * s, r() * s, 5, 5); } },
  sand(c, s, r, o) { c.fillStyle = o.col; c.fillRect(0, 0, s, s); for (let k = 0; k < 2200; k++) { c.fillStyle = ['rgba(255,235,190,.16)', 'rgba(130,80,40,.1)', 'rgba(110,120,60,.22)'][k % 3]; const z = k % 3 === 2 ? 5 : 4; c.beginPath(); c.ellipse(r() * s, r() * s, z, z * .7, 0, 0, 7); c.fill(); } },
  town(c, s, r, o) { c.fillStyle = o.col; c.fillRect(0, 0, s, s); const n = o.n || 8, u = s / n, C = o.cols || ['#cbbfae', '#b9ae9e', '#d8cdb8', '#a8a49a', '#c8a890']; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { if (r() < (o.green || .12)) { c.fillStyle = o.park || '#8fb06a'; c.fillRect(i * u + 3, j * u + 3, u - 6, u - 6); continue; } for (let k = 0; k < 4; k++) { c.fillStyle = C[Math.floor(r() * C.length)]; c.fillRect(i * u + 4 + (k % 2) * (u / 2 - 2), j * u + 4 + (k >> 1) * (u / 2 - 2), u / 2 - 7, u / 2 - 7); c.fillStyle = 'rgba(20,16,40,.3)'; c.fillRect(i * u + 4 + (k % 2) * (u / 2 - 2) + u / 2 - 7, j * u + 2 + (k >> 1) * (u / 2 - 2), 4, u / 2 - 7); } } },
};

// ---------- the fifteen places ----------
// Coordinates are the board's own: 0, 0 is its far left corner, and everything outside it is out of bounds but really there.
const INF = [-9999, -9999, 19998, 19998];
const SCENE = {
  breakout(S) { // the garden on the other side of the wall, at the size it looks from the floor
    S.region = [-760, -900, 1160, 760]; S.far = { col: '#7db552', kind: 'lawn', tile: 900, y: -1.6 }; S.fog = [1100, 7000];
    S.draw(p => {
      p.grass(...INF, '#7db552', { blade: 5.5, size: 110 });
      for (let k = 0; k < 9; k++) p.dot(262 + k * 46 + Math.sin(k * 2) * 12, 122 - k * 21, 19 + (k % 3) * 3, 14 + (k % 2) * 3, k % 2 ? '#cfc8b8' : '#ddd6c6', k);
      p.rect(204, -2, 15, 180, '#b98a58'); p.speck(204, -2, 15, 180, .12, ['#8a5f38', '#d0a070', '#6a4526'], 1.6);
      for (const [x, y] of [[330, 40], [420, 190], [-60, 70], [-120, -40], [90, 250], [250, 260], [300, -70], [150, -60], [-50, 210]]) for (let k = 0; k < 5; k++) { const a = k * 1.257; p.dot(x + Math.cos(a) * 3, y + Math.sin(a) * 3, 2.4, 2.4, '#fffdf4'); if (k === 4) p.dot(x, y, 2, 2, '#ffd02e'); }
      const cols = ['#f7dca0', '#f3d08a', '#f9e4b4', '#f0c97e'], u = 22; p.inside(0, 0, 204, 176, () => { for (let i = 0; i < 10; i++) for (let j = 0; j < 9; j++) p.rect(i * u, j * u, u, u, cols[(i + j * 2) % 4]); p.c.strokeStyle = 'rgba(160,100,30,.3)'; p.c.lineWidth = .8; for (let i = 0; i < 10; i++) for (let j = 0; j < 9; j++) p.c.strokeRect(i * u, j * u, u, u); }); p.speck(0, 0, 204, 176, .07, ['rgba(255,255,255,.14)', 'rgba(150,90,20,.07)'], .8);
    });
    S.fence([[700, -900], [700, 760]], 1.3, { col: '#fffaf0', each: .14 }); S.fence([[-500, -640], [700, -640]], 1.3, { col: '#fffaf0', each: .14 });
    S.tree(520, -330, 9); S.tree(-420, -430, 8); S.tree(430, 470, 7); S.house(1500, -500, 0, { w: 12 }); S.house(-300, -1700, 0); S.house(1100, -1900, 0); S.tree(980, -1100, 10); S.tree(300, -1300, 9);
  },
  frontyard(S) { // our own front garden, looking out at the street
    S.region = [-900, -1250, 1140, 800]; S.far = { col: '#86b65c', kind: 'lawn', tile: 900, y: -1.8 }; S.fog = [1300, 8000]; const U = S.U, road = [[-2400, -230], [2600, -230]];
    S.draw(p => { p.grass(...INF, '#82ba52', { mow: 20, blade: 2, size: 70 }); });
    S.road(road, 8 * U, { walk: 1.6, edge: false });
    S.draw(p => {
      p.pave(104, -60, 28, 700, 9, '#e0cfae', '#d4bf98'); p.rect(-330, -60, 150, 700, '#c9c4ba'); p.rect(420, -60, 150, 700, '#c9c4ba'); p.grass(60, 236, 34, 14, '#6a4a30', { plain: 1 });
      for (let k = 0; k < 26; k++) { const a = k * 2.4, q = 3 + k * .5; p.dot(122 + Math.cos(a) * q, 104 + Math.sin(a) * q, 2.6, 2.2, k % 2 ? '#7a5230' : '#9a6f45'); }
      p.speck(140, -14, 96, 14, .3, ['#ff7f9c', '#ffd02e', '#fffaf0', '#4f9a45'], 2.4); p.speck(0, -14, 96, 14, .3, ['#ff7f9c', '#ffd02e', '#fffaf0', '#4f9a45'], 2.4);
    });
    S.fence([[-170, -10], [98, -10]], 1, { col: '#fffdf6', each: .5 }); S.fence([[138, -10], [410, -10]], 1, { col: '#fffdf6', each: .5 }); S.fence([[-60, -10], [-60, 420]], 1, { col: '#fffdf6', each: .5 }); S.fence([[300, -10], [300, 420]], 1, { col: '#fffdf6', each: .5 });
    for (const [x, c] of [[-760, '#e8d8c0'], [-250, '#c9d8d0'], [240, '#f2d9b8'], [760, '#dfe6ea'], [1280, '#f4ead8']]) S.house(x, -790, 0, { col: c, garage: true }); for (const x of [-700, 60, 640, 1300]) S.house(x, -1500, 0); S.house(-620, 620, 0); S.house(860, 620, 0); S.house(118, 780, 0, { col: '#5f7cc8', roof: '#c9503e', w: 15 });
    for (const [x, y, h] of [[-130, -44, 6], [340, -44, 6.4], [-520, -520, 8], [520, -540, 9], [40, -560, 7], [-140, 300, 5], [420, 260, 7], [1000, -520, 8], [-420, 60, 7]]) S.tree(x, y, h);
    S.car(30, -128, 0, { col: '#3f7fd6' }); S.car(520, -330, Math.PI, { col: '#f3b63a' }); S.car(-255, 300, Math.PI / 2, { col: '#aab4bc' }); S.traffic([[-2400, -290], [2600, -290]], 3, 24);
    S.people(1, 160, 12, 40, 12, { kid: 1 }); S.people(1, 60, 20, 30, 50, { kid: 1 }); S.people(2, -300, -80, 800, 18); S.people(1, 196, 200, 30, 30);
  },
  backyard(S) {
    S.region = [-700, -900, 940, 800]; S.far = { col: '#7fae5c', kind: 'lawn', tile: 700, y: -1.8 }; S.fog = [1100, 6500]; const U = S.U;
    S.draw(p => {
      p.grass(...INF, '#7cb850', { mow: 14, size: 60, blade: 1.3 }); for (const x of [-270, 268]) p.grass(x, -10, 240, 700, x < 0 ? '#88bc58' : '#74ae4c', { size: 60 }); p.grass(-700, -430, 1700, 410, '#84b854', { mow: 20 });
      p.pave(0, 238, 236, 190, 9, '#e0cfae', '#d4bf98'); p.dot(118, 98, 16, 15, '#8a6038'); p.speck(103, 84, 30, 28, .2, ['#7a5230', '#b58a5a'], 1.1);
      for (let k = 0; k < 9; k++) p.dot(90 + Math.sin(k * .8) * 7, 226 - k * 17, 7, 4.6, k % 2 ? '#d9cdb4' : '#cfc2a6', k); p.rect(84, 52, 9, 34, '#8a5f3a'); p.speck(84, 52, 9, 34, .3, ['#6a4526', '#a87c50'], 1);
      p.pave(300, 60, 150, 110, 9, '#c9b8a0', '#bfae94'); p.dot(-150, 130, 52, 40, '#5fb4d8'); p.dot(-150, 130, 45, 33, '#8fd4ec');
    });
    S.fence([[-16, -12], [252, -12]], 1.8, { each: 1.6 }); S.fence([[-16, -12], [-16, 440]], 1.8, { each: 1.6 }); S.fence([[252, -12], [252, 440]], 1.8, { each: 1.6 }); S.fence([[-620, -12], [-16, -12]], 1.8, { each: 2.4 }); S.fence([[252, -12], [900, -12]], 1.8, { each: 2.4 });
    for (const [x, y] of [[-360, -300], [-60, -320], [230, -300], [520, -320], [820, -300], [-420, 520], [700, 520], [-560, -760], [-200, -780], [160, -760], [480, -780], [860, -760], [30, -1300], [-500, -1250], [600, -1250]]) S.house(x, y, 0); S.house(118, 580, 0, { col: '#5f7cc8', roof: '#c9503e', w: 14 });
    for (const [x, y, h] of [[-60, -90, 6], [300, -110, 7], [-230, -60, 5], [560, -90, 6], [-90, 260, 5], [330, 300, 6], [110, -150, 5], [-420, 200, 7], [520, 220, 7], [700, -560, 8], [-300, -560, 8], [80, -560, 7]]) S.tree(x, y, h);
    S.people(1, 150, 220, 60, 40); S.people(1, 30, 210, 40, 30); S.people(2, -200, 40, 150, 200); S.people(2, 290, 40, 200, 200, { kid: .5 });
  },
  parking(S) {
    S.region = [-720, -760, 960, 780]; S.far = { col: '#c4b8a4', kind: 'town', tile: 900, y: -1.8, green: .3 }; S.fog = [1000, 6000]; const U = S.U, bays = [34.5, 67, 101, 136, 170, 202];
    S.draw(p => {
      p.grass(...INF, '#86b25e'); p.tar(-430, -20, 1100, 372, '#676c78'); p.pave(-430, -32, 1100, 30, 6); p.c.fillStyle = '#f6f2e6'; for (const x of bays) p.rect(x - .7, 12, 1.4, 50, '#f6f2e6'); p.rect(34, 61, 169, 1.4, '#f6f2e6');
      for (let k = 0; k < 4; k++) p.rect(184, 148 + k * 30.3, 40, 1.4, '#f6f2e6'); p.rect(223, 148, 1.4, 91, '#f6f2e6');
      for (const x0 of [-410, 270]) for (const y0 of [12, 130, 230]) { for (let k = 0; k <= 11; k++) p.rect(x0 + k * 33, y0, 1.4, 48, '#f6f2e6'); p.rect(x0, y0 + 48, 364, 1.4, '#f6f2e6'); }
      for (const [x, y, a] of [[56, 150, 0], [156, 128, Math.PI], [-60, 110, 0], [250, 120, Math.PI]]) { p.c.save(); p.c.translate(x, y); p.c.rotate(a); p.line([[0, 14], [0, -8]], 2, '#f6f2e6'); p.line([[-5, -3], [0, -10], [5, -3]], 2, '#f6f2e6'); p.c.restore(); }
      for (let k = 0; k < 10; k++) { p.c.save(); p.c.translate(104 + k * 3.6, 134); p.c.transform(1, 0, -.6, 1, 0, 0); p.c.fillStyle = '#f3c63a'; p.c.fillRect(0, 0, 1.8, 26); p.c.restore(); } for (let k = 0; k < 16; k++) p.dot(-380 + p.r() * 1000, 70 + p.r() * 220, 4 + p.r() * 6, 3 + p.r() * 4, 'rgba(25,20,35,.2)', p.r() * 3);
    });
    S.road([[-1800, 400], [2000, 400]], 9 * U, { walk: 2, edge: false });
    { const g = S.group(118, -112, 250, 7 * U); S.box(118, -112, 62 * U, 19 * U, 7 * U, { g, side: 'grid', col: '#ffe9c8', floor: 7, bay: 4 }); S.put('box', { g, x: 118, y: -28, w: 26 * U, d: 3 * U, h: 1.1 * U, z: 4 * U, side: 'plain', top: 'plain', col: '#e2402a', rep: [1, 1, 1] }); S.put('box', { g, x: 118, y: -32.5, w: 22 * U, d: .6 * U, h: 2.6 * U, z: 5.3 * U, side: 'marquee', top: 'plain', col: '#ffffff', rep: [3, 1, 1] }); for (let k = 0; k < 4; k++) S.put('box', { g, x: -60 + k * 110, y: -130, w: 4 * U, d: 3 * U, h: 1.6 * U, z: 7 * U, side: 'metal', top: 'flat', col: '#aeb6bd', rep: [2, 2, 1] }); }
    for (const x0 of [-410, 270]) for (const y0 of [12, 130, 230]) for (let k = 0; k < 11; k++) if (S.r() < .62) S.car(x0 + 16.5 + k * 33, y0 + 25, S.r() < .5 ? Math.PI / 2 : -Math.PI / 2); S.car(18.5, 37, Math.PI / 2, { over: 1 });
    for (const [x, y] of [[-30, 100], [262, 90], [-240, 100], [470, 100], [-30, 330], [262, 330]]) { const g = S.group(x, y, 4, 8 * U); S.cyl(x, y, 2.4, 8 * U, { g, col: '#8f98a0' }); S.put('box', { g, x, y, w: 3 * U, d: .8 * U, h: 1.4, z: 8 * U, side: 'plain', top: 'plain', col: '#5a626a', rep: [1, 1, 1] }); }
    for (let k = 0; k < 9; k++) S.tree(-560 + k * 150, 350, 5 + k % 3); for (let k = 0; k < 8; k++) S.tree(-540 + k * 170, -240, 7 + k % 3);
    for (let k = 0; k < 9; k++) { S.house(-620 + k * 180, 520, 0); S.house(-560 + k * 180, -380, 0); S.house(-620 + k * 190, -640, 0); } S.traffic([[-1800, 384], [2000, 384]], 9, 34); S.traffic([[2000, 416], [-1800, 416]], 8, 34);
    S.people(4, 10, 70, 210, 40); S.people(4, 20, 130, 160, 110); S.people(5, -60, -26, 360, 16); S.people(5, -300, 80, 260, 40); S.people(5, 280, 80, 260, 40);
  },
  stones(S) {
    S.region = [-760, -900, 1010, 800]; S.far = { col: '#8cb060', kind: 'fields', tile: 1100, y: -3.5 }; S.fog = [900, 5600]; S.sky.clouds = .85; S.hills = { from: 760, to: 6000, h: 520, seed: 12, top: '#9db48a', cols: ['#84ae5e', '#97b968', '#789f58', '#aeb968'] }; const U = S.U;
    S.draw(p => {
      p.grass(...INF, '#86b060', { size: 70 }); for (const [a, c] of [[[[-760, -520], [-180, -560], [-120, -260], [-760, -210]], '#b9b964'], [[[420, -760], [1010, -700], [1010, -330], [470, -300]], '#c9b866'], [[[440, 60], [1010, 20], [1010, 360], [520, 380]], '#9abf62'], [[[-760, 60], [-170, 80], [-200, 360], [-760, 400]], '#a3b85c'], [[[-100, -880], [360, -900], [380, -620], [-60, -600]], '#7ea456']]) { p.poly(a, c); p.line(a, 7, 'rgba(60,90,40,.55)', { loop: true }); }
      p.c.save(); p.c.globalAlpha = .65; p.line([[20, 330], [60, 262, 70, 216]], 11, '#d6c896'); p.c.restore(); p.c.strokeStyle = 'rgba(214,200,150,.6)'; p.c.lineWidth = 17; p.c.beginPath(); p.c.arc(136, 126, 82, 0, 7); p.c.stroke(); p.speck(-200, -200, 660, 700, .012, ['rgba(255,255,255,.5)', 'rgba(255,220,80,.6)', 'rgba(220,120,180,.45)'], 1.3); p.rect(24, 178, 54, 46, 'rgba(214,200,150,.85)');
    });
    S.road([[-1600, 420], [-200, 372], [60, 345], [320, 372], [1900, 440]], 5.5 * U, { walk: 0, col: '#7f8088' }); S.draw(p => p.poly([[-60, 318], [40, 312], [50, 350], [-60, 362]], '#b9ab8c'));
    S.car(-20, 334, .1, { len: 10.5, tall: 1.25, col: '#fffaf0' }); S.car(-62, 342, .1, { col: '#e2402a' }); S.car(26, 322, .1, { col: '#3f7fd6' });
    for (let k = 0; k < 64; k++) { const a = S.r() * 6.28, q = 260 + S.r() * 560; S.tree(128 + Math.cos(a) * q, 130 + Math.sin(a) * q, S.ri(6, 11)); } for (let k = 0; k < 26; k++) S.tree(560 + S.r() * 190, -470 + S.r() * 140, S.ri(7, 12)); for (let k = 0; k < 26; k++) S.tree(-520 + S.r() * 190, -90 + S.r() * 140, S.ri(7, 12));
    for (let k = 0; k < 11; k++) S.house(-420 + (k % 6) * 74 + S.r() * 20, -760 + Math.floor(k / 6) * 90, S.r() * .6, { garage: false }); { const g = S.group(-210, -640, 40, 26 * U); S.box(-210, -640, 9 * U, 18 * U, 8 * U, { g, side: 'arch', col: '#d9d2c0' }); S.gable(-210, -640, 10 * U, 18 * U, 5 * U, 8 * U, { g, col: '#6a7088' }); S.put('box', { g, x: -210, y: -570, w: 6 * U, d: 6 * U, h: 18 * U, side: 'stone', top: 'flat', col: '#d9d2c0', rep: [1, 1, 3] }); S.put('cone', { g, x: -210, y: -570, w: 8 * U, d: 8 * U, h: 9 * U, z: 18 * U, side: 'slate', top: 'slate', col: '#5f6a80', rep: [2, 2, 1] }); }
    S.people(7, 96, 90, 80, 80); S.people(4, 30, 226, 50, 30); S.people(3, 150, 224, 80, 40);
  },
  roadside(S) { // a strip of highway in the desert, late in the day
    S.region = [-860, -900, 1110, 860]; S.far = { col: '#dcb078', kind: 'sand', tile: 800, y: -3 }; S.fog = [1300, 8500]; S.sky.clouds = .28; S.hills = { from: 1500, to: 7000, h: 300, seed: 4, sharp: 1, top: '#b8765a', cols: ['#d6a670', '#cf9a66', '#dcb07c', '#c68f60'] }; const U = S.U;
    S.draw(p => {
      p.rect(...INF, '#dcb078'); p.mottle(...INF, ['rgba(150,90,50,.13)', 'rgba(255,235,190,.16)', 'rgba(190,120,70,.12)'], 90); p.speck(...INF, .035, ['rgba(120,80,45,.35)', 'rgba(255,240,205,.4)', 'rgba(150,110,70,.35)'], 1.3);
      for (let k = 0; k < 190; k++) { const x = -860 + p.r() * 1970, y = -900 + p.r() * 1760, q = 2 + p.r() * 4; p.dot(x + 2, y - 1.5, q * 1.2, q * .8, 'rgba(70,40,40,.25)'); p.dot(x, y, q, q * .8, p.pick(['#8f9a5a', '#a3a566', '#7f8a52', '#b3a468'])); }
      p.poly([[6, 78], [70, 74], [236, 84], [244, 300], [10, 304]], '#c9a47a'); p.mottle(6, 74, 238, 230, ['rgba(110,80,60,.16)', 'rgba(255,235,200,.14)'], 30); p.tar(146, 76, 92, 34, '#8a8078'); p.tar(60, 104, 34, 106, '#8a8078'); for (let k = 0; k < 7; k++) p.rect(60, 108 + k * 16, 26, 1, '#f4ecd0');
    });
    S.road([[-2600, 352], [2900, 352]], 11 * U, { walk: 0, col: '#6a6668', edge: 1, paint: '#f4ecd0', mid: '#f2b53a' }); S.draw(p => { p.tar(92, 296, 30, 24, '#8a8078'); });
    for (let k = -4; k < 9; k++) { const x = k * 150 + 40, y = 408, g = S.group(x, y, 5, 9 * U); S.cyl(x, y, 2, 9 * U, { g, side: 'plank', col: '#7a5a40' }); S.put('box', { g, x, y, w: 1.4, d: 2.6 * U, h: 1.4, z: 8 * U, side: 'plank', top: 'plain', col: '#7a5a40', rep: [1, 1, 1] }); }
    const cactus = (x, y, m) => { const h = m * U, g = S.group(x, y, h * .3, h), c = S.pick(['#5f8a4e', '#6a9656', '#557f48']); S.cyl(x, y, h * .17, h, { g, side: 'hedge', col: c }); S.put('cyl', { g, x: x + h * .2, y, w: h * .12, d: h * .12, h: h * .4, z: h * .42, side: 'hedge', top: 'hedge', col: c, rep: [2, 2, 1] }); S.put('box', { g, x: x + h * .11, y, w: h * .2, d: h * .1, h: h * .1, z: h * .4, side: 'hedge', top: 'hedge', col: c, rep: [1, 1, 1] }); S.put('cyl', { g, x: x - h * .19, y, w: h * .11, d: h * .11, h: h * .3, z: h * .56, side: 'hedge', top: 'hedge', col: c, rep: [2, 2, 1] }); S.put('box', { g, x: x - h * .1, y, w: h * .19, d: h * .09, h: h * .09, z: h * .54, side: 'hedge', top: 'hedge', col: c, rep: [1, 1, 1] }); };
    for (let k = 0; k < 46; k++) { const a = S.r() * 6.28, q = 190 + Math.pow(S.r(), 1.4) * 800, x = 125 + Math.cos(a) * q, y = 130 + Math.sin(a) * q; if (Math.abs(y - 352) < 60) continue; cactus(x, y, S.ri(3, 6.5)); }
    for (const [x, y, w, h] of [[-1500, -2600, 1100, 520], [400, -3300, 1500, 640], [2400, -2100, 900, 460], [-3000, -800, 1200, 540], [3300, 300, 1300, 560], [-700, -3900, 700, 760], [1500, -3900, 560, 700]]) { const g = S.group(x, y, w / 2, h); S.put('cyl', { g, x, y, w, d: w * .7, h, side: 'plain', top: 'plain', col: '#b56a4c', rep: [1, 1, 1] }); S.put('cyl', { g, x, y, w: w * 1.5, d: w * 1.15, h: h * .42, side: 'plain', top: 'plain', col: '#c98a62', rep: [1, 1, 1] }); }
    S.traffic([[-2600, 334], [2900, 334]], 5, 52); S.traffic([[2900, 370], [-2600, 370]], 5, 52); S.traffic([[-2600, 334], [2900, 334]], 2, 46, { len: 13, tall: .85, col: '#e8e2d6' }); S.car(66, 246, .3); S.car(-60, 200, 1.2, { col: '#8a5a44' });
    S.people(3, 62, 116, 22, 84); S.people(3, 30, 62, 60, 16); S.people(3, 150, 78, 80, 20); S.people(4, 90, 130, 90, 120);
  },
  home(S) { // the same street, from higher up
    S.region = [-760, -860, 1010, 840]; S.far = { col: '#8fb06a', kind: 'town', tile: 720, y: -3, green: .5, cols: ['#b9a088', '#c8b8a0', '#a8705a', '#8fa0a8', '#b58a70'], park: '#7fae58', n: 9 }; S.fog = [900, 5200]; S.hills = { from: 2200, to: 7000, h: 420, seed: 3, cols: ['#7fa46a', '#8cad72', '#779c66', '#98b078'] }; const U = S.U, st = [[-2000, 280], [2400, 280]];
    S.draw(p => p.grass(...INF, '#7fb656', { mow: 12 })); const ys = [-700, -430, -170], xs = [-340, 590];
    S.road(st, 7 * U, { edge: false }); for (const y of ys) S.road([[-2000, y], [2400, y]], 7 * U); S.road([[-2000, 540], [2400, 540]], 7 * U); for (const x of xs) { S.road([[x, -1800], [x, 1900]], 7 * U); for (const y of [...ys, 280, 540]) S.draw(p => p.cross(x, y, 7 * U + 1)); }
    S.draw(p => { p.rect(100, 136, 18, 124, '#d8cdb8'); p.rect(72, 104, 11, 156, '#d8cdb8'); p.rect(194, 98, 11, 162, '#d8cdb8'); for (let k = 0; k < 11; k++) { p.rect(72, 108 + k * 15, 11, 1, 'rgba(90,70,40,.16)'); p.rect(194, 108 + k * 15, 11, 1, 'rgba(90,70,40,.16)'); } p.pave(158, 142, 76, 58, 8, '#e6dcc8', '#dccfb4'); });
    const drive = (x, y0, y1) => S.draw(p => p.rect(x - 7, Math.min(y0, y1), 14, Math.abs(y1 - y0), '#d2cab8'));
    for (const x of [-700, -585, -470, -225, -105, 360, 480, 705, 830, 950]) { S.house(x, 70, 0); drive(x + 24, 110, 262); S.house(x, 372, Math.PI); drive(x - 20, 298, 340); if (S.r() < .6) S.car(x + 24, 150 + S.r() * 60, Math.PI / 2); } for (const x of [10, 130, 250]) { S.house(x, 372, Math.PI); drive(x - 20, 298, 340); }
    for (let k = 0; k < 15; k++) { const x = -700 + k * 120; if (Math.abs(x + 340) < 56 || Math.abs(x - 590) < 56) continue; for (const [y, a] of [[-98, 0], [-244, Math.PI], [-356, 0], [-505, Math.PI], [-622, 0], [-775, Math.PI], [462, 0], [618, Math.PI]]) if (S.r() < .92) S.house(x + S.ri(-8, 8), y, a); }
    for (let k = 0; k < 170; k++) { const x = S.ri(-740, 990), y = S.ri(-840, 820); if ([...ys, 280, 540].some(v => Math.abs(v - y) < 34) || xs.some(v => Math.abs(v - x) < 34)) continue; S.tree(x, y, S.ri(5, 9)); } for (let k = 0; k < 20; k++) { S.tree(-700 + k * 88, 250, S.ri(4, 6)); S.tree(-660 + k * 88, 312, S.ri(4, 6)); }
    for (const [x, c] of [[-150, '#e2402a'], [330, '#3f7fd6'], [420, '#fffaf0'], [-430, '#2fa36b']]) S.car(x, 268, 0, { col: c }); for (const y of [...ys, 540]) { S.traffic([[-2000, y - 8], [2400, y - 8]], 4, 28); S.traffic([[2400, y + 8], [-2000, y + 8]], 4, 28); }
    S.people(7, 20, 244, 210, 16); S.people(4, 20, 118, 130, 110); S.people(3, 160, 146, 70, 50); S.people(8, -240, 246, 200, 14); S.people(8, 270, 246, 260, 14); S.people(8, -60, 298, 380, 12);
  },
  funfair(S) { // a field outside town, at dusk, with everything lit
    S.region = [-740, -860, 990, 840]; S.far = { col: '#5f7a50', kind: 'fields', tile: 620, y: -3, cols: ['#6a8a52', '#5f7e4a', '#7f8a54', '#8a8a58', '#567648'] }; S.fog = [700, 4600]; S.sky.clouds = .6; S.hills = { from: 1300, to: 6000, h: 380, seed: 21, cols: ['#5d7a52', '#6a8458', '#55724c', '#747f58'] }; const U = S.U;
    S.draw(p => {
      p.grass(...INF, '#6f9a58'); p.grass(-740, -860, 1730, 560, '#68904f'); p.poly([[290, 20], [640, 0], [660, 300], [300, 310]], '#8a9a5c'); for (let k = 0; k < 9; k++) p.line([[300, 40 + k * 30], [650, 24 + k * 31]], 7, 'rgba(120,100,70,.35)');
      const c = '#cbb488'; for (const [pts, lw] of [[[[20, 340], [60, 262], [56, 180], [44, 110], [44, 70]], 20], [[[44, 120], [104, 104], [236, 104], [300, 110]], 26], [[[60, 268], [180, 272], [204, 236], [204, 150], [180, 130]], 18], [[[92, 70], [92, 100]], 16], [[[178, 60], [178, 90]], 16], [[[-60, 110], [44, 110]], 18]]) p.line(pts, lw, c, { cap: 'round' }); p.speck(-60, -20, 380, 360, .03, ['rgba(255,230,170,.25)', 'rgba(255,120,120,.3)', 'rgba(40,30,20,.2)', 'rgba(255,255,255,.25)'], 1.2);
    });
    S.road([[-1800, 380], [2000, 360]], 7 * U, { walk: 1 }); S.road([[-1800, -330], [2000, -350]], 7 * U, { walk: 2 }); S.road([[700, -1400], [690, 1400]], 7 * U, { walk: 2 });
    for (let j = 0; j < 9; j++) for (let i = 0; i < 24; i++) if (S.r() < .7) S.car(306 + i * 14, 34 + j * 30.6 + (i * -.7) + 8, .0 + (S.r() < .5 ? Math.PI : 0) + Math.PI / 2, {});
    for (const [x, y, w, c] of [[-60, 40, 26, '#ffffff'], [-90, 170, 34, '#ffffff'], [-50, 250, 22, '#ffe9a0'], [-150, 90, 24, '#bfe0ff'], [90, -46, 30, '#ffffff'], [200, -50, 26, '#ffd0e0'], [-20, -60, 24, '#c8f0c8']]) { const g = S.group(x, y, w / 2, w * .75); S.cyl(x, y, w, w * .3, { g, side: 'stripes', col: c, rep: [3, 3, 1] }); S.put('cone', { g, x, y, w: w * 1.15, d: w * 1.15, h: w * .5, z: w * .3, side: 'stripes', top: 'stripes', col: c, rep: [3, 3, 1] }); }
    for (let k = 0; k < 15; k++) { S.row(-700 + k * 110, -300, -612 + k * 110, -300, {}); S.row(-700 + k * 110, -372, -612 + k * 110, -372, {}); if (k % 3) S.row(-700 + k * 110, -450, -612 + k * 110, -450, {}); S.row(-700 + k * 110, -540, -612 + k * 110, -540, {}); } S.blocks(-700, -860, 900, -590, 60, 44, 16, 16, { tiles: ['sash', 'brickWin', 'ribbon'] });
    for (let k = 0; k < 120; k++) { const x = S.ri(-720, 970), y = S.ri(-280, 820); if ((x > 284 && x < 670 && y > -10 && y < 320) || (x > -190 && x < 280 && y < 340) || Math.abs(y - 370) < 24 || Math.abs(x - 695) < 20) continue; S.tree(x, y, S.ri(6, 11)); } S.traffic([[-1800, -337], [2000, -357]], 12, 36); S.traffic([[2000, -343], [-1800, -323]], 12, 36); S.traffic([[-1800, 384], [2000, 364]], 8, 36);
    S.people(26, 30, 90, 200, 50); S.people(14, 60, 250, 130, 24); S.people(12, 60, 140, 110, 70); S.people(10, 30, 66, 40, 60); S.people(18, -130, 60, 110, 180); S.people(14, 250, 90, 60, 90);
  },
  terrace(S) {
    S.region = [-700, -800, 950, 840]; S.far = { col: '#a8b48c', kind: 'town', tile: 520, y: -3, green: .22, cols: ['#a8604c', '#b87a5c', '#9a5a50', '#8a7a78', '#c09078'], n: 9 }; S.fog = [800, 4600]; S.hills = { from: 2000, to: 7000, h: 430, seed: 17, cols: ['#86a070', '#93a87a', '#7d9868', '#9fa880'] }; const U = S.U, o = { each: 12, d: 13, h: 6.6, q: 3.4 };
    S.draw(p => { p.grass(...INF, '#86b25c', { size: 40 }); p.pave(28, 62, 42, 184, 3.2, '#dad4c6', '#d2cbba'); p.pave(96, 19, 90, 36, 3.2, '#dad4c6', '#d2cbba'); p.pave(38, 244, 22, 900, 3.2, '#dad4c6', '#d2cbba'); });
    S.road([[92, 1500], [92, 96], [1500, 96]], 15, { walk: 3 }); S.road([[92, 96], [-1400, 96]], 15, { walk: 3 }); for (const x of [-74, -194, -314, -434, -554]) S.road([[x, -1500], [x, 1500]], 12, { walk: 2.6 }); for (const x of [334, 454, 574, 694]) S.road([[x, 96], [x, 1500]], 12, { walk: 2.6 }); for (const y of [-64, -184, -304, -424, -544]) S.road([[92, y], [1400, y]], 12, { walk: 2.6 }); S.road([[92, 96], [92, -1500]], 15, { walk: 3 }); S.draw(p => { p.cross(92, 96, 15); for (const x of [-74, -194, -314, -434, -554, 334, 454, 574, 694]) p.cross(x, 96, 15); });
    S.draw(p => { p.zebra(82, 236, 20, 12, 5); p.pave(112, 116, 84, 58, 7, '#dcd2bd', '#d0c4aa'); p.line([[112, 250], [160, 190, 246, 236]], 5, 'rgba(214,196,150,.95)'); });
    for (const x of [-34, -114, -154, -234, -274, -354, -394, -474, -514, -594]) { S.row(x, -780, x, 72, o); S.row(x, 122, x, 820, o); } for (const x of [294, 374, 414, 494, 534, 614, 654, 734]) S.row(x, 126, x, 820, o); for (const y of [-24, -104, -144, -224, -264, -344, -384, -464, -504]) S.row(118, y, 900, y, o); for (const y of [340, 420, 460, 540]) S.row(116, y, 270, y, o); S.row(278, 48, 900, 48, o); S.row(62, -780, 62, -20, o); S.row(62, 330, 62, 820, o);
    for (const x of [6, -134, -254, -374, -494]) for (let y = -780; y < 820; y += 34) if (Math.abs(y - 96) > 34 && !(x === 6 && y > -40 && y < 330)) S.fence([[x - 9, y], [x + 9, y]], 1.9, { each: 12, col: '#a87c50' }); for (const x of [394, 514, 634]) for (let y = 130; y < 820; y += 34) S.fence([[x - 9, y], [x + 9, y]], 1.9, { each: 12, col: '#a87c50' });
    { const x = 560, y = -690, g = S.group(x, y, 40, 90); S.box(x, y, 60, 34, 34, { g, side: 'arch', col: '#d9d0c0', bay: 8 }); S.put('box', { g, x: x - 40, y, w: 20, d: 20, h: 70, side: 'stone', top: 'flat', col: '#d9d0c0', rep: [2, 2, 5] }); S.put('cone', { g, x: x - 40, y, w: 22, d: 22, h: 40, z: 70, side: 'slate', top: 'slate', col: '#5f7a78', rep: [2, 2, 1] }); } for (const [x, y] of [[-620, -640], [-660, -520], [760, 700]]) S.cyl(x, y, 9, 74, { side: 'brick', col: '#b0654c', rep: [3, 3, 9] });
    for (let k = 0; k < 90; k++) { const [x, y] = [S.ri(-680, 930), S.ri(-780, 820)]; S.tree(x, y, S.ri(4, 7)); } for (let k = 0; k < 26; k++) S.tree(S.ri(120, 272), S.ri(304, 326), S.ri(6, 9));
    for (let k = 0; k < 46; k++) { const v = S.pick([-74, -194, -314, 334, 454]), s = S.r() < .5 ? -1 : 1; S.car(v + s * 4.4, S.ri(120, 760), Math.PI / 2); } for (let k = 0; k < 40; k++) S.car(S.ri(110, 800), S.pick([-64, -184, -304]) + (S.r() < .5 ? -4.4 : 4.4), 0); S.traffic([[1500, 92], [260, 92]], 6, 26); S.traffic([[-10, 100], [-1400, 100]], 6, 26); for (const x of [-194, 454]) S.traffic([[x, -1500], [x, 1500]], 6, 26);
    S.people(16, 66, 110, 14, 170); S.people(14, 104, 78, 130, 8); S.people(16, 120, 178, 110, 100); S.people(14, 110, 100, 130, 14); S.people(20, 260, 82, 240, 8); S.people(16, -66, 110, 8, 200);
  },
  highstreet(S) {
    S.region = [-720, -820, 970, 840]; S.far = { col: '#c9bda6', kind: 'town', tile: 480, y: -3, green: .1 }; S.fog = [800, 4600]; S.hills = { from: 2400, to: 7500, h: 400, seed: 30, cols: ['#8fa27c', '#9aab86', '#869a74', '#a5ad8a'] }; const U = S.U;
    S.draw(p => { p.pave(...INF, 3.4, '#e0d4bd', '#dacdb2'); }); const X = [-490, -350, -210, -70, 320, 460, 600, 740], Y = [-470, -330, -190, -56, 84, 350, 490, 630];
    for (const x of X) S.road([[x, -1500], [x, 1500]], 15, { walk: 3 }); for (const y of Y) S.road([[-1500, y], [1700, y]], y === 84 ? 20 : 15, { walk: 3 }); S.road([[125, 226], [125, 1500]], 20, { walk: 3 }); S.road([[125, -1500], [125, -56]], 15, { walk: 3 }); S.road([[160, 92], [160, 226], [90, 226], [90, 92]], 15, { walk: 2 }); S.draw(p => { for (const x of [...X, 125]) for (const y of Y) if (x !== 125 || y !== 84) p.cross(x, y, 16); p.cross(160, 84, 15); p.cross(90, 84, 15); p.cross(125, 226, 18); });
    S.draw(p => { p.zebra(74, 76, 11, 16, 4); p.zebra(168, 76, 11, 16, 4); p.zebra(-56, 76, 10, 16, 4); p.zebra(300, 76, 10, 16, 4); p.dot(125, 196, 24, 24, '#cdbb96'); for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283; p.c.fillStyle = k % 2 ? '#b9a57c' : '#e0d2b0'; p.c.beginPath(); p.c.moveTo(125, 196); p.c.arc(125, 196, 22, a, a + .262); p.c.fill(); } p.grass(104, 98, 40, 36, '#86b45a');
      for (const b of S.L.blocks) if (b.k !== 'bakery') { p.pave(b.x - 5, b.y - 5, b.w + 10, b.h + 10, 2.6, '#cfc2a4', '#c6b898'); p.line([[b.x - 5, b.y - 5], [b.x + b.w + 5, b.y - 5], [b.x + b.w + 5, b.y + b.h + 5], [b.x - 5, b.y + b.h + 5]], .7, 'rgba(120,98,66,.5)', { loop: true }); } for (const [x, y, w, h] of [[4, 98, 12, 190], [60, 128, 14, 60], [62, 232, 20, 50], [172, 98, 10, 40], [234, 98, 12, 190], [76, 30, 26, 34], [146, 30, 30, 34], [172, 204, 14, 60]]) p.grass(x, y, w, h, '#8ab660', { size: 22 }); p.tar(144, 240, 40, 46, '#6a6e78'); for (let k = 0; k < 6; k++) p.rect(146 + k * 7, 242, .6, 14, '#f4f0e4'); for (let k = 0; k < 6; k++) p.rect(146 + k * 7, 270, .6, 14, '#f4f0e4'); });
    const xs = [-630, ...X, 880], ys = [-620, ...Y, 770], up = (x, y, f) => 15 + Math.max(0, 22 - f * .04) * .5 + (f > 260 ? 0 : 3);
    for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < ys.length; j++) { const a = xs[i] + 14, b = xs[i + 1] - 14, c = ys[j] + 14, d = ys[j + 1] - 14; if (b > -4 && a < S.w + 4 && d > -4 && c < S.h + 4) { for (const [p, q, r2, s] of [[a, c, Math.min(b, -16), d], [Math.max(a, S.w + 16), c, b, d], [Math.max(a, -6), c, Math.min(b, S.w + 6), Math.min(d, -16)], [Math.max(a, -6), Math.max(c, S.h + 16), Math.min(b, 106), d], [144, Math.max(c, S.h + 16), Math.min(b, S.w + 6), d]]) if (r2 - p > 18 && s - q > 18) { const n = Math.max(1, Math.round((r2 - p) / 36)), m = Math.max(1, Math.round((s - q) / 40)); S.blocks(p, q, r2, s, (r2 - p) / n, (s - q) / m, 2.5, up); } continue; } const n = Math.max(1, Math.round((b - a) / 38)), m = Math.max(1, Math.round((d - c) / 42)); if (S.r() < .08) { S.draw(p => p.grass(a, c, b - a, d - c, '#84b25a')); for (let k = 0; k < 14; k++) S.tree(S.ri(a + 6, b - 6), S.ri(c + 6, d - 6), S.ri(6, 10)); continue; } S.blocks(a, c, b, d, (b - a) / n, (d - c) / m, 2.5, up); }
    for (let k = 0; k < 60; k++) { const h = S.r() < .5; h ? S.tree(S.ri(-680, 920), S.pick(Y) + (S.r() < .5 ? -12.5 : 12.5), S.ri(4, 6)) : S.tree(S.pick(X) + (S.r() < .5 ? -12 : 12), S.ri(-780, 800), S.ri(4, 6)); }
    for (let k = 0; k < 44; k++) { const h = S.r() < .5; h ? S.car(S.ri(-680, 920), S.pick(Y.filter(y => y !== 84)) + (S.r() < .5 ? -5.6 : 5.6), 0) : S.car(S.pick(X) + (S.r() < .5 ? -5.6 : 5.6), S.ri(-780, 800), Math.PI / 2); } S.traffic([[1700, 79], [262, 79]], 9, 30); S.traffic([[-12, 89], [-1500, 89]], 9, 30); for (const x of [-70, 320]) { S.traffic([[x - 3, -1500], [x - 3, 1500]], 9, 30); S.traffic([[x + 3, 1500], [x + 3, -1500]], 9, 30); } for (const y of [-56, 350]) { S.traffic([[-1500, y + 3], [1700, y + 3]], 9, 30); S.traffic([[1700, y - 3], [-1500, y - 3]], 9, 30); } S.traffic([[1700, -59], [-1500, -59]], 2, 24, { len: 11, tall: 1.15, col: '#d9482a' });
    S.people(20, 66, 96, 22, 120); S.people(18, 166, 96, 18, 44); S.people(20, 100, 170, 50, 54); S.people(14, 96, 62, 70, 12); S.people(22, -50, 96, 46, 8); S.people(22, 254, 96, 56, 8); S.people(12, 84, 236, 90, 10);
  },
  chimneys(S) { // the works, and the town that lives off it
    S.region = [-740, -860, 990, 840]; S.far = { col: '#a39a80', kind: 'town', tile: 520, y: -3, green: .34, park: '#98a070', cols: ['#9a8a78', '#a87a62', '#8a8478', '#b09a80'] }; S.fog = [650, 4200]; S.sky.clouds = .75; S.hills = { from: 1900, to: 6500, h: 420, seed: 41, cols: ['#8a9468', '#959c70', '#7f8a60', '#a09a74'] }; const U = S.U;
    S.draw(p => {
      p.rect(...INF, '#b9ab90'); p.mottle(...INF, ['rgba(90,70,45,.13)', 'rgba(255,245,215,.14)', 'rgba(110,120,70,.16)'], 60); p.speck(...INF, .04, ['rgba(255,245,220,.16)', 'rgba(80,65,45,.16)'], 1.3); p.grass(-740, 330, 1730, 510, '#93a468'); p.grass(-740, -860, 1730, 360, '#93a468'); p.poly([[-740, 130], [-420, 150], [-300, 330], [-380, 840], [-520, 840], [-440, 380], [-540, 230], [-740, 210]], '#7f8f88'); p.poly([[-740, 142], [-430, 162], [-312, 334], [-392, 840], [-508, 840], [-428, 376], [-534, 220], [-740, 198]], '#5f8a94');
      p.tar(78, 20, 92, 60, '#8a8678'); p.tar(96, 98, 52, 40, '#8a8678'); p.tar(270, -60, 330, 120, '#948c7c'); p.tar(-280, -80, 250, 130, '#948c7c'); for (const [x, y] of [[44, 98], [202, 88]]) p.dot(x, y, 27, 27, 'rgba(90,80,60,.35)');
      for (const y of [86, 92, 104, 110]) if (y < 100) p.line([[-2000, y], [2200, y]], 1, '#6a5a48'); for (let x = -740; x < 990; x += 6) p.rect(x, 84, 1.6, 10, 'rgba(90,70,50,.8)'); for (const y of [86, 92]) p.line([[-2000, y], [2200, y]], .9, '#8a8f98');
    });
    S.road([[125, 1500], [125, 238], [34, 224], [34, 140]], 10, { kerb: '#c9bd9f', walk: 1.2 }); S.road([[125, 238], [214, 226], [214, 130]], 10, { kerb: '#c9bd9f', walk: 1.2 }); S.road([[-1600, 352], [1900, 352]], 10, { walk: 2 }); S.draw(p => p.cross(125, 352, 10));
    const shed = (x, y, w, d, h, c) => { const g = S.group(x, y, Math.hypot(w, d) / 2, h * 1.35); S.box(x, y, w, d, h, { g, side: 'metal', col: c, rep: [Math.ceil(w / 10), Math.ceil(d / 10), 1] }); const n = Math.max(1, Math.round(w / 18)); for (let k = 0; k < n; k++) S.gable(x - w / 2 + (k + .5) * w / n, y, w / n, d, h * .35, h, { g, top: 'metal', col: '#aab0b4', end: c }); };
    for (const [x, y, w, d, h, c] of [[330, -20, 90, 54, 16, '#c9b49a'], [440, -16, 80, 60, 18, '#b9c0c4'], [550, -24, 70, 50, 14, '#c98a6a'], [-90, -40, 90, 56, 16, '#b9c0c4'], [-210, -36, 100, 50, 18, '#c9a47a'], [340, 180, 100, 60, 15, '#b9a890'], [470, 190, 90, 70, 18, '#c0684e'], [-120, 210, 96, 60, 16, '#c0684e'], [60, -90, 110, 46, 15, '#c9b49a'], [200, -96, 90, 50, 17, '#b9c0c4']]) shed(x, y, w, d, h, c);
    for (const [x, y, w, h] of [[300, 130, 30, 18], [336, 124, 30, 18], [372, 130, 30, 18], [420, 124, 40, 22], [-40, 150, 30, 16], [-76, 150, 30, 16], [-200, 130, 44, 20]]) S.cyl(x, y, w, h, { col: '#e9e6dc', top: 'flat', rep: [5, 5, 2] }); for (const [x, y, h] of [[500, 96 + 30, 62], [-160, -84, 70], [620, 40, 56]]) S.cyl(x, y, 7, h, { side: 'brick', col: '#b0684e', rep: [3, 3, 8] });
    for (let k = 0; k < 16; k++) S.box(276 + k * 21, 89, 19, 6, 6, { side: 'metal', col: S.pick(['#a8503e', '#4a6a80', '#7a7a70', '#b98a3a']), rep: [3, 1, 1], over: false }); for (let k = 0; k < 9; k++) S.box(-26 - k * 21, 89, 19, 6, 6, { side: 'metal', col: S.pick(['#a8503e', '#4a6a80', '#7a7a70']), rep: [3, 1, 1] });
    for (let k = -3; k < 8; k++) { const x = -60 + k * 130, y = 300 + Math.sin(k) * 10, g = S.group(x, y, 9, 46); if (x > -20 && x < 270) continue; S.put('box', { g, x, y, w: 2.4, d: 2.4, h: 46, side: 'plain', top: 'plain', col: '#7a8288', rep: [1, 1, 1] }); S.put('box', { g, x, y, w: 6, d: 6, h: 9, side: 'plain', top: 'plain', col: '#7a8288', rep: [1, 1, 1] }); for (const z of [26, 34, 42]) S.put('box', { g, x, y, w: 1.2, d: 26, h: 1.2, z, side: 'plain', top: 'plain', col: '#7a8288', rep: [1, 1, 1] }); }
    for (let j = 0; j < 7; j++) for (const y of [400 + j * 62, 428 + j * 62]) { S.row(-260, y, 100, y, { h: 6 }); S.row(150, y, 900, y, { h: 6 }); } for (let j = 0; j < 5; j++) for (const y of [-220 - j * 64, -248 - j * 64]) S.row(-700, y, 900, y, { h: 6 });
    for (let k = 0; k < 130; k++) { const x = S.ri(-720, 970), y = S.ri(-840, 820); if (y > -130 && y < 360 && x > -300 && x < 660) continue; S.tree(x, y, S.ri(7, 12)); } S.extra.push(() => { let at = 0; R.anim.push(now => { if (now - at < .09) return; at = now; const up = id => !(G && G.sim && (G.sim.down.has(id) || G.sim.d.some(d => d.fixed != null && d.st && G.W.fixed[d.fixed].id === id))); for (const [id, x, y, z, s] of [['t1', 44, 98, 43, 5.4], ['t2', 202, 88, 43, 5.4], ['c1', 74, 166, 58, 2.1], ['c2', 180, 158, 58, 2.1]]) if (up(id) && Math.random() < (s > 4 ? .8 : .6)) FX.smoke(x + (Math.random() - .5) * s * 2, z, y + (Math.random() - .5) * s * 2, 1, 7, s > 4 ? '#f6f4ee' : '#8a8078', s, 2.6, 3.4); }); });
    S.traffic([[-1600, 355], [1900, 355]], 12, 34); S.traffic([[1900, 349], [-1600, 349]], 12, 34); S.people(8, 90, 76, 70, 26); S.people(8, 40, 230, 170, 26); S.people(6, 20, 130, 40, 60); S.people(6, 190, 120, 40, 70); S.people(8, 90, 340, 70, 8);
  },
  windfarm(S) {
    S.region = [-800, -920, 1044, 860]; S.far = { col: '#8fb262', kind: 'fields', tile: 420, y: -4 }; S.fog = [700, 4800]; S.sky.clouds = .62; S.hills = { from: 720, to: 6000, h: 560, seed: 6, top: '#a8b890', cols: ['#88b05e', '#9cba68', '#7ca256', '#b8b866'] }; const U = S.U, r = S.r, C = ['#8fb862', '#7fae54', '#a9c06a', '#cdbb62', '#c2b25a', '#9abb60', '#739f4c', '#b7c170'];
    const field = []; let y = -920; while (y < 860) { const h = 70 + r() * 90; let x = -800 + r() * 30; while (x < 1044) { const w = 70 + r() * 130; field.push([x, y, w, h, C[Math.floor(r() * C.length)], r()]); x += w; } y += h; }
    S.draw(p => { p.grass(...INF, '#8fb862'); for (const [x, y, w, h, c, k] of field) { p.rect(x, y, w, h, c); if (k < .6) p.inside(x, y, w, h, (a, b, pw, q) => { p.c.fillStyle = k < .3 ? 'rgba(70,80,20,.1)' : 'rgba(255,250,190,.13)'; if (k < .3) for (let u = x; u < x + w; u += 4) p.c.fillRect(u, b, 1.7, q); else for (let v = y; v < y + h; v += 4) p.c.fillRect(a, v, pw, 1.7); }); p.line([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], 2.2, 'rgba(58,92,40,.85)', { loop: true }); } p.mottle(...INF, ['rgba(40,80,30,.1)', 'rgba(255,255,190,.1)'], 70); p.speck(-90, -90, 430, 480, .05, ['rgba(40,90,30,.2)', 'rgba(235,245,160,.2)'], 1); });
    S.road([[-1600, 330], [60, 318], [121, 210], [121, 190]], 4.4, { walk: 0, col: '#cbb78e', plain: 1 }); S.road([[60, 318], [420, 336], [1900, 300]], 4.4, { walk: 0, col: '#8f9096', plain: 1 }); S.road([[420, 336], [480, -300], [420, -1500]], 4.4, { walk: 0, col: '#8f9096', plain: 1 }); S.draw(p => { for (const [x, y] of [...[0, 1, 2, 3].flatMap(i => [[38, 178 - i * 31], [206, 120 + i * 31]]), [122, 32], [152, 32]]) { p.dot(x, y, 9, 8, '#d8c9a0'); } p.rect(96, 134, 50, 56, '#c9b184'); });
    for (const [vx, vy, n] of [[520, -260, 22], [-330, -420, 26], [-420, 240, 16], [760, 260, 14]]) { for (let k = 0; k < n; k++) S.house(vx + S.ri(-60, 60), vy + S.ri(-46, 46), S.r() * 3, { garage: false, w: 13, d: 10 }); const g = S.group(vx, vy, 8, 20); S.put('box', { g, x: vx, y: vy, w: 5, d: 11, h: 5, side: 'arch', top: 'slate', col: '#e0d8c4', rep: [1, 2, 1] }); S.put('cone', { g, x: vx, y: vy + 7, w: 4.4, d: 4.4, h: 17, side: 'slate', top: 'slate', col: '#7a8090', rep: [1, 1, 1] }); }
    for (let k = 0; k < 300; k++) { const a = r() * 6.28, q = 170 + r() * 640, x = 122 + Math.cos(a) * q, y = 130 + Math.sin(a) * q; S.tree(x, y, S.ri(9, 16), { fat: 1.15 }); } for (const [wx, wy] of [[-180, -110], [420, 90], [330, -360], [-120, 400], [640, -60]]) for (let k = 0; k < 42; k++) S.tree(wx + S.ri(-46, 46), wy + S.ri(-34, 34), S.ri(10, 17), { pine: k % 3 === 0, fat: 1.2 });
    S.extra.push((g, S2) => { for (const [x, y] of [[-150, -200], [-70, -260], [20, -330], [110, -380], [330, -210], [420, -150], [620, -480], [700, -430], [-420, -640], [-340, -690]]) { const q = new T3.Group(); MODEL.windmill(q, { H: 42, W: 14, T: 7, far: 1 }); mergeStatic(q); q.position.set(x, 0, y); q.rotation.y = .5 + (x % 7) * .05; g.add(q); } });
    S.traffic([[420, 336], [480, -300], [420, -1500]], 5, 60, { len: 9 }); S.traffic([[1900, 300], [420, 336], [60, 318], [-1600, 330]], 7, 60, { len: 9 }); S.people(5, 96, 190, 50, 14); S.people(5, 60, 200, 120, 60); S.people(4, 90, 60, 80, 60);
  },
  harbor(S) {
    S.region = [-820, -900, 1076, 860]; S.far = { col: '#b0a894', kind: 'town', tile: 420, y: -6, none: true }; S.sea = { y: -3.2, col: '#3f86ae', tile: 110 }; S.fog = [700, 5200]; S.sky.clouds = .5; const U = S.U, coast = [[92, -3000], [92, 214], [-420, 214], [-470, 320], [-640, 380], [-760, 560], [-900, 1200], [-4000, 1200], [-4000, -3000]];
    S.draw(p => { p.rect(...INF, '#bdb4a0'); p.pave(-420, 214, 1500, 90, 9, '#c6bfae', '#bcb4a2'); p.pave(92, -900, 180, 1200, 9, '#c6bfae', '#bcb4a2'); p.grass(-640, 330, 1716, 560, '#9ab070'); });
    for (const y of [-420, -140, 322, 470, 620]) S.road([[270, y], [2200, y]], 7, { walk: 2 }); for (const x of [270, 400, 530, 660, 790, 920]) S.road([[x, -1500], [x, 1500]], 7, { walk: 2 }); S.road([[-700, 322], [270, 322]], 7, { walk: 2 });
    S.draw(p => { p.line([[116, -900], [116, 206]], 1, '#8a8f98'); p.line([[124, -900], [124, 206]], 1, '#8a8f98'); p.line([[93.5, -900], [93.5, 215.5], [-420, 215.5]], 2.4, '#e8c23a'); for (let k = 0; k < 40; k++) p.rect(100 + p.r() * 140, 6 + p.r() * 280, 12 + p.r() * 10, .8, 'rgba(255,250,230,.5)'); p.poly([[184, 226], [240, 226], [240, 246], [184, 246]], '#8fb064'); p.hole(coast); p.line([[92, -3000], [92, 214], [-420, 214]], 1.2, '#7a7264'); });
    S.extra.push(g => { const m = paint('#8f8676', .9), W1 = box(g, 1.2, 3.4, 3200, 92.4, -1.8, -1386, m, false), W2 = box(g, 512, 3.4, 1.2, -164, -1.8, 213.6, m, false); W1.receiveShadow = W2.receiveShadow = true; });
    for (let j = 0; j < 9; j++) for (let i = 0; i < 4; i++) { const x = 142 + i * 34, y = -60 - j * 62, n = 1 + Math.floor(S.r() * 4); for (let k = 0; k < n; k++) { const g = S.group(x, y, 18, n * 3.4); S.put('box', { g, x, y, w: 30, d: 24, h: 3.3, z: k * 3.4, side: 'metal', top: 'metal', col: S.pick(['#c0503e', '#3f6f9a', '#d9a03a', '#4a8a6a', '#8a8f98', '#e8e2d4']), rep: [5, 4, 1] }); } }
    const crane = (x, y, far) => { const g = S.group(x, y, 14, 50), c = far ? '#4f86a8' : '#d9482a'; for (const [a, b] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) S.put('box', { g, x: x + a, y: y + b, w: 1.5, d: 1.5, h: 32, side: 'plain', top: 'plain', col: c, rep: [1, 1, 1] }); S.put('box', { g, x: x - 14, y, w: 62, d: 3, h: 3, z: 32, side: 'plain', top: 'plain', col: c, rep: [1, 1, 1] }); S.put('box', { g, x, y, w: 3, d: 3, h: 16, z: 34, side: 'plain', top: 'plain', col: c, rep: [1, 1, 1] }); }; for (let k = 0; k < 7; k++) crane(112, -60 - k * 84, k % 2);
    const freighter = (x, y, len, a, c) => { const g = S.group(x, y, len / 2, 24), co = Math.cos(a), si = Math.sin(a), at = (u, v) => ({ x: x + u * co - v * si, y: y + u * si + v * co }), w = len * .14; S.put('box', { g, ...at(0, 0), w: len, d: w, h: 7, z: -3.2, rot: a, side: 'plain', top: 'plain', col: c, rep: [1, 1, 1] }); S.put('box', { g, ...at(-len * .4, 0), w: len * .07, d: w * .9, h: 15, z: 3, rot: a, side: 'ribbon', top: 'flat', col: '#fffaf0', rep: [2, 3, 4] }); for (let i = 0; i < 8; i++) for (let k = 0; k < 2 + (i * 7) % 3; k++) S.put('box', { g, ...at(-len * .31 + i * len * .092, 0), w: len * .084, d: w * .88, h: 3, z: 3.8 + k * 3.1, rot: a, side: 'metal', top: 'metal', col: S.pick(['#c0503e', '#3f6f9a', '#d9a03a', '#4a8a6a', '#e8e2d4']), rep: [2, 4, 1] }); };
    freighter(-210, -190, 130, .35, '#2f4a6a'); freighter(40, -420, 150, Math.PI / 2, '#7a2f2a'); freighter(-520, -560, 140, -.2, '#2f5a4a'); freighter(-620, 40, 120, .8, '#3a3f4a');
    { const g = S.group(-300, 190, 6, 24); S.put('box', { g, x: -300, y: 150, w: 9, d: 130, h: 5, z: -3.2, side: 'stone', top: 'stone', col: '#a8a090', rep: [1, 12, 1] }); for (let k = 0; k < 5; k++) S.put('cyl', { g, x: -300, y: 92, w: 6.4 - k * .5, d: 6.4 - k * .5, h: 4, z: 1.8 + k * 4, side: 'plain', top: 'plain', col: k % 2 ? '#e2402a' : '#fffaf0', rep: [1, 1, 1] }); S.put('cone', { g, x: -300, y: 92, w: 6, d: 6, h: 4, z: 21.8, side: 'plain', top: 'plain', col: '#e2402a', rep: [1, 1, 1] }); }
    S.blocks(286, -900, 1076, 860, 43.3, 44, 10, (x, y, f) => 9 + Math.max(0, 1 - Math.hypot(x - 620, y + 100) / 520) * 46, { tiles: ['ribbon', 'grid', 'glass', 'sash', 'balcony'] }); S.blocks(-420, 345, 270, 860, 46, 42, 10, 9, { tiles: ['sash', 'brickWin', 'ribbon'] }); for (let k = 0; k < 90; k++) S.tree(S.ri(-560, 1040), S.pick([306, 336, 480, 610]), S.ri(9, 14));
    for (let k = 0; k < 10; k++) { const y0 = -600 + k * 90; S.traffic([[-1200, y0], [-60, y0 + 30], [60, y0 - 300]], 2, 30, { boat: 1, len: 24 }); } for (const x of [270, 400]) S.traffic([[x, -1500], [x, 1500]], 14, 50, { len: 8 }); S.traffic([[2200, 322], [-700, 322]], 16, 50, { len: 8 });
    S.people(20, 96, 190, 80, 22); S.people(16, 150, 100, 30, 110); S.people(12, 98, 20, 20, 180); S.people(18, 130, 250, 110, 40); S.people(10, -60, 222, 130, 20);
  },
  skyline(S) { // downtown, just before sunset
    S.region = [-820, -940, 1082, 900]; S.far = { col: '#5a5c78', kind: 'town', tile: 340, y: -5, green: .08, park: '#5a7a58', cols: ['#6e7090', '#62648a', '#7a7a98', '#585a7a', '#86809a'], n: 9 }; S.fog = [520, 4200]; S.roof = '#a89cb0'; S.sky.clouds = .55; S.hills = { from: 2600, to: 7500, h: 640, seed: 14, sharp: 1, top: '#8f86a8', cols: ['#6a6c88', '#747490', '#62647e', '#7c7a94'] }; const X = [], Y = [12, 64, 126, 180, 256]; for (let k = -15; k < 20; k++) if (k < 0 || k > 4) X.push(22 + k * 56); for (let k = 1; k < 17; k++) { Y.push(12 - k * 56); if (k < 12) Y.push(256 + k * 56); } const B = [22, 78, 136, 190, 246], all = [...X, ...B], o = { kerb: '#c3c3d4', col: '#4c4f66', walk: 5 };
    S.draw(p => { p.rect(...INF, '#8f8fa8'); p.pave(-90, -90, 442, 480, 9, '#a5a5ba', '#9a9ab0'); p.grass(308, 74, 46, 160, '#5f8a58');
      const bx = [-34, 22, 78, 136, 190, 246, 302], by = [-44, 12, 64, 126, 180, 256, 312]; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const x = bx[i] + 5.5, y = by[j] + 5.5, w = bx[i + 1] - bx[i] - 11, h = by[j + 1] - by[j] - 11, k = (i * 3 + j * 5) % 6; if (k === 0 || (i === 2 && j === 4) || (i === 3 && j === 4)) { p.grass(x, y, w, h, '#64905c', { size: 24 }); p.line([[x, y + h / 2], [x + w / 2, y + h * .3], [x + w, y + h / 2]], 1.6, '#b9b2c4'); p.dot(x + w / 2, y + h * .36, 4, 3.4, '#5f86b8'); } else if (k === 1 || k === 4) { p.rect(x + 2, y + 2, w - 4, h - 4, '#5d5f78'); for (let v = y + 5; v < y + h - 6; v += 9) for (let u = x + 4; u < x + w - 5; u += 2.4) { p.rect(u, v, .35, 3.6, '#c8c8d8'); if (p.r() < .6) p.rect(u + .5, v + .4, 1.4, 2.8, p.pick(['#c8554a', '#5a7ab8', '#d8b45a', '#e8e4ec', '#3a3c4e', '#8a90a0'])); } } else if (k === 2) { p.pave(x + 1, y + 1, w - 2, h - 2, 4, '#b4a8ba', '#a89cb0'); p.dot(x + w / 2, y + h / 2, 7, 6, '#c8bccc'); p.dot(x + w / 2, y + h / 2, 4.6, 4, '#6a8ac0'); for (let q = 0; q < 8; q++) p.dot(x + w / 2 + Math.cos(q * .785) * 11, y + h / 2 + Math.sin(q * .785) * 9, 1.6, 1.5, '#5a8a56'); } else { p.pave(x + 1, y + 1, w - 2, h - 2, 5, '#a9a6bc', '#9e9bb4'); p.rect(x + 3, y + 3, w - 6, 2.4, '#64905c'); p.rect(x + 3, y + h - 5.4, w - 6, 2.4, '#64905c'); } } }); const river = [[-820, 420], [-400, 400], [-120, 352], [140, 372], [420, 440], [1082, 470], [1082, 530], [420, 500], [140, 432], [-120, 412], [-400, 462], [-820, 482]];
    for (const x of all) S.road([[x, -2000], [x, 2000]], 8, o); for (const y of Y) S.road([[-2000, y], [2200, y]], 8, o); S.draw(p => { for (const x of all) for (const y of Y) p.cross(x, y, 9, '#4c4f66'); p.poly(river.map(([x, y]) => [x, y]), '#8f8fa8'); p.poly(river.map(([x, y], i) => [x, y + (i < 6 ? 5 : -5)]), '#4f6a9a'); for (const x of all) if (Math.round((x - 22) / 56) % 3 === 0) p.road([[x, 340], [x, 520]], 8, o); });
    const wet = (x, y) => { const a = [[-820, 451], [-400, 431], [-120, 382], [140, 402], [420, 470], [1082, 500]]; let i = 1; while (i < 5 && a[i][0] < x) i++; const t = (x - a[i - 1][0]) / (a[i][0] - a[i - 1][0]); return Math.abs(y - (a[i - 1][1] + (a[i][1] - a[i - 1][1]) * t)) < 52; }, tl = ['glass', 'grid', 'fins', 'ribbon', 'glass', 'balcony'], co = ['#bfe0f4', '#f0d9b8', '#d4f0e4', '#f4cfc0', '#c8ccf8', '#f4e6c0', '#e8f4ff', '#d8c8e8'];
    const tall = (x, y, f) => { const q = Math.hypot((x - 130) / 1.1, y - 60); return q < 260 ? 26 + 20 * S.r() : Math.max(7, 46 - q * .07) * (S.r() < .12 ? 1.9 : 1); }; const gx = all.slice().sort((a, b) => a - b), gy = Y.slice().sort((a, b) => a - b);
    for (let i = 0; i + 1 < gx.length; i++) for (let j = 0; j + 1 < gy.length; j++) { const a = gx[i] + 7, b = gx[i + 1] - 7, c = gy[j] + 7, d = gy[j + 1] - 7; if (b > -6 && a < S.w + 6 && d > -6 && c < S.h + 6) continue; if (wet((a + b) / 2, (c + d) / 2) || (a > 290 && a < 340 && c > 60 && c < 230)) continue; S.blocks(a, c, b, d, b - a, d - c, 1, tall, { tiles: tl, cols: co }); }
    for (let k = 0; k < 40; k++) S.tree(S.ri(312, 352), S.ri(78, 232), S.ri(9, 15), { col: '#5f8a50' }); for (const x of [-34, 302, 358, -90]) { S.traffic([[x - 2, -2000], [x - 2, 2000]], 22, 46, { len: 9 }); S.traffic([[x + 2, 2000], [x + 2, -2000]], 22, 46, { len: 9 }); } for (const y of [-44, 312]) { S.traffic([[-2000, y + 2], [2200, y + 2]], 24, 46, { len: 9 }); S.traffic([[2200, y - 2], [-2000, y - 2]], 24, 46, { len: 9 }); }
    S.people(34, 86, 204, 80, 32); S.people(24, 28, 226, 40, 24); S.people(24, 64, 120, 30, 60); S.people(20, 130, 60, 60, 14); S.people(20, 176, 120, 30, 60); S.people(20, 84, 72, 46, 14); S.people(30, 20, 262, 220, 20);
  },
  last(S) { // the whole city, from as high as the weather
    S.region = [-900, -980, 1162, 1000]; S.far = { col: '#3d4060', kind: 'town', tile: 300, y: -6, green: .05, park: '#3a5046', cols: ['#4c4f74', '#44476a', '#585a80', '#3e4062', '#605f84'], n: 12 }; S.fog = [620, 4800]; S.roof = '#62648e'; S.sky.clouds = .4; S.hills = { from: 2800, to: 8000, h: 520, seed: 19, sharp: 1, top: '#6a6c98', cols: ['#44486c', '#4c5074', '#3e4264', '#545880'] }; S.clouds = { n: 15, h: 80, size: 24, span: 980, a: .72 };
    const o = { kerb: '#8688aa', col: '#3c3e5a', walk: 12, plain: 1 }, coast = [[-900, -980], [-330, -980], [-250, -560], [-300, -240], [-190, 40], [-250, 320], [-340, 620], [-300, 1000], [-900, 1000]];
    S.draw(p => { p.rect(...INF, '#52547a'); p.mottle(...INF, ['rgba(20,20,50,.16)', 'rgba(150,150,210,.1)'], 80); p.speck(...INF, .05, ['rgba(255,225,160,.35)', 'rgba(255,255,255,.1)', 'rgba(10,10,40,.2)', 'rgba(120,120,180,.25)'], 1.5); p.pave(42, 101, 180, 210, 10, '#6c6e92', '#646688'); });
    for (let i = 0; i <= 5; i++) S.road([[42 + i * 36, 97], [42 + i * 36, 315]], 7, { ...o, walk: 8 }); for (let j = 0; j <= 5; j++) S.road([[38, 101 + j * 42], [226, 101 + j * 42]], 7, { ...o, walk: 8 }); S.draw(p => { for (let i = 0; i <= 5; i++) for (let j = 0; j <= 5; j++) p.cross(42 + i * 36, 101 + j * 42, 7.4, '#3c3e5a'); });
    const ways = [[[-180, 420], [60, 392], [300, 410], [1162, 360]], [[300, 1000], [310, 410], [330, 60], [300, -200], [420, -980]], [[-160, -60], [60, -30], [330, 60], [1162, 20]], [[-240, -640], [120, -420], [360, -400], [1162, -520]]]; for (const w of ways) S.road(w, 5, { ...o, walk: 0, col: '#8f86a0' });
    S.draw(p => { p.poly(coast, '#274a78'); p.line(coast.slice(1, 8), 5, '#b9a88a'); p.c.save(); p.c.globalAlpha = .55; p.line([[236, 340], [30, 340], [14, 336, 14, 310], [14, 60], [16, 34, 50, 34], [90, 34]], 1.2, '#ccd0ff', { dash: [6, 5] }); p.c.restore(); });
    const land = (x, y) => { const a = coast.slice(1, 8); for (let i = 1; i < a.length; i++) if (y <= a[i][1]) { const t = (y - a[i - 1][1]) / (a[i][1] - a[i - 1][1]); return x > a[i - 1][0] + (a[i][0] - a[i - 1][0]) * t + 16; } return true; }, free = (x, y) => ways.some(w => w.some((p, i) => i && (() => { const q = w[i - 1], dx = p[0] - q[0], dy = p[1] - q[1], t = Math.max(0, Math.min(1, ((x - q[0]) * dx + (y - q[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - q[0] - dx * t, y - q[1] - dy * t) < 15; })()));
    S.blocks(-300, -520, 660, 800, 24, 24, 4.5, (x, y) => !land(x, y) || free(x, y) ? 0 : Math.max(2.4, 15 - Math.hypot(x - 130, y - 180) * .03) * (S.r() < .07 ? 1.9 : 1), { tiles: ['grid', 'glass', 'ribbon', 'fins'], cols: ['#8f94c0', '#a0a0c8', '#7f84b0', '#b0a8c8', '#98a8cc'], split: .5 });
    for (const w of ways) { S.traffic(w, 46, 2600, { len: 44, col: '#ffe2a8' }); S.traffic(w.slice().reverse().map(([x, y]) => [x + 1.6, y + 1.8]), 30, 2200, { len: 44, col: '#ff6a5a' }); }
  },
};
// the same drawing, small, for a board's picture on the menu
function mapMat(id) { const S = sceneOf(id, null), c = WORLD.paintLand(S, 0, 0, S.w, S.h, 2.2, true), t = new T3.CanvasTexture(c); if (S.sea) { const q = c.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'destination-over'; q.fillStyle = S.sea.col; q.fillRect(0, 0, c.width, c.height); } t.encoding = T3.sRGBEncoding; t.anisotropy = 4; R.free.push(() => { t.dispose(); c.width = c.height = 1; }); return withEnv(new T3.MeshStandardMaterial({ map: t, roughness: .95 }), .35); }

// ---------- the people ----------
// True to size, so you can see how big the slabs have got. They stroll about while you build. Before a run is shown it has
// already been worked out once, so everyone in the way knows when to leave: they always make it, and then turn round to look.
const FOLK = (() => {
  const A = new T3.Matrix4(), B = new T3.Matrix4(), M = new T3.Matrix4(), v = new T3.Vector3(), TAU = Math.PI * 2;
  const SKINS = ['#f4c9a0', '#8a5a3c', '#e0a878', '#c98a5a', '#f8dcc0', '#6a4430'], SHIRTS = [...PAL, '#fffaf0', '#3a3a5a', '#ff9ab8', '#7fd0e8', '#f4e3c0', '#4f8a7a'], LEGS = ['#3a4a6a', '#4a4046', '#6a5a4a', '#2f3540', '#7a8aa0', '#c9b08a'], HAIR = ['#2b1f1a', '#5a3a22', '#8a5a2a', '#d8a84a', '#3a2a2a', '#b8b0a8', '#a8432a'];
  const SH = new T3.Matrix4().makeRotationY(-Math.atan2(CAST[1], CAST[0]));
  let F = null;
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  // somewhere a person could stand: not in a building, in the water or under a domino
  function free(x, y, R, skip) {
    const W = F.W; for (const b of W.blocks) if (x > b.x - R && x < b.x + b.w + R && y > b.y - R && y < b.y + b.h + R) return false;
    for (const n of W.noPlace) if (x > n.x - R && x < n.x + n.w + R && y > n.y - R && y < n.y + n.h + R) return false; if (WORLD.wet(x - R, y - R)) return false;
    for (const f of W.furniture) if (f.r ? Math.hypot(x - f.cx, y - f.cy) < f.r + R : x > f.x - R && x < f.x + f.w + R && y > f.y - R && y < f.y + f.h + R) return false;
    for (const f of W.fixed) if (Math.hypot(x - f.x, y - f.y) < Math.hypot(f.W, f.T) / 2 + R) return false; if (skip) return true;
    for (const o of F.on) if (Math.abs(x - o.x) < o.r + R && Math.abs(y - o.y) < o.r + R && (closestOnPoly(x, y, o.p)[2] < R || pointInPoly(x, y, o.p))) return false; return true;
  }
  function make(g, W, S) {
    F = { W, S, L: [], on: [], plan: null, size: Math.max(1.72 * S.U, .55), cheer: 0, hz: [] }; const r = seeded(4242);
    for (const f of S.folk) for (let k = 0; k < f.n; k++) { const kid = f.kid === 1 || r() < (f.kid || .14), s = F.size * (kid ? .6 + r() * .12 : .93 + r() * .14); let x = 0, y = 0; for (let q = 0; q < 14; q++) { x = f.x + r() * f.w; y = f.y + r() * f.h; if (free(x, y, s * .3, true)) break; if (q === 13) x = null; } if (x == null) continue; F.L.push({ x, y, hx: x, hy: y, tx: x, ty: y, a: r() * TAU, s, kid, ph: r() * TAU, wait: r() * 6, v: 0, up: 0, look: Math.floor(r() * 4), c: [SHIRTS, LEGS, SKINS, HAIR].map(a => a[Math.floor(r() * a.length)]), r: .7 + r() * .6, area: f }); }
    // and a few more who are indoors until they hear something
    const inside = S.U > .3 && W.blocks.length ? Math.min(44, W.blocks.length * 9) : 0; for (let k = 0; k < inside; k++) F.L.push({ x: 0, y: 0, hx: 0, hy: 0, tx: 0, ty: 0, a: 0, s: F.size * (.92 + r() * .16), ph: r() * TAU, wait: 9, v: 0, up: 0, look: Math.floor(r() * 4), c: [SHIRTS, LEGS, SKINS, HAIR].map(a => a[Math.floor(r() * a.length)]), r: .8 + r() * .5, indoors: true, out: false });
    const n = F.L.length; if (!n) return; const std = o => { const m = withEnv(new T3.MeshStandardMaterial({ roughness: .75, ...o }), .45); R.mats.push(m); return m; };
    const limb = new T3.CylinderGeometry(.5, .4, 1, 7).translate(0, -.5, 0), body = new T3.CylinderGeometry(.5, .4, 1, 10), head = new T3.SphereGeometry(.5, 12, 9), hair = new T3.SphereGeometry(.5, 12, 6, 0, TAU, 0, Math.PI * .56);
    F.im = { limb: new T3.InstancedMesh(limb, std(), n * 4), body: new T3.InstancedMesh(body, std(), n), head: new T3.InstancedMesh(head, std(), n), hair: new T3.InstancedMesh(hair, std(), n) };
    F.L.forEach((p, i) => { const [sh, lg, sk, hr] = p.c.map(lin); F.im.limb.setColorAt(i * 4, lg); F.im.limb.setColorAt(i * 4 + 1, lg); F.im.limb.setColorAt(i * 4 + 2, p.look % 2 ? sk : sh); F.im.limb.setColorAt(i * 4 + 3, p.look % 2 ? sk : sh); F.im.body.setColorAt(i, sh); F.im.head.setColorAt(i, sk); F.im.hair.setColorAt(i, hr); });
    { const t = canvasTex('personshade', 64, 64, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(24,18,46,.62)'); gr.addColorStop(.6, 'rgba(24,18,46,.34)'); gr.addColorStop(1, 'rgba(24,18,46,0)'); c.clearRect(0, 0, w, h); c.fillStyle = gr; c.fillRect(0, 0, w, h); }), m = new T3.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }); R.mats.push(m); F.im.shade = new T3.InstancedMesh(new T3.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), m, n); F.im.shade.renderOrder = 1; }
    for (const k in F.im) { const m = F.im[k]; m.frustumCulled = false; m.castShadow = false; m.instanceMatrix.setUsage(T3.DynamicDrawUsage); g.add(m); } for (let i = 0; i < n; i++) pose(F.L[i], i); flush();
  }
  const flush = () => { for (const k in F.im) F.im[k].instanceMatrix.needsUpdate = true; };
  // forward is +x. swing: how far the legs go; up: 0 arms by the side, 1 straight up
  function pose(p, i) {
    const s = p.indoors && !p.out ? .0001 : p.s, run = p.run || 0, sw = Math.min(1, p.v / (p.s * 1.4)) * (.5 + run * .5), c = Math.sin(p.ph), hop = Math.abs(Math.cos(p.ph)) * .05 * sw * s + (p.hop || 0) * s, lean = run * .24;
    A.makeTranslation(p.x, (p.z || 0) + hop, p.y); B.makeRotationY(-p.a); A.multiply(B); if (lean) { B.makeRotationZ(-lean); A.multiply(B); } B.makeScale(s, s, s); A.multiply(B);
    const part = (im, j, x, y, z, rz, rx, sx, sy, sz) => { M.copy(A); B.makeTranslation(x, y, z); M.multiply(B); if (rz) { B.makeRotationZ(rz); M.multiply(B); } if (rx) { B.makeRotationX(rx); M.multiply(B); } M.scale(v.set(sx, sy, sz)); im.setMatrixAt(j, M); };
    const I = F.im, leg = c * .85 * sw, fl = p.up * (Math.sin(p.ph * 1.3 + 1) * .3), k0 = p.up * 2.75;
    part(I.limb, i * 4, 0, .48, .06, leg, 0, .105, .48, .105); part(I.limb, i * 4 + 1, 0, .48, -.06, -leg, 0, .105, .48, .105);
    const a1 = p.film ? 1.5 : k0 + fl - leg * .9 * (1 - p.up), a2 = k0 - fl + leg * .9 * (1 - p.up); part(I.limb, i * 4 + 2, 0, .79, .155, a1, .12 - p.up * .34, .075, .36, .075); part(I.limb, i * 4 + 3, 0, .79, -.155, a2, -.12 + p.up * .34, .075, .36, .075);
    part(I.body, i, 0, .635, 0, 0, 0, .19, .37, .3); part(I.head, i, .01, .905, 0, 0, 0, .2, .225, .2); M.copy(SH).setPosition(p.x + CAST[0] * s * .4, .09, p.y + CAST[1] * s * .4); M.scale(v.set(s * 1.25, 1, s * .44)); I.shade.setMatrixAt(i, M); part(I.hair, i, -.012, .925, 0, .22, 0, .225, .225, .225);
  }
  // dominoes and parts have moved: whoever is standing under one hops aside
  function aside(doms, gadgets) {
    if (!F || !F.im) return; F.on = [...doms.map(d => ({ x: d.x, y: d.y, r: Math.hypot(wOf(d), tOf(d)) / 2, p: domPoly(d) })), ...(gadgets || []).map(g => ({ x: g.x, y: g.y, r: 20, p: gadgetPoly(g) }))].filter(o => o); for (const p of F.L) if (!p.indoors) dodge(p);
  }
  function dodge(p) { const R0 = p.s * .3 + .4; if (!free(p.x, p.y, R0) || !free(p.tx, p.ty, R0)) { for (let q = R0; q < 90; q += Math.max(1.2, q * .22)) { const a0 = Math.random() * TAU; for (let k = 0; k < 12; k++) { const x = p.x + Math.cos(a0 + k * .5236) * q, y = p.y + Math.sin(a0 + k * .5236) * q; if (free(x, y, R0)) { p.tx = x; p.ty = y; p.hurry = 2.6; p.wait = 0; return; } } } } }
  function near(d) { // one more domino while you draw
    if (!F || !F.im) return; const o = { x: d.x, y: d.y, r: Math.hypot(wOf(d), tOf(d)) / 2, p: domPoly(d) }; F.on.push(o); for (const p of F.L) if (!p.indoors && Math.hypot(p.x - o.x, p.y - o.y) < o.r + p.s * .5 + 2) dodge(p);
  }
  // ---------- who's in the way, when, and where they can go
  const gap = (h, x, y) => { if (h.k === 'ring') return Math.hypot(x - h.x, y - h.y) - h.r; const rx = x - h.x, ry = y - h.y, u = rx * h.ux + ry * h.uy, w = Math.abs(-rx * h.uy + ry * h.ux); return h.k === 'box' ? Math.max(Math.abs(u) - h.l, w - h.w) : Math.hypot(Math.max(-u, u - h.l, 0), Math.max(w - h.w, 0)) - (u > 0 && u < h.l && w < h.w ? Math.min(h.w - w, u, h.l - u) : 0); };
  function brief(sim, pace, shots) { // sim: the whole run, already played through once in silence
    if (!F || !F.im) return; const U = F.S.U, H = []; F.hz = H; for (const e of sim.events) {
      if (e.type === 'fall' || e.type === 'slam') { const d = sim.d[e.i]; if (e.type === 'fall' && d.H > 17 || d.H < F.size * .35) continue; H.push({ k: 'strip', x: d.x, y: d.y, ux: Math.cos(d.a) * d.s, uy: Math.sin(d.a) * d.s, l: d.H * Math.max(.35, Math.sin(d.ph)) + 2, w: d.W / 2 + 1.5, t: e.type === 'slam' ? e.t : e.t + .25, H: d.H }); }
      else if (e.type === 'crush') H.push({ k: 'box', x: e.b.cx, y: e.b.cy, ux: 1, uy: 0, l: e.b.w / 2 + 3 + e.b.top * .2, w: e.b.h / 2 + 3 + e.b.top * .2, t: e.t, H: e.b.top }); else if (e.type === 'boom') H.push({ k: 'ring', x: e.g.x, y: e.g.y, r: e.g.power * .8, t: e.t, H: 20 }); else if (e.type === 'wheel') { const r = e.r; for (let k = 0; k < 12; k++) H.push({ k: 'strip', x: r.x + Math.cos(r.a) * r.dir * k * 20, y: r.y + Math.sin(r.a) * r.dir * k * 20, ux: Math.cos(r.a) * r.dir, uy: Math.sin(r.a) * r.dir, l: 22, w: r.r * .3, t: e.t + k * 20 / 74, H: 30 }); }
    } H.sort((a, b) => a.t - b.t);
    const mg = F.size * .5 + 1.4, safe = (x, y) => { for (const h of H) if (gap(h, x, y) < mg) return false; return true; }, B = F.W.bounds, run = 5 * U, far = U < 1.2;
    for (const p of F.L) {
      p.go = null; p.film = false; if (!H.length || p.indoors) continue; let hit = null, by = null, D = 1e9; for (const h of H) { const g = gap(h, p.x, p.y); if (g < mg) { hit = h; break; } if (g < D) { D = g; by = h; } }
      const h = hit || by, scare = hit ? 0 : far ? 46 : Math.max(26, 9 * U); if (!hit && D > scare) { p.at = by; continue; }
      const cx = h.k === 'strip' ? h.x + h.ux * h.l * .5 : h.x, cy = h.k === 'strip' ? h.y + h.uy * h.l * .5 : h.y, away = Math.atan2(p.y - cy, p.x - cx); let best = null;
      for (let q = hit ? 3 : 12 + Math.random() * 26, n = 0; n < 34 && !best; n++, q += 3 + q * .07) for (let k = 0; k < 13; k++) { const a = away + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (hit ? .5 : .26), x = p.x + Math.cos(a) * q, y = p.y + Math.sin(a) * q; if (x < B[0] - 110 || x > B[2] + 110 || y < B[1] - 90 || y > B[3] + 70 || !free(x, y, p.s * .3) || !safe(x, y)) continue; best = [x, y, q]; break; }
      if (!best) continue; const t1 = Math.max(.1, h.t - .09 - Math.random() * .12), dur = best[2] / (run * p.r * 1.3) * pace, t0 = hit ? Math.max(.02, Math.min(t1 - dur, t1 * .8) - Math.random() * (far ? 1.6 : .5)) : Math.max(.02, h.t - .3 + Math.random() * .4);
      p.go = { t0, t1: hit ? Math.max(t0 + .06, t1) : t0 + Math.min(dur * 1.2, far ? 2.5 : 1.6), x0: null, x1: best[0], y1: best[1], cx, cy, hit: !!hit }; p.at = h;
    }
    // Everyone inside comes out just before it goes: out of the side that's clear, and past the camera if there is one
    const spare = F.L.filter(p => p.indoors), C = sim.events.filter(e => e.type === 'crush' && /^(dollhouse|nextdoor|giftshop|motel|diner|gas|ghost|pub|house|chapel|bank|cinema|carpark|shop|flats|office|bakery|turbine|warehouse|stadium|farm|townhall)$/.test(e.b.k)), pri = e => (shots || []).find(q => q.b === e.b) ? 0 : e.b.job ? 1 : 2; C.sort((a, b) => pri(a) - pri(b)); let at = 0;
    for (const e of C) { const b = e.b, n = Math.min(pri(e) ? 6 : 13, spare.length - at); if (n <= 0) break; const q = (shots || []).find(q => q.b === b), d = e.i >= 0 ? sim.d[e.i] : null, cam = q && [q.pose.tx + Math.sin(q.pose.az) * q.pose.dist, q.pose.ty === undefined ? 0 : q.pose.tz + Math.cos(q.pose.az) * q.pose.dist], from = [b.cx, b.cy], base = cam ? Math.atan2(cam[1] - b.cy, cam[0] - b.cx) : Math.atan2(e.dy, e.dx) + Math.PI / 2;
      for (let k = 0; k < n; k++) { const p = spare[at]; let ok = null; for (let m = 0; m < 26 && !ok; m++) { const a = base + (Math.random() - .5) * (cam ? .8 + m * .16 : 1.6 + m * .2), c = Math.cos(a), s2 = Math.sin(a), edge = Math.min((b.w / 2 + p.s * .4) / Math.max(.01, Math.abs(c)), (b.h / 2 + p.s * .4) / Math.max(.01, Math.abs(s2))), x0 = b.cx + c * edge + (Math.random() - .5) * b.w * .3 * Math.abs(s2), y0 = b.cy + s2 * edge + (Math.random() - .5) * b.h * .3 * Math.abs(c), r = edge + 16 + b.top * .2 + Math.random() * (cam ? 60 : 30), x = b.cx + c * r, y = b.cy + s2 * r; if (!free(x, y, p.s * .3) || !safe(x, y) || (d && gap({ k: 'strip', x: d.x, y: d.y, ux: Math.cos(d.a) * d.s, uy: Math.sin(d.a) * d.s, l: d.H * .5, w: d.W / 2 + 1 }, x0, y0) < 1)) continue; ok = [x0, y0, x, y, r - edge]; }
        if (!ok) continue; at++; const late = Math.random(), leave = e.t - (1.1 + late * 1.9) * paceOf(b.top), t0 = Math.max(.02, leave), t1 = Math.max(t0 + .1, Math.min(e.t + .3, t0 + ok[4] / (run * 1.7 * p.r) * pace), Math.min(e.t - .05, t0 + .5)); Object.assign(p, { x: ok[0], y: ok[1], out: false }); p.go = { t0, t1, x0: null, x1: ok[2], y1: ok[3], cx: b.cx, cy: b.cy, hit: true }; p.at = { t: e.t, x: b.cx, y: b.cy }; } }
    F.plan = { on: true }; F.cheer = 0;
  }
  function calm() { if (!F || !F.im) return; F.plan = null; F.cheer = 0; for (const p of F.L) { p.go = null; p.at = null; p.out = false; p.up = Math.min(p.up, .99); p.film = false; p.tx = p.hx; p.ty = p.hy; p.hurry = 3; p.wait = Math.random() * .4; p.hop = 0; } }
  const turnTo = (p, a, k) => { p.a += wrap(a - p.a) * k; };
  let started = 0;
  function step(dt, now, o) {
    if (!F || !F.im) return; const U = F.S.U, sim = o.sim, k = Math.min(1, dt * 7); started = 0; if (F.cheer > 0) F.cheer -= dt * .12;
    for (let i = 0; i < F.L.length; i++) {
      const p = F.L[i]; let up = 0, run = 0; const ox = p.x, oy = p.y;
      if (F.plan && sim) {
        const g = p.go; if (g && sim.t >= g.t0) {
          if (g.x0 == null) { g.x0 = p.x; g.y0 = p.y; started++; p.out = true; } const t = Math.min(1, (sim.t - g.t0) / (g.t1 - g.t0)); if (t < 1) { p.x = g.x0 + (g.x1 - g.x0) * t; p.y = g.y0 + (g.y1 - g.y0) * t; run = 1; up = p.look < 3 || g.hit ? 1 : 0; turnTo(p, Math.atan2(g.y1 - g.y0, g.x1 - g.x0), k * 2); }
          else { p.x = g.x1; p.y = g.y1; turnTo(p, Math.atan2(g.cy - p.y, g.cx - p.x), k); up = p.look === 0 ? .82 : 0; p.film = p.look === 1; }
        } else if (p.at && sim.t > p.at.t - .5) { turnTo(p, Math.atan2(p.at.y - p.y, p.at.x - p.x), k); p.film = p.look === 1; }
        if (F.cheer > .01) { up = Math.max(up, p.look !== 1 ? F.cheer * 1.2 : 0); p.hop = Math.abs(Math.sin(now * 7 + p.r * 9)) * .22 * Math.min(1, F.cheer * 1.6) * (p.r > .9 ? 1 : .5); } else p.hop = 0;
      } else if (dt) { // out for a stroll
        const dx = p.tx - p.x, dy = p.ty - p.y, D = Math.hypot(dx, dy), sp = Math.min(D / dt, 1.25 * U * p.r * (p.hurry || 1) * (U < 1 ? 1.8 : 1) + (p.hurry ? D * 1.2 : 0)); if (D > .02 * p.s && p.wait <= 0) { p.x += dx / D * sp * dt; p.y += dy / D * sp * dt; turnTo(p, Math.atan2(dy, dx), k); run = p.hurry ? .7 : 0; }
        else if (!p.indoors && (p.wait -= dt) <= 0) { p.hurry = 0; p.wait = 1.5 + Math.random() * 7; for (let q = 0; q < 6; q++) { const f = p.area, x = Math.max(f.x, Math.min(f.x + f.w, p.hx + (Math.random() - .5) * p.s * 11)), y = Math.max(f.y, Math.min(f.y + f.h, p.hy + (Math.random() - .5) * p.s * 11)); if (free(x, y, p.s * .3)) { p.tx = x; p.ty = y; break; } } }
      }
      const mv = Math.hypot(p.x - ox, p.y - oy), sp = dt ? mv / dt : 0; p.v += (sp - p.v) * Math.min(1, dt * 12); p.ph += Math.min(dt * 21, mv / p.s * 4.6) + (up > .3 ? dt * 9 : 0); p.up += (up - p.up) * Math.min(1, dt * 9); p.run = (p.run || 0) + (run - (p.run || 0)) * Math.min(1, dt * 9); pose(p, i);
    } flush();
  }
  return { make, aside, near, brief, calm, step, party() { if (F) F.cheer = 1; }, get started() { return started; }, get F() { return F; } };
})();
