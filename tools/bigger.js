// The boards outside the house: the street and downtown. Every one has to be beatable in at least two really different ways.
// Coordinates are in board units. A stroke can say grow: false (same size all along) or from: k (start at another size).
const E = require('../src/engine.js');
const up = -Math.PI / 2, down = Math.PI / 2, right = 0, left = Math.PI;
function build(W, strokes, gadgets) {
  const doms = [];
  for (const s of strokes) {
    const L = s.L || 'g', pts = s.pts; if (W.grow) W.grow.on = s.grow !== false;
    const st = E.makeStroke(W, doms, 5.6, true, null, L, gadgets), m = s.marble && W.props.find(p => p.start);
    if (!m || !st.startAt(m.x + Math.cos(m.a) * m.lead, m.y + Math.sin(m.a) * m.lead, m.a)) { if (m) console.log('  something stands right in front of the marble'); st.start(...pts[0]); }
    for (let k = m ? 0 : 1; k < pts.length; k++) {
      const [x0, y0] = k ? pts[k - 1] : st.last, [x1, y1] = pts[k], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 1.5);
      for (let i = 1; i <= n; i++) st.move(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n);
    }
    st.finish();
  }
  return doms;
}
function play(id, plan) {
  const W = E.buildWorld([id], false), target = id2 => { const t = W.targets.find(t => t.id === id2); return E.snapAim(W, t.x, t.y, t.base).aim; };
  const gadgets = [...E.boltedGadgets(W), ...(plan.gadgets ? plan.gadgets(W, target) : []).map(g => ({ L: 'g', power: E.GADGETS[g.k].pdef, ...g, a: g.aim ? Math.atan2(g.aim[1] - g.y, g.aim[0] - g.x) : g.a || 0 }))];
  for (const g of gadgets) { const p = E.placeGadgetProblem(W, [], g, gadgets, g); if (p) console.log('  gadget problem', g.k, p); }
  const doms = build(W, plan.strokes, gadgets), sim = E.dryRun(W, doms, null, gadgets);
  return { W, doms, sim, gadgets };
}
const SOLUTIONS = {
  breakout: {
    'straight across': { strokes: [{ marble: 1, pts: [[190, 140]] }] },
    'round the room': { strokes: [{ marble: 1, pts: [[60, 146], [100, 146], [136, 130], [146, 96], [150, 66], [172, 52], [194, 50]] }] },
  },
  backyard: {
    'a line to each': { strokes: [{ marble: 1, pts: [[90, 264], [104, 240], [104, 190], [100, 130], [76, 104], [52, 74]] }, { pts: [[92, 262], [150, 262], [150, 190], [140, 130], [172, 84]] }] },
    'firecracker to the greenhouse, the tree onto the shed': { strokes: [{ marble: 1, pts: [[50, 264], [84, 258], [98, 236], [92, 200], [76, 160], [78, 136], [98, 114], [112, 103]] }, { pts: [[85, 200], [60, 140], [56, 118]] }],
      gadgets: () => [{ k: 'cracker', x: 50, y: 100, power: 48 }] },
  },
  frontyard: {
    'round the pool, a branch to the stand': { strokes: [{ marble: 1, pts: [[90, 254], [100, 236], [98, 190], [96, 150], [86, 112], [66, 86]] }, { pts: [[98, 216], [112, 202], [142, 192], [166, 166], [180, 120], [181, 72]] }] },
    'flamingos first, a firecracker by the doghouse': { strokes: [{ marble: 1, pts: [[120, 254], [146, 250], [164, 232], [172, 200], [184, 166], [188, 130], [184, 100], [181, 72]] }, { grow: false, pts: [[66, 254], [90, 240], [96, 200], [94, 130], [84, 104], [70, 84]] }],
      gadgets: () => [{ k: 'cracker', x: 66, y: 78, power: 46 }] },
  },
  parking: {
    'a rake along the bays, the bus on a branch': { strokes: [{ marble: 1, pts: [[60, 262], [76, 250]] }, { grow: false, pts: [[74, 252], [84, 230], [84, 130], [83, 66]] }, { grow: false, pts: [[84, 160], [74, 130], [54, 100], [50, 66]] }, { pts: [[72, 255], [110, 262], [146, 250]] }, { grow: false, pts: [[140, 254], [154, 230], [154, 66]] }, { grow: false, pts: [[154, 150], [164, 120], [184, 96], [186, 66]] }, { grow: false, pts: [[154, 220], [164, 200], [184, 194]] }] },
    'truck to the first two, firecracker for the bus': { strokes: [{ marble: 1, pts: [[50, 262], [64, 250]] }, { grow: false, pts: [[62, 252], [60, 200], [40, 160], [20, 110], [18, 52]] }, { grow: false, pts: [[62, 246], [110, 246], [140, 230], [150, 180], [154, 66]] }, { grow: false, pts: [[152, 150], [164, 130], [186, 100], [186, 66]] }, { grow: false, pts: [[146, 214], [160, 200], [172, 196]] }],
      gadgets: () => [{ k: 'truck', x: 18, y: 37, a: right, power: 300 }, { k: 'cracker', x: 180, y: 194, power: 48 }] },
    'a stunt jump onto the blue one': { strokes: [{ marble: 1, pts: [[60, 262], [76, 250]] }, { grow: false, pts: [[74, 252], [84, 236], [84, 222]] }, { grow: false, pts: [[72, 254], [60, 230], [51, 200], [50, 66]] }, { pts: [[56, 262], [100, 268], [150, 262]] }, { grow: false, pts: [[140, 264], [164, 240], [156, 190], [154, 66]] }, { grow: false, pts: [[154, 150], [164, 120], [184, 96], [186, 66]] }, { pts: [[160, 220], [174, 202], [184, 197], [196, 194]] }],
      gadgets: () => [{ k: 'truck', x: 84, y: 210, a: up, power: 300 }, { k: 'ramp', x: 84, y: 152, a: down, power: 30 }] },
  },

  windfarm: {
    'the long way round': { strokes: [{ marble: 1, pts: [[100, 262], [56, 256], [40, 236], [38, 200]] }, { pts: [[40, 56], [48, 36], [60, 30], [110, 32]] }, { pts: [[180, 32], [198, 40], [206, 60], [206, 106]] }] },
    'a firecracker in the far corner': { strokes: [{ marble: 1, pts: [[100, 262], [56, 256], [40, 236], [38, 200]] }, { grow: false, pts: [[150, 261], [128, 240], [130, 222], [150, 212], [166, 190], [170, 110], [182, 78]] }],
      gadgets: () => [{ k: 'cracker', x: 186, y: 66, power: 60 }] },
  },

  stones: {
    'round the ring': { strokes: [{ marble: 1, pts: [[60, 272], [76, 250], [84, 226], [100, 212], [114, 208]] }, { pts: [[222, 118], [219, 92], [206, 66], [184, 50], [160, 44]] }, { pts: [[219, 100], [224, 76], [226, 58]] }] },
    'up the side and over the top': { strokes: [{ marble: 1, pts: [[36, 268], [22, 240], [20, 176]] }, { grow: false, pts: [[20, 186], [20, 60], [30, 28], [60, 15], [196, 15], [222, 26], [228, 46], [210, 64], [184, 62], [166, 51]] }, { pts: [[32, 274], [60, 274], [78, 254], [86, 228], [100, 213], [114, 208]] }] },
  },

  roadside: {
    'motel first, then up to the road': { strokes: [{ marble: 1, pts: [[60, 276], [86, 262], [92, 236], [84, 216], [66, 196]] }, { pts: [[90, 244], [100, 200], [98, 150], [94, 110], [88, 72]] }, { pts: [[50, 276], [120, 276], [160, 268], [184, 250], [192, 214]] }] },
    'the billboard on the diner, a firecracker at the pumps': { strokes: [{ marble: 1, pts: [[70, 276], [130, 272], [160, 250], [166, 200], [164, 130], [150, 90], [134, 62]] }, { pts: [[80, 276], [92, 258], [88, 230], [74, 200], [62, 180]] }, { grow: false, pts: [[166, 180], [178, 140], [186, 104]] }],
      gadgets: () => [{ k: 'cracker', x: 188, y: 92, power: 48 }] },
  },
  home: {
    'up the front path': { strokes: [{ marble: 1, pts: [[120, 278], [160, 258], [156, 222], [112, 200], [76, 176], [62, 140], [60, 118]] }, { grow: false, pts: [[110, 278], [180, 276], [220, 262], [230, 240]] }] },
    'through the garage': { strokes: [{ marble: 1, pts: [[110, 278], [142, 264], [146, 236], [128, 206], [112, 180], [109, 146]] }] },
  },


  terrace: {
    'one line up the street and round the corner': { strokes: [{ marble: 1, pts: [[49, 240], [49, 78], [56, 56], [76, 40], [94, 37], [212, 37]] }] },
    'two lines that meet at the corner': { strokes: [{ marble: 1, pts: [[49, 240], [49, 92]] }, { pts: [[49, 258], [66, 244], [78, 222], [78, 110], [92, 96], [200, 96], [224, 88], [234, 66], [224, 44], [204, 37], [96, 37]] }] },
  },

  chimneys: {
    'a line to each chimney': { strokes: [{ marble: 1, pts: [[125, 248]] }, { pts: [[125, 250], [112, 240], [96, 231], [90, 212], [82, 188]] }, { pts: [[125, 250], [138, 240], [156, 231], [166, 210], [173, 182]] }] },
    'a firecracker under one of them': { strokes: [{ marble: 1, pts: [[125, 248]] }, { pts: [[125, 250], [112, 240], [96, 231], [90, 212], [82, 188]] }, { grow: false, pts: [[125, 250], [138, 240], [156, 231], [168, 210], [171, 188]] }, { pts: [[98, 232], [70, 240], [44, 232], [32, 212], [30, 180], [36, 150]] }],
      gadgets: () => [{ k: 'cracker', x: 172, y: 174, power: 40 }] },
  },


  highstreet: {
    'up both sides': { strokes: [{ marble: 1, pts: [[120, 250], [90, 234], [74, 200], [70, 150], [66, 110], [52, 74]] }, { pts: [[122, 258], [150, 240], [156, 210], [156, 140], [170, 110], [200, 74]] }, { pts: [[155, 214], [162, 196], [190, 174]] }] },
    'everything but the bakery': { strokes: [{ marble: 1, pts: [[122, 256], [104, 244], [86, 236], [78, 216], [68, 184]] }, { pts: [[84, 230], [88, 200], [84, 110], [88, 68]] }, { pts: [[114, 253], [98, 257], [80, 257], [66, 257]] }, { pts: [[124, 262], [132, 247], [148, 238], [184, 236]] }, { pts: [[131, 248], [144, 226], [158, 200], [162, 180], [162, 110], [178, 92], [202, 78]] }, { pts: [[161, 206], [170, 184], [184, 170]] }],
      gadgets: () => [{ k: 'cracker', x: 66, y: 174, power: 32 }, { k: 'cracker', x: 90, y: 56, power: 40 }] },
  },

  funfair: {
    'line to the wheel, lines to the rest': { strokes: [{ marble: 1, pts: [[50, 276], [62, 250], [56, 200], [40, 150], [44, 120], [82, 104]] }, { grow: false, pts: [[40, 150], [30, 120], [34, 70]] }, { pts: [[42, 276], [80, 276], [170, 272], [196, 250], [203, 220]] }] },
    'a firecracker in the ghost train': { strokes: [{ marble: 1, pts: [[50, 276], [80, 276], [170, 272], [196, 250], [203, 220]] }, { grow: false, pts: [[150, 274], [166, 262], [174, 240], [176, 200], [178, 148]] }, { grow: false, pts: [[46, 276], [60, 240], [50, 180], [40, 126], [40, 100]] }],
      gadgets: () => [{ k: 'cracker', x: 178, y: 138, power: 48 }, { k: 'truck', x: 40, y: 86, a: up, power: 200 }] },
  },
  harbor: {
    'up the middle and into a crane': { strokes: [{ marble: 1, pts: [[196, 270], [176, 256], [170, 230], [170, 130], [162, 108], [144, 102], [116, 102]] }, { pts: [[170, 222], [176, 204], [184, 190]] }, { pts: [[170, 140], [174, 110], [182, 94], [192, 84]] }] },
    'a slab off the end of the quay': { strokes: [{ marble: 1, pts: [[150, 270], [100, 262], [64, 250], [48, 220]] }, { pts: [[196, 272], [176, 256], [172, 230], [176, 204], [184, 190]] }, { pts: [[184, 262], [166, 250], [160, 226], [166, 200], [168, 150], [171, 116], [182, 84]] }] },
  },
  skyline: {
    'two corners': { strokes: [{ marble: 1, pts: [[120, 278], [70, 272], [48, 248], [46, 212]] }, { pts: [[46, 76], [50, 54], [66, 38], [108, 36]] }, { pts: [[190, 36], [206, 42], [216, 62], [218, 92]] }] },
    'a firecracker on the second corner': { strokes: [{ marble: 1, pts: [[120, 278], [70, 272], [48, 248], [46, 212]] }, { pts: [[46, 76], [50, 54], [66, 38], [108, 36]] }],
      gadgets: () => [{ k: 'cracker', x: 212, y: 50, power: 60 }] },
  },

  last: {
    'the long way round': { strokes: [{ marble: 1, pts: [[70, 346], [44, 336], [30, 312], [28, 290], [28, 100], [34, 66], [56, 42], [92, 34]] }] },
    'through the middle of town, and a firecracker': { strokes: [{ grow: false, marble: 1, pts: [[176, 346], [154, 334], [150, 312], [150, 172], [145, 155], [134, 146], [118, 143], [46, 143], [28, 128], [27, 90], [36, 60], [60, 40], [78, 34]] }, { grow: false, pts: [[180, 346], [120, 346], [60, 344], [40, 334]] }],
      gadgets: () => [{ k: 'cracker', x: 84, y: 34, power: 40 }] },
  },

};
module.exports = { SOLUTIONS, play, build, E };
if (require.main === module) {
  const only = process.argv[2]; let bad = 0;
  for (const id in SOLUTIONS) {
    if (only && only !== id) continue;
    const L = E.LEVELS.find(l => l.id === id), ways = new Set(); let bonus = false, chain = 0;
    for (const name in SOLUTIONS[id]) {
      const { W, doms, sim, gadgets } = play(id, SOLUTIONS[id][name]), fits = doms.length <= L.budget; let ok = sim.hits.length === W.targets.length && !sim.oops && fits;
      const counts = {}; for (const g of gadgets) if (!g.lock) counts[g.k] = (counts[g.k] || 0) + 1; for (const g in counts) if (counts[g] > (L.toolbox[g] || 0)) { ok = false; console.log('  too many', g); }
      if (ok) { ways.add(name); bonus = bonus || sim.trickSet.has(L.bonus); chain = Math.max(chain, sim.nFell); }
      console.log(`${ok ? 'WIN ' : 'fail'} ${id.padEnd(9)} ${name}: ${doms.length}/${L.budget} dominoes, ${sim.nFell} fell, ${sim.nGiant} giants, ${sim.down.size} flattened, biggest ${E.fmtSize(Math.max(...doms.map(E.hOf)) * W.unit)}, ${(sim.t / W.pace).toFixed(1)} s, $${Math.round(sim.damage).toLocaleString('en')} | ${[...sim.trickSet].join(' ')}`);
      if (!ok) { const d = E.diagnose(sim); console.log(`       ${sim.hits.length} of ${W.targets.length}. at ${d.x.toFixed(0)}, ${d.y.toFixed(0)}: ${d.text}`); }
    }
    const fine = ways.size >= 2 && bonus && chain >= L.chain; if (!fine) bad++;
    console.log(`${fine ? 'ok  ' : 'NOT YET'} ${id}: ${ways.size} ways, bonus (${L.bonus}) ${bonus ? 'possible' : 'not shown'}, longest run ${chain} of the ${L.chain} asked for\n`);
  }
  process.exitCode = bad ? 1 : 0;
}
