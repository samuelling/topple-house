// Today's topple: every board with every twist it can come with has to be winnable, or there's a day nobody can finish.
// Also proves the FEW table in src/engine.js (the fewest dominoes a known solution needs).
// node tools/day.js          check everything
// node tools/day.js lab      just that board
const B = require('./solve.js'), N = require('./nextdoor.js'), G = require('./bigger.js'), E = B.E, real = E.buildWorld;
const log = console.log, hush = f => { console.log = () => {}; try { return f(); } finally { console.log = log; } };
const plansFor = L => L.wide ? Object.values(G.SOLUTIONS[L.id]) : [B.PLANS[L.id], B.EASY[L.id], B.CHAINS[L.id], ...Object.values(N.SOLUTIONS[L.id] || {})].filter(Boolean);
const play = (L, p) => (L.wide ? G.play : B.play)(L.id, p);
function wins(L, r) {
  if (r.sim.hits.length !== r.W.targets.length || r.sim.oops || r.doms.length > L.budget) return false;
  if (L.ordered) { const at = t => r.sim.hits.find(h => h.id === t.id).t; for (const a of r.W.targets) for (const b of r.W.targets) if (a.order < b.order && at(a) >= at(b)) return false; }
  const n = {}; for (const g of r.gadgets) if (!g.lock) n[g.k] = (n[g.k] || 0) + 1; return Object.keys(n).every(k => n[k] <= (L.toolbox[k] || 0));
}
// what openRoom does for each twist (src/ui.js)
const TWIST = {
  moon: W => { W.pace *= 1.5; }, night: () => {}, grow: W => { W.grow = { f: 1.05, max: 2.4, on: true }; }, few: () => {},
};
function fewest(L) {
  let best = 1e9;
  for (const p of plansFor(L)) {
    let cur = p, r = play(L, cur); if (!wins(L, r)) continue; let n = r.doms.length;
    for (let again = true; again;) { again = false; for (let i = 0; i < cur.strokes.length; i++) { const q = { ...cur, strokes: cur.strokes.filter((_, k) => k !== i) }; if (!q.strokes.length) continue; let s; try { s = play(L, q); } catch (e) { continue; } if (wins(L, s) && s.doms.length < n) { cur = q; n = s.doms.length; again = true; break; } } } // drop any stroke the job doesn't need
    best = Math.min(best, n);
  }
  return best;
}
let bad = 0; const only = process.argv[2];
for (const L of E.LEVELS) {
  if (only && L.id !== only) continue;
  const out = [];
  for (const rule of E.twistsFor(L)) {
    if (rule === 'few') { const n = hush(() => fewest(L)), ok = n <= E.FEW[L.id]; if (!ok) bad++; out.push(`few ${ok ? 'ok' : 'BAD'} (${n} needed, table says ${E.FEW[L.id]}, you get ${E.fewFor(L.id)})`); continue; }
    E.setGravity(rule === 'moon' ? .3 : 1); E.buildWorld = (...a) => { const W = real(...a); TWIST[rule](W); return W; };
    const all = plansFor(L), n = hush(() => all.filter(p => { try { return wins(L, play(L, p)); } catch (e) { return false; } }).length); E.buildWorld = real; E.setGravity(1);
    if (!n) bad++; out.push(`${rule} ${n ? 'ok' : 'BAD'} (${n} of ${all.length} known ways still work)`);
  }
  log(L.id.padEnd(11), out.join('  |  '));
}
process.exitCode = bad ? 1 : 0; log(bad ? `${bad} NOT WINNABLE` : 'ok   every board can be finished with every twist it comes with');
