// =====================================================================
// Look: a model house photographed on a seamless coloured sweep. Papered walls cut like an architect's
// model, rounded painted-wood furniture, glossy dominoes. Every room has its own colour and time of day,
// and finishing its job changes the light.
// =====================================================================
const K = ROOM_SCALE;
const THEME = {
  playroom: { bg: '#f1b23a', paper: ['#fdf0cf', '#f4c56a', 'stars'], trim: '#fffaf0', skirt: '#e8604a', sun: '#ffedc8', sunI: 1.15, sky: '#fff3da', ground: '#e0a050', hemi: .55, env: .55, glass: ['#8fd0f5', '#e6f6ff'], win: [['T', 262, 46]], pool: '#fff0c0', poolA: .5 },
  bedroom: { bg: '#545aa6', paper: ['#7f8ccb', '#a5afe0', 'moons'], trim: '#e9e7f7', skirt: '#d6d5ee', sun: '#a9b6ff', sunI: .55, sky: '#a3acf0', ground: '#4a4a88', hemi: .5, env: .3, glass: ['#2b3170', '#6d74c4'], win: [['T', 58, 60]], pool: '#aab4ff', poolA: .28,
    after: { bg: '#f59f74', sun: '#ffd49a', sunI: 1.35, sky: '#ffe3c4', ground: '#c9765a', hemi: .55, env: .6, glass: ['#ffb27a', '#fff0c4'], pool: '#ffd58a', poolA: .85 } },
  living: { bg: '#17595a', paper: ['#2c7370', '#3c8883', 'leaf'], trim: '#f3e4c8', skirt: '#f3e4c8', sun: '#ffd7a0', sunI: .62, sky: '#e9c79a', ground: '#23413f', hemi: .42, env: .32, glass: ['#22315f', '#d4785a'], win: [['T', 222, 52]], pool: '#ffb27a', poolA: .3,
    after: { bg: '#141d3f', sun: '#7f93e8', sunI: .3, sky: '#5a6cc0', ground: '#1a2040', hemi: .34, env: .16, glass: ['#0d1436', '#34407e'], pool: '#7f93e8', poolA: .22 } },
  kitchen: { bg: '#8fc7a4', paper: ['#fdf6e6', '#e7dcc0', 'tiles'], trim: '#ffffff', skirt: '#ffffff', sun: '#fff3d6', sunI: 1.2, sky: '#ffffff', ground: '#a9c9a8', hemi: .5, env: .55, glass: ['#9ad8f2', '#f2fbff'], win: [['T', 122, 70]], pool: '#fff3c8', poolA: .5 },
  bathroom: { bg: '#f0948f', paper: ['#fbd5cf', '#fffaf5', 'halftile'], trim: '#ffffff', skirt: '#ffffff', sun: '#fff0e0', sunI: 1.05, sky: '#fff6f2', ground: '#d99a96', hemi: .55, env: .6, glass: ['#bfe6ea', '#f3fdff'], win: [['T', 36, 40]], pool: '#fff4e6', poolA: .4 },
  hallway: { bg: '#d8693c', paper: ['#f6d9a8', '#eebf82', 'stripes'], trim: '#fff3dc', skirt: '#fff3dc', sun: '#ffc98a', sunI: 1.15, sky: '#ffe2ba', ground: '#a8552f', hemi: .5, env: .5, glass: ['#ffb765', '#ffe9b0'], win: [], pool: '#ffd08a', poolA: .5, az: 2.62,
    after: { bg: '#f2a64e', sunI: 1.4, glass: ['#fff0b8', '#ffffff'], poolA: 1 } },
  study: { bg: '#6d2a3c', paper: ['#3e5a48', '#4d6c57', 'damask'], trim: '#a4713f', skirt: '#8a5a30', sun: '#ffdcae', sunI: 1, sky: '#f6d9b0', ground: '#5b2c3a', hemi: .55, env: .5, glass: ['#1b2350', '#4a5aa0'], win: [['T', 128, 44]], pool: '#ffc880', poolA: .3,
    after: { bg: '#b04a44', sunI: 1.25, hemi: .6 } },
  house: { bg: '#3f58a0', trim: '#fff6e6', sun: '#ffe8c4', sunI: .95, sky: '#eef0ff', ground: '#5b6fae', hemi: .52, env: .45, pool: '#fff', poolA: 0 },
};
const PAPER_OF = id => (THEME[id] || THEME.house).paper || ['#eee', '#ddd', 'plain'];

const cv = $('cv');
const T3 = THREE;
const renderer = new T3.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T3.PCFSoftShadowMap;
renderer.outputEncoding = T3.sRGBEncoding;
renderer.toneMapping = T3.LinearToneMapping; renderer.toneMappingExposure = .6;
renderer.localClippingEnabled = true; renderer.shadowMap.autoUpdate = false; let shadeFor = 1; // seconds of shadow updates still owed
const scene = new T3.Scene();
scene.background = new T3.Color('#3f58a0');
const camera = new T3.PerspectiveCamera(30, 1, 4, 6000);
const hemi = new T3.HemisphereLight(0xffffff, 0x888888, 0.6); scene.add(hemi);
const sun = new T3.DirectionalLight(0xffffff, 1);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.35; sun.shadow.radius = 3;
scene.add(sun); scene.add(sun.target);
const fill = new T3.DirectionalLight(0xffffff, .3); scene.add(fill); scene.add(fill.target); // lifts the walls facing you
const raycaster = new T3.Raycaster();
const lin = hex => new T3.Color(hex).convertSRGBToLinear();
let srnd = 11; const rnd = () => (srnd = (srnd * 16807) % 2147483647) / 2147483647; // repeatable texture noise

// a softbox studio for reflections
const ENV = (() => {
  const s = new T3.Scene(), p = new T3.PMREMGenerator(renderer);
  const sky = new T3.SphereGeometry(50, 24, 16), col = []; for (let i = 0; i < sky.attributes.position.count; i++) { const t = Math.max(0, Math.min(1, (sky.attributes.position.getY(i) / 50 * .5 + .5 - .2) / .7)), k = t * t * (3 - 2 * t); col.push(.3 + .65 * k, .26 + .71 * k, .24 + .76 * k); }
  sky.setAttribute('color', new T3.Float32BufferAttribute(col, 3)); s.add(new T3.Mesh(sky, new T3.MeshBasicMaterial({ vertexColors: true, side: T3.BackSide })));
  const panel = (w, h, x, y, z, k) => { const m = new T3.Mesh(new T3.PlaneGeometry(w, h), new T3.MeshBasicMaterial({ color: new T3.Color(k, k, k * .95), side: T3.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  panel(26, 18, -22, 26, -12, 7); panel(10, 26, 30, 14, 10, 3); panel(30, 6, 0, 20, 30, 2.5);
  const t = p.fromScene(s, .02).texture; p.dispose(); return t;
})();
const MAT = {}, ENVMATS = new Set();
function withEnv(m, k = 1) { m.envMap = ENV; m.userData.env = k; m.envMapIntensity = k * .5; ENVMATS.add(m); return m; }
function mat(hex, o = {}) {
  const k = hex + JSON.stringify(o);
  if (!MAT[k]) MAT[k] = withEnv(new T3.MeshStandardMaterial(Object.assign({ color: lin(hex), roughness: 0.7, metalness: 0 }, o)));
  return MAT[k];
}
let R = null; // per-room 3D state

// ---------- textures ----------
const TEXCACHE = {};
function canvasTex(key, w, h, draw) {
  if (!TEXCACHE[key]) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    srnd = 11; draw(c.getContext('2d'), w, h);
    const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; t.wrapS = t.wrapT = T3.RepeatWrapping; t.anisotropy = 8;
    TEXCACHE[key] = t;
  }
  return TEXCACHE[key];
}
const tint = (hex, f) => { const n = parseInt(hex.slice(1), 16), m = v => Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f); return `rgb(${m(n >> 16)},${m(n >> 8 & 255)},${m(n & 255)})`; };
function planks(c, w, h, cols, rows, gap) {
  const rh = h / rows;
  for (let r = 0; r < rows; r++) {
    let x = -rnd() * w * .4;
    while (x < w) {
      const L = w * (.32 + rnd() * .3), col = cols[Math.floor(rnd() * cols.length)];
      c.fillStyle = tint(col, (rnd() - .5) * .14); c.fillRect(x, r * rh, L, rh);
      for (let k = 0; k < 9; k++) { c.strokeStyle = `rgba(70,35,10,${.03 + rnd() * .05})`; c.lineWidth = 1 + rnd() * 1.5; const y = r * rh + rnd() * rh, b = (rnd() - .5) * rh * .5; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + L * .3, y + b, x + L * .6, y - b, x + L, y + b * .3); c.stroke(); }
      c.fillStyle = gap; c.fillRect(x + L - 1.5, r * rh, 2.5, rh); x += L;
    }
    c.fillStyle = gap; c.fillRect(0, r * rh, w, 2.5);
  }
}
const FLOORTEX = {
  wood: { per: 96, rough: .42, draw: (c, w, h) => planks(c, w, h, ['#c98d55', '#d39a61', '#bd8049', '#dba66e'], 9, 'rgba(70,35,12,.55)') },
  darkwood: { per: 90, rough: .35, draw: (c, w, h) => { // herringbone
    c.fillStyle = '#5a3520'; c.fillRect(0, 0, w, h); const u = w / 8;
    for (let i = -2; i < 12; i++) for (let j = -2; j < 12; j++) for (const s of [0, 1]) {
      c.save(); c.translate((i + j) * u * 1, (j - i) * u + h / 2); c.rotate(s ? Math.PI / 4 : -Math.PI / 4);
      c.fillStyle = tint(['#7a4a2b', '#86532f', '#6d4025'][Math.floor(rnd() * 3)], (rnd() - .5) * .16);
      c.fillRect(s ? 1 : 1, s ? 1 : -u * .7 + 1, u * 1.41 * 1.0 - 2, u * .705 - 2); c.restore();
    } } },
  stair: { per: 60, rough: .45, draw: (c, w, h) => planks(c, w, h, ['#b67a45', '#c1854e'], 4, 'rgba(70,35,12,.25)') },
  cork: { per: 60, rough: .9, draw: (c, w, h) => { // foam play tiles
    const cols = ['#f7dca0', '#f3d08a', '#f9e4b4', '#f0c97e'], n = 2, u = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { c.fillStyle = cols[(i + j * 2) % 4]; c.fillRect(i * u, j * u, u, u); }
    for (let k = 0; k < 5000; k++) { c.fillStyle = rnd() < .5 ? 'rgba(255,255,255,.10)' : 'rgba(150,90,20,.06)'; c.fillRect(rnd() * w, rnd() * h, 2, 2); }
    c.strokeStyle = 'rgba(160,100,30,.35)'; c.lineWidth = 3; const jig = (x0, y0, dx, dy) => { c.beginPath(); c.moveTo(x0, y0); for (let k = 0; k < 6; k++) { const a = (k + .5) / 6 * u * 1, s = k % 2 ? 7 : -7; c.lineTo(x0 + dx * (a - 9) , y0 + dy * (a - 9)); c.lineTo(x0 + dx * (a - 12) + dy * s, y0 + dy * (a - 12) + dx * s); c.lineTo(x0 + dx * (a + 12) + dy * s, y0 + dy * (a + 12) + dx * s); c.lineTo(x0 + dx * (a + 9), y0 + dy * (a + 9)); } c.lineTo(x0 + dx * u, y0 + dy * u); c.stroke(); };
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { jig(i * u, j * u, 1, 0); jig(i * u, j * u, 0, 1); }
  } },
  carpet: { per: 40, rough: 1, draw: (c, w, h) => { c.fillStyle = '#c9c4dc'; c.fillRect(0, 0, w, h); for (let i = 0; i < 15000; i++) { c.fillStyle = rnd() < .5 ? 'rgba(255,255,255,.16)' : 'rgba(70,60,120,.12)'; const a = rnd() * 6.3; c.fillRect(rnd() * w, rnd() * h, 1 + Math.abs(Math.cos(a)) * 3, 1 + Math.abs(Math.sin(a)) * 3); } } },
  tile: { per: 46, rough: .22, draw: (c, w, h) => { const u = w / 2; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? '#5f9c84' : '#f8f1de'; c.fillRect(i * u, j * u, u, u); for (let k = 0; k < 14; k++) { c.strokeStyle = (i + j) % 2 ? 'rgba(255,255,255,.08)' : 'rgba(120,100,60,.06)'; c.lineWidth = 2; c.beginPath(); const x = i * u + rnd() * u, y = j * u + rnd() * u; c.moveTo(x, y); c.lineTo(Math.min(i * u + u, x + 40), Math.min(j * u + u, y + 30)); c.stroke(); } } c.strokeStyle = 'rgba(60,70,50,.35)'; c.lineWidth = 3; c.strokeRect(0, 0, u, u); c.strokeRect(u, u, u, u); c.strokeRect(u, 0, u, u); c.strokeRect(0, u, u, u); } },
  bath: { per: 26, rough: .18, draw: (c, w, h) => { // penny-round mosaic
    c.fillStyle = '#d9ccc4'; c.fillRect(0, 0, w, h); const n = 6, d = w / n, rh = h / 6;
    for (let j = -1; j <= 6; j++) for (let i = -1; i <= n; i++) { const jj = (j + 6) % 6, ii = (i + n) % n, dark = jj % 3 === 0 && ii % 3 === (jj ? 1 : 0); c.fillStyle = dark ? '#3f8f95' : tint('#fffaf4', -((ii * 7 + jj * 13) % 5) * .012); c.beginPath(); c.arc((i + (jj % 2 ? .5 : 0)) * d + d / 2, (j + .5) * rh, d * .45, 0, 7); c.fill(); } } },
};
FLOORTEX.oak = FLOORTEX.darkwood;
function floorMat(type, w, h, id, small) {
  if (type === 'map') return mapMat(id, w, h, small);
  const F = FLOORTEX[type] || FLOORTEX.wood, base = canvasTex('floor-' + type, 512, 512, F.draw);
  const t = base.clone(); t.needsUpdate = true; t.repeat.set(w / F.per, h / F.per);
  return withEnv(new T3.MeshStandardMaterial({ map: t, roughness: F.rough }), F.rough < .5 ? .8 : .5);
}
// wallpaper: one repeat is 48 cm square
const PAPERS = {}; // more patterns, by name (nextdoor.js)
function paperTex(id) {
  const [a, b, kind] = PAPER_OF(id);
  return canvasTex('paper-' + id, 256, 256, (c, w, h) => {
    c.fillStyle = a; c.fillRect(0, 0, w, h); c.fillStyle = b; c.strokeStyle = b;
    const at = f => { for (const [x, y] of [[64, 64], [192, 192]]) f(x, y); };
    if (PAPERS[kind]) PAPERS[kind](c, w, h, a, b);
    else if (kind === 'stripes') for (let x = 0; x < w; x += 64) { c.fillRect(x, 0, 30, h); c.fillRect(x + 36, 0, 3, h); }
    else if (kind === 'stars') { at((x, y) => { c.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 9 : 22, t = k * Math.PI / 5 - Math.PI / 2; c.lineTo(x + Math.cos(t) * r, y + Math.sin(t) * r); } c.fill(); }); for (const [x, y] of [[192, 64], [64, 192]]) { c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); } }
    else if (kind === 'moons') { at((x, y) => { c.beginPath(); c.arc(x, y, 18, 0, 7); c.fill(); c.fillStyle = a; c.beginPath(); c.arc(x + 9, y - 5, 16, 0, 7); c.fill(); c.fillStyle = b; }); for (const [x, y] of [[192, 60], [64, 190], [140, 128], [20, 120]]) { c.beginPath(); c.arc(x, y, 3.5, 0, 7); c.fill(); } }
    else if (kind === 'leaf') { c.lineWidth = 3; at((x, y) => { for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { c.beginPath(); c.ellipse(x + s * 13, y - 26 + k * 22, 15, 6, s * -.6, 0, 7); c.fill(); } c.beginPath(); c.moveTo(x, y - 40); c.lineTo(x, y + 44); c.stroke(); }); }
    else if (kind === 'damask') at((x, y) => { for (let k = 0; k < 4; k++) { c.beginPath(); c.ellipse(x, y, 11, 34, k * Math.PI / 4, 0, 7); c.fill(); } c.fillStyle = a; c.beginPath(); c.arc(x, y, 8, 0, 7); c.fill(); c.fillStyle = b; });
    else if (kind === 'tiles') { c.lineWidth = 3; for (let j = 0; j < 8; j++) { const y = j * 32; c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); for (let x = j % 2 ? 32 : 0; x < w; x += 64) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 32); c.stroke(); } } }
    else if (kind === 'halftile') { at((x, y) => { c.beginPath(); c.arc(x, y, 20, 0, 7); c.fill(); }); for (const [x, y] of [[192, 64], [64, 192]]) { c.beginPath(); c.arc(x, y, 8, 0, 7); c.fill(); } }
  });
}
function rugTex(kind) {
  return canvasTex('rug-' + kind, 512, 512, (c, w, h) => {
    const weave = () => { for (let i = 0; i < 9000; i++) { c.fillStyle = rnd() < .5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.06)'; c.fillRect(rnd() * w, rnd() * h, 4, 1.5); } };
    if (kind === 'rug') {
      c.fillStyle = '#c2453a'; c.fillRect(0, 0, w, h); c.fillStyle = '#f4d9a6'; c.fillRect(26, 26, w - 52, h - 52); c.fillStyle = '#23566b'; c.fillRect(40, 40, w - 80, h - 80); c.fillStyle = '#c2453a'; c.fillRect(84, 84, w - 168, h - 168);
      c.fillStyle = '#f4d9a6'; for (let k = 0; k < 11; k++) for (const [x, y] of [[62 + k * 38.8, 62], [62 + k * 38.8, h - 62], [62, 62 + k * 38.8], [w - 62, 62 + k * 38.8]]) { c.save(); c.translate(x, y); c.rotate(Math.PI / 4); c.fillRect(-7, -7, 14, 14); c.restore(); }
      for (const [r, col] of [[120, '#f4d9a6'], [104, '#e08a3c'], [74, '#23566b'], [44, '#f4d9a6'], [22, '#c2453a']]) { c.fillStyle = col; c.save(); c.translate(w / 2, h / 2); c.rotate(Math.PI / 4); c.fillRect(-r * .8, -r * .8, r * 1.6, r * 1.6); c.restore(); }
    } else if (kind === 'runner') {
      c.fillStyle = '#2d5f73'; c.fillRect(0, 0, w, h); c.fillStyle = '#f6dfb2'; c.fillRect(30, 14, 14, h - 28); c.fillRect(w - 44, 14, 14, h - 28);
      for (let y = 40; y < h; y += 72) { c.fillStyle = '#e07a3e'; c.beginPath(); c.moveTo(w / 2, y - 30); c.lineTo(w / 2 + 120, y); c.lineTo(w / 2, y + 30); c.lineTo(w / 2 - 120, y); c.fill(); c.fillStyle = '#f6dfb2'; c.beginPath(); c.moveTo(w / 2, y - 14); c.lineTo(w / 2 + 56, y); c.lineTo(w / 2, y + 14); c.lineTo(w / 2 - 56, y); c.fill(); }
    } else if (kind === 'track') { // a printed road rug
      c.fillStyle = '#6dbb6a'; c.fillRect(0, 0, w, h); c.lineJoin = 'round';
      const road = () => { c.beginPath(); c.ellipse(w / 2, h / 2, w * .36, h * .34, 0, 0, 7); c.moveTo(w * .5, h * .16); c.lineTo(w * .5, h * .84); c.moveTo(0, h * .5); c.lineTo(w * .14, h * .5); c.moveTo(w * .86, h * .5); c.lineTo(w, h * .5); };
      c.strokeStyle = '#4b5566'; c.lineWidth = 62; road(); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 5; c.setLineDash([22, 18]); road(); c.stroke(); c.setLineDash([]);
      for (const [x, y, col] of [[60, 60, '#e8604a'], [450, 70, '#f1b23a'], [70, 440, '#4b87d6'], [440, 440, '#e8604a'], [180, 256, '#fff3da'], [335, 256, '#f1b23a']]) { c.fillStyle = 'rgba(0,0,0,.15)'; c.fillRect(x - 22, y - 16, 50, 46); c.fillStyle = col; c.fillRect(x - 25, y - 22, 50, 46); c.fillStyle = tint(col, -.25); c.fillRect(x - 25, y, 50, 24); }
    } else { // bath mat
      c.fillStyle = '#3f9aa0'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 14;
      for (let y = 20; y < h + 40; y += 62) { c.beginPath(); for (let x = -20; x <= w + 20; x += 8) c.lineTo(x, y + Math.sin(x / 26) * 14); c.stroke(); }
    }
    weave();
  });
}

// ---------- mesh helpers ----------
// box with rounded edges; same face order and material slots as BoxGeometry
function roundBoxGeo(w, h, d, r, n = 2) {
  r = Math.min(r, w / 2, h / 2, d / 2);
  const pos = [], nor = [], uv = [], idx = [], geo = new T3.BufferGeometry(), half = [w / 2, h / 2, d / 2];
  const line = H => { const a = []; for (let k = 0; k <= n; k++) a.push(-H + r - r * Math.tan((1 - k / n) * Math.PI / 4)); return a.concat(a.map(v => -v).reverse()); };
  const faces = [[2, 1, 0, -1, -1, 1], [2, 1, 0, 1, -1, -1], [0, 2, 1, 1, 1, 1], [0, 2, 1, 1, -1, -1], [0, 1, 2, 1, -1, 1], [0, 1, 2, -1, -1, -1]];
  let start = 0;
  faces.forEach(([ua, va, na, us, vs, ns], f) => {
    const U = line(half[ua]), V = line(half[va]), base = pos.length / 3, N = U.length;
    for (const v of V) for (const u of U) {
      const p = [0, 0, 0]; p[ua] = u * us; p[va] = v * -vs; p[na] = half[na] * ns;
      const q = p.map((c, i) => Math.max(-half[i] + r, Math.min(half[i] - r, c)));
      let dx = p[0] - q[0], dy = p[1] - q[1], dz = p[2] - q[2]; const L = Math.hypot(dx, dy, dz) || 1; dx /= L; dy /= L; dz /= L;
      if (L === 1 && !dx && !dy && !dz) { if (na === 0) dx = ns; else if (na === 1) dy = ns; else dz = ns; }
      pos.push(q[0] + dx * r, q[1] + dy * r, q[2] + dz * r); nor.push(dx, dy, dz);
      uv.push(u / w * (ua === 0 ? 1 : w / (half[ua] * 2)) + .5, v / (half[va] * 2) + .5);
    }
    for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) { const a = base + j * N + i, b = a + 1, c = a + N, e = c + 1; idx.push(a, b, e, a, e, c); }
    const cnt = (N - 1) * (N - 1) * 6; geo.addGroup(start, cnt, f); start += cnt;
  });
  geo.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new T3.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  // winding: make sure every triangle faces along its normal
  const P = geo.attributes.position, Nn = geo.attributes.normal, I = geo.index.array, A = new T3.Vector3(), B = new T3.Vector3(), C = new T3.Vector3(), M = new T3.Vector3();
  for (let i = 0; i < I.length; i += 3) {
    A.fromBufferAttribute(P, I[i]); B.fromBufferAttribute(P, I[i + 1]).sub(A); C.fromBufferAttribute(P, I[i + 2]).sub(A); B.cross(C);
    M.fromBufferAttribute(Nn, I[i]).add(A.fromBufferAttribute(Nn, I[i + 1])).add(A.fromBufferAttribute(Nn, I[i + 2]));
    if (B.dot(M) < 0) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; }
  }
  return geo;
}
function box(g, w, h, d, x, y, z, m, cast = true, r) {
  const mn = Math.min(w, h, d), mesh = new T3.Mesh(mn < .7 ? new T3.BoxGeometry(w, h, d) : roundBoxGeo(w, h, d, r != null ? r : Math.min(1.1, mn * .22), r > 2 ? 4 : 2), m);
  mesh.position.set(x, y, z); mesh.castShadow = cast; mesh.receiveShadow = true; g.add(mesh); return mesh;
}
// same, but y is the underside
const slab = (g, w, h, d, x, y, z, m, r, cast = true) => box(g, w, h, d, x, y + h / 2, z, m, cast, r);
function cyl(g, rt, rb, h, x, y, z, m, seg = 28) {
  const mesh = new T3.Mesh(new T3.CylinderGeometry(rt, rb, h, seg), m);
  mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh); return mesh;
}
function ball(g, r, x, y, z, m, sx = 1, sy = 1, sz = 1, seg = 22) {
  const mesh = new T3.Mesh(new T3.SphereGeometry(r, seg, Math.round(seg * .7)), m);
  mesh.scale.set(sx, sy, sz); mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh); return mesh;
}
function lathe(g, pts, x, y, z, m, seg = 32) {
  const mesh = new T3.Mesh(new T3.LatheGeometry(pts.map(p => new T3.Vector2(p[0], p[1])), seg), m);
  mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh); return mesh;
}
const glow = (hex, k = 1, o = {}) => new T3.MeshStandardMaterial(Object.assign({ color: lin(hex), emissive: lin(hex), emissiveIntensity: k, roughness: .6 }, o));
const chrome = () => mat('#d5dade', { metalness: .9, roughness: .18 }), brass = () => mat('#d8a445', { metalness: .85, roughness: .28 });
const ceramic = () => mat('#f1ece2', { roughness: .12 });
const woodTex = (hex, key) => canvasTex('wd' + key, 256, 256, (c, w, h) => { c.fillStyle = hex; c.fillRect(0, 0, w, h); for (let k = 0; k < 70; k++) { c.strokeStyle = `rgba(50,22,6,${.03 + rnd() * .07})`; c.lineWidth = 1 + rnd() * 3; const y = rnd() * h; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w * .3, y + rnd() * 14 - 7, w * .6, y + rnd() * 14 - 7, w, y); c.stroke(); } });
const WOODS = { walnut: '#7b4a2b', oak: '#c18a53', honey: '#dda864', dark: '#4e2f1f' };
const wood = (k, rough = .38) => { const id = 'W' + k + rough; if (!MAT[id]) MAT[id] = withEnv(new T3.MeshStandardMaterial({ map: woodTex(WOODS[k], k), roughness: rough }), .8); return MAT[id]; };
const paint = (hex, rough = .45) => mat(hex, { roughness: rough });
const cloth = hex => mat(hex, { roughness: .95 });
const feet = (g, x, y, w, h, e, H, m, t = 2.4, inset = 3) => { for (const [a, b] of [[x + inset, y + inset], [x + w - inset, y + inset], [x + inset, y + h - inset], [x + w - inset, y + h - inset]]) { const l = cyl(g, t * .62, t * .42, H, a, e + H / 2, b, m, 12); l.castShadow = true; } };

// ---------- furniture ----------
function buildFurniture(g, f, W) {
  if (ART2.furniture(g, f, W)) return;
  if (f.r) {
    const e = floorAt(W, f.cx, f.cy), r = f.r, x = f.cx, z = f.cy;
    if (f.k === 'plant') {
      lathe(g, [[0, 0], [r * .42, 0], [r * .55, r * .9], [r * .62, r * .92], [r * .62, r * 1.08], [r * .5, r * 1.08], [r * .48, r * .9], [0, r * .9]], x, e, z, paint('#e0653f', .6));
      const lm = [paint('#3f8a4a', .5), paint('#57a457', .5), paint('#2f7443', .5)];
      for (let k = 0; k < 13; k++) { // big paddle leaves on arching stems
        const a = k * 2.4, up = .45 + (k % 4) * .2, L = r * (1.5 + (k % 3) * .35), piv = new T3.Group(); piv.position.set(x, e + r * .95, z); piv.rotation.set(0, a, 0); g.add(piv);
        const tilt = new T3.Group(); tilt.rotation.z = up + .25; piv.add(tilt);
        const leaf = ball(tilt, 1, L * .78, 0, 0, lm[k % 3], L * .42, .5, r * .36, 14); leaf.rotation.z = -.35;
        const stem = cyl(tilt, .4, .5, L * .5, L * .25, 0, 0, lm[2], 6); stem.rotation.z = Math.PI / 2;
      }
    } else if (f.k === 'lamp') {
      const H = f.top;
      cyl(g, r * .72, r * .8, 2, x, e + 1, z, brass()); cyl(g, .9, .9, H - 16, x, e + (H - 16) / 2, z, brass(), 12);
      const shadeM = glow('#ffd98e', .9, { side: T3.DoubleSide, roughness: .9 });
      const shade = new T3.Mesh(new T3.CylinderGeometry(r * .55, r * 1.05, 19, 36, 1, true), shadeM); shade.position.set(x, e + H - 10, z); g.add(shade);
      const bulb = ball(g, 3, x, e + H - 12, z, glow('#fff3cf', 1.6)); bulb.castShadow = false;
      const light = new T3.PointLight(0xffb45e, 1.5, 230, 1.7); light.position.set(x + 6, e + H - 22, z + 8); g.add(light);
      const pool = glowDisc(g, x + 6, e + .35, z + 10, 62, '#ffb45e', .5);
      R.lamps.push({ shadeM, light, pool, bulb });
    } else if (f.k === 'basket') {
      const t = canvasTex('wicker', 128, 64, (c, w, h) => { c.fillStyle = '#c89550'; c.fillRect(0, 0, w, h); for (let j = 0; j < 8; j++) for (let i = 0; i < 16; i++) { c.fillStyle = (i + j) % 2 ? '#dbad6b' : '#a87535'; c.fillRect(i * 8 + .5, j * 8 + .5, 7, 7); } }).clone(); t.needsUpdate = true; t.repeat.set(3, 2);
      const m = new T3.Mesh(new T3.CylinderGeometry(r, r * .85, f.top - 1, 28, 1, true), withEnv(new T3.MeshStandardMaterial({ map: t, roughness: .9, side: T3.DoubleSide }), .4)); m.position.set(x, e + (f.top - 1) / 2, z); m.castShadow = m.receiveShadow = true; g.add(m);
      const rim = new T3.Mesh(new T3.TorusGeometry(r, 1, 8, 32), paint('#a87535', .8)); rim.rotation.x = Math.PI / 2; rim.position.set(x, e + f.top - 1, z); g.add(rim);
      ball(g, r * .7, x - 2, e + f.top - 2, z + 1, cloth('#f4a7a0'), 1, .55, .9); ball(g, r * .5, x + 4, e + f.top - 1, z - 3, cloth('#fff6e6'), 1, .6, 1);
    } else if (f.k === 'globe') {
      const H = f.top;
      lathe(g, [[0, 0], [r * .75, 0], [r * .7, 2], [2, 4], [1.2, 8], [1.2, H - r * 2 - 2], [0, H - r * 2 - 2]], x, e, z, wood('walnut'));
      const tex = canvasTex('globe', 512, 256, (c, w, h) => { c.fillStyle = '#3c86b8'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,.18)'; for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(i * w / 12, 0); c.lineTo(i * w / 12, h); c.stroke(); } for (let j = 1; j < 6; j++) { c.beginPath(); c.moveTo(0, j * h / 6); c.lineTo(w, j * h / 6); c.stroke(); }
        for (const [px, py, rx, ry, a] of [[95, 78, 52, 30, .3], [135, 165, 24, 48, .2], [265, 78, 62, 26, -.1], [290, 145, 30, 42, .1], [385, 82, 70, 36, .1], [430, 178, 30, 18, 0], [60, 30, 30, 10, 0]]) { c.fillStyle = '#e4c56c'; c.beginPath(); c.ellipse(px, py, rx, ry, a, 0, 7); c.fill(); c.fillStyle = '#8dbb63'; c.beginPath(); c.ellipse(px - 4, py - 3, rx * .8, ry * .75, a, 0, 7); c.fill(); } });
      const b = ball(g, r, x, e + H - r, z, withEnv(new T3.MeshStandardMaterial({ map: tex, roughness: .3 }), .8), 1, 1, 1, 36); b.rotation.set(0, 1.2, .4);
      const arc = new T3.Mesh(new T3.TorusGeometry(r + 1.4, .55, 8, 40, Math.PI), brass()); arc.position.copy(b.position); arc.rotation.z = -Math.PI / 2 + .4; g.add(arc);
    } else if (f.k === 'bin') {
      cyl(g, r, r * .86, f.top - 4, x, e + (f.top - 4) / 2, z, chrome(), 32); lathe(g, [[r * 1.04, 0], [r * 1.04, 1.5], [r * .7, 4.2], [0, 5]], x, e + f.top - 4, z, paint('#2f3b3a', .3));
    } else if (f.k === 'tent') {
      const n = 6, m1 = cloth('#fff4df'), m2 = cloth('#ef7257');
      for (let k = 0; k < n; k++) { const a0 = k / n * Math.PI * 2 + Math.PI / 2 + .3, a1 = (k + 1) / n * Math.PI * 2 + Math.PI / 2 + .3; if (k === 5) continue;
        const geo = new T3.BufferGeometry(), H = f.top * .92; geo.setAttribute('position', new T3.Float32BufferAttribute([Math.cos(a0) * r, 0, Math.sin(a0) * r, Math.cos(a1) * r, 0, Math.sin(a1) * r, 0, H, 0], 3)); geo.computeVertexNormals();
        const mm = (k % 2 ? m1 : m2).clone(); mm.side = T3.DoubleSide; const s = new T3.Mesh(geo, mm); s.position.set(x, e, z); s.castShadow = true; s.receiveShadow = true; g.add(s);
        const pole = cyl(g, .7, .7, Math.hypot(r, H) * 1.08, x + Math.cos(a0) * r * .48, e + H * .52, z + Math.sin(a0) * r * .48, wood('honey'), 8); pole.quaternion.setFromUnitVectors(new T3.Vector3(0, 1, 0), new T3.Vector3(-Math.cos(a0) * r, H, -Math.sin(a0) * r).normalize()); }
      ball(g, 9, x, e + 3, z, cloth('#4f7fd0'), 1.3, .5, 1.1);
      for (let k = 0; k < 6; k++) ball(g, 1.3, x - r * .5 + k * 5, e + 1.2, z + r * 1.02 + (k % 2) * 2, glow('#ffe39a', .9), 1, 1, 1, 8);
    } else if (f.k === 'beanbag') {
      ball(g, r, x, e + f.top * .42, z, cloth('#e8604a'), 1, .62, 1, 28); ball(g, r * .72, x - r * .12, e + f.top * .74, z - r * .22, cloth('#ee6f58'), 1, .58, .8, 24);
      const seam = new T3.Mesh(new T3.TorusGeometry(r * .99, .4, 6, 40), cloth('#b8412f')); seam.rotation.x = Math.PI / 2; seam.position.set(x, e + f.top * .42, z); g.add(seam);
    }
    return;
  }
  const { x, y, w, h } = f, e = floorAt(W, x + w / 2, y + h / 2), cx = x + w / 2, cz = y + h / 2, H = f.top;
  switch (f.k) {
    case 'bed': {
      slab(g, w, 11, h, cx, e + 5, cz, wood('honey'), 2); feet(g, x, y, w, h, e, 6, wood('honey'), 5, 6);
      slab(g, w - 4, 13, h - 6, cx, e + 15, cz + 1, cloth('#fffaf2'), 4);
      slab(g, w + 1, 8, h * .68, cx, e + H - 7.6, cz + h * .16, cloth('#e7654c'), 3.6); // duvet
      const q = canvasTex('quilt', 256, 256, (c, a, b) => { const cols = ['#f0b13c', '#fff2da', '#ea6a50', '#4b87b8', '#fff2da', '#69a878']; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { c.fillStyle = cols[(i * 2 + j * 5) % 6]; c.fillRect(i * a / 6, j * b / 6, a / 6, b / 6); c.fillStyle = cols[(i + j * 3 + 2) % 6]; c.beginPath(); c.moveTo(i * a / 6, j * b / 6); c.lineTo((i + 1) * a / 6, j * b / 6); c.lineTo(i * a / 6, (j + 1) * b / 6); c.fill(); } c.strokeStyle = 'rgba(90,40,20,.25)'; c.setLineDash([4, 4]); for (let i = 0; i <= 6; i++) { c.strokeRect(i * a / 6, -5, a / 6, b + 10); c.strokeRect(-5, i * b / 6, a + 10, b / 6); } });
      const qm = cloth('#e7654c'), top = withEnv(new T3.MeshStandardMaterial({ map: q, roughness: .95 }), .4);
      slab(g, w + 2.6, 8.4, h * .46, cx, e + H - 7.2, cz + h * .265, [qm, qm, top, qm, qm, qm], 3.4);
      for (const s of [-1, 1]) { const p = slab(g, w * .4, 8, 22, cx + s * w * .23, e + H - 7, y + 17, cloth('#ffffff'), 3.9); p.rotation.x = .12; }
      slab(g, w + 2, 44, 4.5, cx, e, y + 1.6, wood('honey'), 2.2);
      break;
    }
    case 'nightstand': case 'dresser': {
      const m = f.k === 'dresser' ? paint('#f3efe4', .4) : wood('honey'), n = f.k === 'dresser' ? 4 : 2, lh = 5;
      feet(g, x, y, w, h, e, lh + 1, wood('walnut'), 3);
      slab(g, w - 1, H - lh - 2, h - 1, cx, e + lh, cz, m, 1.2); slab(g, w + 1.6, 2.4, h + 1.6, cx, e + H - 2.4, cz, f.k === 'dresser' ? wood('oak') : m, 1.1);
      const dh = (H - lh - 6) / n, side = f.k === 'dresser';
      for (let k = 0; k < n; k++) for (let c = 0; c < (side ? 2 : 1); c++) {
        const y0 = e + lh + 2 + k * dh, fm = side ? paint(['#7f8ccb', '#98a4da'][(k + c) % 2], .45) : wood('honey', .5);
        if (side) { const L = h / 2 - 5, zc = y + h * (c ? .75 : .25); slab(g, 1.6, dh - 2, L, x + w - .4, y0, zc, fm, .7); ball(g, 1.3, x + w + 1.3, y0 + dh / 2 - 1, zc, brass()); }
        else { slab(g, w - 6, dh - 2, 1.6, cx, y0, y + h - .4, fm, .7); ball(g, 1.2, cx, y0 + dh / 2 - 1, y + h + 1, brass()); }
      }
      break;
    }
    case 'toybox': {
      slab(g, w - 2, H - 5, h - 2, cx, e, cz, paint('#3f8fb0'), 1.6); slab(g, w, 5, h, cx, e + H - 5, cz, paint('#ffd05a'), 2);
      const st = new T3.Mesh(new T3.CylinderGeometry(7, 7, 1, 5), paint('#ffd05a')); st.rotation.set(Math.PI / 2, 0, 0); st.position.set(cx, e + (H - 5) / 2, y + h - .8); g.add(st);
      break;
    }
    case 'cubby': {
      slab(g, w, H, 2, cx, e, y + 1, paint('#fff8ea')); slab(g, w, 2.6, h, cx, e + H - 2.6, cz, wood('honey'), 1); slab(g, w, 2.4, h, cx, e, cz, wood('honey'), 1);
      const n = 4; for (let k = 0; k <= n; k++) slab(g, 2, H - 4, h - 1, x + 1 + k * (w - 2) / n, e + 2, cz, wood('honey'), .6);
      const cols = ['#e8604a', '#3f8fb0', '#69a878', '#f1b23a'];
      for (let k = 0; k < n; k++) { const bx = x + (k + .5) * (w - 2) / n + 1, bw = w / n - 6; slab(g, bw, H * .52, h - 5, bx, e + 2.6, cz + 1, cloth(cols[k]), 1.6); const hole = slab(g, bw * .4, 2.4, .8, bx, e + H * .36, y + h - .9, paint('#3a2a22', .9), .3); hole.castShadow = false; }
      break;
    }
    case 'kidtable': {
      slab(g, w, 3, h, cx, e + H - 3, cz, paint('#69b59a', .35), 1.4); feet(g, x, y, w, h, e, H - 2, paint('#fff6e4'), 3.4, 5);
      break;
    }
    case 'sofa': {
      const m = cloth('#e58a3c'), m2 = cloth('#ee9a4c');
      feet(g, x, y, w, h, e, 5, wood('walnut'), 3.4, 5); slab(g, w, 12, h, cx, e + 4, cz, m, 4); slab(g, 13, 36, h, x + 6.5, e + 4, cz, m, 6);
      for (const zz of [y + 6, y + h - 6]) slab(g, w, 24, 12, cx, e + 4, zz, m, 5.5);
      for (let k = 0; k < 3; k++) { const L = (h - 25) / 3, zc = y + 12.5 + (k + .5) * L; slab(g, w - 14, 8, L - 1, x + 13 + (w - 14) / 2, e + 15.5, zc, m2, 3.6); const b = slab(g, 8, 20, L - 2, x + 15, e + 21, zc, m2, 3.9); b.rotation.z = .14; }
      const p1 = slab(g, 5, 13, 13, x + 23, e + 23, y + 20, cloth('#2c7370'), 2.4); p1.rotation.set(.1, .3, .3); const p2 = slab(g, 5, 13, 13, x + 23, e + 23, y + h - 21, cloth('#fbe6bc'), 2.4); p2.rotation.set(-.1, -.3, .3);
      break;
    }
    case 'armchair': {
      const m = cloth('#c2453a'), m2 = cloth('#d2584b');
      feet(g, x, y, w, h, e, 5, wood('walnut'), 3, 5); slab(g, w, 13, h, cx, e + 4, cz, m, 4.5); slab(g, w, 40, 11, cx, e + 4, y + 5.5, m, 5.4);
      for (const xx of [x + 5, x + w - 5]) slab(g, 10, 23, h - 3, xx, e + 4, cz + 1, m, 4.9); slab(g, w - 20, 8, h - 13, cx, e + 15.5, cz + 5, m2, 3.6);
      break;
    }
    case 'table': {
      slab(g, w, 3.4, h, cx, e + H - 3.4, cz, wood('walnut', .28), 1.6); feet(g, x, y, w, h, e, H - 2, wood('walnut'), 3.6, 6); slab(g, w - 14, 1.6, h - 14, cx, e + 8, cz, wood('walnut'), .7);
      slab(g, 17, 1.8, 12, cx - 5, e + 9.6, cz + 9, paint('#e0653f'), .5); slab(g, 14, 1.6, 11, cx - 3, e + 11.4, cz + 8, paint('#4b87b8'), .5);
      break;
    }
    case 'tv': {
      feet(g, x, y, w, h, e, 6, wood('walnut'), 3, 5); slab(g, w, H - 5, h, cx, e + 5, cz, wood('walnut'), 1.6);
      for (let k = 0; k < 3; k++) slab(g, 1.2, H - 11, h / 3 - 3, x - .3, e + 8, y + (k + .5) * h / 3, k === 1 ? paint('#24312f', .3) : wood('oak'), .5);
      slab(g, 12, 2, 26, cx + 2, e + H, cz, paint('#20242b', .3), .8); slab(g, 3, 5, 6, cx + 3, e + H + 1, cz, paint('#20242b', .3));
      const tvc = document.createElement('canvas'); tvc.width = 160; tvc.height = 90; const tvt = new T3.CanvasTexture(tvc); tvt.encoding = T3.sRGBEncoding;
      const screenM = new T3.MeshStandardMaterial({ color: lin('#0b0d12'), emissive: new T3.Color(1, 1, 1), emissiveMap: tvt, emissiveIntensity: 0, roughness: .12 }); withEnv(screenM, 1.2);
      const scr = slab(g, 3, 48, h * .84, cx + 3, e + H + 5, cz, paint('#16181d', .3), 1); const pl = new T3.Mesh(new T3.PlaneGeometry(h * .84 - 4, 44), screenM); pl.rotation.y = -Math.PI / 2; pl.position.set(cx + 1.4, e + H + 29, cz); g.add(pl); scr.receiveShadow = false;
      const light = new T3.PointLight(0x7fc0ff, 0, 220, 1.6); light.position.set(x - 26, e + H + 26, cz); g.add(light);
      R.tvs.push({ screenM, c: tvc, tex: tvt, light });
      break;
    }
    case 'counter': case 'island': {
      const cab = f.k === 'island' ? paint('#e9a13b', .5) : paint('#3f7f6d', .5), door = f.k === 'island' ? paint('#f0ad4a', .5) : paint('#4a8d7a', .5);
      slab(g, w - 4, 6, h - 4, cx, e, cz, paint('#2d3b38')); slab(g, w - 1, H - 9, h - 1, cx, e + 5, cz, cab, 1);
      slab(g, w + 2, 4, h + 2, cx, e + H - 4, cz, f.k === 'island' ? wood('honey', .35) : paint('#efe6d2', .2), 1.4);
      const face = (n, along, at, sx) => { for (let k = 0; k < n; k++) { const L = (along ? w : h) / n; if (along) { slab(g, L - 2.5, H - 14, 1.4, x + (k + .5) * L, e + 7.5, at, door, .6); slab(g, 7, 1.2, 1.2, x + (k + .5) * L, e + H - 14, at + 1.4, brass(), .5); } else { slab(g, 1.4, H - 14, L - 2.5, at, e + 7.5, y + (k + .5) * L, door, .6); slab(g, 1.2, 1.2, 7, at + sx, e + H - 14, y + (k + .5) * L, brass(), .5); } } };
      if (f.k === 'island') { face(3, true, y + h - .4); face(2, false, x + w - .4, 1.4); face(2, false, x + .4, -1.4); }
      else if (w > h * 2) {
        face(5, true, y + h - .4);
        const sx = x + 47 * K + 10, sz = y + h * .5; // sink let into the worktop (flush, so dominoes can cross it)
        const s1 = slab(g, 34, .5, 22, sx, e + H - .45, sz, chrome(), 2, false); s1.receiveShadow = true; const s2 = slab(g, 30, .2, 18, sx, e + H + .02, sz, mat('#8d989c', { metalness: .7, roughness: .3 }), 2, false); s2.renderOrder = 1;
        const tap = new T3.Mesh(new T3.TorusGeometry(4, .8, 8, 18, Math.PI), chrome()); tap.position.set(sx, e + H + 7, y + 6); tap.rotation.y = Math.PI / 2; tap.castShadow = true; g.add(tap); cyl(g, .8, 1.1, 7, sx, e + H + 3.5, y + 2.2, chrome(), 12);
        const hx = x + w * .76; slab(g, 38, .3, 28, hx, e + H - .1, sz, paint('#22282c', .15), 1, false); for (const [a, b] of [[-9, -6], [9, -6], [-9, 7], [9, 7]]) { const r = new T3.Mesh(new T3.RingGeometry(3.2, 4.4, 28), new T3.MeshBasicMaterial({ color: lin('#e8604a'), transparent: true, opacity: .55 })); r.rotation.x = -Math.PI / 2; r.position.set(hx + a, e + H + .3, sz + b); g.add(r); }
      } else face(2, false, x + w - .4, 1.4);
      break;
    }
    case 'fridge': {
      const m = paint('#f7c9b4', .22); slab(g, w, H - 3, h, cx, e + 3, cz, m, 5); slab(g, w - 4, 4, h - 6, cx, e, cz, paint('#2d3b38'));
      slab(g, w - 3, .8, 1, cx, e + H * .64, y + h - .1, paint('#c98d78')); slab(g, 1.8, 16, 2.4, x + 7, e + H * .42, y + h + .9, chrome(), .8); slab(g, 1.8, 12, 2.4, x + 7, e + H * .7, y + h + .9, chrome(), .8);
      for (const [a, b, c] of [[.6, .5, '#e8604a'], [.72, .44, '#4b87b8'], [.52, .4, '#f1b23a']]) slab(g, 4, 5, .8, x + w * a, e + H * b, y + h + .2, paint(c), .3); slab(g, 11, 14, .5, x + w * .66, e + H * .74, y + h + .2, paint('#ffffff'), .1);
      break;
    }
    case 'tub': {
      const wh = ceramic(), rim = 6, out = new T3.Shape(), hole = new T3.Path(), rr = (s, a, b, c, d, r) => { s.moveTo(a + r, b); s.lineTo(c - r, b); s.quadraticCurveTo(c, b, c, b + r); s.lineTo(c, d - r); s.quadraticCurveTo(c, d, c - r, d); s.lineTo(a + r, d); s.quadraticCurveTo(a, d, a, d - r); s.lineTo(a, b + r); s.quadraticCurveTo(a, b, a + r, b); };
      rr(out, x, y, x + w, y + h, 9); rr(hole, x + rim, y + rim, x + w - rim, y + h - rim, 14); out.holes.push(hole);
      const sh = new T3.Mesh(new T3.ExtrudeGeometry(out, { depth: H - 3, bevelEnabled: true, bevelThickness: 1.5, bevelSize: 1.2, bevelOffset: -1.2, bevelSegments: 3, curveSegments: 10 }), wh); sh.rotation.x = Math.PI / 2; sh.position.y = e + H - 1.5; sh.castShadow = sh.receiveShadow = true; g.add(sh);
      const wt = canvasTex('water', 256, 128, (c, a, b) => { c.fillStyle = '#5fc3cf'; c.fillRect(0, 0, a, b); c.strokeStyle = 'rgba(255,255,255,.4)'; for (let k = 0; k < 34; k++) { c.lineWidth = 1 + rnd() * 2; const px = rnd() * a, py = rnd() * b; c.beginPath(); c.ellipse(px, py, 8 + rnd() * 18, 4 + rnd() * 8, rnd(), 0, 4.5); c.stroke(); } });
      const water = new T3.Mesh(new T3.PlaneGeometry(w - rim * 2 + 3, h - rim * 2 + 3), withEnv(new T3.MeshStandardMaterial({ map: wt, roughness: .06 }), 1.4)); water.rotation.x = -Math.PI / 2; water.position.set(cx, e + H - 9, cz); water.receiveShadow = true; g.add(water); R.water = { mesh: water, tex: wt, z: e + H - 9, cx, cz };
      for (let k = 0; k < 15; k++) ball(g, 2 + rnd() * 3.4, x + w - 14 - rnd() * 28, e + H - 8.6, y + 11 + rnd() * (h - 24), mat('#ffffff', { roughness: .25 }), 1, .7, 1, 12);
      cyl(g, 1.1, 1.1, 11, x + 9, e + H + 4.5, cz, chrome(), 12); const sp = cyl(g, 1, 1, 9, x + 13, e + H + 9.6, cz, chrome(), 12); sp.rotation.z = Math.PI / 2;
      break;
    }
    case 'toilet': {
      const wh = ceramic(), bx = x + (w - 13) / 2 + 1, rx = (w - 15) / 2, rz = h / 2 - 9;
      slab(g, 12, H + 22, h - 14, x + w - 6.5, e, cz, wh, 3); slab(g, 14, 3, h - 11, x + w - 6.8, e + H + 22, cz, wh, 1.4); cyl(g, 1.8, 1.8, 1, x + w - 7, e + H + 25.4, cz, chrome());
      const bowl = lathe(g, [[0, 0], [.62, 0], [.55, .3], [.8, .72], [1, .96], [1, 1], [0, 1]], bx, e, cz, wh); bowl.scale.set(rx, H - 3, rz);
      const seat = new T3.Mesh(new T3.TorusGeometry(.8, .2, 10, 36), paint('#e8604a', .25)); seat.rotation.x = Math.PI / 2; seat.scale.set(rx, rz, 6); seat.position.set(bx, e + H - 2, cz); seat.castShadow = true; g.add(seat);
      const wt = cyl(g, 1, 1, .5, bx, e + H - 3, cz, mat('#8fd3da', { roughness: .05 })); wt.scale.set(rx * .7, 1, rz * .7);
      break;
    }
    case 'sink': {
      slab(g, w - 1, H - 4, h - 1, cx, e, cz, paint('#3f9aa0'), 1.4); slab(g, w + 1, 4, h + 1, cx, e + H - 4, cz, ceramic(), 1.6);
      for (let k = 0; k < 2; k++) { slab(g, 1.4, H - 16, h / 2 - 4, x + w - .6, e + 6, y + h * (k ? .74 : .26), paint('#4badb3'), .6); ball(g, 1.1, x + w + 1, e + H * .55, y + h * (k ? .58 : .42), brass()); }
      const bs = cyl(g, 1, 1, .3, cx + 3, e + H + .05, cz, mat('#d8eef0', { roughness: .1 }), 36); bs.scale.set(w / 2 - 8, 1, h / 2 - 8); bs.castShadow = false;
      cyl(g, 1, 1.2, 9, x + 4, e + H + 4.5, cz, chrome(), 12); const sp = cyl(g, .9, .9, 8, x + 7.4, e + H + 9, cz, chrome(), 12); sp.rotation.z = Math.PI / 2;
      break;
    }
    case 'rail': {
      const m = paint('#fff3dc', .4), top = wood('walnut'), st = W.stairs[0], step = st ? st.h / st.steps : 17, pts = [];
      for (let yy = y + step / 2; yy < y + h; yy += step) { const fe = floorAt(W, cx, yy); pts.push([yy, fe]); for (const o of [-step * .25, step * .25]) cyl(g, .9, .9, H - 3, cx, fe + (H - 3) / 2, yy + o, m, 10); }
      const a = pts[0], b = pts[pts.length - 1], L = Math.hypot(b[0] - a[0] + step, b[1] - a[1] + (b[1] - a[1]) / (pts.length - 1)), r = slab(g, 4, 3.4, L, cx, (a[1] + b[1]) / 2 + H - 6, (a[0] + b[0]) / 2, top, 1.5); r.rotation.x = Math.atan2(a[1] - b[1], b[0] - a[0]);
      for (const [yy, fe] of [[y - 1, a[1] + (a[1] - pts[1][1])], [y + h + 1, floorAt(W, cx, y + h + 2)]]) { slab(g, 5.5, H + 4, 5.5, cx, fe, yy, m, 1.2); ball(g, 3.6, cx, fe + H + 6.5, yy, top); }
      return;
    }
    case 'bench': {
      slab(g, w, 3, h, cx, e + H - 3, cz, wood('honey'), 1.2); for (const zz of [y + 2, y + h - 2]) slab(g, w - 2, H - 2, 2.6, cx, e, zz, wood('honey'), 1); slab(g, w - 3, 1.6, h - 4, cx, e + 9, cz, wood('honey'), .6);
      const cols = ['#e8604a', '#3f7f9d', '#f1b23a']; for (let k = 0; k < 3; k++) for (const s of [-1, 1]) { const sh = ball(g, 3.6, cx + 2 + s * 0, e + 12.6, y + 10 + k * 16 + s * 3.4, paint(cols[k], .7), 1.9, .75, .72, 14); sh.castShadow = false; }
      break;
    }
    case 'shelfstep': {
      const t = canvasTex('books', 1024, 256, (c, a, b) => {
        c.fillStyle = '#3a2014'; c.fillRect(0, 0, a, b); const cols = ['#c2453a', '#2c7370', '#f1b23a', '#3d5a8c', '#e9dcc0', '#7f8f4a', '#d9763c', '#6d2a3c', '#8fb6c0'];
        let px = 6, k = 0; while (px < a - 20) { const bw = 16 + rnd() * 26, bh = b * (.62 + rnd() * .26), col = cols[Math.floor(rnd() * 9)]; if (rnd() < .06) { px += 26; k++; continue; } c.fillStyle = col; c.fillRect(px, b - bh, bw, bh); c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(px + bw - 4, b - bh, 4, bh); c.fillStyle = 'rgba(255,240,200,.55)'; c.fillRect(px + 3, b - bh + 14, bw - 8, 4); c.fillRect(px + 3, b - bh + 22, bw - 8, 2); c.fillRect(px + 3, b - 26, bw - 8, 4); px += bw + 1.5; k++; } });
      const n = Math.round(H / (22.5)), rowH = H / n; slab(g, w, H - .4, h - .2, cx, e, cz, wood('walnut'), .5); slab(g, w + .6, 2, h + 1, cx, e + H - 2, cz, wood('walnut', .3), .8);
      for (const [px, ry, len] of [[x + w + .06, Math.PI / 2, h - 5]]) for (let k = 0; k < n; k++) { const tt = t.clone(); tt.needsUpdate = true; tt.repeat.set(len / 90, 1); tt.offset.x = k * .37 + x * .01; const m = new T3.Mesh(new T3.PlaneGeometry(len, rowH - 4.5), withEnv(new T3.MeshStandardMaterial({ map: tt, roughness: .75 }), .4)); m.rotation.y = ry; m.position.set(px, e + k * rowH + rowH / 2 - .4, cz); m.receiveShadow = true; g.add(m); }
      for (let k = 0; k < n; k++) { slab(g, w - 5, rowH - 5, 1, cx, e + k * rowH + 2, y + h + .1, wood('oak'), .4); ball(g, 1, cx, e + (k + .5) * rowH, y + h + 1.2, brass()); }
      return;
    }
    case 'desk': {
      slab(g, w, 3.4, h, cx, e + H - 3.4, cz, wood('walnut', .28), 1.4); slab(g, 20, H - 5, h - 5, x + w - 12, e, cz, wood('walnut'), 1); feet(g, x, y, w, h, e, H - 2, wood('walnut'), 3.6, 4);
      for (let k = 0; k < 3; k++) { slab(g, 16, (H - 9) / 3 - 1.6, 1.4, x + w - 12, e + 2 + k * (H - 9) / 3, y + h - 2.6, wood('oak'), .5); ball(g, 1, x + w - 12, e + 2 + (k + .5) * (H - 9) / 3, y + h - 1.4, brass()); }
      // banker's lamp at the back corner, out of the marble's way
      const lx = x + w - 9, lz = y + 8; cyl(g, 4, 4.4, 1.2, lx, e + H + .6, lz, brass()); cyl(g, .6, .6, 15, lx, e + H + 8, lz, brass(), 10);
      const sm = glow('#1f8a55', .55, { roughness: .2 }); const sd = new T3.Mesh(new T3.CylinderGeometry(3.4, 3.4, 15, 20, 1, false, -Math.PI / 2, Math.PI), sm); sd.rotation.set(0, 0, Math.PI / 2); sd.position.set(lx - 3, e + H + 15, lz); sm.side = T3.DoubleSide; g.add(sd);
      const light = new T3.PointLight(0xffc070, 1.1, 150, 1.7); light.position.set(lx - 8, e + H + 18, lz + 8); g.add(light); glowDisc(g, lx - 8, e + H + .2, lz + 8, 24, '#ffd890', .55);
      return;
    }
    case 'console': {
      slab(g, w, 2.8, h, cx, e + H - 2.8, cz, wood('walnut'), 1.1); feet(g, x, y, w, h, e, H - 1, wood('walnut'), 3, 3.5); slab(g, w - 5, 1.6, h - 5, cx, e + 10, cz, wood('walnut'), .6);
      slab(g, w - 10, 9, 12, cx, e + 11.6, cz - 6, paint('#e8604a'), 1.2);
      break;
    }
    default: slab(g, w, H, h, cx, e, cz, wood('oak'), 1.5);
  }
}

// ---------- glows and shade painted on surfaces ----------
const radialTex = () => canvasTex('radial', 128, 128, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, '#fff'); gr.addColorStop(.35, 'rgba(255,255,255,.55)'); gr.addColorStop(.7, 'rgba(255,255,255,.14)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.clearRect(0, 0, w, h); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
function glowDisc(g, x, y, z, r, hex, a) {
  const m = new T3.Mesh(new T3.PlaneGeometry(r * 2, r * 2), new T3.MeshBasicMaterial({ map: radialTex(), color: lin(hex), transparent: true, opacity: a, blending: T3.AdditiveBlending, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.renderOrder = 2; m.userData.a = a; g.add(m); return m;
}
// soft contact shade where furniture and walls meet the floor
function floorShade(g, W, p, room) {
  const w = p.x1 - p.x0, h = p.y1 - p.y0, s = Math.min(2, 1000 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * s); c.height = Math.round(h * s);
  const q = c.getContext('2d'), OFF = 4000;
  q.shadowColor = 'rgba(40,18,30,1)'; q.fillStyle = '#000'; q.shadowOffsetX = OFF;
  const blob = (path, blur, a) => { q.globalAlpha = a; q.shadowBlur = blur * s; q.beginPath(); path(); q.fill(); };
  for (const f of W.furniture) {
    if (Math.abs(f.base - p.e) > 1) continue; const legs = /table|desk|console|bench|kidtable|picnic|tree/.test(f.k), a = legs ? .16 : .34;
    const poly = () => f.poly.forEach(([x, y], i) => q[i ? 'lineTo' : 'moveTo']((x - p.x0) * s - OFF, (y - p.y0) * s));
    blob(poly, 5, a); blob(poly, 20, a * .75);
  }
  for (const [x, y, ww, hh] of [[-30, -30, w + 60, 30], [-30, h, w + 60, 30], [-30, -30, 30, h + 60], [w, -30, 30, h + 60]]) { if (p.open && p.open(x, y)) continue; blob(() => q.rect(x * s - OFF, y * s, ww * s, hh * s), 22, .32); }
  const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding;
  const m = new T3.Mesh(new T3.PlaneGeometry(w, h), new T3.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(p.x0 + w / 2, p.e + .3, p.y0 + h / 2); m.renderOrder = 1; g.add(m);
}
function sunPool(g, x, y, e, w) { // window light on the floor
  const t = canvasTex('pool', 256, 256, (c, a, b) => { c.clearRect(0, 0, a, b); c.shadowColor = '#fff'; c.shadowBlur = 9; c.shadowOffsetX = 1000; c.fillStyle = '#fff'; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { c.beginPath(); const sk = v => 60 - v * .28; const px = 30 + i * 74, py = 26 + j * 104; c.moveTo(px + sk(py) - 1000, py); c.lineTo(px + 62 + sk(py) - 1000, py); c.lineTo(px + 62 + sk(py + 92) - 1000, py + 92); c.lineTo(px + sk(py + 92) - 1000, py + 92); c.fill(); } });
  const m = new T3.Mesh(new T3.PlaneGeometry(w * 1.7, w * 2.1), new T3.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: T3.AdditiveBlending }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, e + .4, y); m.renderOrder = 2; g.add(m); R.pools.push(m); return m;
}

// ---------- targets ----------
// Each one knows how to act out being hit: play(h, age) with h = null while it's still waiting.
function buildTarget(g, t, W) {
  const e = t.mounted ? (t.z0 + t.z1) / 2 : t.base;
  const root = new T3.Group(); root.position.set(t.x, e, t.y); g.add(root);
  const tip = new T3.Group(); root.add(tip); const piv = new T3.Group(); tip.add(piv); const body = new T3.Group(); piv.add(body);
  const r = t.r, o = { t, root, kind: t.k, play: () => {} };
  const topple = (back, slide = 0, drop = 0) => (h, age) => {
    const ang = h ? Math.min(Math.PI / 2, age * age * 16 + age * 2) : 0, s = h ? Math.min(slide, age * slide * 2.6) : 0;
    tip.rotation.y = h ? -Math.atan2(h.dy, h.dx) : 0; piv.position.x = h ? back : 0; body.position.x = h ? -back : 0; piv.rotation.z = -ang;
    tip.position.set(h ? h.dx * s : 0, h && drop && s > slide * .7 ? -Math.min(drop, Math.pow(Math.max(0, age - .28), 2) * 480) : 0, h ? h.dy * s : 0);
  };
  if (ART2.targets[t.k]) { o.topple = topple; ART2.target({ root, tip, piv, body, r, t, W, o }); }
  else switch (t.k) {
    case 'blocks': {
      const cols = ['#e8604a', '#f1b23a', '#4b87b8', '#69a878', '#f3efe2'], S = 6.6, list = [];
      const at = (x, l, z) => { const k = list.length, col = cols[(k * 2 + l) % 5], face = canvasTex('blk' + k % 9 + col, 64, 64, (c) => { c.fillStyle = col; c.fillRect(0, 0, 64, 64); c.fillStyle = '#fff8e8'; c.fillRect(7, 7, 50, 50); c.fillStyle = col === '#f3efe2' ? '#c98a4a' : col; c.font = '46px "Dela Gothic One", Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('TOPLEHUSD'[k % 9], 32, 35); });
        const m = box(root, S, S, S, x * S, S / 2 + l * S, z * S, withEnv(new T3.MeshStandardMaterial({ map: face, roughness: .55 }), .7), true, .8);
        const j = n => Math.sin(k * 12.9898 + n * 78.233) * 43758.5453 % 1; m.rotation.y = j(1) * .16; list.push({ m, p: m.position.clone(), ry: m.rotation.y, j1: j(2), j2: j(3), l }); };
      for (const [x, z] of [[-.52, -.52], [.52, -.52], [-.52, .52], [.52, .52]]) at(x, 0, z); for (const [x, z] of [[-.5, -.5], [.5, -.5], [-.5, .5], [.5, .5]]) at(x, 1, z); at(-.4, 2, 0); at(.62, 2, .05); at(.05, 3, 0);
      o.play = (h, age) => { for (const b of list) {
        if (!h) { b.m.position.copy(b.p); b.m.rotation.set(0, b.ry, 0); continue; }
        const a = Math.max(0, age - .03 * (3 - b.l)), sp = 14 + b.l * 20, vx = h.dx * sp + b.j1 * 26, vz = h.dy * sp + b.j2 * 26, vy = 10 + b.l * 14, tl = (vy + Math.sqrt(vy * vy + 2 * 700 * Math.max(0, b.p.y - S / 2))) / 700, q = Math.min(a, tl), sl = a > tl ? .16 * (1 - Math.exp(-(a - tl) * 7)) : 0;
        b.m.position.set(b.p.x + vx * (q * 1.7 + sl), Math.max(S / 2, b.p.y + vy * q - 350 * q * q), b.p.z + vz * (q * 1.7 + sl));
        const f = Math.min(1, a / (tl + .12)), n = b.l === 0 ? 0 : 1 + (b.l > 2 ? 1 : 0); b.m.rotation.set(h.dy * n * Math.PI / 2 * f, b.ry + b.j1 * 1.4 * f, -h.dx * n * Math.PI / 2 * f);
      } };
      break;
    }
    case 'doorbell': {
      const s = -1; // it faces into the hall
      const ring = new T3.Mesh(new T3.CylinderGeometry(6.4, 6.8, 1.6, 36), brass()); ring.rotation.x = Math.PI / 2; ring.position.z = -.4; root.add(ring);
      const bm = glow('#fff1d0', .5), btn = new T3.Mesh(new T3.SphereGeometry(3.4, 24, 12), bm); btn.scale.z = .5; btn.position.z = -1.6; root.add(btn);
      o.play = (h, age) => { btn.position.z = h && age < .5 ? -.4 : -1.6; bm.emissiveIntensity = h ? .5 + 2.2 * Math.exp(-age * 1.4) : .35 + Math.sin(performance.now() / 420) * .15; };
      break;
    }
    case 'bell': {
      cyl(body, r * 1.2, r * 1.3, 1.6, 0, .8, 0, wood('dark')); const sw = new T3.Group(); sw.position.y = 1.6; body.add(sw);
      lathe(sw, [[r * 1.12, 0], [r * 1.02, .8], [r * .92, 2.4], [r * .62, 4.6], [0, 5.4]], 0, 0, 0, mat('#ffc23d', { metalness: .85, roughness: .2, side: T3.DoubleSide })); cyl(sw, .8, .8, 2.6, 0, 6, 0, brass(), 12); ball(sw, 1.5, 0, 7.6, 0, paint('#e8604a', .3));
      o.play = (h, age) => { const a = h ? Math.exp(-age * 1.8) : 0; sw.rotation.z = Math.sin(age * 42) * .3 * a; sw.rotation.x = Math.cos(age * 37) * .18 * a; };
      break;
    }
    case 'switch': {
      slab(body, 11, 2.2, 8, 0, 0, 0, wood('dark'), 1); const tg = new T3.Group(); tg.position.set(0, 2.2, 0); body.add(tg);
      cyl(tg, .9, .7, 6, 0, 3, 0, brass(), 12); ball(tg, 1.9, 0, 6.6, 0, glow('#ff5f46', .5)); o.play = (h, age) => { tg.rotation.z = h ? -.55 + 1.1 * Math.max(0, 1 - age * 12) : .55; };
      tip.rotation.y = -.6; break;
    }
    case 'remote': {
      slab(body, 4, 1.8, 11, 0, 0, 0, paint('#2a2f38', .35), .8); cyl(body, .9, .9, .5, 0, 2, -3.6, glow('#ff5f46', .7), 16); for (let k = 0; k < 6; k++) cyl(body, .55, .55, .4, (k % 2 ? 1 : -1) * .95, 1.95, -1 + Math.floor(k / 2) * 1.9, paint('#f3efe2'), 10);
      body.rotation.y = .35;
      o.play = (h, age) => { const q = h ? Math.min(1, age * 1.7) : 0; root.position.set(t.x + (h ? h.dx * 13 * q : 0), e + (h ? Math.sin(q * Math.PI) * 9 : 0), t.y + (h ? h.dy * 13 * q : 0)); body.rotation.set(0, .35 + q * 4.4, 0); piv.rotation.set(h ? q * Math.PI * 2 : 0, 0, 0); };
      break;
    }
    case 'trophy': {
      const gold = mat('#ffc23d', { metalness: .9, roughness: .18, side: T3.DoubleSide });
      slab(body, 8, 3.4, 8, 0, 0, 0, wood('dark'), .7); lathe(body, [[0, 0], [2.6, 0], [1, 1.6], [.8, 4], [2, 5.4], [4.2, 8], [4.8, 13], [4.3, 13], [3.7, 8.4], [0, 6]], 0, 3.4, 0, gold);
      for (const s of [-1, 1]) { const hd = new T3.Mesh(new T3.TorusGeometry(2.5, .5, 8, 18, Math.PI), gold); hd.position.set(0, 13, s * 4.4); hd.rotation.set(0, Math.PI / 2, s > 0 ? -Math.PI / 2 : Math.PI / 2, 'YXZ'); body.add(hd); }
      const shelf = W.tops[t.L], act = topple(3.5, 15, 22.5), stay = topple(3.5, 3, 0); o.play = (h, age) => { const offWest = h && shelf && h.dx < -.4 && Math.abs(h.dy) < .8; (offWest ? act : stay)(h, age); };
      break;
    }
    case 'cereal': {
      const tex = canvasTex('cereal', 256, 384, (c, w, h) => { c.fillStyle = '#2f79b8'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd05a'; c.beginPath(); c.ellipse(w / 2, h * .74, w * .62, h * .3, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(w / 2, h * .8, 82, 34, 0, 0, 7); c.fill(); c.strokeStyle = '#d98a35'; c.lineWidth = 10; for (let k = 0; k < 12; k++) { c.beginPath(); c.arc(w / 2 - 60 + (k * 37 % 120), h * .74 + (k * 23 % 40), 10, 0, 7); c.stroke(); } c.fillStyle = '#fff'; c.font = '74px "Dela Gothic One", Impact, sans-serif'; c.textAlign = 'center'; c.save(); c.translate(w / 2, h * .3); c.rotate(-.1); c.strokeStyle = '#e8604a'; c.lineWidth = 16; c.lineJoin = 'round'; c.strokeText('HOOPS', 0, 0, 230); c.fillText('HOOPS', 0, 0, 230); c.restore(); });
      const s = paint('#2566a0', .6), fr = withEnv(new T3.MeshStandardMaterial({ map: tex, roughness: .55 }), .6);
      box(body, 14.5, 22, 5.4, 0, 11, 0, [s, s, s, s, fr, fr], true, .4); o.play = topple(2.7, 2); break;
    }
    case 'chime': {
      const gm = withEnv(new T3.MeshPhysicalMaterial({ color: lin('#dff4fa'), roughness: .03, transparent: true, opacity: .38, side: T3.DoubleSide }), 2);
      const gl = lathe(body, [[0, .4], [r * .62, .4], [r * .8, 11.5], [r * .74, 11.5], [r * .58, 1.2], [0, 1.2]], 0, 0, 0, gm); gl.castShadow = false; cyl(body, r * .64, r * .56, 5, 0, 3.6, 0, mat('#ff8f6a', { roughness: .1, transparent: true, opacity: .85 }));
      const sp = new T3.Group(); sp.position.y = 1.4; body.add(sp); slab(sp, .8, 15, .5, 0, 0, 0, chrome(), .2); ball(sp, 1.6, 0, 16, 0, chrome(), .9, 1.3, .35); sp.rotation.z = .25;
      o.play = (h, age) => { sp.rotation.z = .25 + (h ? Math.sin(age * 38) * .35 * Math.exp(-age * 2) : 0); }; break;
    }
    case 'duck': {
      const yel = mat('#ffd02e', { roughness: .22 }), dk = new T3.Group(); root.add(dk);
      ball(dk, r, 0, r * .72, 0, yel, 1.2, .8, 1, 30); ball(dk, r * .62, r * .55, r * 1.72, 0, yel, 1, 1, 1, 26); const tl = ball(dk, r * .4, -r * 1.12, r * 1.05, 0, yel, 1.1, .6, .8, 14); tl.rotation.z = -.7;
      ball(dk, r * .3, r * 1.18, r * 1.62, 0, paint('#f07a2c', .25), 1.1, .42, 1, 16); for (const s of [-1, 1]) { ball(dk, r * .1, r * 1.02, r * 1.92, s * r * .3, paint('#1c1620', .1), 1, 1, 1, 10); const wg = ball(dk, r * .55, -r * .15, r * .85, s * r * .88, yel, 1.1, .6, .3, 16); wg.rotation.x = s * .2; }
      dk.rotation.y = Math.PI * .72; const Wt = R.water;
      o.play = (h, age) => { // over the edge and into the bath
        if (!h || !Wt) { dk.position.set(0, 0, 0); dk.rotation.set(0, Math.PI * .72, 0); return; }
        const T = .52, q = Math.min(1, age / T), tz = Wt.cz - t.y - 2, ty = Wt.z - e - 1.4, b = Math.max(0, age - T), bob = Math.exp(-b * .9) * 2.4 * Math.sin(b * 6.5) + Math.sin(b * 1.7) * .4;
        dk.position.set(h.dx * 9 * q, ty * q * q + 26 * q * (1 - q) + (q >= 1 ? bob - Math.exp(-b * 5) * 3 : 0), tz * q);
        dk.rotation.set(q < 1 ? -q * Math.PI * 2 : Math.sin(b * 4) * .12 * Math.exp(-b * .7), Math.PI * .72 + b * .25, q < 1 ? 0 : Math.cos(b * 3.4) * .1 * Math.exp(-b * .7));
      }; break;
    }
  }
  const ringM = new T3.MeshBasicMaterial({ color: lin('#ffffff'), transparent: true, opacity: .9, depthWrite: false, toneMapped: false });
  const ring = new T3.Mesh(new T3.RingGeometry(r + 2, r + 3.1, 48), ringM); if (t.hang) { ring.position.set(t.x, e, t.y + 9); ringM.side = T3.DoubleSide; } else if (t.mounted) ring.position.set(t.x, e, t.y + (t.face || -1) * 2.4), ringM.side = T3.DoubleSide; else { ring.rotation.x = -Math.PI / 2; ring.position.set(t.x, e + .6, t.y); } ring.renderOrder = 3; g.add(ring);
  o.ring = ring; o.ringM = ringM; o.root0 = root.position.clone(); if (W.ordered && t.order) o.order = t.order;
  return o;
}

// ---------- walls ----------
const TALL_IN = 92, LOW = 5; // rooms outdoors have their own, lower, wall
function windowGlass(key, w, h) { // sky seen through the panes; redrawn when the light changes
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding;
  return { t, draw: (a, b) => { const q = c.getContext('2d'), gr = q.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, a); gr.addColorStop(1, b); q.fillStyle = gr; q.fillRect(0, 0, 128, 128); q.fillStyle = 'rgba(255,255,255,.22)'; q.beginPath(); q.moveTo(20, 0); q.lineTo(52, 0); q.lineTo(8, 128); q.lineTo(-24, 128); q.fill(); t.needsUpdate = true; } };
}
function buildWalls(g, W, L) {
  const th = THEME[L.id], room = W.rooms[0], w = room.w, h = room.h, paper = paperTex(L.id), st = W.stairs[0], TALL = L.wall || TALL_IN;
  const own = m => { const c = m.clone(); c.envMap = m.envMap; c.userData = { ...m.userData }; ENVMATS.add(c); R.mats.push(c); return c; };
  for (const side of ['T', 'B', 'L', 'R']) {
    if (L.skip === side) continue;
    const horiz = side === 'T' || side === 'B', len = horiz ? w : h, nx = side === 'L' ? 1 : side === 'R' ? -1 : 0, nz = side === 'T' ? 1 : side === 'B' ? -1 : 0;
    const G2 = new T3.Group(); g.add(G2);
    // local frame: u runs along the wall, v up, and +n points into the room
    G2.position.set(side === 'R' ? w - WT : side === 'L' ? WT : 0, 0, side === 'B' ? h - WT : side === 'T' ? WT : 0);
    G2.rotation.y = side === 'T' ? 0 : side === 'B' ? Math.PI : side === 'L' ? Math.PI / 2 : -Math.PI / 2;
    if (side === 'B') G2.position.x = w; if (side === 'L') G2.position.z = h; if (side === 'R') G2.position.z = 0;
    const U = v => side === 'T' || side === 'R' ? v : len - v; // distance along the wall in this frame
    const fl = side === 'T' ? floorAt(W, w / 2, WT + 1) : side === 'B' ? floorAt(W, w / 2, h - WT - 1) : 0;
    if (!horiz && st) { // the stair hall's side walls step down with the stairs
      const run = st.h / st.steps, cuts = [0, st.y]; for (let k = 1; k <= st.steps; k++) cuts.push(st.y + k * run); cuts.push(h);
      const pm = paper.clone(); pm.needsUpdate = true;
      for (let k = 0; k + 1 < cuts.length; k++) { const a = cuts[k], b = cuts[k + 1], e = floorAt(W, w / 2, Math.min(h - WT - 1, Math.max(WT + 1, (a + b) / 2))), H = e + 24, cx = side === 'L' ? WT / 2 : w - WT / 2;
        const pt = paper.clone(); pt.needsUpdate = true; pt.repeat.set((b - a) / 36, (H + 1.2) / 36); const pmt = withEnv(new T3.MeshStandardMaterial({ map: pt, roughness: .9 }), .4); R.mats.push(pmt);
        const m = new T3.Mesh(new T3.BoxGeometry(WT, H + 1.2, b - a), pmt); m.position.set(cx, H / 2 - .6, (a + b) / 2); m.receiveShadow = true; g.add(m); slab(g, WT + 1.4, 1.8, b - a + .6, cx, H, (a + b) / 2, paint(th.trim), .5, false); }
      continue;
    }
    const plane = new T3.Plane(new T3.Vector3(0, -1, 0), fl + TALL), clip = m => { const c = own(m); c.clippingPlanes = [plane]; return c; };
    const pt = paper.clone(); pt.needsUpdate = true; pt.repeat.set(len / 36, (TALL + fl) / 36); const pm = clip(withEnv(new T3.MeshStandardMaterial({ map: pt, roughness: .92 }), .35)), out = clip(paint(th.trim, .7));
    const add = (W2, H2, D, u, v, n, m, r = .5) => { const q = slab(G2, W2, H2, D, u, v, n, m, r, false); return q; };
    const core = new T3.Mesh(new T3.BoxGeometry(len, TALL + fl + 1.2, WT), [out, out, out, out, pm, out]); core.position.set(len / 2, (TALL + fl) / 2 - .6, -WT / 2); core.receiveShadow = true; G2.add(core);
    const sk = clip(paint(th.skirt, .4)), tr = clip(paint(th.trim, .4)); add(len - WT * 2, 5, 1, len / 2, fl, .4, sk, .4);
    if (L.id === 'bathroom' || L.id === 'kitchen') add(len - WT * 2, 1.6, 1.2, len / 2, fl + 50, .4, tr, .5);
    for (const [s, at, kind] of th.art || []) if (s === side) ART2.wall[kind](add, U(at * K), fl, clip, G2);
    for (const d of W.doors.filter(d => d.side === side)) {
      if (L.wall) { // a garden gate; the roof has none
        if (TALL < 30) continue; const a = horiz ? d.rect[0] : d.rect[1], dw = horiz ? d.rect[2] : d.rect[3], u = U(a + dw / 2), gm = clip(paint('#fffaf0', .6));
        for (let k = 0; k < 6; k++) add(dw / 6 - 1, 30 + (k % 2) * 3, 1.4, u + (k - 2.5) * dw / 6, fl + 1, .8, gm, .6); for (const y of [8, 22]) add(dw, 2.4, 1.2, u, fl + y, 1.8, gm, .4); continue;
      }
      const a = horiz ? d.rect[0] : d.rect[1], dw = horiz ? d.rect[2] : d.rect[3], u = U(a + dw / 2), dm = clip(paint(d.ext ? '#2c7370' : th.trim, .35)), dk = clip(paint(d.ext ? '#24605d' : tintHex(th.trim, -.07), .4));
      add(dw + 7, 80, 1.4, u, fl, .3, tr, .5); const door = add(dw, 76, 1.4, u, fl, 1, dm, .5);
      if (d.ext) { const gl = windowGlass('fan', dw, 20); const p = new T3.Mesh(new T3.CircleGeometry(dw * .42, 28, 0, Math.PI), new T3.MeshBasicMaterial({ map: gl.t, clippingPlanes: [plane] })); p.position.set(u, fl + 52, 1.9); G2.add(p); R.glass.push(gl); for (const [px, py] of [[-.24, 8], [.24, 8]]) add(dw * .36, 14, .6, u + px * dw, fl + py, 1.6, dk, .3); }
      else for (const [px, py, ph] of [[-.24, 7, 26], [.24, 7, 26], [-.24, 38, 32], [.24, 38, 32]]) add(dw * .36, ph, .6, u + px * dw, fl + py, 1.5, dk, .3);
      const kn = ball(G2, 1.6, u + dw * .4, fl + 36, 3, clip(brass())); kn.castShadow = false;
    }
    for (const [s, at, wid] of th.win || []) if (s === side) {
      const u = U(at * K), ww = wid * K, hh = 40, v0 = fl + 41, gl = windowGlass('w', ww, hh); R.glass.push(gl);
      const p = new T3.Mesh(new T3.PlaneGeometry(ww, hh), new T3.MeshBasicMaterial({ map: gl.t, clippingPlanes: [plane] })); p.position.set(u, v0 + hh / 2, .5); G2.add(p);
      for (const [a, b, c, d2] of [[ww + 6, 3, 0, -3], [ww + 6, 3, 0, hh], [3, hh, -ww / 2 - 1.5, 0], [3, hh, ww / 2 + 1.5, 0], [1.4, hh, 0, 0], [ww, 1.4, 0, hh / 2 - .7]]) add(a, b, 1.6, u + c, v0 + d2, .7, tr, .5); add(ww + 10, 1.6, 5, u, v0 - 4.4, 2, tr, .6);
      sunPool(g, side === 'T' ? at * K + 6 : 40, (side === 'T' ? WT + ww * 1.05 + 14 : at * K), fl, ww);
    }
    const cap = slab(g, horiz ? w + 1.4 : WT + 1.4, 1.8, horiz ? WT + 1.4 : h - WT * 2 + 1.4, side === 'L' ? WT / 2 : side === 'R' ? w - WT / 2 : w / 2, fl + TALL, side === 'T' ? WT / 2 : side === 'B' ? h - WT / 2 : h / 2, paint(th.trim), .5, false);
    R.sides.push({ side, plane, cap, fl, tall: TALL, h: null, n: [-nx, -nz], hang: [] });
  }
}
const tintHex = (hex, f) => { const m = /rgb\((\d+),(\d+),(\d+)\)/.exec(tint(hex, f)); return '#' + [1, 2, 3].map(i => (+m[i]).toString(16).padStart(2, '0')).join(''); };
// walls facing the camera drop out of the way; the ones behind the room stand tall
function updateWalls(dt) {
  if (!R || !R.sides.length) return;
  for (const s of R.sides) {
    const d = Math.sin(cam.az) * s.n[0] + Math.cos(cam.az) * s.n[1], q = Math.max(0, Math.min(1, (.62 - d) / 1.35)), want = LOW + (s.tall - LOW) * q * q * (3 - 2 * q);
    s.h = s.h == null ? want : s.h + (want - s.h) * Math.min(1, dt * 9);
    s.plane.constant = s.fl + s.h; s.cap.position.y = s.fl + s.h + .9;
  }
}

// ---------- light and mood ----------
const MKEYS = ['bg', 'sun', 'sky', 'ground', 'pool', 'top', 'hor'], MNUM = ['sunI', 'hemi', 'env', 'poolA', 'lit'];
// the daily board is sometimes played at night, and sometimes on the moon (where everything floats down)
let FLOAT = 1;
const NIGHT = { night: { bg: '#1b2044', top: '#0d1130', hor: '#3d4a8e', sun: '#a6b8ff', sunI: .5, sky: '#7284dc', ground: '#22264e', hemi: .42, env: .28, lit: 1.2 }, moon: { glass: ['#05060f', '#1c2036'], bg: '#10121f', top: '#04050c', hor: '#1c2036', sun: '#f2f4ff', sunI: 1.25, sky: '#a9b2d8', ground: '#4a4c5c', hemi: .34, env: .3, lit: 1.2 } };
function moodOf(id, done) { const t = { pool: '#fff', ...(THEME[id] || THEME.house) }; if (done && t.after) Object.assign(t, t.after); if (DAY.on && NIGHT[DAY.on.rule]) { const q = NIGHT[DAY.on.rule]; Object.assign(t, q, done ? { sunI: q.sunI * 1.25, hemi: q.hemi * 1.2 } : {}); } t.top = t.top || t.bg; t.hor = t.hor || t.bg; return t; }
function initMood(id) {
  const m = moodOf(id, false); R.themeId = id; R.done = false;
  R.mood = {}; for (const k of MKEYS) R.mood[k] = new T3.Color(m[k]); for (const k of MNUM) R.mood[k] = m[k] || 0; R.mood.g0 = new T3.Color((m.glass || ['#fff', '#fff'])[0]); R.mood.g1 = new T3.Color((m.glass || ['#fff', '#fff'])[1]); R.moodT = 0; applyMood();
}
const _mc = new T3.Color();
function applyMood() {
  const m = R.mood; scene.background.copy(m.bg); $('app').style.setProperty('--room', '#' + m.bg.getHexString());
  sun.color.copy(m.sun).convertSRGBToLinear(); sun.intensity = m.sunI; fill.intensity = .42 * m.sunI; fill.color.copy(sun.color); hemi.color.copy(m.sky).convertSRGBToLinear(); hemi.groundColor.copy(m.ground).convertSRGBToLinear(); hemi.intensity = m.hemi;
  for (const x of ENVMATS) x.envMapIntensity = m.env * (x.userData.env || 1);
  for (const p of R.pools) { p.material.color.copy(m.pool).convertSRGBToLinear(); p.material.opacity = m.poolA; }
  for (const gl of R.glass) gl.draw('#' + m.g0.getHexString(), '#' + m.g1.getHexString());
  WORLD.mood(m);
}
function setDone(done, now) { if (!R || R.done === done) return; R.done = done; R.moodT = now ? 0 : 1.6; if (now) stepMood(9); }
function stepMood(dt) {
  if (!R.mood || (R.moodT <= 0 && dt < 5)) return; R.moodT -= dt; const m = moodOf(R.themeId, R.done), k = R.moodT <= 0 ? 1 : 1 - Math.exp(-dt * 3.2);
  for (const c of MKEYS) R.mood[c].lerp(_mc.set(m[c]), k); for (const n of MNUM) R.mood[n] += ((m[n] || 0) - R.mood[n]) * k;
  if (m.glass) { R.mood.g0.lerp(_mc.set(m.glass[0]), k); R.mood.g1.lerp(_mc.set(m.glass[1]), k); } applyMood();
}
function drawTv(T, t) {
  const c = T.c.getContext('2d'), w = 160, h = 90, gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ff8f5a'); gr.addColorStop(1, '#ffd88a'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.fillStyle = '#fff3cf'; c.beginPath(); c.arc(112, 40, 17, 0, 7); c.fill(); c.fillStyle = '#2f7f86'; c.fillRect(0, 66, w, 24);
  const cols = ['#e8604a', '#f1b23a', '#3fae6a', '#4b87d6', '#8a56c9']; for (let k = 0; k < 11; k++) { const a = Math.max(0, Math.min(1.25, ((t * 5) % 17) - k)); c.save(); c.translate(18 + k * 12, 68); c.rotate(a); c.fillStyle = cols[k % 5]; c.fillRect(-4, -20, 4, 20); c.restore(); } T.tex.needsUpdate = true;
}

// ---------- particles ----------
const FX = (() => {
  const N = 620, P = [], NP = 320, Q = []; let mesh = null, next = 0, puffs = null, nq = 0; const blasts = []; const m4 = new T3.Matrix4(), q = new T3.Quaternion(), eu = new T3.Euler(), s = new T3.Vector3(), v = new T3.Vector3();
  function make() { const m = new T3.InstancedMesh(new T3.BoxGeometry(1, 1, 1), new T3.MeshStandardMaterial({ roughness: .5, side: T3.DoubleSide }), N); m.setColorAt(0, new T3.Color(1, 1, 1)); m.frustumCulled = false; m.castShadow = false; for (let i = 0; i < N; i++) { P[i] = { life: 0 }; m.setMatrixAt(i, m4.makeScale(0, 0, 0)); } return m; }
  const emit = (n, f) => { for (let k = 0; k < n; k++) { const i = next++ % N, p = P[i]; Object.assign(p, { r: [Math.random() * 6, Math.random() * 6, Math.random() * 6], w: [(Math.random() - .5) * 14, (Math.random() - .5) * 14, (Math.random() - .5) * 14], g: 260, drag: 1.4, floor: -99, max: 2.6 }, f(k)); p.life = p.max; mesh.setColorAt(i, lin(p.c)); } mesh.instanceColor.needsUpdate = true; };
  const R1 = a => (Math.random() - .5) * 2 * a;
  return {
    attach(g) {
      mesh = make(); mesh.visible = false; g.add(mesh); blasts.length = 0;
      const pm = new T3.MeshStandardMaterial({ roughness: 1, transparent: true, depthWrite: false }); pm.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\ndiffuseColor.a *= .9 * smoothstep( .05, .8, dot( normalize( normal ), normalize( vViewPosition ) ) );'); }; // soft at the edges, like dust
      puffs = new T3.InstancedMesh(new T3.SphereGeometry(1, 14, 10), pm, NP); puffs.renderOrder = 7; puffs.setColorAt(0, new T3.Color(1, 1, 1)); puffs.frustumCulled = false; puffs.visible = false; for (let i = 0; i < NP; i++) { Q[i] = { life: 0 }; puffs.setMatrixAt(i, m4.makeScale(0, 0, 0)); } g.add(puffs);
      const ball = new T3.Mesh(new T3.SphereGeometry(1, 24, 14), new T3.MeshBasicMaterial({ color: lin('#ffe9a8'), transparent: true, blending: T3.AdditiveBlending, depthWrite: false })), ring = new T3.Mesh(new T3.RingGeometry(.86, 1, 48), new T3.MeshBasicMaterial({ color: lin('#fff3d0'), transparent: true, depthWrite: false, side: T3.DoubleSide }));
      for (let k = 0; k < 3; k++) { const b = ball.clone(), r = ring.clone(); b.material = ball.material.clone(); r.material = ring.material.clone(); r.rotation.x = -Math.PI / 2; b.visible = r.visible = false; g.add(b, r); blasts.push({ b, r, t: 9, R: 1 }); }
    },
    confetti(x, y, z, n = 90) { emit(n, () => ({ x: x + R1(3), y: y + 2, z: z + R1(3), vx: R1(95), vy: 130 + Math.random() * 170, vz: R1(95), s: [2.6, .25, 1.5], c: PAL[Math.floor(Math.random() * PAL.length)], g: 190, drag: 1.9, max: 3.4, floor: y - 40 })); },
    splash(x, y, z) { emit(46, () => ({ x: x + R1(3), y, z: z + R1(3), vx: R1(55), vy: 60 + Math.random() * 120, vz: R1(55), s: [1.3, 1.3, 1.3], c: '#c9f4f7', g: 420, drag: .4, max: .9 })); },
    hoops(x, y, z, dx, dz) { emit(70, () => ({ x: x + dx * 12, y: y + 4 + Math.random() * 4, z: z + dz * 12, vx: dx * (30 + Math.random() * 90) + R1(40), vy: Math.random() * 60, vz: dz * (30 + Math.random() * 90) + R1(40), s: [1.7, .7, 1.7], c: Math.random() < .5 ? '#e39a40' : '#f1b560', g: 500, drag: .9, max: 6, floor: y + .4, stick: true })); },
    spark(x, y, z, c = '#ffe08a', n = 14) { emit(n, () => ({ x, y, z, vx: R1(70), vy: 30 + Math.random() * 80, vz: R1(70), s: [1, 1, 1], c, g: 160, drag: 2.5, max: .8 })); },
    dust(x, y, z) { emit(4, () => ({ x: x + R1(2), y: y + .5, z: z + R1(2), vx: R1(22), vy: 8 + Math.random() * 14, vz: R1(22), s: [.9, .9, .9], c: '#fff3dc', g: 20, drag: 3, max: .5 })); },
    smoke(x, y, z, n = 3, v = 30, c = '#f1ece6', s = 3, life = .9, up = 1) { for (let k = 0; k < n; k++) { const i = nq++ % NP, a = Math.random() * 6.3, q = v * (.3 + Math.random() * .7); Q[i] = { x: x + R1(2), y: y + Math.random() * 2, z: z + R1(2), vx: Math.cos(a) * q, vy: (6 + Math.random() * v * .5) * up, up, vz: Math.sin(a) * q, s: s * (.6 + Math.random() * .8), life: 0, max: life * (1 + Math.random() * .8), on: true }; Q[i].life = Q[i].max; puffs.setColorAt(i, lin(c)); } puffs.instanceColor.needsUpdate = true; },
    boom(x, y, z, R) { const B = blasts[blasts.length ? next % blasts.length : 0]; if (B) { B.t = 0; B.R = R; B.b.position.set(x, y + 3, z); B.r.position.set(x, y + .8, z); } emit(46, () => { const a = Math.random() * 6.3, e = Math.random() * 1.4, q = R * (3 + Math.random() * 4); return { x, y: y + 2, z, vx: Math.cos(a) * Math.cos(e) * q, vy: Math.sin(e) * q, vz: Math.sin(a) * Math.cos(e) * q, s: [1.5, .6, .6], c: ['#fff3b0', '#ffc23d', '#ff7a2e', '#ff4a3a'][Math.floor(Math.random() * 4)], g: 200, drag: 3.2, max: .9 }; }); this.smoke(x, y + 4, z, 16, R * 2.2, '#e9e2dc', 5); emit(14, () => ({ x, y: y + 4, z, vx: R1(90), vy: 70 + Math.random() * 90, vz: R1(90), s: [2.4, .2, 1.6], c: '#e8402e', g: 170, drag: 2, max: 2.2, floor: y + .3 })); },
    wave(x, y, z, H) { const s = Math.min(1, H / 70); for (let k = 0; k < 26; k++) { const a = k / 26 * 6.283, q = H * (.08 + Math.random() * .22); this.smoke(x + Math.cos(a) * q, y, z + Math.sin(a) * q, 1, 20 + H * .9, k % 3 ? '#f4fbff' : '#cfe8f4', 2 + s * 7, 1.5, 2.2 + Math.random() * 2.4); } emit(Math.round(50 + s * 70), () => ({ x: x + R1(H * .25), y, z: z + R1(H * .25), vx: R1(30 + H), vy: 90 + Math.random() * (110 + H * 1.5), vz: R1(30 + H), s: [1 + s * 1.4, 1 + s * 1.4, 1 + s * 1.4], c: Math.random() < .5 ? '#ffffff' : '#cfeef8', g: 330, drag: .5, max: 2.2, floor: y })); },
    shards(x, y, z, cols, n, dx, dz, k = 1) { emit(n, i => ({ x: x + R1(2), y, z: z + R1(2), vx: dx * Math.random() + R1(55), vy: 40 + Math.random() * 120, vz: dz * Math.random() + R1(55), s: [(.6 + Math.random() * 1.6) * k, .35 * k, (.6 + Math.random() * 1.4) * k], c: cols[i % cols.length], g: 420, drag: .9, max: 3.2, floor: .3, stick: true })); },
    fountain(x, y, z, k = 1) { emit(k < 1 ? 1 : 3, () => ({ x, y, z, vx: R1(26) * k, vy: (130 + Math.random() * 60) * (k < 1 ? .55 : 1), vz: R1(26) * k, s: [1, 1, 1], c: Math.random() < .5 ? '#bfeaf6' : '#ffffff', g: 330, drag: .3, max: 1.1, floor: .3 })); },
    sweets(x, y, z) { emit(80, () => ({ x: x + R1(6), y: y + R1(4), z: z + R1(6), vx: R1(75), vy: 20 + Math.random() * 90, vz: R1(75), s: Math.random() < .5 ? [2, 1.4, 1.4] : [2.2, .3, 1.4], c: PAL[Math.floor(Math.random() * PAL.length)], g: 330, drag: .7, max: 5, floor: .6, stick: true })); },
    clear() { for (const p of P) p.life = 0; for (const p of Q) p.life = 0; },
    step(dt) { if (!mesh) return; let any = false;
      for (const B of blasts) { B.t += dt; const u = B.t / .34, on = u < 1; B.b.visible = B.r.visible = on; if (!on) continue; const e = 1 - (1 - u) * (1 - u); B.b.scale.setScalar(B.R * (.25 + .6 * e)); B.b.material.opacity = (1 - u) * (1 - u) * .6; B.r.scale.setScalar(B.R * (.2 + .85 * e)); B.r.material.opacity = 1 - u; }
      for (let i = 0; i < NP; i++) { const p = Q[i]; if (p.life <= 0) { if (p.on) { puffs.setMatrixAt(i, m4.makeScale(0, 0, 0)); p.on = false; any = true; } continue; } any = true; p.life -= dt; const k = Math.exp(-2.6 * dt); p.vx *= k; p.vz *= k; p.vy = p.vy * k + 16 * p.up * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const a = 1 - p.life / p.max, f = p.s * (.5 + 1.4 * a) * Math.min(1, p.life / p.max * 2.4); m4.makeScale(f, f, f).setPosition(p.x, p.y, p.z); puffs.setMatrixAt(i, m4); } puffs.visible = any; if (any) puffs.instanceMatrix.needsUpdate = true; any = false;
 for (let i = 0; i < N; i++) { const p = P[i]; if (p.life <= 0) { if (p.on) { mesh.setMatrixAt(i, m4.makeScale(0, 0, 0)); p.on = false; any = true; } continue; } any = true; p.on = true; p.life -= dt; const k = Math.exp(-p.drag * dt); p.vx *= k; p.vz *= k; p.vy = p.vy * k - p.g * FLOAT * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < p.floor) { p.y = p.floor; p.vy = 0; p.vx *= .8; p.vz *= .8; if (p.stick) p.w = [0, 0, 0], p.r[0] = p.r[2] = 0; } for (let a = 0; a < 3; a++) p.r[a] += p.w[a] * dt; const f = Math.min(1, p.life * 3); m4.compose(v.set(p.x, p.y, p.z), q.setFromEuler(eu.set(p.r[0], p.r[1], p.r[2])), s.set(p.s[0] * f, p.s[1] * f, p.s[2] * f)); mesh.setMatrixAt(i, m4); } mesh.visible = any; if (any) mesh.instanceMatrix.needsUpdate = true; },
  };
})();

// Fold everything that never moves into one mesh per material, so a phone can draw the whole house
function mergeStatic(root, cellOf) {
  root.updateMatrixWorld(true); const bins = new Map(), inv = new T3.Matrix4().copy(root.matrixWorld).invert(), M = new T3.Matrix4(), N = new T3.Matrix3(), v = new T3.Vector3();
  const walk = (o, f) => { if (o !== root && o.userData.live) return; f(o); for (const c of o.children) walk(c, f); }; // parts marked live move on their own
  walk(root, o => {
    if (!o.isMesh || o.isInstancedMesh) return; const ms = Array.isArray(o.material) ? o.material : [o.material]; if (ms.some(m => m.transparent)) return;
    const geo = o.geometry, idx = geo.index, P = geo.attributes.position; M.multiplyMatrices(inv, o.matrixWorld); v.setFromMatrixPosition(M); const cell = cellOf ? cellOf(v.x, v.z) : 0, flip = M.determinant() < 0; N.getNormalMatrix(M);
    const parts = Array.isArray(o.material) ? geo.groups.map(g => [ms[g.materialIndex], g.start, g.count]) : [[ms[0], 0, idx ? idx.count : P.count]];
    for (const [m, s, c] of parts) { const k = m.uuid + cell + o.castShadow + o.receiveShadow; if (!bins.has(k)) bins.set(k, { m, cs: o.castShadow, rs: o.receiveShadow, p: [], n: [], u: [] }); const b = bins.get(k), nn = geo.attributes.normal, uu = geo.attributes.uv;
      for (let i = 0; i < c; i++) { const q = s + (flip ? i - i % 3 + [0, 2, 1][i % 3] : i), j = idx ? idx.getX(q) : q; v.fromBufferAttribute(P, j).applyMatrix4(M); b.p.push(v.x, v.y, v.z); v.fromBufferAttribute(nn, j).applyMatrix3(N).normalize(); b.n.push(v.x, v.y, v.z); if (uu) b.u.push(uu.getX(j), uu.getY(j)); else b.u.push(0, 0); } }
    o.userData.gone = true;
  });
  const gone = []; root.traverse(o => { if (o.userData.gone) gone.push(o); }); for (const o of gone) { o.geometry.dispose(); o.parent.remove(o); }
  for (const b of bins.values()) { const geo = new T3.BufferGeometry(); geo.setAttribute('position', new T3.Float32BufferAttribute(b.p, 3)); geo.setAttribute('normal', new T3.Float32BufferAttribute(b.n, 3)); geo.setAttribute('uv', new T3.Float32BufferAttribute(b.u, 2)); const m = new T3.Mesh(geo, b.m); m.castShadow = b.cs; m.receiveShadow = b.rs; root.add(m); }
}

// ---------- room ----------
function buildRoom3D(W, id) {
  if (R && R.group) { scene.remove(R.group); R.group.traverse(n => { if (n.geometry) n.geometry.dispose(); }); for (const m of R.mats) { ENVMATS.delete(m); m.dispose(); }
    R.group.traverse(n => { for (const m of n.material ? (Array.isArray(n.material) ? n.material : [n.material]) : []) for (const k of ['map', 'emissiveMap']) if (m[k]) m[k].dispose(); }); // cached ones upload again if the next room needs them
    for (const gl of R.glass) gl.t.dispose(); for (const f of R.free) f(); }
  const wide = isWide(W), town = W.sandbox && TOWN.has(W.rooms[0].id); // wide: a board out in the world. town: a picture of several of them, for the menu
  R = { free: [], group: new T3.Group(), pick: [], lamps: [], tvs: [], targets: [], props: [], labels: [], pools: [], glass: [], sides: [], mats: [], anim: [], hits: {}, age: {}, id };
  const g = R.group; scene.add(g);
  const [bx0, by0, bx1, by1] = W.bounds, L = levelDef(id), th = THEME[id] || THEME.house;
  // the seamless sweep only shows up as a shadow
  if (wide) WORLD.build(g, W, id); else WORLD.build(null, null);
  const table = new T3.Mesh(new T3.PlaneGeometry(6000, 6000), new T3.ShadowMaterial({ opacity: .26 })); table.rotation.x = -Math.PI / 2; table.position.set((bx0 + bx1) / 2, -7.3, (by0 + by1) / 2); table.receiveShadow = true; if (!wide) g.add(table);
  // a drop you can fall down (the rooftop gap): cut it out of the floor, the base and the sweep
  const cutAt = (x0, y0, x1, y1) => { for (const [hx, hy, hw, hh] of W.holes) if (hx < x1 && hx + hw > x0 && hy > y0 && hy + hh < y1) return [[x0, y0, x1, hy], [x0, hy + hh, x1, y1]]; return [[x0, y0, x1, y1]]; };
  if (W.holes.length) { // hides everything under the sweep except through the hole
    const s = new T3.Shape(), B = 5000; s.moveTo(-B, -B); s.lineTo(B, -B); s.lineTo(B, B); s.lineTo(-B, B); s.lineTo(-B, -B); for (const [x, y, w, h] of W.holes) { const p = new T3.Path(); p.moveTo(x, -y); p.lineTo(x, -y - h); p.lineTo(x + w, -y - h); p.lineTo(x + w, -y); p.lineTo(x, -y); s.holes.push(p); }
    const m = new T3.Mesh(new T3.ShapeGeometry(s), new T3.MeshBasicMaterial({ colorWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = -7.5; m.renderOrder = -10; g.add(m);
  }
  // floors (rooms, landing, steps, doorways)
  const pieces = [], FT = { bedroom: 'carpet', living: 'wood', kitchen: 'tile', bathroom: 'bath', hallway: 'wood', study: 'darkwood', playroom: 'cork' };
  if (town) menuGround(g, W);
  for (const r of wide || town ? [] : W.rooms) {
    const x0 = r.x + WT, y0 = r.y + WT, x1 = r.x + r.w - WT, y1 = r.y + r.h - WT, type = FT[r.id] || r.floor;
    const st = W.stairs.find(s => s.x >= r.x && s.x <= r.x + r.w && s.y >= r.y && s.y <= r.y + r.h);
    const o = W.sandbox ? 0 : 4.5; for (const [a, b, c, d] of cutAt(r.x - o, r.y - o, r.x + r.w + o, r.y + r.h + o)) slab(g, c - a, 6, d - b, (a + c) / 2, -7.2, (b + d) / 2, wood('honey', .5), W.sandbox || W.holes.length ? .2 : 1.6);
    if (!st) { const cut = cutAt(x0, y0, x1, y1); cut.forEach(([a, b, c, d]) => pieces.push({ x0: a, y0: b, x1: c, y1: d, e: r.elev, type, room: r.id, open: cut.length > 1 && ((x, y) => b === y0 ? y > 0 && x < 0 : y < 0 && x < 0) })); continue; }
    pieces.push({ x0, y0, x1, y1: st.y, e: st.top, type }, { x0, y0: st.y + st.h, x1, y1, e: st.bottom, type });
    const sh = st.h / st.steps;
    for (let k = 0; k < st.steps; k++) pieces.push({ x0, y0: st.y + k * sh, x1, y1: st.y + (k + 1) * sh, e: st.top - (st.top - st.bottom) * (k + 1) / st.steps, type: 'stair', step: true });
  }
  for (const [x, y, w, h] of W.gaps) pieces.push({ x0: x, y0: y, x1: x + w, y1: y + h, e: floorAt(W, x + w / 2, y + h / 2), type: 'stair', gap: true });
  for (const p of pieces) {
    const w = p.x1 - p.x0, h = p.y1 - p.y0, hh = Math.max(1.2, p.e + 1.2), fm = floorMat(p.type, w, h, p.room, W.sandbox), side = p.step ? paint('#fff3dc', .5) : paint(tintHex(th.trim, -.04), .7); R.mats.push(fm);
    const m = new T3.Mesh(p.step ? roundBoxGeo(w, hh, h + 1, .7) : new T3.BoxGeometry(w, hh, h), [side, side, fm, side, side, side]); m.position.set(p.x0 + w / 2, p.e - hh / 2, p.y0 + h / 2 + (p.step ? .5 : 0)); m.receiveShadow = true; m.castShadow = p.e > 0; m.userData.layer = 'g'; g.add(m); R.pick.push(m);
    if (!p.step && !p.gap) floorShade(g, W, p);
    if (p.step) { // pale nosing at the lip, shade where the next riser meets the tread
      slab(g, w, 1, 2.2, p.x0 + w / 2, p.e - .82, p.y1 + .2, paint('#fff3dc', .4), .3, false);
      const sh = new T3.Mesh(new T3.PlaneGeometry(w, h * .8), new T3.MeshBasicMaterial({ map: canvasTex('riser', 8, 64, (c, a, b) => { const gr = c.createLinearGradient(0, 0, 0, b); gr.addColorStop(0, 'rgba(50,20,10,.62)'); gr.addColorStop(1, 'rgba(50,20,10,0)'); c.clearRect(0, 0, a, b); c.fillStyle = gr; c.fillRect(0, 0, a, b); }), transparent: true, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.set(p.x0 + w / 2, p.e + .25, p.y0 + h * .4); sh.renderOrder = 1; g.add(sh);
    }
  }
  const flat = (d, kind, t, rr) => { const e = floorAt(W, d.x + d.w / 2, d.y + d.h / 2), tm = withEnv(new T3.MeshStandardMaterial({ map: rugTex(kind), roughness: 1 }), .3), sm = cloth(kind === 'mat' ? '#358388' : kind === 'track' ? '#5aa458' : '#e9cf9c'); R.mats.push(tm); const mm = box(g, d.w, t, d.h, d.x + d.w / 2, e + t / 2, d.y + d.h / 2, [sm, sm, tm, sm, sm, sm], false, rr); mm.userData.layer = 'g'; R.pick.push(mm); };
  for (const d of W.decor) flat(d, d.k, .28, .1);
  for (const n of W.noPlace) ART2.noPlace[n.k] ? ART2.noPlace[n.k](g, n, W) : flat(n, 'mat', 1.3, .6);
  ART2.extras(g, W, id);
  if (wide) { if (id === 'breakout') buildWalls(g, Object.assign(Object.create(W), { rooms: [{ ...W.rooms[0], w: 204 }], stairs: [], doors: [] }), { ...L, wall: 62, skip: 'R' }); }
  else if (!W.sandbox) buildWalls(g, W, L);
  else if (!town) {
    const shell = new T3.Group(); g.add(shell);
    const chunk = (x, y, w, h, m, extra = 0) => { const cx = x + w / 2, cy = y + h / 2, o = 11, f1 = floorAt(W, cx - (w < h ? o : 0), cy - (w < h ? 0 : o)), f2 = floorAt(W, cx + (w < h ? o : 0), cy + (w < h ? 0 : o)), H = Math.max(f1, f2) + 26 + extra; const b = new T3.Mesh(new T3.BoxGeometry(w, H + 1.2, h), m); b.position.set(cx, H / 2 - .6, cy); b.castShadow = b.receiveShadow = true; shell.add(b); const c = new T3.Mesh(new T3.BoxGeometry(w + (w < h ? .8 : 0), 1.4, h + (w < h ? 0 : .8)), paint(th.trim)); c.position.set(cx, H + .7, cy); c.receiveShadow = true; shell.add(c); };
    const roomAt = (x, y) => W.rooms.find(r => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h), u = 22.5 * K;
    for (const [x, y, w, h] of W.walls) { const r = roomAt(x + w / 2, y + h / 2), m = paint(tintHex(PAPER_OF(r ? r.id : 'study')[1], 0), .9), n = Math.max(1, Math.ceil(Math.max(w, h) / u)); for (let k = 0; k < n; k++) w > h ? chunk(x + k * w / n, y, w / n, h, m) : chunk(x, y + k * h / n, w, h / n, m); }
    for (const d of W.doors) { const [x, y, w, h] = d.rect; chunk(x, y, w, h, paint('#2c7370', .4), -4); }
    mergeStatic(shell);
  }
  R.furn = new T3.Group(); g.add(R.furn);
  for (const f of W.furniture) buildFurniture(R.furn, f, W);
  mergeStatic(R.furn, (x, y) => W.sandbox ? Math.floor(x / 130) + '_' + Math.floor(y / 130) : Math.floor(x / 80) + '_' + Math.floor(y / 80));
  for (const t of W.targets) R.targets.push(buildTarget(g, t, W));
  WRECK.build(g, W, id); for (const p of W.props) if (p.k === 'wheel') (p.look === 'donut' ? donutStand : wheelLegs)(g, p);
  // buildable furniture tops: invisible pick planes, plus dashed outlines shown while building
  R.topOutlines = new T3.Group(); g.add(R.topOutlines);
  const pickM = new T3.MeshBasicMaterial({ visible: false });
  for (const id2 in W.tops) {
    const T = W.tops[id2]; if (!T.build) continue; const [x, y, w, h] = T.rect;
    const pl = new T3.Mesh(new T3.PlaneGeometry(w, h), pickM); pl.rotation.x = -Math.PI / 2; pl.position.set(x + w / 2, T.z + .5, y + h / 2); pl.userData.layer = id2; g.add(pl); R.pick.push(pl);
    const pts = [[x + 2, y + 2], [x + w - 2, y + 2], [x + w - 2, y + h - 2], [x + 2, y + h - 2], [x + 2, y + 2]].map(([a, b]) => new T3.Vector3(a, T.z + .5, b));
    const ln = new T3.Line(new T3.BufferGeometry().setFromPoints(pts), new T3.LineDashedMaterial({ color: 0xffffff, dashSize: 2.6, gapSize: 2.6, transparent: true, opacity: .75, toneMapped: false })); ln.computeLineDistances(); R.topOutlines.add(ln);
  }
  R.gadGroup = new T3.Group(); g.add(R.gadGroup); R.gadVer = -1; R.gadMeshes = [];
  R.arcGroup = new T3.Group(); g.add(R.arcGroup); R.marks = new T3.Group(); g.add(R.marks);
  R.balls = []; R.arrows = [];
  const set = SETS.now().id; R.skin = W.skin; R.set = set === 'classic' ? null : set; SETS.only(R.set); // toast is toast at any size
  if (R.set) { R.domGeo = SETS.geo(set); R.domMat = SETS.mat(set); } else if (W.skin) { R.domGeo = roundBoxGeo(DT, DH, DW, .14, 1); MARBLE.sides(R.domGeo); R.domMat = MARBLE.domino(W.skin); } else { R.domGeo = plainGeo(); R.domMat = domMaterial(); } R.mats.push(R.domMat);
  R.cap = 0; ensureCap(256);
  const hm = o => new T3.MeshBasicMaterial(Object.assign({ color: 0xffffff, toneMapped: false }, o));
  R.handle = new T3.Mesh(new T3.SphereGeometry(1, 18, 12), hm()); R.handleLine = new T3.Line(new T3.BufferGeometry().setFromPoints([new T3.Vector3(), new T3.Vector3()]), new T3.LineBasicMaterial({ color: 0xffffff, toneMapped: false }));
  R.erase = new T3.Mesh(new T3.RingGeometry(.88, 1, 40), hm({ color: lin('#ff4a3a'), transparent: true, opacity: .95, depthTest: false })); R.erase.rotation.x = -Math.PI / 2;
  g.add(R.handle, R.handleLine, R.erase); FX.attach(g);
  const cx = (bx0 + bx1) / 2, cz = (by0 + by1) / 2, rad = Math.hypot(bx1 - bx0, by1 - by0) / 2 + 75, az = th.az || 0;
  const ox = -rad * .62, oz = rad * .3; sun.position.set(cx + ox * Math.cos(az) + oz * Math.sin(az), 330 + rad * .5, cz + oz * Math.cos(az) - ox * Math.sin(az)); sun.target.position.set(cx, 0, cz); fill.target.position.set(cx, 0, cz); fill.position.set(cx + Math.sin(az) * 400 + Math.cos(az) * 120, 90, cz + Math.cos(az) * 400 - Math.sin(az) * 120);
  if (wide) { const q = rad * 2.2; sun.position.set(cx + SUND.x * q, SUND.y * q, cz + SUND.z * q); fill.position.set(cx + 160, 190, cz + 420); }
  const sc = sun.shadow.camera; sc.left = -rad; sc.right = rad; sc.top = rad; sc.bottom = -rad; sc.near = 10; sc.far = 1800; sc.updateProjectionMatrix();
  shadeFor = 1; initMood(id);
}
function menuGround(g, W) { // each board is a tile cut out of its own ground
  for (const r of W.rooms) {
    const mt = mapMat(r.id); R.mats.push(mt); const b = new T3.Mesh(roundBoxGeo(r.w + 5, 6.4, r.h + 5, 1.5, 2), paint('#fffaf0', .8)); b.position.set(r.x + r.w / 2, -4.1, r.y + r.h / 2); b.castShadow = b.receiveShadow = true; g.add(b);
    const f = new T3.Mesh(new T3.PlaneGeometry(r.w, r.h), mt); f.rotation.x = -Math.PI / 2; f.position.set(r.x + r.w / 2, 0, r.y + r.h / 2); f.receiveShadow = true; f.userData.layer = 'g'; g.add(f); R.pick.push(f);
  }
}
function plainGeo() { const g = roundBoxGeo(DT, DH, DW, .26, 2), uv = g.attributes.uv, n = uv.count / 6; for (let i = n * 2; i < uv.count; i++) uv.setXY(i, 0, 0); return g; } // pips only on the two big faces
// glossy domino: tinted body, ivory pips and centre line
function domMaterial() {
  const t = canvasTex('pips', 128, 256, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; const dot = (x, y) => { c.beginPath(); c.arc(x * w, y * h, 12.5, 0, 7); c.fill(); }; for (const [x, y] of [[.28, .14], [.72, .14], [.5, .25], [.28, .36], [.72, .36], [.28, .66], [.72, .84], [.5, .75]]) dot(x, y); c.fillRect(w * .16, h * .492, w * .68, h * .016 + 2); }); t.encoding = T3.LinearEncoding;
  const m = withEnv(new T3.MeshPhysicalMaterial({ map: t, roughness: .3, clearcoat: .55, clearcoatRoughness: .12 }), 1.3);
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'float pip = texture2D( map, vUv ).r;').replace('#include <color_fragment>', '#ifdef USE_COLOR\n diffuseColor.rgb *= vColor;\n #endif\n diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .93, .88, .78 ), pip );'); };
  return m;
}
