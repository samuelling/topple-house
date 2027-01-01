// Plays a scripted solution through every room: the job, everything falling, and the bonus trick.
// Coordinates are in the same "real" centimetres the rooms are drawn up in, then shrunk by ROOM_SCALE.
const E = require('../src/engine.js');
const S = E.ROOM_SCALE;
function build(W, strokes, gadgets) {
  const doms = [];
  for (const s of strokes) {
    const L = s.L || 'g', pts = s.pts.map(p => p.map(v => v * S));
    const st = E.makeStroke(W, doms, 5.6, true, null, L, gadgets);
    const m = s.marble && W.props.find(p => p.start);
    if (m) st.startAt(m.x + Math.cos(m.a) * 8, m.y + Math.sin(m.a) * 8, m.a); else st.start(...pts[0]);
    for (let k = m ? 0 : 1; k < pts.length; k++) {
      const [x0, y0] = k ? pts[k - 1] : st.last, [x1, y1] = pts[k], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 1.5);
      for (let i = 1; i <= n; i++) st.move(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n);
    }
    st.finish();
  }
  return doms;
}
const target = (W, id) => { const t = W.targets.find(t => t.id === id); return E.snapAim(W, t.x, t.y, t.mounted ? t.z0 : t.base).aim; };
const LIVING = [{ marble: 1, pts: [[150, 340], [120, 320], [95, 290], [92, 140], [80, 80], [67, 52]] }, { pts: [[150, 345], [175, 330], [205, 322], [226, 318]] }];
const DROP = { marble: 1, L: 'counter', pts: [[112, 48], [96, 52], [90, 60], [90, 64]] };
const KITCHEN = [DROP, { pts: [[88, 82], [88, 150], [78, 200], [62, 222]] }, { pts: [[88, 120], [104, 150], [100, 190], [96, 250], [100, 300], [122, 320]] }];
const BEDROOM = [{ marble: 1, pts: [[70, 346], [84, 320], [80, 200], [80, 120], [74, 92], [70, 80]] }];
const BATHROOM = [{ marble: 1, pts: [[90, 210], [135, 205], [150, 190], [150, 178]] }, { pts: [[116, 207], [136, 213], [152, 213]] }];
const HALLWAY = [{ marble: 1, pts: [[70, 72], [96, 100], [100, 130], [100, 300], [100, 340]] }];
const PLANS = {
  playroom: { strokes: [{ marble: 1, pts: [[90, 180], [180, 172], [215, 110], [232, 70], [270, 62]] }, { pts: [[62, 176], [80, 150], [84, 120], [100, 90], [130, 60], [210, 56]] }] },
  bedroom: { strokes: BEDROOM, bolt: () => [[112 * S, 190 * S, 8]], gadgets: () => [{ k: 'trampoline', x: 112, y: 190, a: Math.atan2(121 - 190, 125 - 112), L: 'g', power: 300 }] },
  living: { strokes: [...LIVING, { L: 'table', pts: [[125, 250], [124, 190], [140, 175], [158, 182], [164, 194]] }], gadgets: () => [{ k: 'catapult', x: 232, y: 300, L: 'g', aim: [125 * S, 250 * S, 42 * S + 4] }] },
  kitchen: { strokes: [...KITCHEN, { pts: [[100, 270], [120, 285], [160, 290], [200, 285]] }], gadgets: W => [{ k: 'trebuchet', x: 42, y: 250, L: 'g', aim: target(W, 'cereal') }, { k: 'catapult', x: 225, y: 285, L: 'g', aim: [280 * S, 320 * S, 0] }] },
  bathroom: { strokes: [{ marble: 1, pts: [[60, 222], [100, 214], [152, 212]] }, { pts: [[74, 219], [88, 204], [98, 196]] }], gadgets: W => [{ k: 'catapult', x: 116, y: 184, L: 'g', aim: target(W, 'duck') }] },
  hallway: { strokes: [...HALLWAY, { pts: [[100, 300], [84, 312], [70, 322], [66, 334]] }, { L: 'bench', pts: [[38, 350], [30, 342], [28, 330]] }, { pts: [[28, 316], [36, 310], [52, 306]] }], gadgets: () => [{ k: 'lift', x: 66, y: 351, a: Math.PI, L: 'g', power: 44 }] },
  study: { strokes: [{ pts: [[52, 292], [46, 272], [56, 248], [90, 228], [106, 200], [106, 152]] }], gadgets: () => [{ k: 'lift', x: 104, y: 130, a: Math.PI, L: 'g', power: 74 }, { k: 'ramp', x: 87.8, y: 290, a: Math.PI, L: 'g', power: 54 }] },
};
// simpler ways to do each job, without the bonus
const EASY = {
  bedroom: { strokes: BEDROOM },
  living: { strokes: LIVING, gadgets: W => [{ k: 'catapult', x: 232, y: 300, L: 'g', aim: target(W, 'remote') }] },
  bathroom: { strokes: BATHROOM },
  hallway: { strokes: HALLWAY },
  study: { strokes: [{ pts: [[78, 292], [62, 285], [62, 262], [80, 242], [104, 215], [106, 180], [106, 152]] }], gadgets: () => [{ k: 'lift', x: 104, y: 130, a: Math.PI, L: 'g', power: 74 }] },
};
// enough of them in one run for the second domino
const CHAINS = {
  bathroom: { strokes: [...BATHROOM, { pts: [[66, 215], [80, 196], [80, 168], [72, 148], [64, 120], [44, 96], [34, 60], [44, 30]] }] },
  hallway: { strokes: [...HALLWAY, { pts: [[70, 74], [130, 78], [146, 110], [146, 300], [134, 318], [132, 350]] }] },
  study: { strokes: [...EASY.study.strokes, { pts: [[104, 212], [130, 200], [168, 186], [178, 140], [178, 90], [142, 66], [104, 44]] }], gadgets: EASY.study.gadgets },
};
function play(id, plan) {
  const W = E.buildWorld([id], false), bolts = E.boltedGadgets(W), gadgets = plan.gadgets ? plan.gadgets(W).map(g => ({ L: "g", power: 0, ...g, x: g.x * S, y: g.y * S, a: g.aim ? Math.atan2(g.aim[1] - g.y * S, g.aim[0] - g.x * S) : g.a })) : [];
  if (plan.bolt) bolts.forEach((g, i) => { g.aim = plan.bolt(W)[i]; g.a = Math.atan2(g.aim[1] - g.y, g.aim[0] - g.x); }); // where the bolted ones are aimed
  gadgets.unshift(...bolts); for (const g of gadgets) { const p = E.placeGadgetProblem(W, [], g, gadgets, g); if (p) console.log('  gadget problem', g.k, p); }
  const doms = build(W, plan.strokes, gadgets), sim = E.dryRun(W, doms, null, gadgets);
  return { W, doms, sim, gadgets };
}
function check(id, plan, label) {
  const { doms, sim } = play(id, plan), L = E.LEVELS.find(l => l.id === id);
  let ok = sim.hits.length === L.targets.length && doms.length <= L.budget;
  if (ok && L.ordered) { const t = L.targets.slice().sort((a, b) => a.order - b.order).map(t => sim.hits.find(h => h.id === t.id).t); for (let i = 1; i < t.length; i++) if (t[i] < t[i - 1]) ok = false; }
  const loose = doms.length - sim.nFell, bonus = sim.trickSet.has(L.bonus), many = sim.nFell >= L.chain;
  console.log(`${ok ? 'WIN ' : 'fail'} ${loose ? loose + ' loose' : 'all fell'} ${many ? 'MANY' : '    '} ${bonus ? 'BONUS' : '     '} | ${(label || id).padEnd(10)} ${doms.length}/${L.budget} dominoes, ${sim.nFell} of the ${L.chain} asked for, ${sim.t.toFixed(1)} s, ${sim.nBroke} broken, hits ${sim.hits.map(h => h.id + '@' + h.t.toFixed(1)).join(' ') || '-'} tricks ${[...sim.trickSet].join(',')}${ok ? '' : ' | ' + E.diagnose(sim).text}`);
  return { ok, many: ok && many, bonus: ok && bonus };
}
module.exports = { build, play, check, target, PLANS, EASY, CHAINS, E, S };
if (require.main === module) {
  let bad = 0; // every room: the job, enough in one run, and the bonus trick
  for (const id in PLANS) { const r = [PLANS, EASY, CHAINS].filter(P => P[id]).map(P => check(id, P[id])), all = ['ok', 'many', 'bonus'].filter(k => !r.some(q => q[k])); if (all.length || r.some(q => !q.ok)) { bad++; console.log('NOT YET ' + id + ': ' + all.join(', ')); } }
  process.exitCode = bad ? 1 : 0; if (!bad) console.log('ok   all seven rooms: the job, the count and the bonus can all be done');
}
