// The six rooms next door. Every one has to be beatable in at least two really different ways,
// so each solution here uses a different mix of gadgets.
const { E, S, target, play } = require('./solve.js');
const up = -Math.PI / 2, down = Math.PI / 2, right = 0, left = Math.PI;
const SOLUTIONS = {
  garage: {
    'truck to the cans, catapult to the button': { strokes: [
      { marble: 1, pts: [[120, 366], [180, 352], [214, 326], [222, 306]] }, { pts: [[150, 359], [162, 330], [166, 300]] }],
      gadgets: W => [{ k: 'truck', x: 226, y: 290, a: Math.atan2(62 - 290, 256 - 226), power: 240 }, { k: 'catapult', x: 168, y: 276, aim: target(W, 'button') }] },
    'catapult to the cans, stunt jump to the button': { strokes: [
      { marble: 1, pts: [[120, 366], [180, 350], [203, 326], [206, 308]] }, { pts: [[150, 362], [160, 330], [160, 300]] }],
      gadgets: W => [{ k: 'truck', x: 206, y: 292, a: up, power: 300 }, { k: 'ramp', x: 206, y: 84, a: down, power: 46 }, { k: 'catapult', x: 160, y: 274, aim: target(W, 'cans') }] },
    'the long way round the van, catapult to the button': { strokes: [
      { marble: 1, pts: [[120, 366], [166, 340], [160, 312], [120, 300], [60, 302], [32, 280], [26, 240], [26, 130], [30, 104], [44, 84], [70, 74], [120, 76], [170, 94], [216, 94], [248, 76]] }, { pts: [[162, 345], [176, 330], [184, 310]] }],
      gadgets: W => [{ k: 'catapult', x: 188, y: 288, aim: target(W, 'button') }] },
  },
  garden: {
    'catapult, truck and firecracker': { strokes: [
      { marble: 1, pts: [[110, 366], [150, 340], [154, 318]] }, { pts: [[120, 360], [170, 368], [200, 350], [206, 320]] }, { pts: [[90, 366], [70, 340], [60, 300], [56, 260], [56, 152]] }, { L: 'picnic', pts: [[34, 96], [128, 96]] }],
      gadgets: W => [{ k: 'truck', x: 155, y: 304, a: up, power: 120 }, { k: 'catapult', x: 206, y: 296, aim: target(W, 'climber') }, { k: 'cracker', x: 56, y: 138, a: 0, power: 60 }] },
    'lift, catapult and truck': { strokes: [
      { marble: 1, pts: [[110, 366], [150, 340], [154, 318]] }, { pts: [[120, 360], [170, 368], [205, 350], [218, 300], [226, 240], [240, 190], [240, 134]] }, { pts: [[90, 366], [70, 340], [64, 300]] }],
      gadgets: W => [{ k: 'truck', x: 155, y: 304, a: up, power: 120 }, { k: 'lift', x: 240, y: 117, a: up, power: 94 }, { k: 'catapult', x: 62, y: 280, aim: target(W, 'snacker') }] },
    'lift, catapult and firecracker': { strokes: [
      { marble: 1, pts: [[110, 366], [140, 340], [146, 318]] }, { pts: [[120, 360], [170, 368], [205, 350], [218, 300], [226, 240], [240, 190], [240, 134]] }, { pts: [[90, 366], [70, 340], [60, 300], [56, 260], [56, 152]] }],
      gadgets: W => [{ k: 'catapult', x: 148, y: 298, aim: target(W, 'digger') }, { k: 'lift', x: 240, y: 117, a: up, power: 94 }, { k: 'cracker', x: 56, y: 138, a: 0, power: 60 }] },
  },
  attic: {
    'firecracker chain up the piano, lift to the cymbal': { strokes: [
      { marble: 1, pts: [[150, 352], [110, 330], [70, 296], [62, 280]] }, { pts: [[150, 350], [130, 320], [118, 280], [110, 220], [80, 170], [66, 152]] }, { pts: [[172, 352], [200, 330], [222, 290], [226, 240], [220, 180], [230, 134]] }],
      gadgets: W => [{ k: 'lift', x: 62, y: 139, a: up, power: 52 }, { k: 'cracker', x: 230, y: 124, a: 0, power: 60 }, { k: 'cracker', x: 240, y: 72, a: 0, L: 'trunk', power: 60 }] },
    'firecracker to the cymbal, catapult to the gong': { strokes: [
      { marble: 1, pts: [[150, 352], [110, 330], [70, 296], [62, 280]] }, { pts: [[150, 350], [130, 320], [118, 280], [110, 220], [80, 170], [62, 152]] }, { pts: [[172, 352], [200, 330], [250, 320], [272, 290], [250, 256], [150, 250], [140, 190], [180, 160], [206, 160]] }],
      gadgets: W => [{ k: 'cracker', x: 62, y: 134, a: 0, power: 60 }, { k: 'catapult', x: 220, y: 160, aim: target(W, 'gong') }] },
    'catapult to the cymbal, firecracker chain up the piano': { strokes: [
      { marble: 1, pts: [[150, 352], [110, 330], [70, 296], [62, 280]] }, { pts: [[150, 350], [130, 320], [124, 280], [122, 250]] }, { pts: [[172, 352], [200, 330], [222, 290], [226, 240], [220, 180], [230, 134]] }],
      gadgets: W => [{ k: 'catapult', x: 120, y: 230, aim: target(W, 'cymbal') }, { k: 'cracker', x: 230, y: 124, a: 0, power: 60 }, { k: 'cracker', x: 240, y: 72, a: 0, L: 'trunk', power: 60 }] },
  },
  party: {
    'double bounce to the piñata, lift to the record, stunt jump to the cake': { strokes: [
      { marble: 1, pts: [[110, 366], [200, 360], [246, 330], [256, 300]] }, { pts: [[172, 361], [186, 348], [190, 338]] }, { pts: [[223, 345], [222, 320], [214, 290], [213, 200], [213, 130], [200, 108], [176, 100], [168, 88]] }],
      gadgets: W => [{ k: 'truck', x: 256, y: 284, a: up, power: 300 }, { k: 'ramp', x: 256, y: 222, a: down, power: 36 }, { k: 'lift', x: 168, y: 71, a: up, power: 46 },
        { k: 'catapult', x: 192, y: 322, aim: [46 * S, 300 * S, 8] }, { k: 'trampoline', x: 46, y: 300, a: right, power: 300 }, { k: 'trampoline', x: 136, y: 300, a: up, power: 360 }] },
    'catapult to the piñata, lift to the record, stunt jump to the cake': { strokes: [
      { marble: 1, pts: [[110, 366], [200, 360], [246, 330], [256, 300]] }, { pts: [[110, 366], [126, 340], [136, 318]] }, { pts: [[223, 345], [222, 320], [214, 290], [213, 200], [213, 130], [200, 108], [176, 100], [168, 88]] }],
      gadgets: W => [{ k: 'truck', x: 256, y: 284, a: up, power: 300 }, { k: 'ramp', x: 256, y: 222, a: down, power: 36 }, { k: 'lift', x: 168, y: 71, a: up, power: 46 }, { k: 'catapult', x: 138, y: 296, aim: target(W, 'pinata') }] },
    'stunt jump through the piñata, catapult to the record, lift to the cake': { strokes: [
      { marble: 1, pts: [[90, 368], [126, 370]] }, { pts: [[83, 368], [96, 340], [104, 306], [118, 284], [160, 283], [200, 284], [216, 300], [222, 316]] }, { pts: [[196, 283], [216, 270], [240, 262], [254, 240], [256, 224]] }],
      gadgets: W => [{ k: 'truck', x: 136, y: 372, a: up, power: 300 }, { k: 'ramp', x: 136, y: 326, a: down, power: 72 }, { k: 'catapult', x: 226, y: 334, aim: target(W, 'record') }, { k: 'lift', x: 256, y: 206, a: up, power: 40 }] },
  },
  lab: {
    'line to the red, catapult to the yellow, lift to the blue': { strokes: [
      { marble: 1, pts: [[200, 352], [230, 330], [236, 290], [238, 240], [254, 214]] }, { pts: [[110, 352], [100, 334], [84, 326], [40, 326], [26, 306], [40, 286], [60, 276]] }, { pts: [[237, 260], [252, 250], [280, 230], [284, 180], [262, 140], [244, 116]] }],
      gadgets: W => [{ k: 'catapult', x: 84, y: 264, aim: target(W, 'yellow') }, { k: 'lift', x: 244, y: 100, a: up, power: 92 }] },
    'line to the red, firecracker to the yellow, and its blast sets off the trebuchet line': { strokes: [
      { marble: 1, pts: [[200, 352], [230, 330], [236, 290], [238, 240], [254, 214]] }, { pts: [[110, 352], [100, 334], [92, 300], [84, 240], [80, 150], [77, 138]] }, { pts: [[92, 138], [98, 160], [98, 240], [110, 256], [150, 258], [168, 264]] }],
      gadgets: W => [{ k: 'cracker', x: 77, y: 126, a: 0, power: 60 }, { k: 'trebuchet', x: 180, y: 296, aim: target(W, 'blue') }] },
    'truck through the acid, lift to the yellow, firecracker sets off the trebuchet': { strokes: [
      { marble: 1, pts: [[120, 350], [122, 326], [100, 300], [88, 270], [84, 240], [84, 218]] }, { pts: [[230, 206], [238, 200], [240, 180], [230, 150], [200, 138], [112, 136], [100, 130]] }, { pts: [[240, 180], [254, 166], [276, 160], [284, 190], [284, 236], [270, 256], [246, 262]] }],
      gadgets: W => [{ k: 'cracker', x: 234, y: 264, a: 0, power: 60 }, { k: 'trebuchet', x: 190, y: 290, aim: target(W, 'blue') }, { k: 'truck', x: 84, y: 206, a: right, power: 300 }, { k: 'lift', x: 82, y: 124, a: left, power: 56 }] },
  },
  roof: {
    'lift to the valve, catapult to the clamp, truck across the gap': { strokes: [
      { marble: 1, pts: [[120, 351], [246, 351], [270, 336], [268, 312], [246, 300], [214, 306], [192, 312]] }, { pts: [[82, 350], [90, 326], [94, 300], [95, 274]] }, { pts: [[127, 350], [138, 336], [140, 324]] }],
      gadgets: W => [{ k: 'lift', x: 95, y: 258, a: left, power: 90 }, { k: 'catapult', x: 140, y: 300, aim: target(W, 'clamp') }, { k: 'truck', x: 178, y: 310, a: up, power: 400 }, { k: 'ramp', x: 178, y: 243, a: down, power: 40 }] },
    'lift to the valve, catapult to the clamp, trebuchet to the rocket': { strokes: [
      { marble: 1, pts: [[120, 351], [250, 351], [276, 338], [282, 316], [272, 302], [262, 300]] }, { pts: [[82, 350], [90, 326], [94, 300], [95, 274]] }, { pts: [[127, 350], [138, 336], [140, 324]] }],
      gadgets: W => [{ k: 'lift', x: 95, y: 258, a: left, power: 90 }, { k: 'catapult', x: 140, y: 300, aim: target(W, 'clamp') }, { k: 'cracker', x: 250, y: 300, a: 0, power: 60 }, { k: 'trebuchet', x: 214, y: 300, aim: target(W, 'rocket') }] },
    'the grand tour: a second line on the far roof': { strokes: [
      { marble: 1, pts: [[120, 351], [256, 351], [276, 338], [280, 300], [276, 288], [240, 286], [226, 298], [170, 304], [156, 288], [160, 268], [186, 260]] }, { pts: [[82, 350], [90, 326], [94, 300], [95, 274]] }, { pts: [[116, 351], [126, 330], [128, 316]] },
      { pts: [[166, 140], [128, 122], [112, 90], [112, 40], [130, 20], [220, 18], [244, 34], [240, 58], [196, 66]] }],
      gadgets: W => [{ k: 'lift', x: 95, y: 258, a: left, power: 90 }, { k: 'catapult', x: 126, y: 292, aim: target(W, 'clamp') }, { k: 'trebuchet', x: 208, y: 244, aim: [168 * S, 142 * S, 4] }] },
  },
};
// enough of them in one run for the second domino: a solution from above, with a detour on the end
const more = (id, n, name, ...strokes) => { const k = Object.keys(SOLUTIONS[id])[n], p = SOLUTIONS[id][k]; SOLUTIONS[id][name] = { ...p, strokes: [...p.strokes, ...strokes.map(pts => ({ pts }))] }; };
more('party', 1, 'the same, and once round the dance floor', [[86, 367], [84, 340], [70, 312], [60, 290], [60, 200], [60, 130], [60, 84], [100, 76], [140, 80]]);
more('lab', 1, 'the same, and up past the machine', [[243, 245], [262, 238], [284, 214], [286, 160], [262, 130], [230, 108], [196, 104], [190, 60], [188, 26]]);
more('roof', 2, 'the grand tour, with two spare lines', [[150, 351], [164, 336], [180, 326], [250, 324], [262, 336]], [[150, 134], [120, 146], [30, 148]]);
module.exports = { SOLUTIONS };
if (require.main === module) {
const only = process.argv[2];
let bad = 0;
for (const id in SOLUTIONS) {
  if (only && only !== id && only[0] !== '-') continue;
  const L = E.LEVELS.find(l => l.id === id), wins = new Set(); let bonus = false, most = 0;
  for (const name in SOLUTIONS[id]) {
    const { W, doms, sim, gadgets } = play(id, SOLUTIONS[id][name]), at = t => (sim.hits.find(h => h.id === t.id) || {}).t;
    let ok = sim.hits.length === L.targets.length && doms.length <= L.budget;
    if (ok && L.ordered) for (const a of L.targets) for (const b of L.targets) if (a.order < b.order && at(a) >= at(b)) ok = false;
    const counts = {}; for (const g of gadgets) counts[g.k] = (counts[g.k] || 0) + 1; for (const g in counts) if (counts[g] > (L.toolbox[g] || 0)) { ok = false; console.log('  too many', g); }
    if (ok) { wins.add(sim.hits.map(h => h.id + ' by ' + h.by).sort().join(', ')); bonus = bonus || sim.trickSet.has(L.bonus); most = Math.max(most, sim.nFell); }
    console.log(`${ok ? 'WIN ' : 'fail'} ${id.padEnd(7)} ${name}\n       ${doms.length}/${L.budget} dominoes, ${doms.length - sim.nFell} standing, ${sim.t.toFixed(1)} s, ${L.targets.map(t => t.id + '@' + (at(t) == null ? '–' : at(t).toFixed(1))).join(' ')} | ${[...sim.trickSet].join(' ')}\n       ${sim.hits.map(h => h.id + ' by ' + h.by).sort().join(', ')}`);
    for (const g of gadgets) if (g.aim && sim.gad[gadgets.indexOf(g)].plan && (sim.gad[gadgets.indexOf(g)].plan.blocked || sim.gad[gadgets.indexOf(g)].plan.clamped)) console.log('        blocked throw:', g.k);
    if (!ok) { const d = E.diagnose(sim); console.log('       ', (d.x / S).toFixed(0), (d.y / S).toFixed(0), d.text); }
  }
  const fine = wins.size >= 2 && bonus && most >= L.chain; if (!fine) bad++;
  console.log(`${fine ? 'ok  ' : 'NOT YET'} ${id}: ${wins.size} different ways, bonus ${bonus ? 'possible' : 'not shown'}, longest run ${most} of the ${L.chain} asked for\n`);
}
process.exitCode = bad ? 1 : 0;
}
