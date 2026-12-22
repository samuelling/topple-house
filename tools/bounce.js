// Trampolines must always let go of the marble: drop one on in the awkward spots (facing a wall, facing each other,
// boxed in a corner) at every spring setting and check that the run ends on its own.
const E = require('../src/engine.js');
let worst = 0, stuck = 0, n = 0;
const go = (W, gads, label) => {
  const sim = E.makeSim(W, [], [], gads), g = sim.gad[0];
  sim.rollers.push({ k: 'marble', x: g.x, y: g.y, z: g.z + 40, r: 2.2, vx: 0, vy: 0, vz: 0, moving: true, born: 0, src: null });
  while (!E.simDone(sim)) E.stepSim(sim, 1 / 480);
  const b = sim.events.filter(e => e.type === 'bounce').length; n++; worst = Math.max(worst, sim.t);
  if (sim.t > 15) { stuck++; if (stuck < 6) console.log('  stuck:', label, sim.t.toFixed(0) + ' s', b, 'bounces'); }
};
for (const id of E.LEVELS.map(l => l.id)) {
  const W = E.buildWorld([id], false), [x0, y0, x1, y1] = W.bounds;
  for (let x = x0 + 24; x < x1 - 22; x += 21) for (let y = y0 + 24; y < y1 - 22; y += 21) for (let a = 0; a < 8; a++) for (const power of [150, 300, 480]) {
    const g = { k: 'trampoline', x, y, a: a * Math.PI / 4, L: 'g', power };
    if (E.placeGadgetProblem(W, [], g, [g], g, [])) continue;
    go(W, [g], `${id} ${x.toFixed(0)},${y.toFixed(0)} facing ${a * 45} at ${power}`);
  }
}
{ const W = E.buildWorld(['playroom'], false); for (const d of [40, 60, 68, 80, 110]) for (const p of [240, 300, 360, 480]) go(W, [{ k: 'trampoline', x: 60, y: 125, a: 0, L: 'g', power: p }, { k: 'trampoline', x: 60 + d, y: 125, a: Math.PI, L: 'g', power: p }], `pair ${d} apart at ${p}`); }
console.log(`${n} trampoline spots, ${stuck} stuck, longest run ${worst.toFixed(1)} s`);
process.exitCode = stuck ? 1 : 0;
