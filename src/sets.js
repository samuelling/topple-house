// =====================================================================
// Domino sets: other things to line up and knock over, unlocked by the dominoes you've earned.
// Each one is a picture for the big faces and one or two for the thin sides, a mask for which parts take the
// domino's colour, and its own sound (Sfx.piece). They work at every size, so a city can be flattened by toast.
// =====================================================================
const SETS = (() => {
  const LIST = [
    { id: 'classic', name: 'Classic', at: 0, in: '' },
    { id: 'toast', name: 'Toast', at: 3, in: 'made of toast' },
    { id: 'books', name: 'Books', at: 8, in: 'made of books' },
    { id: 'piano', name: 'Piano', at: 16, in: 'on piano keys' },
    { id: 'ice', name: 'Ice', at: 26, in: 'on ice' },
    { id: 'gold', name: 'Gold', at: 38, in: 'in gold' },
    { id: 'neon', name: 'Neon', at: 52, in: 'in neon' },
    { id: 'houses', name: 'Houses', at: 70, in: 'made of houses' },
  ];
  const INK = {
    toast: ['#fff4e0', '#f6d9ae', '#ffe9c6', '#e6bb86', '#c99562', '#fbe2b8'], books: ['#b5403a', '#cf8a34', '#d9bd5e', '#3e7c5c', '#39649a', '#70508c'],
    ice: ['#9fd6ff', '#bfe9ff', '#86c8f6', '#cdf3ff', '#a9dcf2', '#93cdfa'], gold: ['#ffcb3d', '#ffdb70', '#ffbf2e', '#ffe38c', '#f9c63f', '#ffd257'],
    neon: ['#ff2f55', '#ff8a1e', '#ffe11f', '#2bff7a', '#2aa8ff', '#b84cff'], houses: ['#d8694f', '#e6a450', '#efd07a', '#7db08a', '#6c9ac8', '#b088c4'],
  }, LIN = {};
  const KEYS = [0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0], IVORY = lin('#fff9ec'), EBONY = lin('#17141b'); // which of twelve keys are black
  // the picture is split into the face (left half), one thin side, and the other with the top and bottom
  const F = 512, H = 1024, Q = 256, PIPS = [[.28, .14], [.72, .14], [.5, .25], [.28, .36], [.72, .36], [.28, .66], [.72, .84], [.5, .75]];
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  const specks = (c, x, y, w, h, n, cols, s) => { for (let k = 0; k < n; k++) { c.fillStyle = cols[k % cols.length]; const q = s * (.4 + rnd()); c.beginPath(); c.ellipse(x + rnd() * w, y + rnd() * h, q, q * (.6 + rnd() * .5), rnd() * 3, 0, 7); c.fill(); } };
  const slice = (c, d) => { const x = d, y = d, w = F - 2 * d, h = H - 2 * d; c.beginPath(); c.moveTo(x + 26, y + h); c.lineTo(x + 26, y + 250); c.bezierCurveTo(x - 46 + d * .4, y + 150, x + 10, y, x + 130, y); c.bezierCurveTo(x + 190, y, x + w / 2 - 40, y + 22, x + w / 2, y + 22); c.bezierCurveTo(x + w / 2 + 40, y + 22, x + w - 190, y, x + w - 130, y); c.bezierCurveTo(x + w - 10, y, x + w + 46 - d * .4, y + 150, x + w - 26, y + 250); c.lineTo(x + w - 26, y + h); c.closePath(); };
  const windows = (c, X, W0, cols, rows, y0, y1, glass) => { const cw = W0 / cols, rh = (y1 - y0) / rows; for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const w = Math.min(cw * .56, 118), h = rh * .62, x = X + (i + .5) * cw - w / 2, y = y0 + (j + .5) * rh - h / 2; glass(x, y, w, h, (i * 7 + j * 5) % 4 === 1); } };
  const DRAW = {
    toast: [c => {
      c.fillStyle = '#9a5a26'; c.fillRect(0, 0, 1024, H); slice(c, 8); c.fillStyle = '#b9763a'; c.fill(); slice(c, 34); c.fillStyle = '#f2d6a2'; c.fill(); c.save(); slice(c, 34); c.clip();
      let g = c.createRadialGradient(F / 2, H * .5, 60, F / 2, H * .5, 560); g.addColorStop(0, 'rgba(196,122,52,.95)'); g.addColorStop(.62, 'rgba(210,142,70,.72)'); g.addColorStop(1, 'rgba(240,206,150,0)'); c.fillStyle = g; c.fillRect(0, 0, F, H);
      specks(c, 30, 30, F - 60, H - 60, 900, ['rgba(120,66,24,.28)', 'rgba(255,238,200,.3)', 'rgba(140,80,34,.22)'], 7); c.restore();
      c.save(); c.translate(F / 2 + 10, H * .42); c.rotate(-.16); rr(c, -92, -84, 184, 168, 26); c.fillStyle = 'rgba(110,60,20,.3)'; c.fill(); c.translate(-8, -10); rr(c, -92, -84, 184, 168, 26); g = c.createLinearGradient(-90, -80, 90, 90); g.addColorStop(0, '#fff3a0'); g.addColorStop(1, '#f5cb44'); c.fillStyle = g; c.fill(); rr(c, -66, -62, 74, 22, 11); c.fillStyle = 'rgba(255,255,255,.6)'; c.fill(); c.restore();
      specks(c, F, 0, F, H, 700, ['rgba(70,36,12,.3)', 'rgba(226,168,106,.3)'], 6); for (const x of [F, F + Q]) { c.fillStyle = 'rgba(244,214,160,.5)'; c.fillRect(x + Q * .3, 0, Q * .4, H); }
    }, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 1024, H); c.fillStyle = '#000'; c.save(); c.translate(F / 2 + 2, H * .42 - 10); c.rotate(-.16); rr(c, -92, -84, 184, 168, 26); c.fill(); c.restore(); }],
    books: [c => {
      c.fillStyle = '#fff'; c.fillRect(0, 0, 1024, H); specks(c, 0, 0, F + Q, H, 2600, ['rgba(0,0,0,.05)', 'rgba(255,255,255,.3)'], 3); c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(0, 0, 46, H); c.fillStyle = 'rgba(0,0,0,.1)'; c.fillRect(46, 0, 8, H);
      c.strokeStyle = '#f0c65a'; c.lineWidth = 9; c.strokeRect(88, 56, F - 130, H - 112); c.lineWidth = 4; c.strokeRect(108, 76, F - 170, H - 152); c.fillStyle = '#f0c65a'; for (const [x, y, w, h] of [[170, 210, 232, 34], [200, 268, 172, 24], [226, 640, 120, 12], [216, 780, 140, 22]]) { rr(c, x, y, w, h, h / 2); c.fill(); }
      c.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, r = k % 2 ? 34 : 78; c[k ? 'lineTo' : 'moveTo'](286 + Math.cos(a) * r, 470 + Math.sin(a) * r); } c.fill();
      for (const y of [60, 84, H - 92, H - 68]) { c.fillStyle = '#f0c65a'; c.fillRect(F, y, Q, 9); } rr(c, F + 92, 260, 72, 420, 20); c.fill(); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(F + 30, 0, 44, H);
      c.fillStyle = '#f6ecd6'; c.fillRect(F + Q + 26, 0, Q - 52, H); for (let x = F + Q + 30; x < 996; x += 5) { c.fillStyle = rnd() < .5 ? 'rgba(120,96,60,.34)' : 'rgba(160,136,96,.2)'; c.fillRect(x, 0, 2, H); }
    }, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 1024, H); c.strokeStyle = c.fillStyle = '#000'; c.lineWidth = 9; c.strokeRect(88, 56, F - 130, H - 112); c.lineWidth = 4; c.strokeRect(108, 76, F - 170, H - 152); for (const [x, y, w, h] of [[170, 210, 232, 34], [200, 268, 172, 24], [226, 640, 120, 12], [216, 780, 140, 22], [F + 92, 260, 72, 420]]) { rr(c, x, y, w, h, Math.min(w, h) / 3); c.fill(); } c.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, r = k % 2 ? 34 : 78; c[k ? 'lineTo' : 'moveTo'](286 + Math.cos(a) * r, 470 + Math.sin(a) * r); } c.fill(); for (const y of [60, 84, H - 92, H - 68]) c.fillRect(F, y, Q, 9); c.fillStyle = '#2a2a2a'; c.fillRect(F + Q + 26, 0, Q - 52, H); }],
    piano: [c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 1024, H); const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(0,0,0,.1)'); g.addColorStop(.12, 'rgba(0,0,0,0)'); g.addColorStop(.86, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.2)'); c.fillStyle = g; c.fillRect(0, 0, F, H); c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = 10; rr(c, 10, 10, F - 20, H - 20, 26); c.stroke(); c.fillStyle = 'rgba(255,255,255,.5)'; rr(c, 60, 46, 46, H - 260, 23); c.fill(); }, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 1024, H); }],
    ice: [c => {
      c.fillStyle = '#f4fbff'; c.fillRect(0, 0, 1024, H); for (let k = 0; k < 34; k++) { let x = rnd() * 1024, y = rnd() * H, a = rnd() * 6; c.strokeStyle = k % 3 ? 'rgba(255,255,255,.95)' : 'rgba(120,170,214,.5)'; c.lineWidth = 2 + rnd() * 7; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 6; j++) { a += (rnd() - .5) * 1.4; x += Math.cos(a) * 60; y += Math.sin(a) * 60; c.lineTo(x, y); } c.stroke(); }
      for (let k = 0; k < 120; k++) { const x = rnd() * 1024, y = rnd() * H, r = 3 + rnd() * 13; c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); } c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 30; c.strokeRect(8, 8, F - 16, H - 16);
    }, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 1024, H); }],
    gold: [c => {
      c.fillStyle = '#f4f4f4'; c.fillRect(0, 0, 1024, H); for (let k = 0; k < 420; k++) { c.fillStyle = k % 2 ? 'rgba(255,255,255,.3)' : 'rgba(70,50,20,.07)'; c.fillRect(rnd() * 1024, rnd() * H, 20 + rnd() * 160, 1.5); }
      const lip = (f, w) => { c.lineWidth = w; c.save(); c.translate(-5, -6); c.strokeStyle = 'rgba(60,34,8,.62)'; f(); c.stroke(); c.restore(); c.save(); c.translate(5, 6); c.strokeStyle = 'rgba(255,255,255,1)'; f(); c.stroke(); c.restore(); }; lip(() => rr(c, 44, 44, F - 88, H - 88, 30), 9);
      for (const [x, y] of PIPS) { c.fillStyle = 'rgba(96,58,14,.34)'; c.beginPath(); c.arc(x * F, y * H, 47, 0, 7); c.fill(); lip(() => { c.beginPath(); c.arc(x * F, y * H, 47, 0, 7); }, 6); } c.fillStyle = 'rgba(96,58,14,.4)'; c.fillRect(F * .18, H * .494, F * .64, 13);
    }, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 1024, H); }],
    neon: [c => { c.fillStyle = '#16131f'; c.fillRect(0, 0, 1024, H); }, c => {
      c.fillStyle = '#000'; c.fillRect(0, 0, 1024, H); const glow = (f, w) => { for (const [k, a] of [[3.4, .12], [2, .22], [1, 1]]) { c.strokeStyle = `rgba(255,255,255,${a})`; c.lineWidth = w * k; f(); c.stroke(); } };
      glow(() => rr(c, 46, 46, F - 92, H - 92, 54), 18); glow(() => { c.beginPath(); c.moveTo(110, H / 2); c.lineTo(F - 110, H / 2); }, 15); for (const [x, y] of PIPS) { glow(() => { c.beginPath(); c.arc(x * F, y * H, 32, 0, 7); }, 12); c.fillStyle = 'rgba(255,255,255,.4)'; c.fill(); } for (const x of [F, F + Q]) glow(() => { c.beginPath(); c.moveTo(x + Q / 2, 30); c.lineTo(x + Q / 2, H - 30); }, 40);
    }],
    houses: [c => {
      c.fillStyle = '#fff'; c.fillRect(0, 0, 1024, H); for (let y = 0; y < H; y += 20) { c.fillStyle = 'rgba(40,20,10,.13)'; c.fillRect(0, y, F + Q, 2.5); for (let x = (y / 20 % 2) * 22; x < F + Q; x += 44) c.fillRect(x, y, 2.5, 20); } const gl = (x, y, w, h, on) => { c.fillStyle = '#fffaf0'; c.fillRect(x - 11, y - 11, w + 22, h + 22); c.fillStyle = on ? '#ffd986' : '#35506e'; c.fillRect(x, y, w, h); c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.moveTo(x, y + h * .6); c.lineTo(x + w * .7, y); c.lineTo(x + w, y); c.lineTo(x, y + h); c.fill(); c.fillStyle = '#fffaf0'; c.fillRect(x + w / 2 - 4, y, 8, h); c.fillRect(x, y + h / 2 - 4, w, 8); c.fillStyle = '#e6dcc8'; c.fillRect(x - 20, y + h + 11, w + 40, 13); };
      windows(c, 20, F - 40, 3, 3, 90, 690, gl); windows(c, F, Q, 1, 4, 90, 900, gl); gl(64, 776, 120, 130, 1);
      c.fillStyle = '#fffaf0'; c.fillRect(262, 742, 164, H - 742); c.fillStyle = '#2e5a50'; c.fillRect(280, 760, 128, H - 760); c.fillStyle = 'rgba(0,0,0,.2)'; for (const [x, y] of [[294, 780], [350, 780], [294, 880], [350, 880]]) c.fillRect(x, y, 44, 76); c.fillStyle = '#f0c65a'; c.beginPath(); c.arc(394, 878, 9, 0, 7); c.fill(); c.fillStyle = '#cfc6b4'; c.fillRect(244, H - 26, 200, 26);
      c.fillStyle = '#fffaf0'; c.fillRect(0, 0, F + Q, 42); c.fillStyle = '#e2d6be'; for (let x = 8; x < F + Q; x += 42) c.fillRect(x, 42, 20, 18); c.fillStyle = '#4b4a5c'; c.fillRect(F + Q, 0, Q, H); for (let y = 0; y < H; y += 32) for (let x = 0; x < Q; x += 32) { c.fillStyle = `rgba(255,255,255,${rnd() * .12})`; c.fillRect(F + Q + x, y, 30, 30); }
    }, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, F + Q, H); c.fillStyle = '#000'; c.fillRect(F + Q, 0, Q, H); c.fillRect(0, 0, F + Q, 62); const gl = (x, y, w, h) => c.fillRect(x - 20, y - 11, w + 40, h + 36); windows(c, 20, F - 40, 3, 3, 90, 690, gl); windows(c, F, Q, 1, 4, 90, 900, gl); gl(64, 776, 120, 130); c.fillRect(244, 742, 200, H - 742); }],
  };
  const LOOK = { toast: [{ roughness: .92 }, .4], books: [{ roughness: .62, clearcoat: .12, clearcoatRoughness: .5 }, .7], piano: [{ roughness: .14, clearcoat: 1, clearcoatRoughness: .05 }, 1.5], ice: [{ roughness: .05, clearcoat: 1, clearcoatRoughness: .03, transparent: true, opacity: .86, emissive: new T3.Color(.02, .05, .085) }, 2], gold: [{ roughness: .26, metalness: .72, emissive: new T3.Color(.2, .105, .004) }, 2.4], neon: [{ roughness: .3, clearcoat: .5, clearcoatRoughness: .2 }, .7], houses: [{ roughness: .78 }, .55] };
  // Only the set in play has its pictures at full size: each pair is about 20 MB on the graphics side. The list makes do with small ones.
  let big = null;
  function only(id) {
    if (big && big !== id) for (const k of ['set-' + big, 'setm-' + big]) { const t = TEXCACHE[k]; if (!t) continue; t.dispose(); t.image.width = t.image.height = 1; delete TEXCACHE[k]; } big = id;
  }
  function mat(id, small) {
    const z = small ? 256 : 1024, pic = (k, f) => canvasTex(k + (small ? 's-' : '-') + id, z, z, c => { c.scale(z / 1024, z / 1024); f(c); });
    const map = pic('set', DRAW[id][0]), mask = pic('setm', DRAW[id][1]); mask.encoding = T3.LinearEncoding;
    const [o, env] = LOOK[id], m = withEnv(new T3.MeshPhysicalMaterial({ map, ...o }), env), neon = id === 'neon';
    // A domino's state rides along in its colour: 2 added for one that won't fall, 4 for one you've picked, 6 for one that can't go there.
    const v3 = c => `vec3( ${c.r.toFixed(3)}, ${c.g.toFixed(3)}, ${c.b.toFixed(3)} )`, tone = `if ( state > .5 ) diffuseColor.rgb = mix( diffuseColor.rgb, state < 1.5 ? ${v3(PALE_LIN)} : state < 2.5 ? ${v3(SEL_LIN)} : ${v3(BAD_LIN)}, state < 1.5 ? .64 : state < 2.5 ? .5 : .8 );`;
    m.onBeforeCompile = s => {
      s.uniforms.uMask = { value: mask }; const put = (a, b) => { s.fragmentShader = s.fragmentShader.replace(a, b); };
      put('#include <common>', '#include <common>\nuniform sampler2D uMask; float state = 0.; vec3 ink = vec3( 1. );');
      put('#include <color_fragment>', `#ifdef USE_COLOR\n state = floor( vColor.r * .5 + .001 ); ink = vColor - state * 2.;\n#endif\n${neon ? '' : 'diffuseColor.rgb *= mix( vec3( 1. ), ink, texture2D( uMask, vUv ).r );'}\n${tone}`);
      put('#include <emissivemap_fragment>', neon ? '#include <emissivemap_fragment>\n float gw = texture2D( uMask, vUv ).r; totalEmissiveRadiance += ( ink * gw * 1.25 + vec3( gw * gw * .22 ) ) * ( state > .5 && state < 1.5 ? .07 : 1. );' : '#include <emissivemap_fragment>\n if ( state > .5 ) totalEmissiveRadiance *= .3;');
    };
    return m;
  }
  // the face on the two big sides, the spine down one thin side (both, for a house), and everything else from the last strip
  function geo(id) { const g = roundBoxGeo(DT, DH, DW, id === 'toast' ? .3 : .16, 1), uv = g.attributes.uv, n = uv.count / 6, both = id === 'houses'; for (let i = 0; i < uv.count; i++) { const f = Math.floor(i / n), u = uv.getX(i), v = uv.getY(i), s = f === 4 || (both && f === 5); uv.setXY(i, f < 2 ? .003 + u * .494 : (s ? .503 : .753) + u * .244, .003 + v * .994); } return g; }
  const of = id => LIST.find(s => s.id === id) || LIST[0], now = () => of(DAY.on ? DAY.on.set : SAVE.settings.set || 'classic');
  return {
    LIST, of, now, mat, geo, only,
    // the colour of the domino that's number i in the room
    ink(id, c, i) { if (id === 'piano') return KEYS[i % 12] ? EBONY : IVORY; return (LIN[id] || (LIN[id] = INK[id].map(lin)))[(c || 0) % 6]; },
    ready: id => { const s = of(id); return earned() >= s.at; },
    next: () => LIST.find(s => s.at > earned()),
    // three of them standing on a shelf, for the picture in the list
    portrait(id, w0, h0) {
      const w = w0 * 2, h = h0 * 2; // drawn at twice the size and shrunk, for smooth edges
      const sc = new T3.Scene(), cam2 = new T3.PerspectiveCamera(24, w / h, 1, 200), own = [], classic = id === 'classic', g = classic ? plainGeo() : geo(id), m = classic ? domMaterial() : mat(id, true); own.push(m, g); const im = new T3.InstancedMesh(g, m, 3);
      for (let k = 0; k < 3; k++) { _m.makeRotationY(-Math.PI / 2 + .52).setPosition((k - 1) * 4.5, DH / 2, (k - 1) * -.9); im.setMatrixAt(k, _m); im.setColorAt(k, classic ? PAL_LIN[[0, 2, 4][k]] : this.ink(id, [0, 2, 4][k], k)); } sc.add(im); const s2 = new T3.DirectionalLight(0xfff2de, 1.15); s2.position.set(-6, 14, 12); sc.add(s2, new T3.HemisphereLight(0xffffff, 0xb9a58a, .62)); cam2.position.set(-1.5, 7.4, 25.5); cam2.lookAt(0, 3.8, 0); m.envMapIntensity = .5 * (m.userData.env || 1);
      const rt = new T3.WebGLRenderTarget(w, h, { encoding: T3.sRGBEncoding }), px = new Uint8Array(w * h * 4), was = renderer.getClearAlpha(), wc = renderer.getClearColor(new T3.Color()); renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(sc, cam2); renderer.readRenderTargetPixels(rt, 0, 0, w, h, px); renderer.setRenderTarget(null); renderer.setClearColor(wc, was); rt.dispose(); for (const o of own) { ENVMATS.delete(o); o.dispose(); }
      const c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d'), d = q.createImageData(w, h); for (let y = 0; y < h; y++) d.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); q.putImageData(d, 0, 0); const o = document.createElement('canvas'); o.width = w0; o.height = h0; const t = o.getContext('2d'); t.imageSmoothingQuality = 'high'; t.drawImage(c, 0, 0, w0, h0); return o;
    },
  };
})();
