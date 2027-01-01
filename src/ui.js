(() => {
'use strict';
const PAL = ['#ee4b35', '#ff9a2e', '#ffd02e', '#2fb36d', '#2f86e0', '#8d55d6'];
const NAMES = ['Red', 'Orange', 'Yellow', 'Green', 'Blue', 'Violet'];
const SUCCESS = { playroom: 'Timber!', bedroom: 'Good morning!', living: 'Lights out.', kitchen: 'Breakfast is served.', bathroom: 'Splashdown!', hallway: 'Ding-dong!', study: 'Trophy toppled!',
  garage: 'Open sesame!', garden: 'Gnome, sweet gnome.', attic: 'What a racket!', party: 'Surprise!', lab: 'It\'s alive!', roof: 'We have liftoff!',
  breakout: 'We\'re out!', frontyard: 'Freshly squeezed.', backyard: 'Shed happens.', parking: 'Validated.', stones: 'Rocked.', roadside: 'Checked out.', home: 'It was a nice house.',
  funfair: 'There it goes!', terrace: 'Ten down.', highstreet: 'The bakery lives!', chimneys: 'Smoke break over.', windfarm: 'Blown away.', harbor: 'Bon voyage.', skyline: 'Going down.', last: 'Nothing left to knock over.' };
// Four worlds, each one further from the domino box than the last.
const WORLDS = {
  house: { name: 'First house', go: 'Back home', txt: 'Line up dominoes through every room, then knock it all down. Finished rooms light up.' },
  nextdoor: { name: 'Next door', go: 'Go next door', txt: 'Next door has louder toys: trucks, firecrackers, and a rocket on the roof.' },
  street: { name: 'Outside', go: 'Out through the wall', txt: 'The lab leaked into the domino box. Now every domino you lay is bigger than the last.' },
  city: { name: 'Far out', go: 'Out into the world', txt: 'Concrete, then marble. The slabs are as tall as the buildings now, and everyone is running.' },
};
// Two houses. Each has a sandbox of its own ('house', 'nextdoor') with every inside door open.
const isHouse = id => id === 'house' || id === 'nextdoor', houseOf = id => isHouse(id) ? id : Object.keys(HOUSES).find(h => HOUSES[h].includes(roomOf(id))) || 'house';
// Every room can also be opened in freestyle ('free:bedroom'): the same room with no goal, its own saved build, and as many parts as you like.
const FREE = 'free:', roomOf = id => id === 'day' ? today().room : id.startsWith(FREE) ? id.slice(FREE.length) : id, knownRoom = id => isHouse(id) || !!levelDef(roomOf(id));
const HINTS = {
  playroom: ['Start your line right in front of the marble. The first domino squares itself up.', 'Lines bend, so go round the beanbag. Let go just short of the tower and the line finishes itself.', 'For the third domino, start a second line on top of an existing domino, and run it somewhere far from the first.'],
  bedroom: ['The bell is up on the nightstand, so a line on the floor can\'t reach it. The catapult in the far corner can.', 'Run a line up between the dresser and the bed, round the nightstand and into the catapult. Any side of it works.', 'For the third domino, put the trampoline next to the nightstand, pointed at the bell, and drag the catapult\'s ring onto it.'],
  living: ['The lamp switch is on the floor behind the sofa: one long line reaches it.', 'Branch a second line off the first and run it into a catapult aimed at the remote.', 'For the third domino, stand eight or more dominoes on the coffee table leading to the remote, and throw the marble at the first one.'],
  kitchen: ['The marble starts on the worktop. Run the line to the edge and let go: a cross shows where the last domino will land.', 'Start a floor line just past that cross. Send it to the trebuchet, which can reach the island.', 'The cereal has to go before the spoon, so give the spoon the longer line.', 'For the third domino, set off a second gadget anywhere on the way.'],
  bathroom: ['Dominoes won\'t stand on the bath mat, but the toilet roll rolls. Knock it toward the tub.', 'The flush pedal is next to the toilet. One branch off your line will reach it.', 'For the third domino, leave the roll alone and lob a marble over the mat with the catapult.'],
  hallway: ['Lines run down the stairs by themselves: the spacing stretches for you.', 'The doorbell is too high for a line. Run yours into the catapult at the bottom.', 'For the third domino, send a marble up the lift onto the shoe bench, and have a line up there fall off the end onto another.'],
  study: ['The marble rolls off the desk and lands on the floor. Start a line where it lands.', 'Run the line into the pulley lift. Set the lift a little higher than the top shelf and point its arrow at the trophy.', 'For the third domino, catch the marble on the ramp first, with its high end against the desk.'],
  garage: ['Dominoes won\'t stand on the oil, but the toy truck drives straight through it. Put it at the end of a line, pointing at the paint cans.', 'There\'s more than one way to the cans: the truck over the oil, a throw across it, or a long line all the way round the van.', 'The door button is high on the wall. Throw a marble at it, or send the truck up the ramp and into it.', 'For the third domino, the truck has to leave the ground. Point it at the low end of the ramp.'],
  garden: ['Nothing stands in the sandpit. A truck, a throw or a firecracker close to the edge will all get the digging gnome.', 'The picnic table and the treehouse are both in reach of the catapult and the pulley lift, so choose who gets which.', 'For the third domino, stand ten or more dominoes close round the firecracker.'],
  attic: ['Drum, cymbal, gong. Whatever has to come later needs the longer line.', 'The cymbal can be reached by the catapult, by the lift, or by a firecracker beside the crate. So can the gong, with a bit more height.', 'For the third domino, stand one firecracker on the trunk inside the ring of another one on the floor. The first sets off the second.'],
  party: ['The piñata hangs over the dance floor. Throw a marble at it, bounce one off a trampoline, or jump the truck into it.', 'To jump the truck, put it in front of the ramp\'s low end and raise the ramp until it gets there.', 'The record and the cake are both up on tables: the lift, the catapult and a stunt jump can each take one.', 'For the third domino, one marble has to bounce on two trampolines. Aim the catapult at the first, and point the first at the second.'],
  lab: ['Red, then yellow, then blue. Give each one a longer line than the last.', 'The truck drives through the acid, which is a short cut to the red lever.', 'Yellow is up on the lab bench and blue is on top of the machine. The lift, the catapult, a firecracker and the trebuchet can each take one.', 'For the third domino, set off four different gadgets in one run.'],
  roof: ['Nothing stands in the gap. The trebuchet throws right over it, and the truck can jump it off a ramp.', 'The fuel valve and the clamp can go in either order, as long as both go before the rocket.', 'For the third domino you need a hundred and twenty in one run. Throw a marble across the gap and start a second line on the far roof.'],
  breakout: ['Start at the marble and drag. Each domino is a little bigger than the one before, so a longer line ends bigger.', 'The label on the wall says how tall a domino it takes. The tag on your line says how tall the newest one is.', 'For the third domino, one run needs dominoes five times the size of others in it. Take the long way round the room.'],
  frontyard: ['Give the line room to grow before it gets to the doghouse. The label says how tall a domino it takes.', 'Start a second line on top of an existing domino to reach the lemonade stand.', 'For the third domino, knock over six flamingos in one run. Draw right through them: they hop out from under each domino, into the way of the next.'],
  roadside: ['The motel is the nearest. The line has time to grow on the way up to the diner.', 'The billboard falls either way: onto the diner, or onto the gas station.', 'For the third domino, set the giant donut rolling. Hit it square from below and it goes all the way up to the pumps.'],
  windfarm: ['A turbine falls the way it faces and takes its neighbor. Get the first one going and the row follows.', 'The rows don\'t meet. Carry the fall round each corner with slabs of your own, or put a firecracker in the corner.', 'For the third domino, have two lines falling at the same time, well apart.'],
  harbor: ['Nothing stands on the water. A crane reaches most of the way across it, if you hit it from behind.', 'A full-grown slab off the end of the quay reaches the ship too.', 'For the third domino, drop something enormous in the harbor.'],
  backyard: ['Run the line down the garden first, so it has time to grow before it gets to the shed.', 'A firecracker is enough for the greenhouse. Put it close by and run a small line into it.', 'For the third domino, knock the old tree onto the shed. It falls whichever way it\'s hit.'],
  parking: ['Once the line is big enough for a car, press Growing. The rest of it stays that size.', 'The toy truck squashes cars too, and a firecracker will do the bus.', 'For the third domino, the truck has to leave the ground. Point it at the low end of the ramp.'],
  stones: ['The stones knock each other over round the ring. There\'s one gap for you to bridge.', 'The tall stone falls the way it\'s pushed. Coming round the ring from the far side, it lands on the gift shop.', 'For the third domino, send five sheep running. Some of them are standing where the stones fall.'],
  home: ['Take the long way to the front door, so the line has time to grow.', 'Big dominoes make wide turns. Leave yourself room before the last one.', 'For the third domino, one domino has to flatten the garage and the house together. Come up the drive.'],
  terrace: ['Draw straight through the houses. The slabs stand in the gaps between them.', 'Carry the line round the corner, or run a second one along the road and come back from the other end.', 'For the third domino, break five small things: trees, lamps, parked cars. They shuffle out from under a slab, and the next one lands on them.'],
  chimneys: ['Nothing in the box is tall enough for a cooling tower. The chimneys are.', 'A chimney falls the way it\'s hit, so come at it from the side away from its tower.', 'For the third domino, have two lines falling at the same time, well apart.'],
  highstreet: ['Two lines work well here, one up each side of the fountain.', 'A firecracker flattens a building, and one between two shops takes both. Keep it away from the bakery.', 'For the third domino, flatten eight buildings in one run. That\'s everything except the bakery.'],
  funfair: ['Almost anything flattens the tea cups. The giant slide needs something bigger.', 'Hit the Ferris wheel square from behind and it rolls straight through the haunted house.', 'A firecracker takes the haunted house too, but for the third domino the wheel has to roll.'],
  skyline: ['The towers on the left take each other. At the far corner, carry the fall round with slabs of your own.', 'A slab can tip something about twice its height, so the line has to be big before it gets to a tower.', 'For the third domino, bring a tower down on something else. The stadium is right there.'],
  last: ['Go all the way round the outside: along the front, up the left side, and into the first tall one at the back.', 'It takes a big slab to move the first tall one. A firecracker beside it works too.', 'For the third domino, have two lines falling at the same time, well apart.'],
};
const $ = id => document.getElementById(id);
const REDUCE = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- save ----------
const KEY = 'topple-house-v2', OLDKEY = 'topple-house-v1';
// Inside the iPhone app (ios/), the page can talk to the shell: haptics, and a second copy of the save in the app's own files.
const SHELL = (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.haptic && window.webkit.messageHandlers) || null;
function store() {
  const j = JSON.stringify(SAVE);
  try { localStorage.setItem(KEY, j); } catch (e) { /* storage unavailable */ }
  try { if (SHELL) SHELL.save.postMessage(j); } catch (e) { /* no shell */ }
}
function loadSave() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY) || window.__shellSave || 'null'); if (!s) s = fromV1(JSON.parse(localStorage.getItem(OLDKEY) || 'null')); } catch (e) { s = null; }
  s = s || {};
  s.marks = s.marks || {}; s.best = s.best || {}; s.layouts = s.layouts || {}; s.tricks = s.tricks || {}; s.chain = s.chain || {}; s.learned = s.learned || {}; s.days = s.days || { n: 0, run: 0, last: -99 };
  s.settings = Object.assign({ spacing: 5.6, smart: true, shaky: false, slow: false, music: true, haptics: true, free: false, musicVol: .5, sfxVol: .8, follow: true, loose: true, color: -1 }, s.settings || {});
  return s;
}
// layouts from before the rooms shrank around the dominoes: bring them in with the rooms
function fromV1(o) {
  if (!o) return null; const S = ROOM_SCALE, n = { marks: {}, best: {}, layouts: {}, settings: o.settings, tricks: {} };
  for (const id in o.stars || {}) if (o.stars[id]) n.marks[id] = { job: 1 };
  for (const k in o.layouts || {}) n.layouts[k] = /:gad$/.test(k) ? o.layouts[k].map(g => { const [kind, x, y, a, L, p, ax, ay, az] = g; return ax != null ? [kind, x * S, y * S, a, L, p, ax * S, ay * S, null] : [kind, x * S, y * S, a, L, kind === 'lift' || kind === 'ramp' ? Math.round(p * S / 2) * 2 : p]; }) : /:props$/.test(k) ? undefined : o.layouts[k].map(d => [d[0] * S, d[1] * S, ...d.slice(2)]);
  return n;
}
const SAVE = loadSave();
let saveTimer = 0;
function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(store, 300);
}
const packLayout = l => l.map(d => [Math.round(d.x * 10) / 10, Math.round(d.y * 10) / 10, Math.round(d.a * 1000) / 1000, d.c, d.g, d.L && d.L !== 'g' ? d.L : 0, ...(d.k && d.k !== 1 ? [d.k] : [])]);
const unpackLayout = a => (a || []).map(([x, y, ang, c, g, L, k]) => ({ x, y, a: ang, c: c || 0, g: g || 0, L: L || 'g', ...(k ? { k } : {}) }));
const heavy = (l, skin) => { if (skin) for (const d of l) d.m = MARBLE_THICK; return l; };
const r1 = v => Math.round(v * 10) / 10;
const packGad = l => l.filter(g => !g.lock).map(g => [g.k, r1(g.x), r1(g.y), Math.round(g.a * 1000) / 1000, g.L || 'g', g.power, ...(g.aim ? g.aim.map(r1) : [])]);
const unpackGad = a => (a || []).map(([k, x, y, ang, L, power, ax, ay, az]) => ({ k, x, y, a: ang, L: L || 'g', power: power || GADGETS[k].pdef, aim: ax != null ? [ax, ay, az] : null }));
const marksOf = id => SAVE.marks[id] || {};
const nMarks = id => { const m = marksOf(id); return (m.job ? 1 : 0) + (m.all ? 1 : 0) + (m.bonus ? 1 : 0); };

let G = null;
function levelDef(id) { return LEVELS.find(l => l.id === id); }
// ---------- today's topple: one board a day, the same for everyone, with a twist and a set of dominoes to play it in ----------
const DAY = { on: null, memo: null }, DAY1 = Date.UTC(2026, 11, 31) / 864e5;
const dayNo = () => { const d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5 - DAY1); };
function today() {
  const n = dayNo(), m = (a, b) => ((a % b) + b) % b; if (DAY.memo && DAY.memo.n === n) return DAY.memo;
  // dealt like cards, so every one comes round before any comes round twice: 28 boards, and the seven sets each week
  const deal = (list, salt) => { const a = list.slice(), r = seeded(m(Math.floor(n / a.length) * 7919 + salt, 99991) + 1); for (let k = 0; k < 5; k++) r(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a[m(n, a.length)]; };
  const L = deal(LEVELS, 411), rules = twistsFor(L); // and a board never has the same twist two times running
  return DAY.memo = { n, room: L.id, rule: rules[m(Math.floor(n / LEVELS.length) + LEVELS.indexOf(L), rules.length)], set: deal(SETS.LIST.slice(1), 83).id };
}
const dayHow = d => `${{ few: `with ${fewFor(d.room)} dominoes`, moon: 'on the moon', night: 'at night', grow: 'bigger every time' }[d.rule]}, ${SETS.of(d.set).in}`;
// three for every board, and one for every day you've finished the daily one
const earned = () => LEVELS.reduce((s, l) => s + nMarks(l.id), 0) + SAVE.days.n;

/*__ART__*/

function buildProps3D() {
  for (const a of R.arrows) R.group.remove(a.obj);
  R.arrows = [];
  G.props.forEach((p, i) => {
    if (!p.start) return;
    const arrow = new T3.Group(), m = new T3.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
    const shaft = new T3.Mesh(new T3.BoxGeometry(16, .6, 1.4), m); shaft.position.x = 12; arrow.add(shaft);
    const head = new T3.Mesh(new T3.ConeGeometry(2.6, 6, 14), m); head.rotation.z = -Math.PI / 2; head.position.x = 22; arrow.add(head);
    R.group.add(arrow); R.arrows.push({ obj: arrow, i });
  });
}
// cat's-eye marble: a swirl under clear glass
const MARBLE_MAT = () => { if (!MAT.marble) { const t = canvasTex('marble', 256, 128, (c, w, h) => { c.fillStyle = '#2f7fd6'; c.fillRect(0, 0, w, h); for (const [col, y, a] of [['#ffffff', .5, 20], ['#ffcf3f', .42, 12], ['#ff6a4d', .6, 12], ['#bfe6ff', .72, 9]]) { c.strokeStyle = col; c.lineWidth = a; c.beginPath(); for (let x = -10; x <= w + 10; x += 6) c.lineTo(x, h * y + Math.sin(x / w * Math.PI * 4 + y * 9) * 15); c.stroke(); } });
  MAT.marble = withEnv(new T3.MeshPhysicalMaterial({ map: t, roughness: .04, clearcoat: 1, clearcoatRoughness: .02 }), 2); } return MAT.marble; };
function makeBallMesh(k, r, look) {
  const o = { k, grp: new T3.Group(), spin: new T3.Group() };
  o.grp.add(o.spin); R.group.add(o.grp);
  if (k === 'wheel') (look === 'donut' ? donutModel : wheelModel)(o, r);
  else if (k === 'truck') { truckModel(o.spin, o); o.spin.position.y = -r; o.grp.traverse(n => { if (n.isMesh) n.castShadow = n.receiveShadow = true; }); }
  else if (k === 'roll') {
    const roll = new T3.Mesh(new T3.CylinderGeometry(r, r, 10, 28, 1, true), new T3.MeshStandardMaterial({ color: lin('#fbfaf6'), roughness: .95, side: T3.DoubleSide }));
    roll.rotation.x = Math.PI / 2; roll.castShadow = true; o.spin.add(roll);
    const core = new T3.Mesh(new T3.CylinderGeometry(r * .38, r * .38, 10.2, 18, 1, true), new T3.MeshStandardMaterial({ color: lin('#b9a98c'), side: T3.DoubleSide }));
    core.rotation.x = Math.PI / 2; o.spin.add(core);
    for (const zz of [-5, 5]) { const cap = new T3.Mesh(new T3.RingGeometry(r * .38, r, 28), mat('#f1eee6', { side: T3.DoubleSide })); cap.position.z = zz; o.spin.add(cap); }
  } else {
    const m = new T3.Mesh(new T3.SphereGeometry(r, 24, 16), MARBLE_MAT()); m.castShadow = true; o.spin.add(m);
  }
  return o;
}
// balls: in edit mode the room's props, while playing every ball in the simulation (thrown ones too)
function syncBalls(list, playing) {
  for (let i = 0; i < list.length; i++) if (!R.balls[i] || R.balls[i].k !== list[i].k) { if (R.balls[i]) R.group.remove(R.balls[i].grp); R.balls[i] = makeBallMesh(list[i].k, list[i].r, list[i].look); } // (what was a marble last time can be a truck now)
  R.balls.forEach((o, i) => {
    const b = list[i];
    o.grp.visible = !!b; if (!b) { o.last = null; return; }
    const z = playing && b.z != null ? b.z : layerZ(G.W, b.L || 'g', b.x, b.y) + b.r;
    const prev = o.last || [b.x, b.y];
    o.grp.position.set(b.x, z, b.y);
    if (b.k === 'wheel') { const on = playing && b.v > 0; if (!playing) o.turn = 0; else if (on) o.turn = (o.turn || 0) - Math.hypot(b.x - (o.last || [b.x])[0], b.y - (o.last || [0, b.y])[1]) / b.r * b.dir; o.grp.rotation.y = -b.a; o.spin.rotation.z = o.turn + (playing || b.look ? 0 : G.time * .1); for (const c of o.cabs) c.rotation.z = -o.spin.rotation.z; o.last = [b.x, b.y]; return; }
    const dx = b.x - prev[0], dy = b.y - prev[1], dist = Math.hypot(dx, dy);
    if (b.k === 'truck') { // nose follows the slope or the flight
      o.tilt = (o.tilt || 0) + ((b.pitch || 0) - (o.tilt || 0)) * .25; o.grp.rotation.set(0, -b.a, 0); o.spin.rotation.z = o.tilt; const on = b.drive > 0; for (const w of o.wheels) w.rotation.z -= on ? .5 : dist / 2.1; o.key.rotation.x += on ? .35 : 0; if (on && b.ground && Math.random() < .3) FX.smoke(b.x - Math.cos(b.a) * 9, z - b.r + 1, b.y - Math.sin(b.a) * 9, 1, 8, '#efe8e0', 1); o.last = [b.x, b.y]; return;
    }
    if (dist > 0.01) { o.grp.rotation.y = -Math.atan2(dy, dx); o.spin.rotation.z -= dist / b.r; }
    else if (!playing) { o.grp.rotation.y = -(b.a || 0); o.spin.rotation.z = 0; }
    o.last = [b.x, b.y];
  });
  for (const a of R.arrows) {
    const p = G.props[a.i]; a.obj.visible = !playing && !!p && !G.fly;
    if (p) { a.obj.position.set(p.x, layerZ(G.W, p.L || 'g', p.x, p.y) + .6, p.y); a.obj.rotation.y = -(p.a || 0); }
  }
}

// ---------- gadgets ----------
// ---------- the parts box ----------
// A cardboard box on the table in front of the room holds what you have left: dominoes standing in rows,
// and small models of the gadgets. Parts vanish from it as you use them; tap it to pick a part up.
const BOX = { w: 86, d: 52, h: 15, gadW: 30 };
// a room that's wider than it is deep turns side-on to fill a tall screen
const TURN = { key: '', az: 0 };
const homeAz = () => {
  const own = (THEME[G.room] || {}).az; if (own) return own; const [x0, y0, x1, y1] = G.W.bounds;
  if (G.house || CW > CH * .8 || x1 - x0 < (y1 - y0) * 1.25) return 0;
  const key = [G.id, CW, CH].join(); // whichever way round shows the room bigger
  if (TURN.key !== key && R && R.ready) { TURN.key = key; const d = [-Math.PI / 2, 0].map(a => { TURN.az = a; return fitPose(roomPoints(), a, CAMV[1].el, 10, clearArea()).dist; }); TURN.az = d[0] < d[1] ? -Math.PI / 2 : 0; }
  return TURN.az;
};
function boxSpot() { // screen-left of the room when there's width to spare, otherwise just in front of it
  const [x0, y0, x1, y1] = G.W.bounds, a = homeAz(), c = Math.cos(a), n = Math.sin(a), w = (x1 - x0) / 2, h = (y1 - y0) / 2;
  const hw = Math.abs(c) * w + Math.abs(n) * h, hf = Math.abs(n) * w + Math.abs(c) * h, skew = Math.min(1, Math.abs(n) * 1.6), wide = CW > CH * 1.05 && !G.house;
  const k = boxK(), bw = BOX.w * k, bd = BOX.d * k, l = wide ? hw * (1 - skew * .42) + bw / 2 + 34 * k : hw - bw / 2 - 2 - skew * hw * .5, f = wide ? hf * (1 - skew * .35) - bd / 2 - 14 : hf + bd / 2 + 30 * k - skew * hf * .2;
  return [(x0 + x1) / 2 - c * l + n * f, (y0 + y1) / 2 + n * l + c * f];
}
const boxK = () => (Math.min(CW, CH) < 500 && !G.house ? .74 : 1);
function placeBox() { if (R && R.box) { const [x, y] = boxSpot(); R.box.grp.scale.setScalar(boxK()); R.box.grp.position.set(x, -7.2, y); R.box.grp.rotation.y = homeAz(); } }
function boxLabel(c, w, h, line1, line2) {
  c.fillStyle = '#d8ad78'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { c.fillStyle = Math.random() < .5 ? 'rgba(120,80,40,.06)' : 'rgba(255,240,210,.06)'; c.fillRect(Math.random() * w, Math.random() * h, 3, 1); }
  c.strokeStyle = 'rgba(70,40,20,.55)'; c.lineWidth = 4; c.strokeRect(14, 14, w - 28, h - 28);
  c.fillStyle = 'rgba(60,35,18,.85)'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = '700 54px "Dela Gothic One", Impact, sans-serif'; c.fillText('TOPPLE HOUSE', w / 2, h * .38);
  c.font = '600 34px Figtree, system-ui, sans-serif'; c.fillText(line1, w / 2, h * .66);
  if (line2) { c.font = '500 26px Figtree, system-ui, sans-serif'; c.fillText(line2, w / 2, h * .84, w - 60); }
}
function buildPartsBox() {
  R.ready = true; if (isWide(G.W)) return;
  const grp = new T3.Group(); R.group.add(grp);
  const kraft = mat('#d2a56f', { roughness: .95 }), inside = mat('#b0834f', { roughness: 1 }), edge = mat('#e0b885', { roughness: .95 });
  const { w, d, h } = BOX, t = 1;
  grp.userData.boxPick = { dom: true };
  box(grp, w, 1, d, 0, .5, 0, inside);
  // the front flap carries the printed label (a canvas we redraw as parts run out)
  const cvs = document.createElement('canvas'); cvs.width = 640; cvs.height = 200;
  const tex = new T3.CanvasTexture(cvs); tex.encoding = T3.sRGBEncoding; tex.anisotropy = 4;
  const front = new T3.MeshStandardMaterial({ map: tex, roughness: .95 });
  box(grp, w, h, t, 0, h / 2, d / 2 - t / 2, [edge, edge, edge, edge, kraft, inside]);
  box(grp, w, h, t, 0, h / 2, -d / 2 + t / 2, [edge, edge, edge, edge, inside, kraft]);
  box(grp, t, h, d - 2 * t, -w / 2 + t / 2, h / 2, 0, [inside, kraft, edge, edge, edge, edge]);
  box(grp, t, h, d - 2 * t, w / 2 - t / 2, h / 2, 0, [kraft, inside, edge, edge, edge, edge]);
  box(grp, t, h * .7, d - 2 * t, w / 2 - BOX.gadW, h * .35, 0, inside); // divider
  // flaps folded open: the back and sides tilt up and out, the front one lies forward so the label shows
  const flap = (len, wid, x, z, axis, dir, tilt, m = kraft) => {
    const p = new T3.Group(); p.position.set(x, h, z); grp.add(p);
    const f = box(p, axis === 'x' ? len : wid, .8, axis === 'x' ? wid : len, 0, 0, 0, m);
    f.position[axis === 'x' ? 'z' : 'x'] = dir * wid / 2;
    p.rotation[axis] = axis === 'x' ? -dir * tilt : dir * tilt;
  };
  flap(w, d * .42, 0, d / 2, 'x', 1, -.25, [edge, edge, front, kraft, edge, edge]); flap(w, d * .42, 0, -d / 2, 'x', -1, .75);
  flap(d, 16, -w / 2, 0, 'z', -1, .7); flap(d, 16, w / 2, 0, 'z', 1, .7);
  // domino slots, packed face to face in rows
  const x0 = -w / 2 + 3.5, x1 = w / 2 - BOX.gadW - 2.5, z0 = d / 2 - 4.5, z1 = -d / 2 + 4.5;
  const nx = Math.floor((x1 - x0) / 1.75) + 1, nz = Math.floor((z0 - z1) / 4.9) + 1, cap = nx * nz;
  const dm = new T3.InstancedMesh(R.domGeo, R.domMat, cap);
  dm.castShadow = true; dm.setColorAt(0, new T3.Color(1, 1, 1)); dm.count = 0; dm.frustumCulled = false;
  dm.userData.boxPick = { dom: true }; grp.add(dm);
  const minis = new T3.Group(); grp.add(minis);
  R.box = { grp, dm, cap, nx, nz, x0, z0, minis, cvs, tex, key: '' }; placeBox();
}
function syncBox() {
  if (!R.box) return;
  const B = R.box, left = Math.max(0, G.budget - G.layout.length);
  const kinds = Object.keys(G.W.toolbox), gl = kinds.map(k => [k, Math.max(0, gadLeft(k))]);
  const key = left + '|' + SAVE.settings.color + '|' + gl.map(x => x.join(':')).join(',');
  if (B.key === key) return; B.key = key;
  // dominoes: one per slot (the sandbox's big box shows them in proportion)
  const n = G.sandbox ? Math.ceil(B.cap * Math.min(1, left / G.budget)) : Math.min(B.cap, left);
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / B.nx), col = i % B.nx;
    _m.makeTranslation(B.x0 + col * 1.75, 1 + DH / 2, -B.z0 + row * 4.9); B.dm.setMatrixAt(i, _m); // back rows first, so what's left stays in view
    B.dm.setColorAt(i, inkOf(SAVE.settings.color >= 0 ? SAVE.settings.color : row % PAL.length, i));
  }
  B.dm.count = n; B.dm.instanceMatrix.needsUpdate = true; if (B.dm.instanceColor) B.dm.instanceColor.needsUpdate = true;
  // gadget models, a few of each kind that's left
  while (B.minis.children.length) B.minis.remove(B.minis.children[0]);
  const show = []; for (const [k, c] of gl) for (let i = 0; i < Math.min(c, 2); i++) show.push(k);
  const slot = (BOX.d - 6) / Math.max(1, show.length);
  show.forEach((k, i) => {
    const S = GADGETS[k], o = buildGadgetMesh({ k, x: 0, y: 0, a: 0, L: 'g', power: S.pdef || (S.kind === 'lift' ? 40 : 30) });
    const s = Math.min(.62, (BOX.gadW - 5) / S.wid, (slot - 1) / S.len);
    o.grp.scale.setScalar(s); o.grp.rotation.y = Math.PI / 2;
    o.grp.position.set(BOX.w / 2 - BOX.gadW / 2 - .5, 1, -BOX.d / 2 + 3 + slot * (i + .5));
    o.grp.userData.boxPick = { gad: k }; B.minis.add(o.grp);
  });
  // the printed label
  const c = B.cvs.getContext('2d');
  const gtxt = G.sandbox ? 'and as many parts as you like' : gl.filter(([, c2]) => c2 > 0).map(([k, c2]) => `${c2} ${GADGETS[k].name.toLowerCase()}${c2 > 1 ? 's' : ''}`).join(' · ');
  boxLabel(c, B.cvs.width, B.cvs.height, G.sandbox ? `${G.layout.length} dominoes out` : left ? `${left} domino${left === 1 ? '' : 'es'} left` : 'out of dominoes', gtxt);
  B.tex.needsUpdate = true;
}
function boxPickAt(sx, sy) {
  if (!R.box) return null;
  const hits = rayFrom(sx, sy).intersectObject(R.box.grp, true);
  for (const h of hits) { for (let o = h.object; o; o = o.parent) if (o.userData && o.userData.boxPick) return o.userData.boxPick; }
  return null;
}
function takeFromBox(p) {
  if (p.gad) {
    if (gadLeft(p.gad) <= 0) { toast(`No ${GADGETS[p.gad].name.toLowerCase()}s left in the box.`); return; }
    setTool('gadget'); G.gadType = p.gad; setTimeout(updateTray, 0);
    toast(`Tap where the ${GADGETS[p.gad].name.toLowerCase()} should go.`); Sfx.s('click', .3);
  } else {
    setTool('build');
    toast(G.budget - G.layout.length > 0 ? 'Drag across the floor to lay dominoes.' : 'The box is out of dominoes.');
  }
}

function buildGadgetMesh(gd) {
  const S = GADGETS[gd.k], grp = new T3.Group();
  const wd = WOODS && wood('honey', .4), dark = paint({ catapult: '#d9472f', trebuchet: '#2f6fb0', ramp: '#3f8f6a', lift: '#7a4fae', trampoline: '#2a2f38', truck: '#e8402e', cracker: '#d3322b' }[gd.k], .35), metal = chrome();
  const o = { grp, k: gd.k, kind: S.kind };
  if (gd.lock) { box(grp, S.len + 9, 1, S.wid + 9, 0, .5, 0, paint('#8d959c', .45)); for (const [u, v] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const b = new T3.Mesh(new T3.CylinderGeometry(1.1, 1.1, .9, 6), metal); b.position.set(u * (S.len / 2 + 2.6), 1.4, v * (S.wid / 2 + 2.6)); b.castShadow = true; grp.add(b); } } // bolted to the floor
  const ammoAt = (parent, x, y) => { const m = new T3.Mesh(new T3.SphereGeometry(2.2, 16, 12), MARBLE_MAT()); m.position.set(x, y, 0); parent.add(m); o.ammo = m; };
  if (S.kind === 'launcher') {
    box(grp, S.len, S.base, S.wid, 0, S.base / 2, 0, dark);
    // a bold arrow on the base shows which way it throws
    const sh = new T3.Shape(); sh.moveTo(S.len / 2 - 1, 0); sh.lineTo(S.len / 2 - 9, S.wid / 2 - 1.5); sh.lineTo(S.len / 2 - 9, 2); sh.lineTo(-S.len / 2 + 3, 2); sh.lineTo(-S.len / 2 + 3, -2); sh.lineTo(S.len / 2 - 9, -2); sh.lineTo(S.len / 2 - 9, -S.wid / 2 + 1.5); sh.lineTo(S.len / 2 - 1, 0);
    const arrow = new T3.Mesh(new T3.ShapeGeometry(sh), new T3.MeshStandardMaterial({ color: lin('#fff3da'), emissive: lin('#fff3da'), emissiveIntensity: .15, side: T3.DoubleSide }));
    arrow.rotation.x = -Math.PI / 2; arrow.position.y = S.base + .15; grp.add(arrow);
    const arm = new T3.Group(); grp.add(arm);
    const cupAt = (x, y) => {
      const cup = new T3.Mesh(new T3.SphereGeometry(3.2, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), metal); cup.position.set(x, y, 0); arm.add(cup);
      ammoAt(arm, x, y + .4);
    };
    if (gd.k === 'catapult') {
      for (const zz of [S.wid / 2 - 1.5, -S.wid / 2 + 1.5]) box(grp, 3, 7, 1.6, 0, S.base + 3.5, zz, wd);
      arm.position.set(0, S.armZ - 1, 0);
      box(arm, S.len + 2, 1.6, 3.4, 0, 0, 0, wd);
      cupAt(S.len / 2 - 1, 1.6);
      o.rest = -0.28; o.fire = 1.05;
    } else {
      for (const zz of [S.wid / 2 - 2, -S.wid / 2 + 2]) {
        const p1 = box(grp, 2.6, S.armZ + 2, 2.6, -6, S.base + S.armZ / 2 - 1, zz, wd); p1.rotation.z = -0.22;
        const p2 = box(grp, 2.6, S.armZ + 2, 2.6, 6, S.base + S.armZ / 2 - 1, zz, wd); p2.rotation.z = 0.22;
      }
      box(grp, 2, 2, S.wid, 0, S.base + S.armZ, 0, metal);
      arm.position.set(0, S.base + S.armZ, 0);
      box(arm, 54, 2.2, 2.8, 9, 0, 0, wd);
      box(arm, 9, 11, 10, -16, -6, 0, paint('#2a2f38', .4));
      cupAt(35, 1.8);
      o.rest = -0.95; o.fire = 1.2;
    }
    o.arm = arm; arm.rotation.z = o.rest;
  } else if (S.kind === 'ramp') {
    // a plank sloping down toward the front, propped up at the back
    const rise = gd.power, th = Math.atan(rise / S.len), L = Math.hypot(S.len, rise);
    const plank = new T3.Group(); plank.position.set(0, rise / 2 + 1.5, 0); plank.rotation.z = -th; grp.add(plank);
    box(plank, L, 1.4, S.wid, 0, -.7, 0, wd);
    for (const zz of [S.wid / 2 + .4, -S.wid / 2 - .4]) box(plank, L, 3, .8, 0, .8, zz, dark);
    for (const xx of [-S.len / 2 + 2, -S.len / 6]) {
      const h = rise * (1 - (xx + S.len / 2) / S.len) + 1;
      for (const zz of [S.wid / 2 - 1.5, -S.wid / 2 + 1.5]) box(grp, 2, h, 2, xx, h / 2, zz, dark);
    }
  } else if (S.kind === 'lift') {
    box(grp, S.len, S.base, S.wid, 0, S.base / 2, 0, dark);
    const H = gd.power + 16, bx = -S.len / 2 + 1.5;
    for (const zz of [S.wid / 2 - 1.5, -S.wid / 2 + 1.5]) box(grp, 2.4, H, 2.4, bx, H / 2, zz, wd);
    box(grp, 2.4, 2.4, S.wid, bx, H, 0, wd);
    const wheel = new T3.Mesh(new T3.TorusGeometry(3, .8, 8, 20), metal); wheel.position.set(bx + 3.5, H - 1, 0); grp.add(wheel);
    const plat = new T3.Group(); grp.add(plat);
    box(plat, S.len - 4, 1.6, S.wid - 4, 1, .8, 0, wd);
    box(plat, 1.2, 3, S.wid - 4, -S.len / 2 + 3.6, 2, 0, mat('#d4573f', { roughness: .5 })); // pusher
    ammoAt(plat, 2, 3.8);
    const rope = new T3.Mesh(new T3.CylinderGeometry(.35, .35, 1, 6), mat('#e8dcc0')); grp.add(rope);
    o.plat = plat; o.rope = rope; o.H = H; o.wheelX = bx + 3.5;
    plat.position.y = S.base;
  } else if (S.kind === 'tramp') {
    const r = S.len / 2 - 1.5;
    for (const [lx, lz] of [[r * .7, r * .7], [-r * .7, r * .7], [r * .7, -r * .7], [-r * .7, -r * .7]]) cyl(grp, .9, .9, S.base, lx, S.base / 2, lz, dark, 8);
    const ring = new T3.Mesh(new T3.TorusGeometry(r, 1.2, 10, 32), paint('#e8604a', .3)); ring.rotation.x = Math.PI / 2; ring.position.y = S.base - .8; grp.add(ring);
    const matM = new T3.Mesh(new T3.CircleGeometry(r - 1, 32), mat('#1d1f26', { roughness: .9, side: T3.DoubleSide })); matM.rotation.x = -Math.PI / 2; matM.position.y = S.base - .6; grp.add(matM);
    // the arrow shows which way it throws
    const sh = new T3.Shape(); sh.moveTo(7, 0); sh.lineTo(-2, 4.5); sh.lineTo(0, 0); sh.lineTo(-2, -4.5); sh.lineTo(7, 0);
    const arrow = new T3.Mesh(new T3.ShapeGeometry(sh), mat('#ffd05a', { side: T3.DoubleSide })); arrow.rotation.x = -Math.PI / 2; arrow.position.y = S.base - .5; grp.add(arrow);
    o.mat = matM; o.arrow = arrow;
  } else if (S.kind === 'truck') { truckModel(grp, o); }
  else if (S.kind === 'boom') {
    const red = paint('#d3322b', .35), gold = brass();
    for (const [x, z] of [[-1.9, -1.1], [1.9, -1.1], [0, 2.1]]) { cyl(grp, 1.8, 1.8, 7.4, x, 3.9, z, red, 18); for (const y of [.6, 7.4]) cyl(grp, 1.95, 1.95, .8, x, y, z, gold, 18); }
    const band = new T3.Mesh(new T3.TorusGeometry(3.5, .55, 8, 28), paint('#fff3da')); band.rotation.x = Math.PI / 2; band.position.y = 4; grp.add(band);
    const wick = new T3.Mesh(new T3.TubeGeometry(new T3.CatmullRomCurve3([[0, 7.6, 0], [.4, 9.6, 0], [2.2, 10.6, .4], [3, 12.2, .4]].map(p => new T3.Vector3(...p))), 12, .28, 6), cloth('#f4e6c4')); grp.add(wick); mergeStatic(grp);
  }
  grp.traverse(n => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
  return o;
}
// a wind-up tipper truck, nose along +x, wheels on the ground at y = 0
let TRUCK = null; // built once, then copied: a dozen of these can be on the floor
function truckModel(host, o) {
  if (!TRUCK) TRUCK = makeTruck(); const t = TRUCK.clone(); host.add(t); o.wheels = t.children.filter(c => c.name === 'wheel'); o.key = t.children.find(c => c.name === 'key');
}
function makeTruck() {
  const grp = new T3.Group();
  const red = paint('#e8402e', .25), yel = paint('#ffc72e', .3), blk = paint('#23252d', .7), wh = paint('#fff6e4', .3), gl = mat('#9fdcf2', { roughness: .1 });
  box(grp, 16.4, 1.6, 6, 0, 3, 0, blk, true, .5); box(grp, 5.4, 3.4, 7.6, 5.2, 5, 0, red, true, .9); box(grp, 3.8, 3.2, 7, 4.2, 7.9, 0, red, true, .9); box(grp, .5, 2, 5.6, 6.1, 7.9, 0, gl, true, .1); for (const z of [-3.6, 3.6]) box(grp, 2.4, 1.9, .3, 4.3, 7.9, z, gl, true, .1);
  box(grp, 9.6, 1, 8, -3, 4.4, 0, yel, true, .4); for (const z of [-3.7, 3.7]) box(grp, 9.6, 3.2, .8, -3, 6.2, z, yel, true, .3); box(grp, .8, 4.4, 8, 1.6, 6.6, 0, yel, true, .3); box(grp, .8, 2.8, 8, -7.6, 6, 0, yel, true, .3);
  for (const z of [-2.4, 2.4]) ball(grp, .8, 8, 4.8, z, glow('#fff1c0', .8), .5, 1, 1, 10); box(grp, .8, 1.3, 7.8, 8.2, 2.8, 0, wh, true, .3);
  for (const x of [5, -5]) for (const z of [-3.9, 3.9]) { const w = new T3.Group(); w.name = 'wheel'; w.userData.live = true; w.position.set(x, 2.1, z); grp.add(w); const t = cyl(w, 2.1, 2.1, 1.7, 0, 0, 0, blk, 20); t.rotation.x = Math.PI / 2; const h = cyl(w, 1.1, 1.1, 1.9, 0, 0, 0, wh, 8); h.rotation.x = Math.PI / 2; mergeStatic(w); }
  const key = new T3.Group(); key.name = 'key'; key.userData.live = true; key.position.set(-8.6, 5.6, 0); grp.add(key); const st = cyl(key, .3, .3, 1.8, 0, 0, 0, brass(), 8); st.rotation.z = Math.PI / 2; for (const y of [-1, 1]) { const t = new T3.Mesh(new T3.TorusGeometry(.95, .34, 8, 16), brass()); t.rotation.y = Math.PI / 2; t.position.set(-1.1, 0, y * 1); key.add(t); } mergeStatic(key);
  mergeStatic(grp); grp.traverse(n => { if (n.isMesh) n.castShadow = n.receiveShadow = true; }); return grp;
}
// per-kind animation while a run plays (t = seconds since the gadget went off, or -1)
function animateGadget(o, gd, sg, t) {
  const S = GADGETS[gd.k];
  if (o.kind === 'truck' || o.kind === 'boom') { // the truck has driven off, or the firecracker has gone up
    o.grp.visible = !(sg && sg.gone); if (o.key) o.key.rotation.x = G.time * .8;
    if (o.kind === 'boom') { const lit = t >= 0 && !(sg && sg.gone), q = lit ? 1 + Math.sin(t * 60) * .05 + t * .16 : 1; o.grp.scale.set(q, 1 / Math.sqrt(q), q); if (lit && Math.random() < .7) FX.spark(gd.x + 3 * Math.cos(gd.a), o.grp.position.y + 12.2 - t * 4, gd.y + 3 * Math.sin(gd.a), Math.random() < .5 ? '#fff3b0' : '#ff9a2e', 2); }
    return;
  }
  if (o.kind === 'launcher') {
    o.arm.rotation.z = t < 0 ? o.rest : o.rest + (o.fire - o.rest) * Math.min(1, t / 0.12);
    o.ammo.visible = t < 0;
  } else if (o.kind === 'lift') {
    const h = t < 0 ? 0 : Math.min(gd.power, t * S.speed);
    o.plat.position.y = S.base + h;
    o.ammo.visible = !(sg && sg.released);
    const top = o.H - 1, bot = S.base + h + 2, len = Math.max(.1, top - bot);
    o.rope.scale.y = len; o.rope.position.set(o.wheelX + 3, bot + len / 2, 0);
  } else if (o.kind === 'tramp') {
    const dip = t >= 0 && t < .6 ? -3 * Math.exp(-t * 9) * Math.cos(t * 30) : 0;
    o.mat.position.y = S.base - .6 + dip; o.arrow.position.y = S.base - .5 + dip;
  }
}
function syncGadgets(playing) {
  if (R.gadVer !== G.gadVer) {
    R.gadVer = G.gadVer;
    for (const o of R.gadMeshes) R.gadGroup.remove(o.grp);
    R.gadMeshes = G.gadgets.map(buildGadgetMesh);
    R.gadMeshes.forEach(o => R.gadGroup.add(o.grp));
    // trajectory previews
    while (R.arcGroup.children.length) { const c = R.arcGroup.children.pop(); c.geometry && c.geometry.dispose(); }
    while (R.reticles && R.reticles.children.length) R.reticles.remove(R.reticles.children[0]);
    if (!R.reticles) { R.reticles = new T3.Group(); R.group.add(R.reticles); }
    G.gadgets.forEach((gd, i) => {
      if (!isLauncher(gd) || !gd.aim) return;
      // the landing target: green when locked onto a target, red when the throw can't make it
      const st = aimStatus(gd), sel = G.selGad === i, col = lin(st.bad ? '#ff4a3a' : st.locked ? '#3ddc84' : '#ffffff');
      const grp = new T3.Group(); grp.position.set(gd.aim[0], gd.aim[2] + .5, gd.aim[1]);
      const m = new T3.MeshBasicMaterial({ color: col, transparent: true, opacity: sel ? 1 : .8, depthTest: false, toneMapped: false, side: T3.DoubleSide });
      const r0 = st.locked ? 9 : 7;
      const ring = new T3.Mesh(new T3.RingGeometry(r0, r0 + 1.6, 36), m); ring.rotation.x = -Math.PI / 2; grp.add(ring);
      for (let k = 0; k < 4; k++) { const tick = new T3.Mesh(new T3.PlaneGeometry(4, 1.2), m); tick.rotation.x = -Math.PI / 2; tick.rotation.z = k * Math.PI / 2; tick.position.set(Math.cos(k * Math.PI / 2) * (r0 + 3.5), 0, -Math.sin(k * Math.PI / 2) * (r0 + 3.5)); grp.add(tick); }
      const dot = new T3.Mesh(new T3.CircleGeometry(1.4, 16), m); dot.rotation.x = -Math.PI / 2; grp.add(dot);
      grp.children.forEach(c => { c.renderOrder = 6; });
      grp.userData = { sel, i }; R.reticles.add(grp);
    });
    G.gadgets.forEach((gd, i) => { // how far a firecracker reaches
      if (GADGETS[gd.k].kind !== 'boom') return; const sel = G.selGad === i, z = layerZ(G.W, gd.L || 'g', gd.x, gd.y) + .7;
      const m = new T3.MeshBasicMaterial({ color: lin('#ffb03a'), transparent: true, opacity: sel ? .95 : .55, depthWrite: false, toneMapped: false, side: T3.DoubleSide }), rg = new T3.Mesh(new T3.RingGeometry(gd.power - 1.1, gd.power, 56), m); rg.rotation.x = -Math.PI / 2; rg.position.set(gd.x, z, gd.y); rg.renderOrder = 5; R.arcGroup.add(rg);
      const dm = new T3.Mesh(new T3.SphereGeometry(gd.power, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), new T3.MeshBasicMaterial({ color: lin('#ffb03a'), transparent: true, opacity: sel ? .16 : .06, depthWrite: false, toneMapped: false, side: T3.DoubleSide })); dm.position.set(gd.x, z, gd.y); dm.renderOrder = 4; R.arcGroup.add(dm);
    });
    G.gadgets.forEach((gd, i) => {
      const arc = predictArc(G.W, gd, G.gadgets);
      if (!arc) return;
      const pts = arc.map(([x, y, z]) => new T3.Vector3(x, z, y)), sel = G.selGad === i, dots = []; // evenly spaced beads along the flight
      for (let k = 1, run = 0; k < pts.length; k++) { const seg = pts[k].distanceTo(pts[k - 1]); let at = 6 - run; while (at <= seg) { dots.push(pts[k - 1].clone().lerp(pts[k], at / seg)); at += 6; } run = (run + seg) % 6; }
      if (!dots.length) return;
      const im = new T3.InstancedMesh(new T3.SphereGeometry(sel ? .95 : .7, 8, 6), new T3.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: sel ? 1 : .6, depthTest: false, toneMapped: false }), dots.length);
      dots.forEach((p, k) => im.setMatrixAt(k, _m.makeTranslation(p.x, p.y, p.z))); im.frustumCulled = false; im.renderOrder = 5; R.arcGroup.add(im);
      if (isLauncher(gd)) return;
      const end = pts[pts.length - 1];
      const ring = new T3.Mesh(new T3.RingGeometry(2.6, 3.6, 24), new T3.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: sel ? 1 : .7, depthTest: false, toneMapped: false }));
      ring.rotation.x = -Math.PI / 2; ring.position.set(end.x, end.y - 1.8, end.z); ring.renderOrder = 5; R.arcGroup.add(ring);
    });
  }
  R.arcGroup.visible = !playing;
  if (R.reticles) { R.reticles.visible = !playing; for (const r of R.reticles.children) { const k = r.userData.sel ? 1 + Math.sin(G.time * 5) * .08 : 1; r.scale.set(k, 1, k); } }
  G.gadgets.forEach((gd, i) => {
    const o = R.gadMeshes[i]; if (!o) return;
    o.grp.position.set(gd.x, layerZ(G.W, gd.L || 'g', gd.x, gd.y), gd.y); o.grp.rotation.y = -gd.a;
    const sg = playing && G.sim ? G.sim.gad[i] : null;
    const t = sg && sg.fired >= 0 ? G.sim.t - sg.fired : -1;
    animateGadget(o, gd, sg, t);
  });
}
function ensureCap(n) {
  if (n <= R.cap) return;
  let cap = Math.max(256, R.cap); while (cap < n) cap *= 2;
  if (R.dom) { R.group.remove(R.dom); R.dom.dispose && R.dom.dispose(); }
  R.dom = new T3.InstancedMesh(R.domGeo, R.domMat, cap);
  R.dom.castShadow = true; R.dom.receiveShadow = true;
  R.dom.instanceMatrix.setUsage(T3.DynamicDrawUsage);
  R.dom.setColorAt(0, new T3.Color(1, 1, 1)); // allocates instanceColor for the full capacity
  R.dom.instanceColor.setUsage(T3.DynamicDrawUsage);
  R.dom.count = 0;
  R.dom.frustumCulled = false;
  R.group.add(R.dom); R.cap = cap;
}

const PIN = lin('#ff5a3c'), PIN_OK = lin('#3ddc84');
const _m = new T3.Matrix4(), _r = new T3.Matrix4(), _c = new T3.Color(), _v = new T3.Vector3();
const PAL_LIN = PAL.map(lin), SEL_LIN = lin('#ffd36b'), BAD_LIN = lin('#ff2a1a'), PALE_LIN = lin('#e9e2da'), TINTS = { marble: ['#f6cabc', '#f7deae', '#ffffff', '#c3e0cb', '#bdd3ee', '#d9c9ee'], stone: ['#e8b8a4', '#ead2a0', '#fbf6ea', '#bcd0ae', '#aebfd0', '#c8b6cc'], concrete: ['#f0b4a4', '#f2d69c', '#ffffff', '#b8d4b4', '#aac4e0', '#ccbcdc'] }; for (const k in TINTS) TINTS[k] = TINTS[k].map(lin); // six quarries for each kind of stone
const inks = () => TINTS[R.skin] || PAL_LIN, inkOf = (c, i) => R.set ? SETS.ink(R.set, c, i) : inks()[(c || 0) % PAL.length];
function domMatrix(d, out) {
  const s = d.s || 1, q = d.k || 1, m = d.m || 1, T = DT * q * m, H = DH * q, big = q !== 1 || m !== 1, pop = d.born != null && !d.st ? Math.min(1, (performance.now() - d.born) / 170) : 1;
  if (d.st === 4) {
    out.makeTranslation(d.fx, d.fz, d.fy); _r.makeRotationY(-d.a); out.multiply(_r); _r.makeRotationZ(-s * d.spin); out.multiply(_r); return big ? out.scale(_v.set(q * m, q, q)) : out;
  }
  if (d.st === 5) {
    out.makeTranslation(d.fx, d.lz + T / 2, d.fy); _r.makeRotationY(-d.a); out.multiply(_r); _r.makeRotationZ(-s * Math.PI / 2); out.multiply(_r); return big ? out.scale(_v.set(q * m, q, q)) : out;
  }
  let ph = d.st ? d.ph || 0 : 0;
  if (ph > .8 && d.onto != null && G && G.sim) { const o = G.sim.d[d.onto]; if (o && o.st && o.st < 4) ph = Math.min(ph, Math.PI / 2 - Math.atan2(o.T, d.ontoU + o.T)); } // a fallen row lies like roof tiles, each one's top on the next one's back
  const base = d.z != null ? d.z : layerZ(G.W, d.L || 'g', d.x, d.y);
  out.makeTranslation(d.x + Math.cos(d.a) * s * T / 2, base, d.y + Math.sin(d.a) * s * T / 2);
  _r.makeRotationY(-d.a); out.multiply(_r);
  if (ph) { _r.makeRotationZ(-s * ph); out.multiply(_r); }
  if (pop < 1) { const k = 1 + .32 * Math.sin(pop * Math.PI) - (1 - pop) * .6; out.scale(_v.set(1, k, 1)); }
  _r.makeTranslation(-s * T / 2, H / 2, 0); out.multiply(_r);
  return big ? out.scale(_v.set(q * m, q, q)) : out;
}
function syncDominoes(doms, sel, bad, loose) {
  ensureCap(doms.length);
  const M = R.dom;
  for (let i = 0; i < doms.length; i++) {
    M.setMatrixAt(i, domMatrix(doms[i], _m));
    const isSel = sel && sel.has(i);
    _c.copy(inkOf(doms[i].c, i));
    if (R.set) { if (isSel) _c.addScalar(bad ? 6 : 4); else if (loose && loose[i]) _c.addScalar(2); } // the set's own material knows what these mean
    else { if (loose && loose[i] && !isSel) _c.lerp(PALE_LIN, .62); if (isSel) _c.lerp(bad ? BAD_LIN : SEL_LIN, bad ? .8 : .55); }
    M.setColorAt(i, _c);
  }
  M.count = doms.length;
  M.instanceMatrix.needsUpdate = true; if (M.instanceColor) M.instanceColor.needsUpdate = true;
}

// ---------- camera ----------
const COACHED = { playroom: 1, bedroom: 1, breakout: 1, terrace: 1 };
const CAMV = [{ name: 'Overhead', el: 1.36 }, { name: 'Angled', el: 0.86 }, { name: 'Low', el: 0.42 }];
const cam = { tx: 0, ty: 0, tz: 0, dist: 600, az: 0, el: 0.86, view: 1, minD: 60, maxD: 3000 };
function applyCamera() {
  const ce = Math.cos(cam.el);
  camera.position.set(cam.tx + cam.dist * Math.sin(cam.az) * ce, cam.ty + cam.dist * Math.sin(cam.el), cam.tz + cam.dist * Math.cos(cam.az) * ce);
  camera.lookAt(cam.tx, cam.ty, cam.tz);
  if (G && G.shake > 0) { const w = G.W.wide, q = G.shake * G.shake * (w ? cam.dist * .0085 : 1.7), f = w ? .55 : 1; camera.position.x += Math.sin(G.time * 71 * f) * q; camera.position.y += Math.sin(G.time * 93 * f) * q; if (w) camera.rotateZ(Math.sin(G.time * 29) * G.shake * G.shake * .006); }
  camera.updateMatrixWorld();
}
// the clear part of the screen, between the bars: [left, right, bottom, top] in -1..1
function clearArea() {
  const s = $('stage').getBoundingClientRect(), b = id => { const e = $(id), r = e.getBoundingClientRect(); return r.height ? r : null; };
  const inMenu = !$('menu').hidden, top = inMenu ? b('mTop') : b('hudTop'), botH = $(inMenu ? 'mBot' : 'dock').offsetHeight, H = s.height || 1; // layout heights, so a dock that's sliding away still counts
  if (CH < 500 && CW > CH) { // phone on its side: tools on the left, Topple on the right, parts along the bottom
    const w = s.width || 1; if (inMenu) return [-1 + 2 * 250 / w, .97, -1 + 2 * botH / H + .02, .97];
    const l = $('tools').getBoundingClientRect(), r = $('runBtn').getBoundingClientRect(); return [-1 + 2 * (l.right - s.left + 8) / w, 1 - 2 * (s.right - r.left + 8) / w, -1 + 2 * ($('dockRow1').offsetHeight + 18) / H, LESSON.on ? 1 - 2 * 84 / H : .95];
  }
  const tip = !inMenu && LESSON.on ? (CW < 375 ? 92 : CW < 900 ? 116 : 0) : !inMenu && CW < 560 && COACHED[G && G.id] && !marksOf(G.id).job ? (CW < CH ? 76 : 62) : 0; // leave room for the tip above the scene
  const t = top ? (top.bottom - s.top + tip) / H : 0, m = botH / H;
  return [-.95, .95, -1 + 2 * m + .03, 1 - 2 * t - .03];
}
// Pull back just far enough that every point fits in the clear part of the screen
function fitPose(pts, az, el, ty, area) {
  const tv = Math.tan(FOV0 * Math.PI / 360), th = tv * camera.aspect, sa = Math.sin(az), ca = Math.cos(az), se = Math.sin(el), ce = Math.cos(el), [xl, xr, yb, yt] = area;
  let tx = pts.reduce((s, p) => s + p[0], 0) / pts.length, tz = pts.reduce((s, p) => s + p[2], 0) / pts.length, dist = 600;
  for (let k = 0; k < 30; k++) {
    let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
    for (const p of pts) { const dx = p[0] - tx, dy = p[1] - ty, dz = p[2] - tz, fwd = dx * sa + dz * ca, dep = Math.max(20, dist - (fwd * ce + dy * se)), X = (dx * ca - dz * sa) / (dep * th), Y = (dy * ce - fwd * se) / (dep * tv); x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
    const r = Math.max((x1 - x0) / (xr - xl), (y1 - y0) / (yt - yb)); dist *= 1 + (r - 1) * .7;
    const mx = ((x0 + x1) - (xl + xr)) / 2 * dist * th * .8, my = -((y0 + y1) - (yb + yt)) / 2 * dist * tv / se * .8;
    tx += ca * mx + sa * my; tz += -sa * mx + ca * my;
  }
  return { tx, ty, tz, dist, az, el };
}
function roomPoints() {
  const [x0, y0, x1, y1] = G.W.bounds, P = [], az = homeAz(), side = Math.abs(Math.sin(az)) > .9, back = Math.cos(az) < -.1 ? y1 : y0, front = back === y0 ? y1 : y0;
  if (side) for (const x of [x0, x1]) for (const y of [y0, y1]) P.push([x, 0, y], [x, Math.sin(az) < 0 === (x === x1) ? TALL_IN * .8 : 44, y]);
  else
  for (const x of [x0, x1]) { P.push([x, floorAt(G.W, (x0 + x1) / 2, front + (front > back ? -9 : 9)), front], [x, G.house ? 100 : TALL_IN * .8, back], [x, 0, back], [x, G.W.stairs.length || G.house ? 30 : 44, front]); }
  if (G.W.wide) { // the board and whatever stands on it
    P.length = 0; for (const x of [x0, x1]) for (const y of [y0, y1]) P.push([x, 0, y]); for (const b of G.W.blocks) P.push([b.cx, b.z1 + (b.job && !b.quiet ? 26 : 8), b.cy]); for (const f of G.W.fixed) P.push([f.x, Math.min(150, f.z + f.H + (f.job && !f.quiet ? 26 : 8)), f.y]);
  } else if (!G.house) for (const t of G.W.targets) P.push([t.x, t.z1 + 7 + 26 * Math.max(330 / CH, 300 / CW), t.y]); // the tall ones, with room for their names
  if (R.box) { const [bx, by] = boxSpot(), w = (BOX.w / 2 + 12) * boxK(), d = (BOX.d / 2 + 14) * boxK(); for (const sx of [-1, 1]) for (const sy of [-1, 1]) P.push([bx + sx * w, -5, by + sy * d]); }
  return P;
}
function fitCamera(keepAngles) {
  if (!keepAngles) { cam.az = homeAz(); cam.view = 1; cam.el = G.house ? .92 : G.W.wide ? .76 : CAMV[1].el; }
  const p = fitPose(roomPoints(), cam.az, cam.el, G.W.stairs.length && !G.house ? 30 : 10, clearArea());
  Object.assign(cam, p); cam.minD = 50; cam.maxD = cam.dist * 2;
  G.home = p; applyCamera();
}
// Is something tall standing between the camera and this spot?
const _o = new THREE.Vector3(), _d = new THREE.Vector3();
function hidden3(pose) { const ce = Math.cos(pose.el); _o.set(pose.tx + pose.dist * Math.sin(pose.az) * ce, pose.ty + pose.dist * Math.sin(pose.el), pose.tz + pose.dist * Math.cos(pose.az) * ce); _d.set(pose.tx, pose.ty, pose.tz).sub(_o); const L = _d.length(); raycaster.set(_o, _d.normalize()); raycaster.far = L - 14; const h = raycaster.intersectObject(R.furn, true).length > 0; raycaster.far = Infinity; return h; }
function clearView(p) { for (const [da, el] of [[0, p.el], [-.55, p.el], [.45, p.el], [0, p.el + .25], [-.9, p.el + .1], [.8, p.el + .1], [0, 1.05]]) { const q = { ...p, az: p.az + da, el }; if (!hidden3(q)) return q; } return { ...p, el: 1.2 }; }
// Out of doors: a camera at street level, to one side of something that's about to be hit. dir is which way it will fall.
function streetPose(x, y, H, dir, o = {}) {
  const W = G.W, tall = camera.aspect < 1 ? 1.5 : 1, out = []; const blocked = (q, tx, tz) => { const ce = Math.cos(q.el), cx = q.tx + q.dist * Math.sin(q.az) * ce, cz = q.tz + q.dist * Math.cos(q.az) * ce, cy = q.ty + q.dist * Math.sin(q.el); let n = 0; for (const b of W.blocks) { if (b === o.of || Math.abs(b.cx - x) < b.w / 2 + 2 && Math.abs(b.cy - y) < b.h / 2 + 2) { if (Math.abs(cx - b.cx) < b.w / 2 + 6 && Math.abs(cz - b.cy) < b.h / 2 + 6 && cy < b.top + 6) n += 3; continue; } for (let k = 0; k <= 10; k++) { const t = k / 10, px = cx + (tx - cx) * t, pz = cz + (tz - cz) * t, py = cy + (q.ty - cy) * t; if (Math.abs(px - b.cx) < b.w / 2 + 3 && Math.abs(pz - b.cy) < b.h / 2 + 3 && py < b.top + 2) { n += k < 2 ? 2 : 1; break; } } } for (const f of W.furniture) if (!f.r && f.z > 14 && Math.max(f.x - cx, cx - f.x - f.w, 0) + Math.max(f.y - cz, cz - f.y - f.h, 0) < 90) n += .4; for (const f of W.furniture) for (let k = 0; k <= 8; k++) { const t = k / 9, px = cx + (tx - cx) * t, pz = cz + (tz - cz) * t; if (cy + (q.ty * .2 - cy) * t < f.z && (f.r ? Math.hypot(px - f.cx, pz - f.cy) < f.r + 4 : px > f.x - 2 && px < f.x + f.w + 2 && pz > f.y - 2 && pz < f.y + f.h + 2)) { n += k < 2 ? 3 : 1; break; } }
    for (const f of W.fixed) { if (o.not === f.id || Math.hypot(f.x - x, f.y - y) < Math.max(f.W, f.T) * .6) continue; const P = domPoly(f); for (let k = 0; k <= 16; k++) { const t = k / 18, px = cx + (tx - cx) * t, pz = cz + (tz - cz) * t; if (cy + (q.ty - cy) * t < f.H && pointInPoly(px, pz, P)) { n += f.W > 60 ? 4 : k < 3 ? 2 : .6; break; } } } return n; };
  const a0 = o.az0 == null ? cam.az : o.az0, fa = Math.atan2(dir[1], dir[0]); for (const side of [1, -1]) for (const turn of [.0, .35, -.35, .7]) for (const far of [1, 1.35]) { const phi = fa + side * (Math.PI / 2 - turn), az = Math.PI / 2 - phi, off = Math.abs(Math.atan2(Math.sin(az - a0), Math.cos(az - a0))); const q = { tx: x, ty: H * (o.up || .42), tz: y, dist: (38 + H * 2.15) * tall * far * (o.far || 1), az: a0 + Math.atan2(Math.sin(az - a0), Math.cos(az - a0)), el: o.el || .17 }; out.push({ q, bad: blocked(q, x, y) * 3 + Math.max(0, off - 1.5) * 4 + off * .5 + Math.abs(turn) * .4 + (far > 1 ? .2 : 0) }); }
  const best = out.sort((a, b) => a.bad - b.bad)[0]; return o.must && best.bad > 5 ? null : best.q;
}
// The run has already been played through once in silence, so the camera can be standing in the right place before anything happens there.
function planShots(S0) {
  const L = [], W = G.W, goal = S0.hits.length === W.targets.length && !S0.oops ? S0.hits[S0.hits.length - 1].t : -1, dirOf = d => d ? [Math.cos(d.a) * d.s, Math.sin(d.a) * d.s] : [1, 0];
  for (const e of S0.events) {
    if (e.type === 'crush') { const b = e.b, d = e.i >= 0 ? S0.d[e.i] : null, H = Math.max(b.top, d ? Math.min(d.H * .85, 130) : 0, Math.max(b.w, b.h) * .5), mid = d ? Math.min(.5, 12 / Math.max(12, Math.hypot(b.cx - d.x, b.cy - d.y)) + .22) : 0; L.push({ t: e.t, b, x: b.cx + (d ? (d.x - b.cx) * mid : 0), y: b.cy + (d ? (d.y - b.cy) * mid : 0), H, dir: [e.dx, e.dy], w: b.top * Math.sqrt(b.w * b.h) * (b.job ? 1.6 : .7) * (b.boom ? 3 : 1) * (Math.abs(e.t - goal) < .05 ? 5 : 1) }); }
    else if (e.type === 'giant') { const d = S0.d[e.i], f = e.f, c = dirOf(d); L.push({ t: e.t + .5 * Math.sqrt(f.H / 8) * .5, x: f.x + c[0] * f.H * .3, y: f.y + c[1] * f.H * .3, not: f.id, H: f.H, dir: c, w: f.H * f.H * (f.job ? 1 : .8) * (S0.hitSet.has(f.id) && Math.abs(S0.hits.find(h => h.id === f.id).t - goal) < .05 ? 4 : 1), long: 1 }); }
    else if (e.type === 'wheel') L.push({ t: e.t, x: e.r.x + Math.cos(e.r.a) * e.r.dir * 20, y: e.r.y + Math.sin(e.r.a) * e.r.dir * 20, H: e.r.r * 2, dir: [Math.cos(e.r.a) * e.r.dir, Math.sin(e.r.a) * e.r.dir], w: 4000, long: 1 }); else if (e.type === 'splash' && e.sea) L.push({ t: e.t, x: e.x, y: e.y, H: 50, dir: dirOf(S0.d[e.i]), w: 1500 });
  }
  L.sort((a, b) => b.w - a.w); const got = []; for (const q of L) { const H = q.H, p = paceOf(H), pre = (q.long ? .9 : 1.15) * p, post = (q.long ? 1.9 : 1.25) * p; if (got.length > 4 || q.w < 260) break; if (got.some(g => q.t - pre < g.t1 + .9 * p && q.t + post > g.t0 - .9 * p)) continue;
    if (H > 200) { // the last one: first from the far end of town, looking up at it, and then from the air
      const land = S0.events.find(e => e.type === 'crush' && e.t > q.t - 1), t = land ? land.t : q.t; got.push({ t, t0: t - 3.6 * p, t1: t - .5 * p, pose: { tx: 133, ty: 58, tz: 210, dist: 170, az: cam.az + .16, el: .045, k: 9 }, H, cut: 1 }, { t, t0: t - .5 * p, t1: t + 2.6 * p, pose: { tx: 132, ty: 16, tz: 200, dist: 520 * (camera.aspect < 1 ? 1.5 : 1), az: cam.az - .8, el: .2, k: 9 }, H, cut: 1 }); continue; }
    const pose = streetPose(q.x, q.y, H, q.dir, { az0: got.length ? got[got.length - 1].pose.az : G.room === 'breakout' ? -.4 : cam.az, not: q.not, of: q.b, must: 1 }); if (!pose) continue; got.push({ t: q.t, b: q.b, t0: q.t - pre, t1: q.t + post, pose: { ...pose, k: 5.5 }, H }); }
  return got.sort((a, b) => a.t0 - b.t0);
}
const LOOK = { breakout: { tx: 168, ty: 24, tz: 86, dist: 132, az: -1.32, el: .13 }, last: { tx: 138, ty: 74, tz: 130, dist: 250, az: -.34, el: .09 } };
// The first look at a place is from the pavement, where the buildings are the size they are. Then up, and there's the board.
function flyIn() {
  if (!G.W.wide || REDUCE || SAVE.settings.follow === false) return; const B = [...G.W.blocks.filter(b => b.job), ...G.W.blocks, ...G.W.fixed.map(f => ({ cx: f.x, cy: f.y, top: f.H }))], b = B.sort((a, c) => (c.job ? 1 : 0) - (a.job ? 1 : 0) || c.top - a.top)[0]; if (!b) return;
  const H = Math.max(24, Math.min(90, b.top || b.H)), p = streetPose(b.cx, b.cy, H, [1, 0], { az0: cam.az - .5, el: .1, up: .5, far: Math.max(1.05, (b.w ? Math.max(b.w, b.h) : 0) / H * .78) }); p.dist = Math.min(p.dist, 230); if (LOOK[G.room]) Object.assign(p, LOOK[G.room]); G.fly = { t: 0, T: 3.1, from: p, to: { ...G.home } }; $('labels').classList.add('away'); stepFly(0);
}
function stepFly(dt) {
  const F = G.fly; F.t += dt; const u = Math.min(1, Math.max(0, (F.t - .55) / (F.T - .55))), e = u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2, a = F.from, b = F.to, L = (k, q = e) => a[k] + (b[k] - a[k]) * q; cam.tx = L('tx'); cam.ty = L('ty'); cam.tz = L('tz'); cam.el = L('el'); cam.dist = Math.exp(Math.log(a.dist) + (Math.log(b.dist) - Math.log(a.dist)) * e); cam.az = a.az + (1 - e) * Math.min(.55, F.t) * .12 + Math.atan2(Math.sin(b.az - a.az), Math.cos(b.az - a.az)) * e; lens(FOV0 + 16 * (1 - e), 1); applyCamera(); if (u >= 1) endFly();
}
function endFly() { if (!G || !G.fly) return; const b = G.fly.to; G.fly = null; lens(FOV0, 1); Object.assign(cam, { tx: b.tx, ty: b.ty, tz: b.tz, dist: b.dist, az: b.az, el: b.el }); applyCamera(); $('labels').classList.remove('away'); }
function lens(f, k) { const v = camera.fov + (f - camera.fov) * k; if (Math.abs(v - camera.fov) < .005) return; camera.fov = v; camera.updateProjectionMatrix(); }
// The director: rides along with whatever is falling, flying or rolling
function direct(dt) {
  const D = G.dir; if (!D || D.user || !SAVE.settings.follow) return;
  D.t += dt; let goal, k = 2.7; const shot = D.shots && G.mode === 'run' && G.sim && D.shots.find(q => G.sim.t >= q.t0 && G.sim.t < q.t1);
  if (shot) { goal = { ...shot.pose, az: shot.pose.az + Math.sin(D.t * .5) * .05 }; D.pos = null; if (!shot.on) { shot.on = true; D.vx = D.vz = 0; if (shot.cut) { Object.assign(cam, { tx: goal.tx, ty: goal.ty, tz: goal.tz, dist: goal.dist, az: goal.az, el: goal.el }); lens(FOV0 + 16, 1); } } }
  else if (D.focus && D.t < D.focus.until) goal = { ...D.focus.pose };
  else if (D.out) goal = D.out;
  else {
    let x = 0, y = 0, z = 0, w = 0, tallest = D.tall || 0; const pts = [];
    if (G.sim) {
      for (const d of G.sim.d) if (d.st === 1 || d.st === 4) { tallest = Math.max(tallest, d.H); pts.push([d.fx != null ? d.fx : d.x, d.st === 4 ? d.fz : d.z, d.fx != null ? d.fy : d.y, 1]); }
      for (const b of G.sim.rollers) if (b.moving && Math.hypot(b.vx, b.vy) + Math.abs(b.vz) > 25) { pts.push([b.x, b.z, b.y, b.thrown ? 4 : 1.5]); if (b.k === 'wheel') tallest = Math.max(tallest, b.r * 2); }
    }
    if (!pts.length) { if (!D.pos) return; pts.push([...D.pos, 1]); }
    for (const p of pts) { x += p[0] * p[3]; y += p[1] * p[3]; z += p[2] * p[3]; w += p[3]; } x /= w; y /= w; z /= w;
    let spread = 0; for (const p of pts) spread = Math.max(spread, Math.hypot(p[0] - x, p[2] - z));
    if (D.pos) { const v = Math.min(1, dt * 3); D.vx += ((x - D.pos[0]) / Math.max(dt, .001) - D.vx) * v * .5; D.vz += ((z - D.pos[2]) / Math.max(dt, .001) - D.vz) * v * .5; }
    D.pos = [x, y, z]; const lead = .3, tall = camera.aspect < 1 ? 1.45 : 1.05, cl = v => Math.max(-45, Math.min(45, v * lead));
    D.tall = tallest = Math.max(8, tallest - dt * 14); // stand back from the big ones
    const wd = G.W.wide, [bx0, by0, bx1, by1] = G.W.bounds, in2 = (v, a, b) => G.town ? Math.max(a, Math.min(b, v)) : v; // whatever rolls off the board, the board is the star
    goal = { tx: in2(x + cl(D.vx), bx0 + 20, bx1 - 20), ty: Math.max(G.town ? 4 : -99, y + 4 + (tallest - 8) * .22), tz: in2(z + cl(D.vz), by0 + 20, by1 - 20), dist: Math.min(G.home.dist, (wd ? 92 + spread * 2.3 + (tallest - 8) * 2.9 : 150 + spread * 2.7 + (tallest - 8) * 3.5) * tall), az: D.az0 + Math.sin(D.t * .38) * .4, el: wd ? .44 : .62 };
    if ((D.look = (D.look || 0) - dt) <= 0) { D.look = .25; D.up = hidden3(goal) ? hidden3({ ...goal, el: .92 }) ? .6 : .32 : 0; }
    goal.el += D.up || 0;
  }
  if (goal.k) k = goal.k; if (G.W.wide) lens(FOV0 + (D.out ? 0 : shot ? 16 : 10), 1 - Math.exp(-dt * 2.4));
  const a = 1 - Math.exp(-dt * k), b = 1 - Math.exp(-dt * k * .7);
  cam.tx += (goal.tx - cam.tx) * a; cam.ty += (goal.ty - cam.ty) * a; cam.tz += (goal.tz - cam.tz) * a; cam.dist += (goal.dist - cam.dist) * b; cam.az += Math.atan2(Math.sin(goal.az - cam.az), Math.cos(goal.az - cam.az)) * b; cam.el += (goal.el - cam.el) * b;
  applyCamera();
}

// ---------- phone help ----------
const TOUCH = !!(window.matchMedia && matchMedia('(hover: none) and (pointer: coarse)').matches);
const IOS = /iP(hone|od|ad)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const HOMEAPP = !!SHELL || navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
// A small tap you can feel. Android vibrates; on iPhones, flipping a native switch gives the system tick (iOS 18 and on);
// the app has the real thing, so there you also feel every domino land.
const buzz = (() => {
  let lab = null, last = 0;
  return (ms = 8, kind = 'tap') => {
    if (!SAVE.settings.haptics || (kind === 'fall' && !SHELL)) return; const now = performance.now(); if (now - last < 28) return; last = now;
    try {
      if (SHELL) { SHELL.haptic.postMessage({ kind, ms }); return; }
      if (navigator.vibrate) { navigator.vibrate(ms); return; }
      if (!IOS) return;
      if (!lab) { lab = document.createElement('label'); lab.setAttribute('aria-hidden', 'true'); lab.style.cssText = 'position:fixed;left:-99px;top:0;opacity:0;pointer-events:none'; const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.tabIndex = -1; lab.append(i); document.body.append(lab); }
      lab.click();
    } catch (er) { /* no haptics here */ }
  };
})();
// A fingertip hides about five dominoes, so while one is down a loupe shows what's under it, close up.
const LOUPE = { size: 132, cam: new T3.PerspectiveCamera(30, 1, 4, 3000), at: null, on: false };
function loupeWanted() { return !!(LOUPE.at && gesture && (gesture.type === 'stroke' || gesture.type === 'aim' || gesture.type === 'drag') && G.mode === 'edit' && CH / (2 * cam.dist * Math.tan(camera.fov * Math.PI / 360)) < 3.4); }
function drawLoupe() {
  const el = $('loupe'), want = loupeWanted(); if (!want) { if (LOUPE.on) { el.hidden = true; LOUPE.on = false; } LOUPE.last = null; LOUPE.hx = LOUPE.hy = 0; LOUPE.spot = -1; return; }
  const [sx, sy] = LOUPE.at; let p = gesture.type === 'stroke' && gesture.L !== 'g' ? [...(planeAt(sx, sy, gesture.z) || [0, 0]), gesture.z] : floorPoint(sx, sy); if (gesture.type === 'aim') { const a = G.gadgets[gesture.gi].aim; if (a) p = a; } if (!p) { el.hidden = true; return; }
  const S = LOUPE.size, pr = renderer.getPixelRatio(), c = LOUPE.cam, el2 = Math.max(.75, cam.el), d = 118, ce = Math.cos(el2);
  c.position.set(p[0] + d * Math.sin(cam.az) * ce, p[2] + d * Math.sin(el2), p[1] + d * Math.cos(cam.az) * ce); c.lookAt(p[0], p[2] + 2, p[1]); c.updateMatrixWorld();
  if (el.width !== Math.round(S * pr)) el.width = el.height = Math.round(S * pr);
  const arcs = R.topOutlines.visible; renderer.setViewport(0, 0, S, S); renderer.setScissor(0, 0, S, S); renderer.setScissorTest(true); renderer.render(scene, c); renderer.setScissorTest(false); renderer.setViewport(0, 0, CW, CH); R.topOutlines.visible = arcs;
  const x = el.getContext('2d'), w = el.width; x.drawImage(cv, 0, cv.height - w, w, w, 0, 0, w, w);
  // beside or above the finger, never where the line is heading
  const L0 = LOUPE.last || [sx, sy], hx = LOUPE.hx = (LOUPE.hx || 0) * .9 + (sx - L0[0]), hy = LOUPE.hy = (LOUPE.hy || 0) * .9 + (sy - L0[1]), hl = Math.hypot(hx, hy) || 1; LOUPE.last = [sx, sy];
  const spots = [[sx - S / 2, sy - S - 44, 0, -1], [sx - S - 48, sy - S * .72, -1, 0], [sx + 48, sy - S * .72, 1, 0]], cost = ([a, b, dx, dy], i) => (hx * dx + hy * dy) / hl * 1.2 + (a < 6 || a + S > CW - 6 || b < 6 ? 3 : 0) + (i === LOUPE.spot ? -.6 : 0) + (i ? (dx * (sx - CW / 2) > 0 ? .25 : 0) : 0);
  let bi = 0; spots.forEach((s, i) => { if (cost(s, i) < cost(spots[bi], bi)) bi = i; }); LOUPE.spot = bi;
  LOUPE.x = LOUPE.on ? LOUPE.x + (spots[bi][0] - LOUPE.x) * .25 : spots[bi][0]; LOUPE.y = LOUPE.on ? LOUPE.y + (spots[bi][1] - LOUPE.y) * .25 : spots[bi][1]; const lx = LOUPE.x, ly = Math.max(6, LOUPE.y);
  el.style.transform = `translate(${Math.max(8, Math.min(CW - S - 8, lx)).toFixed(1)}px, ${ly.toFixed(1)}px)`; if (!LOUPE.on) { el.hidden = false; LOUPE.on = true; }
}
// Zoomed in and dragging toward the edge: the room slides along under the finger
function edgePan(dt) {
  if (!LOUPE.at || !gesture || !/^(stroke|drag|aim)$/.test(gesture.type) || G.mode !== 'edit' || cam.dist > G.home.dist * .86) return;
  const [sx, sy] = LOUPE.at, a = clearArea(), l = (a[0] + 1) / 2 * CW + 34, r = (a[1] + 1) / 2 * CW - 34, t = (1 - a[3]) / 2 * CH + 34, b = (1 - a[2]) / 2 * CH - 34;
  const vx = sx < l ? l - sx : sx > r ? r - sx : 0, vy = sy < t ? t - sy : sy > b ? b - sy : 0; if (!vx && !vy) return;
  const k = dt * 5; panBy([sx, sy], [sx + Math.max(-40, Math.min(40, vx)) * k, sy + Math.max(-40, Math.min(40, vy)) * k]); moveTo(sx, sy, null);
}
// Keep it smooth and cool: skip frames when nothing is moving, and drop resolution if the phone can't keep up
const PACE = { busy: 0, n: 0, slow: 0, fast: 0, max: Math.min(TOUCH ? 2.5 : 2, window.devicePixelRatio || 1), pr: 0 };
for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'keydown', 'wheel', 'gesturechange']) window.addEventListener(ev, () => { PACE.busy = performance.now(); }, { capture: true, passive: true });
function setPR(v) { PACE.pr = v; renderer.setPixelRatio(v); if (CW) renderer.setSize(CW, CH, false); }
function pace(raw) {
  if (raw > .15 || document.hidden) return; // a hitch or a pause, not a trend
  if (raw > .0245) PACE.slow++; else PACE.slow = Math.max(0, PACE.slow - 1);
  if (PACE.slow > 45 && PACE.pr > 1) { PACE.slow = 0; setPR(Math.max(1, PACE.pr - .4)); if (PACE.pr < 1.8 && sun.shadow.mapSize.x > 1024) { sun.shadow.mapSize.set(1024, 1024); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } shadeFor = .5; } }
}

// ---------- picking ----------
const _ndc = new T3.Vector2();
function rayFrom(sx, sy) { _ndc.set(sx / CW * 2 - 1, -(sy / CH) * 2 + 1); raycaster.setFromCamera(_ndc, camera); return raycaster; }
function floorPoint(sx, sy) {
  const hits = rayFrom(sx, sy).intersectObjects([...R.pick, R.furn], true);
  for (const h of hits) {
    const L = h.object.userData.layer;
    if (!L) return null; // furniture side or a surface you can't build on
    if (L !== 'g' || h.object.userData.flat || (h.face && h.face.normal.y > 0.5)) return [h.point.x, h.point.z, h.point.y, L];
  }
  return null;
}
function planeAt(sx, sy, y) {
  const rc = rayFrom(sx, sy), o = rc.ray.origin, d = rc.ray.direction;
  if (Math.abs(d.y) < 1e-4) return null;
  const t = (y - o.y) / d.y; if (t < 0) return null;
  return [o.x + d.x * t, o.z + d.z * t];
}
function toScreen(x, y3, z) { _v.set(x, y3, z).project(camera); return [(_v.x + 1) / 2 * CW, (1 - _v.y) / 2 * CH, _v.z]; }

// ---------- state & HUD ----------
function wipe(color, mid) { // a circle of the next room's colour closes over the screen, then opens
  const w = $('wipe'); if (REDUCE) { mid(); return; }
  w.style.background = color; w.classList.remove('open'); w.classList.add('shut');
  setTimeout(() => { mid(); requestAnimationFrame(() => requestAnimationFrame(() => { w.classList.remove('shut'); w.classList.add('open'); setTimeout(() => w.classList.remove('open'), 450); })); }, 330);
}
function goRoom(id) { const t = THEME[roomOf(id)] || THEME.house; Sfx.s('click', .3); wipe(t.bg, () => openRoom(id)); }
const SEEN = {}; // places you've already had the first look at
function openRoom(id, lesson) {
  stopLesson(); unstash(); if (lesson) stash(id);
  const day = id === 'day' ? today() : null, house = isHouse(id) && id, room = roomOf(id), sandbox = house || id.startsWith(FREE); DAY.on = day; // sandbox: no goal, plenty of parts
  if (day && (!SAVE.day || SAVE.day.n !== day.n)) { for (const k of PARTS) delete SAVE.layouts['day' + k]; SAVE.day = { n: day.n, best: 0, done: 0 }; } // yesterday's build is cleared away
  const moon = !!day && day.rule === 'moon'; setGravity(moon ? .3 : 1); FLOAT = moon ? .22 : 1;
  const W = house ? buildWorld(HOUSES[house], true) : buildWorld([room], false);
  let L = house ? null : levelDef(room); if (day && day.rule === 'few') L = { ...L, budget: fewFor(room) };
  if (day && day.rule === 'grow') W.grow = { f: 1.05, max: 2.4, on: true }; if (moon) W.pace *= 1.5;
  if (sandbox) { W.toolbox = { ...SANDBOX_TOOLBOX }; W.ordered = false; }
  const savedProps = sandbox && SAVE.layouts[id + ':props'];
  const props = W.props.map((p, i) => savedProps && savedProps[i] ? { ...p, x: savedProps[i][0], y: savedProps[i][1], a: savedProps[i][2], L: savedProps[i][3] === 'g' || W.tops[savedProps[i][3]] ? savedProps[i][3] : p.L } : { ...p });
  const layout = heavy(unpackLayout(SAVE.layouts[id]), W.skin);
  const bolts = sandbox ? [] : boltedGadgets(W), aims = SAVE.layouts[id + ':aim'] || []; bolts.forEach((g, i) => { if (aims[i]) { g.aim = aims[i].slice(); faceAim(g); } });
  const gadgets = bolts.concat(unpackGad(SAVE.layouts[id + ':gad']).filter((g, i, all) => all.slice(0, i).filter(o => o.k === g.k).length < (W.toolbox[g.k] || 0)));
  for (const g of gadgets) if (GADGETS[g.k].kind === 'launcher') {
    if (!g.aim) g.aim = [g.x + Math.cos(g.a) * 100, g.y + Math.sin(g.a) * 100, null];
    if (g.aim[2] == null) { const t = W.targets.find(t => Math.hypot(t.x - g.aim[0], t.y - g.aim[1]) < 4); g.aim = t ? snapAim(W, t.x, t.y, t.mounted ? t.z0 : t.base).aim : [g.aim[0], g.aim[1], layerZ(W, layerAt(W, g.aim[0], g.aim[1]), g.aim[0], g.aim[1])]; }
  }
  G = {
    id, room, house, sandbox, W, L, props, layout, gadgets, gadVer: 1, selGad: -1, gadType: Object.keys(W.toolbox)[0] || 'catapult',
    budget: sandbox ? 3000 : L.budget,
    undo: [], tool: 'build', mode: 'edit', sim: null,
    sel: new Set(), selProp: -1,
    nextG: layout.reduce((m, d) => Math.max(m, d.g || 0), 0) + 1,
    lastHits: null, spills: 0, time: 0, chk: null, miss: null, hint: 0, touched: false, warp: 1, home: { dist: 600 }, town: TOWN.has(room), cash: TOWN.has(room),
  };
  $('menu').hidden = true; $('game').hidden = false; $('app').dataset.room = room;
  $('t1').textContent = house ? 'Whole house' : L.name;
  $('t2').textContent = house ? 'No goal, no limit, every door open.' : sandbox ? 'Freestyle, no limits.' : day ? `Today: ${dayHow(day)}. ${L.goal.match(/^.*?[.!](?= |$)/)[0]}` : L.goal;
  resize();
  settleExtras(W, layout, gadgets); buildRoom3D(W, room); buildProps3D(); buildLabels(); buildPartsBox();
  TURN.key = ''; placeBox();
  $('hintBtn').hidden = !HINTS[room] || sandbox; $('resultCard').hidden = true; $('missBar').hidden = true; $('hintBox').hidden = true; $('colorPop').hidden = true;
  $('resNote').hidden = true; lesson = lesson || lessonFor(id); if (lesson) beginLesson(lesson);
  setTool('build'); updateHud(); hideAllBars(); buildTray();
  fitCamera(false); if (moon && !W.wide) space(R.group); for (const s of R.sides) s.h = null; updateWalls(1); FOLK.aside(layout, gadgets); if (!lesson && W.wide && !SEEN[room]) { SEEN[room] = 1; flyIn(); } else $('labels').classList.remove('away');
  scheduleCheck(0);
  Music.setMood('build');
  if (sandbox && !SAVE.settings.marbleTip) { SAVE.settings.marbleTip = 1; setTimeout(() => { if (G && G.id === id && G.mode === 'edit') toast('Tap the marble to start your chain somewhere else.'); }, 900); }
}
function buildLabels() {
  const host = $('labels'); host.innerHTML = ''; R.notes = [];
  const add = cls => { const el = document.createElement('div'); el.className = 'tlabel ' + (cls || ''); host.append(el); return el; };
  for (const o of R.targets) { if (o.t.quiet) continue; o.label = add(); }
  if (!G.sandbox) for (const b of [...G.W.blocks, ...G.W.fixed]) if (b.keep) { const el = add('keep'); el.textContent = b.label; R.notes.push({ el, x: b.cx != null ? b.cx : b.x, y: b.cy != null ? b.cy : b.y, z: b.z1 != null ? b.z1 : b.z + b.H }); }
  R.tag = add('size'); R.tag.hidden = true;
}
// what a label says: the thing's name, and in the big worlds how tall a domino has to be to flatten it
const targetText = o => (o.order ? o.order + '. ' : '') + o.t.label + (o.t.virtual && G.W.unit > 1 || (o.t.virtual && G.W.grow) ? ` <i>${fmtSize(o.t.need * G.W.unit, true)}</i>` : '');
// the newest domino's size, riding along above it while you draw
function sizeTag() {
  const el = R.tag, d = gesture && gesture.type === 'stroke' && (G.W.unit > 1 || G.W.grow) && gesture.stroke.placed.length ? G.layout[gesture.stroke.placed[gesture.stroke.placed.length - 1]] : null; if (!el) return;
  if (d) { G.tagD = d; G.tagT = .9; } else if (G.tagT > 0) G.tagT -= 1 / 60; const t = G.tagT > 0 && G.tagD; el.hidden = !t || G.mode !== 'edit'; if (el.hidden) return;
  const H = hOf(t), [sx, sy] = toScreen(t.x, layerZ(G.W, t.L, t.x, t.y) + H + 3, t.y), txt = fmtSize(H * G.W.unit, false); if (el.textContent !== txt) el.textContent = txt;
  el.style.opacity = Math.min(1, G.tagT * 3); el.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -100%)`;
}
function closeRoom(home) {
  if (G) { saveLayout(); if (G.id !== 'day') MENU.house = home === true ? 'house' : houseOf(G.id); }
  wipe(THEME[MENU.house].bg, () => { G = null; DAY.on = null; setGravity(1); FLOAT = 1; Sfx.rolling(0); $('game').hidden = true; $('menu').hidden = false; $('labels').innerHTML = ''; Music.setMood('menu'); openMenu(); });
}
function saveLayout() {
  if (!G) return;
  SAVE.layouts[G.id] = packLayout(G.layout);
  SAVE.layouts[G.id + ':gad'] = packGad(G.gadgets); if (G.W.bolted.length && !G.sandbox) SAVE.layouts[G.id + ':aim'] = G.gadgets.filter(g => g.lock).map(g => g.aim.map(r1));
  if (G.sandbox) SAVE.layouts[G.id + ':props'] = G.props.map(p => [p.x, p.y, p.a, p.L || 'g']);
  persist();
}
function pushUndo() {
  G.undo.push({ layout: G.layout.map(d => ({ ...d })), props: G.props.map(p => ({ ...p })), gadgets: G.gadgets.map(g => ({ ...g, aim: g.aim && g.aim.slice() })) });
  if (G.undo.length > 60) G.undo.shift();
}
function undo() {
  if (G.mode !== 'edit' || !G.undo.length) return;
  const u = G.undo.pop(); G.layout = u.layout; G.props = u.props; G.gadgets = u.gadgets;
  G.sel.clear(); G.selProp = -1; G.selGad = -1; Sfx.s('click', .25, .9); changed();
}
function changed() { G.lastHits = null; settleExtras(G.W, G.layout, G.gadgets); WRECK.aside(); FOLK.aside(G.layout, G.gadgets); G.gadVer++; G.touched = true; setMiss(null); updateHud(); updateSelBar(); buildTray(); saveLayout(); scheduleCheck(140); }
function gadLeft(k) { return (G.W.toolbox[k] || 0) - G.gadgets.filter(g => g.k === k && !g.lock).length; }

// ---------- the silent check: what's linked, and where falling dominoes will land ----------
let chkTimer = 0;
function scheduleCheck(ms) {
  clearTimeout(chkTimer); if (G) G.pre = null;
  chkTimer = setTimeout(() => {
    if (!G || G.mode !== 'edit' || (gesture && gesture.type === 'stroke')) return;
    if (G.layout.length > 700) { G.chk = null; updateHud(); return; }
    const s = dryRun(G.W, G.layout, G.props, G.gadgets, STEP); G.pre = G.W.wide ? s : null; // kept for the camera and the crowd, who need to know what's coming
    G.chk = { loose: s.mine.map(d => d.st === 0), n: s.mine.filter(d => d.st === 0).length, win: !G.sandbox && !s.oops && s.hits.length === G.W.targets.length && !orderProblem(s.hits), oops: s.oops && s.oops.id, will: new Set(s.hitSet), hits: s.hits.length, land: s.mine.map((d, i) => d.st === 5 ? [d.fx, d.lz, d.fy, i] : null).filter(Boolean), fired: s.gad.filter(g => g.fired >= 0).length };
    drawMarks(); updateHud();
  }, ms);
}
function drawMarks() { // crosses where dominoes that tumble off a tabletop come down
  while (R.marks.children.length) { const c = R.marks.children[0]; c.geometry.dispose(); R.marks.remove(c); }
  if (!G.chk) return;
  for (const [x, z, y] of G.chk.land.slice(0, 40)) {
    const m = new T3.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .95, depthWrite: false, toneMapped: false });
    for (const a of [Math.PI / 4, -Math.PI / 4]) { const b = new T3.Mesh(new T3.PlaneGeometry(8, 1.5), m); b.rotation.x = -Math.PI / 2; b.rotation.z = a; b.position.set(x, z + .7, y); b.renderOrder = 4; R.marks.add(b); }
    const c = new T3.Mesh(new T3.RingGeometry(5.6, 6.6, 32), m); c.rotation.x = -Math.PI / 2; c.position.set(x, z + .7, y); c.renderOrder = 4; R.marks.add(c);
  }
}
function setMiss(m) { G.miss = m; $('missTag').hidden = !m; if (m) $('missTag').textContent = m.text; }

const ICON = {
  catapult: '<path d="M3 20h18M6 20l4-7M14 20l-4-7M4 16 20 6"/><circle cx="20" cy="5" r="2"/>',
  trebuchet: '<path d="M3 21h18M7 21l5-13 5 13M3 13 21 4"/><rect x="2" y="13" width="5" height="5" rx="1"/><circle cx="21" cy="4" r="1.6"/>',
  ramp: '<path d="M3 20h18L3 7z"/><circle cx="14" cy="9" r="2.4"/>',
  lift: '<path d="M5 21V3h14v18M8 14h8"/><path d="M12 3v8"/><circle cx="12" cy="10" r="0"/><path d="m9.5 19 2.5-3 2.5 3"/>',
  trampoline: '<path d="M3 13c5 4 13 4 18 0M5 14.5V20M19 14.5V20"/><circle cx="12" cy="5" r="2.4"/><path d="M12 9.5v3"/>',
  truck: '<path d="M4 17H2.5V7.5h11V17M13.5 10.500H18l3.500 3.200V17H20M9.500 17h5.600"/><circle cx="7" cy="17.500" r="2.400"/><circle cx="17.600" cy="17.500" r="2.400"/>',
  cracker: '<rect x="7.500" y="10.500" width="7" height="11" rx="1.500"/><path d="M7.500 14.500h7M11 10.500c0-3.500 3.500-1.500 4-4.500"/><path d="M17.500 1.800v2M21 5.800h-2M20.400 2.600l-1.300 1.300"/>',
};
const svg = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
function buildTray() {
  const t = $('tray'); if (!G) return;
  const kinds = Object.keys(G.W.toolbox).length, row = $('dockRow1'); row.classList.toggle('many', kinds > 3); row.classList.toggle('lots', kinds > 5); row.style.setProperty('--span', 9 - kinds);
  t.innerHTML = '';
  for (const k of Object.keys(G.W.toolbox)) {
    const left = gadLeft(k), b = document.createElement('button');
    b.className = 'part'; b.dataset.k = k; b.disabled = left <= 0; b.setAttribute('aria-pressed', String(G.tool === 'gadget' && G.gadType === k));
    b.setAttribute('aria-label', `${GADGETS[k].name}, ${left} left. Drag it into the room.`);
    b.innerHTML = svg(ICON[k]) + `<span>${GADGETS[k].name.replace('Pulley l', 'L').replace('Toy t', 'T')}</span>` + (G.sandbox ? '' : `<i>${left}</i>`);
    b.addEventListener('pointerdown', e => partDown(e, k, b));
    b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pickPart(k); } });
    t.append(b);
  }
}
function updateTray() { document.querySelectorAll('.part').forEach(b => b.setAttribute('aria-pressed', String(G && G.tool === 'gadget' && G.gadType === b.dataset.k))); }
function pickPart(k) { G.gadType = k; setTool('gadget'); updateTray(); toast(`Tap where the ${GADGETS[k].name.toLowerCase()} should go.`); }
// Drag a gadget straight out of the tray; it hangs just above the finger until you let go
function partDown(e, k, btn) {
  if (!G || G.mode !== 'edit' || gadLeft(k) <= 0) return;
  e.preventDefault(); const sx = e.clientX, sy = e.clientY, lift = e.pointerType === 'touch' ? 46 : 0; let live = null;
  const at = ev => { const r = cv.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top - lift]; };
  const move = ev => {
    if (ev.pointerId !== e.pointerId || !G) return;
    if (!live && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 10) return;
    const [x, y] = at(ev), fp = floorPoint(x, y);
    if (!live) { pushUndo(); setTool('move', true); live = { k, x: 0, y: 0, a: G.lastA != null ? G.lastA : homeAz() ? Math.PI / 2 : -Math.PI / 2, L: 'g', power: GADGETS[k].pdef, hid: true }; G.gadgets.push(live); G.selGad = G.gadgets.length - 1; btn.classList.add('out'); }
    live.hid = !fp; if (fp) { live.x = fp[0]; live.y = fp[1]; live.L = fp[3]; if (isLauncher(live)) { live.aim = defaultAim(live); faceAim(live); } }
    G.dragBad = !fp || !!placeGadgetProblem(G.W, G.layout, live, G.gadgets, live, G.props); G.gadVer++;
  };
  const up = ev => {
    if (ev.pointerId !== e.pointerId) return;
    window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); btn.classList.remove('out');
    if (!G) return;
    if (!live) { if (ev.type === 'pointerup') pickPart(k); return; }
    const bad = G.dragBad || live.hid; G.dragBad = false;
    if (bad) { const u = G.undo.pop(); G.gadgets = u.gadgets; G.selGad = -1; const away = live.hid; changed(); setTool('build'); if (!away) { toast("There isn't room for it there."); Sfx.s('click', .3, .5); } return; }
    Sfx.s('thud', .4); changed(); updateSelBar();
  };
  window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
}

function updateHud() {
  if (!G) return;
  const n = G.layout.length, left = G.budget - n;
  $('cntN').textContent = G.sandbox ? n : left; $('cntL').textContent = G.sandbox ? 'out' : 'left';
  $('count').classList.toggle('empty', !G.sandbox && left <= 0);
  const loose = SAVE.settings.loose && G.chk && n ? G.chk.n : 0, lk = $('link');
  lk.hidden = !n || !G.chk || !SAVE.settings.loose; lk.textContent = loose ? `${loose} not linked` : 'all linked'; lk.classList.toggle('bad', !!loose);
  if (!G.sandbox) {
    const m = marksOf(G.id), D = DAY.on && SAVE.day; $('goals').innerHTML = '';
    (D ? [[D.done, 'Today\'s topple']] : [[m.job, 'Finish the job'], [m.all, `Topple ${G.L.chain} in one run`], [m.bonus, TRICKS[G.L.bonus].name]]).forEach(([on, txt]) => { const s = document.createElement('span'); s.className = on ? 'on' : ''; s.innerHTML = '<b></b>'; s.append(txt); $('goals').append(s); });
  }
  $('goals').hidden = G.sandbox; { const g = G.W.grow && !(DAY.on && DAY.on.rule === 'grow') && G.W.grow, b = $('growBtn'); b.hidden = !g; $('colorBtn').hidden = !!g; if (g) { // when growing is the day's twist, there's no turning it off
      b.setAttribute('aria-pressed', String(g.on)); b.lastElementChild.textContent = g.on ? 'Growing' : 'Same size'; b.disabled = G.mode !== 'edit'; } }
  const busy = G.mode !== 'edit';
  $('dock').classList.toggle('busy', busy); document.querySelectorAll('.tool, .part').forEach(b => { if (busy) b.disabled = true; else if (b.classList.contains('tool')) b.disabled = false; else b.disabled = gadLeft(b.dataset.k) <= 0; });
  $('clearBtn').disabled = RUNNING.includes(G.mode) || nothingOut();
  $('undoBtn').disabled = busy || !G.undo.length; $('prevBtn').disabled = busy; $('runBtn').disabled = busy;
  $('runBtn').classList.toggle('ready', !busy && !!(G.chk && G.chk.win));
  coach();
}
// A nudge for the first two rooms: always the one next thing to do
function coach() {
  let t = '';
  if (G && G.mode === 'edit' && !marksOf(G.id).job && G.chk) {
    const n = G.layout.length, g = G.gadgets[0];
    if (G.id === 'playroom') t = !n ? 'Drag from the marble to the block tower to lay a line.' : G.chk.win ? 'It reaches. Press Topple!' : G.chk.n ? 'Pale dominoes won\'t fall. Start on the last linked one and drag to close the gap.' : 'Carry on: start on the last domino and drag to the tower.';
    else if (G.id === 'bedroom') t = g && !lockedTarget(g) && !G.gadgets.some(o => o.k === 'trampoline') ? 'Drag the ring onto the bell to aim.' : G.chk.win ? 'That will do it. Press Topple!' : !n ? 'The bell is too high for a line, but not for that catapult. Lay a line from the marble into it.' : G.chk.n ? 'Pale dominoes won\'t fall. Start on the last linked one and drag to close the gap.' : 'Keep going until the line runs into the catapult.';
    else if (G.id === 'breakout') t = !n ? 'Drag from the marble to the wall. Watch the size of each domino.' : G.chk.win ? 'That\'s big enough. Press Topple!' : G.chk.n ? 'Pale dominoes won\'t fall. Start on the last linked one and carry on.' : 'Carry on to the wall. It takes a domino 30 cm tall.';
    else if (G.id === 'terrace') t = !n ? 'Draw straight up from the marble, through all the houses.' : G.chk.win ? 'That\'s all ten. Press Topple!' : G.chk.n ? 'Pale slabs won\'t fall. Start on the last linked one and carry on.' : 'Now round the corner. Markers turn green on the houses you\'ll hit.';
  }
  if (LESSON.on) t = '';
  const c = $('coach'); if (c.textContent !== t) c.textContent = t; c.hidden = !t || !$('selBar').hidden;
}
function currentHits() { if (G.sim && G.mode !== 'edit' && G.mode !== 'rewind') return G.sim.hits; return G.lastHits; }

let toastTimer = 0;
function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 2600);
}
function setTool(t, auto) {
  G.tool = t; G.autoMove = !!auto; G.sel.clear(); G.selProp = -1; G.selGad = -1; G.gadVer++;
  if (t === 'gadget') { const avail = Object.keys(G.W.toolbox).find(k => gadLeft(k) > 0); if (avail && gadLeft(G.gadType) <= 0) G.gadType = avail; }
  document.querySelectorAll('.tool').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tool === t)));
  updateTray(); updateSelBar();
}
function updateSelBar() {
  const bar = $('selBar');
  if (!G || G.mode !== 'edit' || G.tool !== 'move' || (!G.sel.size && G.selProp < 0 && G.selGad < 0)) { bar.hidden = true; $('powBox').hidden = true; if (G) coach(); return; }
  bar.hidden = false; $('coach').hidden = true;
  $('powBox').hidden = G.selGad < 0 || isLauncher(G.gadgets[G.selGad]);
  $('selTxt').classList.remove('warn');
  if (G.selGad >= 0) {
    const g = G.gadgets[G.selGad];
    if (isLauncher(g)) { const st = aimStatus(g); $('selTxt').textContent = st.text; $('selTxt').classList.toggle('warn', st.bad); }
    else { $('selTxt').textContent = ''; $('powLab').textContent = GADGETS[g.k].label; $('powVal').textContent = GADGETS[g.k].fmt(g.power); }
    $('flipBtn').hidden = true; $('testBtn').hidden = GADGETS[g.k].kind === 'ramp' || GADGETS[g.k].kind === 'tramp'; $('delBtn').hidden = !!g.lock;
  } else if (G.selProp >= 0) {
    $('selTxt').textContent = G.props[G.selProp].k === 'marble' ? 'Starting marble' : 'Toilet roll';
    $('flipBtn').hidden = true; $('testBtn').hidden = true; $('delBtn').hidden = true;
  } else {
    $('selTxt').textContent = G.sel.size === 1 ? '1 domino' : `${G.sel.size} dominoes`;
    $('flipBtn').hidden = false; $('testBtn').hidden = false; $('delBtn').hidden = false;
  }
}
function hideAllBars() { $('playBar').hidden = true; $('spillBar').hidden = true; updateSelBar(); }

let CW = 0, CH = 0, FOV0 = 28; // the lens you build with; runs use a wider one
function resize() {
  const r = $('stage').getBoundingClientRect(), was = CW > CH * 1.05;
  CW = r.width; CH = r.height;
  if (!CW || !CH) return;
  renderer.setSize(CW, CH, false);
  camera.aspect = CW / CH; camera.fov = FOV0 = CW < CH ? 34 : 28; camera.updateProjectionMatrix();
  if (G && R && R.ready) { const turned = was !== (CW > CH * 1.05); placeBox(); const moved = Math.abs(cam.dist / G.home.dist - 1) > .03 || Math.hypot(cam.tx - G.home.tx, cam.tz - G.home.tz) > 6; if (G.mode === 'edit' && (turned || !moved)) fitCamera(!turned); } else if (!G && MENU.on) fitMenu();
}

// ---------- per-frame scene update ----------
function updateTargets(hits, playing) {
  const now = G ? G.time : performance.now() / 1000;
  let lampOff = false, tvOn = false, nHit = 0; const tags = []; R.hits = {}; R.age = {};
  if (hits) for (const h of hits) { R.hits[h.id] = h.t; R.age[h.id] = G && G.sim ? Math.max(0, G.sim.t - h.t) : 9; }
  for (const o of R.targets) {
    const h = hits && hits.find(x => x.id === o.t.id);
    const age = h && G && G.sim ? Math.max(0, G.sim.t - h.t) : (h ? 9 : 0);
    if (h) nHit++;
    if (h && o.kind === 'switch') lampOff = true;
    if (h && o.kind === 'remote') tvOn = true;
    const p = (now * .8 + o.t.x * .01) % 1;
    o.ring.visible = !h && !!G && !o.t.virtual; if (o.pin) { const ok = G && G.chk && G.mode === 'edit' && G.chk.will.has(o.t.id); o.pin.visible = !h && !!G && !G.sandbox && !playing && !G.fly; o.pin.position.y = o.pin.userData.y + Math.sin(now * 3.2 + o.t.x) * 1.6; o.pin.rotation.y = now * 1.4; o.pinM.color.copy(ok ? PIN_OK : PIN); } o.ring.scale.setScalar(.9 + p * .55); o.ringM.opacity = .95 * (1 - p) * (1 - p);
    if (h || o.wasHit) o.play(h || null, age); else if (o.kind === 'doorbell' || o.idle) o.play(null, 0);
    o.wasHit = !!h;
    if (!o.label) continue;
    const [sx, sy0, z] = toScreen(o.t.x, Math.min(o.t.z1 + 7, o.t.base + 150), o.t.y), sy = sy0;
    const show = !(G && G.house) && z < 1 && !h && sx > -40 && sx < CW + 40 && sy > 0 && sy < CH && (!G.dir || !playing);
    o.label.hidden = !show;
    if (show) {
      tags.push({ el: o.label, x: sx, y: sy, o });
      const txt = targetText(o), ok = !!(G && G.chk && G.mode === 'edit' && G.chk.will.has(o.t.id)); if (o.txt !== txt) { o.txt = txt; o.label.innerHTML = txt; o.label.w = 0; } if (o.ok !== ok) { o.ok = ok; o.label.classList.toggle('ok', ok); }
    }
  }
  for (const n of R.notes || []) { const [sx, sy, z] = toScreen(n.x, n.z + 7, n.y), show = !!G && z < 1 && sx > -40 && sx < CW + 40 && sy > 0 && sy < CH && !playing; n.el.hidden = !show; if (show) { tags.push({ el: n.el, x: sx, y: sy }); n.el.classList.toggle('uhoh', !!(G.chk && G.chk.oops)); } }
  if (tags.length) { // nearest the bottom first, and anything that would sit on top of another goes above it
    tags.sort((a, b) => b.y - a.y); const done = [];
    for (const t of tags) { const w = (t.el.w = t.el.w || t.el.offsetWidth) + 6, h = 30; let y = t.y; for (let k = 0; k < 6; k++) { const hit = done.find(d => Math.abs(d.x - t.x) < (d.w + w) / 2 && Math.abs(d.y - y) < h); if (!hit) break; y = hit.y - h; } done.push({ x: t.x, y, w }); t.el.style.transform = `translate(${t.x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`; }
  }
  for (const L of R.lamps) { const k = lampOff ? 0 : 1; L.v = L.v == null ? k : L.v + (k - L.v) * .3; L.shadeM.emissiveIntensity = .03 + .87 * L.v; L.light.intensity = 1.5 * L.v; L.pool.material.opacity = L.pool.userData.a * L.v; L.bulb.material.emissiveIntensity = 1.6 * L.v; }
  for (const T of R.tvs) { T.v = (T.v || 0) + ((tvOn ? 1 : 0) - (T.v || 0)) * .25; T.screenM.emissiveIntensity = T.v * 1.8; T.light.intensity = T.v * 2.8 * (1 + Math.sin(now * 9) * .12); if (T.v > .02) drawTv(T, now); }
  if (R.water) { R.water.tex.offset.x = Math.sin(now * .25) * .04; R.water.tex.offset.y = now * .008 % 1; }
  const all = !!(G && !G.sandbox) && nHit === R.targets.length && !orderProblem(hits) && !(G.sim && G.sim.oops);
  if (G && !G.sandbox) setDone(G.room === 'living' ? lampOff : all, false);
  const st = { done: all, age: all ? Math.min(...Object.values(R.age)) : -1, hit: id => R.age[id] != null ? R.age[id] : -1, n: () => nHit }; for (const f of R.anim) f(now, st);
}
function updateHelpers(playing) {
  R.topOutlines.visible = !playing && (G.tool === 'build' || G.tool === 'gadget'); R.marks.visible = !playing;
  const showH = !playing && G.tool === 'move' && (G.sel.size || G.selProp >= 0 || G.selGad >= 0) && !!handlePos();
  R.handle.visible = R.handleLine.visible = !!showH;
  if (showH) {
    const [hx, hy, cx, cy] = handlePos(), e = selE();
    R.handle.position.set(hx, e, hy); R.handle.scale.setScalar(handleRadiusWorld(hx, e, hy));
    R.handleLine.geometry.setFromPoints([new T3.Vector3(cx, e - 6, cy), new T3.Vector3(hx, e, hy)]);
  }
  R.erase.visible = !playing && G.tool === 'erase' && !!G.eraseAt;
  if (R.erase.visible) { const [x, y] = G.eraseAt; R.erase.position.set(x, floorAt(G.W, x, y) + 1, y); R.erase.scale.setScalar(G.eraseR || 10); }
  // the note pinned to the spot where the last run stopped
  const mt = $('missTag');
  if (G.miss && (G.mode === 'edit' || G.mode === 'miss')) { const [sx, sy, z] = toScreen(G.miss.x, G.miss.z + 9, G.miss.y), w = Math.min(260, CW - 24) / 2 + 12; mt.hidden = z > 1; mt.style.transform = `translate(${Math.max(w, Math.min(CW - w, sx)).toFixed(1)}px, ${Math.max(150, sy).toFixed(1)}px) translate(-50%, -100%)`; } else mt.hidden = true;
  lessonFrame(); lessonHand();
}
// world size that covers ~9px on screen at a point
function handleRadiusWorld(x, y, z) {
  const d = camera.position.distanceTo(_v.set(x, y, z));
  return d * Math.tan(camera.fov * Math.PI / 360) * 2 / CH * 9;
}

let lastT = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const still = !gesture && performance.now() - PACE.busy > 1200 && (G ? G.mode === 'edit' && R.moodT <= 0 && !calls.length && !G.fly : true);
  if (still && ++PACE.n % (G && !G.W.wide ? 4 : 2)) return; // idle: the rings and the sway don't need every frame
  const raw = (now - lastT) / 1000, dt = Math.min(still ? 0.1 : 0.05, raw); lastT = now; if (!still) pace(raw);
  if (G && !$('game').hidden) {
    G.time += dt;
    if (G.mode === 'preview' || G.mode === 'run' || G.mode === 'spill') advanceSim(dt);
    else if (G.mode === 'done') lingerSim(dt); else if ((G.mode === 'miss' || G.mode === 'spilled') && G.sim) WRECK.step(dt * (G.pace || G.W.pace), G.sim);
    else if (G.mode === 'rewind') advanceRewind(dt);
    if (G.shake > 0) { G.shake = Math.max(0, G.shake - dt * 2.6); applyCamera(); }
    if (G.fly) stepFly(dt); else if (G.dir) direct(dt); else if (G.lens) { lens(FOV0, 1 - Math.exp(-dt * 5)); if (Math.abs(camera.fov - FOV0) < .02) G.lens = 0; }
    const playing = G.mode !== 'edit';
    const doms = playing && G.sim ? G.sim.mine : G.layout;
    syncDominoes(doms, playing ? null : G.sel, G.dragBad, playing || !SAVE.settings.loose || !G.chk || G.chk.loose.length !== doms.length ? null : G.chk.loose);
    const sim = playing && G.sim;
    syncBalls(sim ? (G.mode === 'rewind' ? G.sim.rollers.slice(0, G.props.length) : G.sim.rollers) : G.props, !!sim && G.mode !== 'rewind');
    syncGadgets(playing);
    syncBox();
    updateTargets(currentHits(), playing);
    updateHelpers(playing);
    { const away = !playing && (Math.abs(cam.dist / G.home.dist - 1) > .04 || Math.hypot(cam.tx - G.home.tx, cam.tz - G.home.tz) > 8 || Math.abs(cam.az - G.home.az) > .06 || Math.abs(cam.el - G.home.el) > .06); if ($('fitBtn').classList.contains('away') !== away) $('fitBtn').classList.toggle('away', away); }
    updateWalls(dt); stepMood(dt); FX.step(dt); stepCallouts(dt); sizeTag();
    WRECK.frame(dt, G.time, !playing && !!gesture && /^(stroke|drag|aim|grip|erase)$/.test(gesture.type), (playing && G.mode !== 'rewind') || !!(G.fly && G.fly.t < 1.9), R.mood.lit);
    WORLD.frame(dt, G.time, { drawing: !playing && !!gesture && /^(stroke|drag|aim|grip)$/.test(gesture.type), sim: playing && G.mode !== 'rewind' ? G.sim : null, panic: playing }); if (FOLK.started && (G.mode === 'run' || G.mode === 'spill') && G.time > (G.yell || 0)) { G.yell = G.time + 1.7; Sfx.s('panic', .2 + Math.min(.16, FOLK.started * .02), .92 + Math.random() * .2, (Math.random() - .5) * .8); }
    if (playing || gesture || G.gadVer !== G.shVer) { shadeFor = .5; G.shVer = G.gadVer; } shadeFor -= dt; renderer.shadowMap.needsUpdate = shadeFor > 0;
    edgePan(dt); drawLoupe();
    renderer.render(scene, camera);
  } else if (!G && MENU.on) { menuFrame(dt); shadeFor -= dt; renderer.shadowMap.needsUpdate = shadeFor > 0; renderer.render(scene, camera); }
  if (waiting) unveil();
}
// The first picture can take seconds on a phone's first launch, while it prepares the shaders. The title stays up until that picture is really there.
let waiting = true;
function unveil() {
  waiting = false; const gl = renderer.getContext(), l = $('load'); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); // returns once the drawing is done
  requestAnimationFrame(() => { l.classList.add('gone'); setTimeout(() => { l.hidden = true; }, 280); });
}

// ---------- callouts ----------
let calls = [];
function callout(text, sub, x, y, z, cls) {
  const el = document.createElement('div'); el.className = 'call ' + (cls || ''); el.innerHTML = '<b></b><i></i>'; el.firstChild.textContent = text; el.lastChild.textContent = sub || ''; $('labels').append(el);
  // all of it on the screen, clear of the card at the top, and not on top of the last one
  const [sx, sy] = toScreen(x, y, z), w = Math.min(CW / 2, el.offsetWidth / 2 + 12), top = callTop(), px = Math.max(w, Math.min(CW - w, sx)); let py = Math.max(top, Math.min(CH - 190, sy - 20)); for (let k = 0; k < 7; k++) { const c = calls.find(c => Math.abs(c.py - py) < 46 && Math.abs(c.px - px) < w + c.w); if (!c) break; py = c.py - 50 > top ? c.py - 50 : c.py + 50 + k * 20; }
  const c = { el, t: 0, px, py, w }; calls.push(c); return c;
}
const callTop = () => { const r = $('hudTop').getBoundingClientRect(); return Math.max(60, r.height ? r.bottom - $('stage').getBoundingClientRect().top + 38 : 60); };
let cash = null;
function cashCall(e) {
  const b = e.b, sub = e.combo > 1 ? `×${e.combo}` : !b.job ? b.label : '';
  if (e.combo > 1 && cash && calls.includes(cash)) { cash.sum += e.worth; cash.t = .07; cash.el.firstChild.textContent = money(cash.sum); cash.el.lastChild.textContent = sub; const [sx, sy] = toScreen(b.cx, b.z1 + 6, b.cy); cash.px += (Math.max(100, Math.min(CW - 100, sx)) - cash.px) * .5; cash.py += (Math.max(callTop(), Math.min(CH - 190, sy - 20)) - cash.py) * .5; return; }
  if (!e.worth) return; cash = callout(money(e.worth), sub, b.cx, b.z1 + 6, b.cy, 'cash'); cash.sum = e.worth;
}
function stepCallouts(dt) { calls = calls.filter(c => { c.t += dt; if (c.t > 1.9) { c.el.remove(); return false; } const p = Math.min(1, c.t / .22), s = REDUCE ? 1 : .6 + .4 * (1 - Math.pow(1 - p, 3)) + Math.sin(p * Math.PI) * .12; c.el.style.transform = `translate(${c.px}px, ${c.py - c.t * 12}px) translate(-50%, -50%) scale(${s})`; c.el.style.opacity = c.t > 1.5 ? (1.9 - c.t) / .4 : 1; return true; }); }

// ---------- simulation playback ----------
// Big things fall slowly. Out of doors the pace follows the tallest thing on its way down, in true centimetres.
const paceOf = H => G.W.wide ? Math.max(.27, Math.min(1, 1.05 * Math.pow(8 / (Math.max(8, H) * G.W.unit), .165))) : G.W.pace;
function keepPace(dt) {
  if (!G.W.wide) { G.pace = G.W.pace; return; } let H = 0; for (const d of G.sim.d) if (d.st === 1 && d.H > H) H = d.H; for (const r of G.sim.rollers) if (r.k === 'wheel' && r.v > 4) H = Math.max(H, r.r * 1.6);
  const want = paceOf(H || G.lastH || 8 * G.W.k0); if (H) G.lastH = H; G.pace = G.pace == null ? want : G.pace + (want - G.pace) * Math.min(1, dt * (want < G.pace ? 7 : 1.8));
}
const STEP = 1 / 480;
const SHOWTIME = { garage: 1.7, party: 1.5, lab: 3.4, roof: 2.5 }; // seconds after the last target to watch what it sets off
const scoreOf = s => s.nFell * 10 + s.nBroke * 50 + s.tricks.length * 250 + (G.sandbox ? 0 : s.hits.length * 500) + (G.layout.length > 9 && s.nFell === G.layout.length ? 500 : 0);
const panOf = (x, y, z) => { const [sx] = toScreen(x, z, y); return (sx / CW * 2 - 1) * .7; };
function drainEvents() {
  const S = G.sim, quiet = G.mode === 'preview';
  for (; G.evp < S.events.length; G.evp++) {
    const e = S.events[G.evp], g = e.g, pan = g ? panOf(g.x, g.y, g.z) : 0;
    if (e.type === 'target') buzz(20, 'hit'); else if (e.type === 'fire' || e.type === 'bounce') buzz(12);
    if (e.type === 'fall') { const d = S.d[e.i]; if (d.fixed != null) continue; if (!quiet) buzz(4, 'fall'); if (R.set) Sfx.piece(R.set, d.c, G.notes++, panOf(d.x, d.y, d.z), quiet ? .18 : .34, d.k, !!R.skin); else if (R.skin) Sfx.slab(d.c, panOf(d.x, d.y, d.z), (quiet ? .18 : .34) * Math.min(1.5, .8 + d.k * .1), 1.5 / Math.pow(d.k, .34)); else Sfx.domino(d.c, panOf(d.x, d.y, d.z), quiet ? .16 : .3, 1 / Math.pow(d.k, .42)); }
    else if (bigEvent(e, S, quiet)) { /* buildings, towers and breakages */ }
    else if (e.type === 'fire') { Sfx.s('creak', .7, g.k === 'trebuchet' ? .75 : 1.05, pan); FX.dust(g.x, g.z + 6, g.y); }
    else if (e.type === 'lift') { for (let k = 0; k < g.power / GADGETS.lift.speed * 11; k++) Sfx.s('ratchet', .22, 1 + k * .02, pan, k / 11); }
    else if (e.type === 'release') Sfx.s('click', .4, 1, pan);
    else if (e.type === 'drive') { Sfx.s('ratchet', .4, .8, pan); Sfx.s('motor', .34, 1, pan); FX.smoke(g.x, g.z + 2, g.y, 5, 18, '#efe8e0', 1.4); }
    else if (e.type === 'fuse') Sfx.s('fuse', .4, 1, pan);
    else if (e.type === 'boom') { const tank = g.k === 'tank'; Sfx.s('boom', .85, (tank ? .6 : .9) + Math.random() * .2, pan); if (tank) Sfx.s('quake', .9, 1.15, pan); buzz(35, 'hit'); FX.boom(g.x, g.z + 2, g.y, g.power); G.shake = REDUCE ? 0 : tank ? 1.7 : 1; }
    else if (e.type === 'bounce') Sfx.s('boing', .55, 1, pan);
    else if (e.type === 'land') { const d = S.d[e.i]; Sfx.s('thud', .3, 1.6); FX.dust(d.fx, d.lz, d.fy); }
    else if (e.type === 'thud') { Sfx.s('thud', Math.min(.6, e.v / 500), 1.2, panOf(e.x, e.y, e.z)); FX.dust(e.x, e.z, e.y); }
    else if (e.type === 'roll') Sfx.s('click', .3, .7);
    else if (e.type === 'target') payoff(e.id);
    else if (e.type === 'trick' && !quiet) { const T = TRICKS[e.id], fresh = !SAVE.tricks[e.id]; if (fresh) { SAVE.tricks[e.id] = 1; persist(); } callout(T.name, fresh ? 'New trick' : '+250', e.x, e.z + 6, e.y, fresh ? 'fresh' : ''); Sfx.s('star', .3); FX.spark(e.x, e.z + 2, e.y); }
  }
  let v = 0; for (const b of S.rollers) if (b.moving && Math.abs(b.vz) < 5) v = Math.max(v, Math.hypot(b.vx, b.vy)); Sfx.rolling(v > 8 ? v : 0);
}
// Out of the house: what it looks and sounds like when something large gives way
const shakeIt = (k, cap = 1.3) => { if (!REDUCE) G.shake = Math.min(cap, Math.max(G.shake || 0, k)); };
const money = v => '$' + (v < 1e6 ? Math.round(v).toLocaleString() : v < 1e9 ? (v / 1e6).toFixed(v < 1e7 ? 1 : 0).replace('.0', '') + ' million' : (v / 1e9).toFixed(1).replace('.0', '') + ' billion');
const TINKLE = { vase: 1, cups: 1.2, plates: 1.1, bottles: .9, jar: 1, lampkin: .9, snow: 1.3, flask: 1.1, bulb: 1.4, egg: 1.5 };
function bigEvent(e, S, quiet) {
  const v = quiet ? .5 : 1, SHAKE = (k, c) => shakeIt(quiet ? k * .4 : k, c);
  if (e.type === 'giant') { const f = e.f, p = panOf(f.x, f.y, f.z), big = Math.min(1, f.H * G.W.unit / 9000); Sfx.s(f.k === 'tree' || f.k === 'billboard' ? 'creak' : 'strain', .6 * v, f.k === 'tree' ? .7 : Math.max(.42, 46 / f.H), p); Sfx.s('whoosh', (.25 + big * .4) * v, .9 - big * .35, p, .15); WRECK.giant(e, S); return true; }
  if (e.type === 'mile') { if (!quiet && e.n >= 50) { callout(`${e.n.toLocaleString()} down`, '', e.x, e.z + 10, e.y); Sfx.s('star', .25, .8); } return true; }
  if (e.type === 'crush') {
    const b = e.b, sz = Math.min(1, b.top * Math.sqrt(b.w * b.h) / 1100), p = panOf(b.cx, b.cy, b.z1), car = /car$|bus|icecream/.test(b.k) && b.k !== 'carpark'; WRECK.crush(e, S); buzz(30, 'hit'); SHAKE(.45 + sz * .7); if (!quiet && sz > .3) G.stop = Math.max(G.stop || 0, .03 + sz * .05);
    if (car) { Sfx.s('crunch', .8 * v, b.k === 'bus' ? .75 : 1, p); if (!quiet && Math.random() < .5) Sfx.s('alarm', .16, 1, p, .25); } else { Sfx.s('rubble', (.55 + sz * .4) * v, 1.25 - sz * .6, p); if (b.k === 'greenhouse') Sfx.s('shatter', .7 * v, .8, p); }
    if (!quiet) cashCall(e);
    return true;
  }
  if (e.type === 'break') { const x = e.e, p = panOf(x.x, x.y, x.z0); WRECK.broke(e); buzz(8); if (x.k === 'sheep' || x.k === 'cow') Sfx.s('baa', .3 * v, (x.k === 'cow' ? .5 : .9) + Math.random() * .2, p); else if (x.k === 'dog') Sfx.s('bark', .4 * v, 1, p); else if (x.k === 'car') { Sfx.s('crunch', .5 * v, 1.3, p); if (!quiet && Math.random() < .6) Sfx.s('alarm', .1, 1, p, .2); } else if (x.k === 'flamingo') Sfx.s('click', .5 * v, .6, p); else if (TINKLE[x.k]) Sfx.s('shatter', .34 * v, TINKLE[x.k], p); else if (x.k === 'hydrant') Sfx.s('steam', .4 * v, 1, p); else if (x.k === 'pot' || x.k === 'gnome' || x.k === 'cactus') Sfx.s('pot', .45 * v, 1, p); else if (x.k === 'pins') Sfx.s('blocks', .4 * v, 1.4, p); else Sfx.s('clunk', .3 * v, 1.3, p); return true; }
  if (e.type === 'clonk') { Sfx.s('clunk', .5 * v, .7, panOf(e.x, e.y, e.z)); FX.dust(e.x, e.z, e.y); return true; }
  if (e.type === 'slam') {
    const d = S.d[e.i], cm = d.H * G.W.unit, k = Math.min(1, d.H / 110), big = Math.max(0, Math.min(1, Math.log10(cm / 200) / 2.2)), ux = Math.cos(d.a) * d.s, uy = Math.sin(d.a) * d.s, reach = d.H * Math.sin(d.ph), p = panOf(d.x, d.y, d.z); // big: 0 at two metres, 1 at three hundred
    Sfx.s('slam', (.24 + k * .6) * v, 1.5 - k * .5 - big * .55, p); if (big > .25) Sfx.s('quake', (.18 + big * .75) * (.6 + k * .4) * v, 1.35 - big * .6, p); SHAKE(.16 + k * .9 + big * .55, 1.9); if (k > .25) buzz(18, 'hit'); if (!quiet && big > .3) G.stop = Math.max(G.stop || 0, .02 + big * k * .1);
    const n = Math.min(14, 4 + Math.round(d.H / 8)), sz = 1.2 + d.H * (G.W.wide ? .05 : .035); for (let i = 0; i < n; i++) { const u = reach * (i + 1) / n; for (const q of [-1, 1]) FX.smoke(d.x + ux * u - uy * q * d.W * .55, d.z + 1, d.y + uy * u + ux * q * d.W * .55, 1, 14 + d.H * .5, i % 2 ? '#efe8dc' : '#dbd0c0', sz, 1.3 + big * 1.4, 1 - big * .68); } if (G.W.wide) { WRECK.slam(d); if (R.skin) FX.shards(d.x + ux * reach, 1, d.y + uy * reach, ['#e8e2d6', '#cfc8ba'], 10, ux * 60, uy * 60, .6 + d.H * .02); } return true;
  }
  if (e.type === 'splash') { const s2 = Math.min(1, e.H / 60); FX.wave(e.x, e.sea ? -2 : 1, e.y, e.H); Sfx.s('splash', .9 * v, 1 - s2 * .55, panOf(e.x, e.y, 0)); if (e.sea) Sfx.s('splash', .7 * v, .38, 0, .12); SHAKE(.3 + s2 * .6); return true; }
  if (e.type === 'wheel') { Sfx.s('strain', .7 * v, .8); SHAKE(.5); return true; }
  return false;
}
// Hitting a target: its sound, its mess, and a moment of slow motion
function payoff(id) {
  const o = R.targets.find(o => o.t.id === id), h = G.sim.hits.find(h => h.id === id); if (!o) return;
  const t = o.t, z = t.mounted ? (t.z0 + t.z1) / 2 : t.base, run = G.mode === 'run', S = { bell: ['bell', .5], switch: ['click', .7], remote: ['click', .5], cereal: ['shake', .6], chime: ['glass', .55], duck: ['thud', .3], doorbell: ['ding', .6], trophy: ['trophy', .55], blocks: ['blocks', .7],
    cans: ['cans', .6], button: ['ding', .5], gnome: ['pot', .6], drum: ['drum', .9], cymbal: ['crash', .6], gong: ['gong', .8], record: ['scratch', .5], cake: ['squish', .8], pinata: ['pop', .8], lever: ['clunk', .7], valve: ['steam', .5], rocket: ['clunk', .5], pedal: ['flush', .8] }[o.kind];
  if (t.virtual) { bigPayoff(t); return; }
  Sfx.s(S[0], S[1]); if (o.kind === 'doorbell') Sfx.s('dong', .6, 1, 0, .55); if (o.kind === 'duck') { Sfx.s('splash', .7, 1, 0, .52 / (run ? .6 : 2)); G.later = { at: G.sim.t + .5, f: () => FX.splash(o.root.position.x + h.dx * 9, R.water.z + 1, R.water.cz) }; }
  const done = G.sim.hits.length === G.W.targets.length && !orderProblem(G.sim.hits);
  if (o.kind === 'pedal') { const b = G.W.furniture.find(f => f.k === 'toilet'); if (b) for (let k = 0; k < 3; k++) FX.splash(b.x + b.w * .44 + (k - 1) * 3, b.z - 2, b.y + b.h / 2); }
  if (o.kind === 'pinata') FX.sweets(t.x, z, t.y); if (o.kind === 'gnome') FX.dust(t.x, z + 4, t.y);
  if (G.room === 'garage' && done) Sfx.s('horn', .45, 1, 0, .5);
  if (G.room === 'lab') { Sfx.s('zap', .4, 1, 0, .1); if (done) { Sfx.s('boom', .5, .55, 0, .5); Sfx.s('groan', .6, 1, 0, 2.2); } }
  if (o.kind === 'rocket' && done) Sfx.s('liftoff', .9, 1, 0, .2);
  if (o.kind === 'cereal') FX.hoops(t.x, z + 1, t.y, h.dx, h.dy); else if (o.kind !== 'duck') FX.spark(t.x, z + 8, t.y, '#fff0b0', 18);
  if (run && !G.sandbox) {
    const last = done; G.warp = last ? .22 : .4; G.warpHold = last ? .55 : .3;
    if (G.dir && !REDUCE) { const tall = camera.aspect < 1 ? 1.4 : 1; G.dir.focus = { until: G.dir.t + (last ? 1.7 : .7), pose: { ...clearView({ tx: t.x, ty: z + 8, tz: t.y, dist: 140 * tall, az: G.dir.az0 + .28, el: .52 }), k: 4 } }; }
    if (last && G.room === 'lab' && G.dir && !REDUCE) { const sl = G.W.furniture.find(f => f.k === 'slab'); if (sl) G.dir.focus = { until: G.dir.t + 5, pose: { tx: sl.x + sl.w / 2 + 14, ty: 46, tz: sl.y + sl.h / 2, dist: 215 * (camera.aspect < 1 ? 1.5 : 1), az: G.dir.az0 + .12, el: .5, k: 2.6 } }; }
    if (last && o.kind === 'rocket' && G.dir && !REDUCE) { const tall = camera.aspect < 1 ? 1.35 : 1; G.dir.focus = { until: G.dir.t + 6, pose: { tx: t.x, ty: 74, tz: t.y, dist: 330 * tall, az: G.dir.az0 + .3, el: .3, k: 3 } }; }
    if (last) FX.confetti(t.x, z + 6, t.y, 110);
  }
}
// the same for a building or a tower: slow down for the ones that matter, and pull back for the last
function bigPayoff(t) {
  const last = G.sim.hits.length === G.W.targets.length && !G.sim.oops, tall = camera.aspect < 1 ? 1.4 : 1, p = G.pace || G.W.pace; if (G.mode !== 'run' || G.sandbox) return;
  if (last || !t.quiet) { G.warp = Math.min(1, (last ? .3 : .5) + (1 - p) * .55); G.warpHold = last ? .7 : .2; }
  if (!last) return; const big = Math.max(t.z1 - t.base, t.r * 2);
  for (let k = 0; k < 3; k++) FX.confetti(t.x + (k - 1) * 30, t.base + 20 + big * .4, t.y, 50); Sfx.s('cheer', .5, 1, 0, .5); FOLK.party();
  if (G.dir && !REDUCE && !G.W.wide) G.dir.focus = { until: G.dir.t + 2.2, pose: { tx: t.x, ty: t.base + big * .2, tz: t.y, dist: Math.min(G.home.dist * .95, (190 + big * 2.2) * tall), az: G.dir.az0 + .2, el: .6, k: 2.6 } };
}
function advanceSim(dt) {
  if (G.stop > 0 && G.mode === 'run') { G.stop -= dt; dt *= .05; } keepPace(dt); // a beat of stillness when something enormous lands
  if (G.warp < 1) { if (G.warpHold > 0) G.warpHold -= dt; else G.warp = Math.min(1, G.warp + dt * 1.8); }
  const speed = (G.mode === 'preview' ? 2 : SAVE.settings.slow ? .25 : 1) * (G.mode === 'run' ? G.warp : 1) * G.pace;
  // nothing falling, just a marble trundling to a stop: get on with it
  const S = G.sim, dull = !S.d.some(d => d.st === 1 || d.st === 4) && !S.gad.some(g => g.fired >= 0 && S.t - g.fired < 1.5) && !S.rollers.some(b => b.moving && (Math.abs(b.vz) > 30 || Math.hypot(b.vx, b.vy) > 80));
  G.dull = dull ? (G.dull || 0) + dt : 0;
  G.acc = (G.acc || 0) + dt * speed * (G.dull > .5 ? 3 : 1);
  let n = 0; const t0 = G.sim.t;
  while (G.acc >= STEP && n < 400) { stepSim(G.sim, STEP); G.acc -= STEP; n++; }
  drainEvents(); WRECK.step(G.sim.t - t0, G.sim); if (G.later && G.sim.t >= G.later.at) { G.later.f(); G.later = null; }
  if (G.mode === 'run') { if (G.cash) G.shown = (G.shown || 0) + (G.sim.damage - (G.shown || 0)) * Math.min(1, dt * 9); $('playT').textContent = G.cash ? money(G.shown) : scoreOf(G.sim).toLocaleString(); } else $('playT').textContent = `${G.sim.nFell} down`;
  if (simDone(G.sim)) {
    G.doneFor = (G.doneFor || 0) + dt;
    const end = G.mode === 'run' && R.done && !REDUCE && !G.sandbox && SHOWTIME[G.room];
    if (G.doneFor > .5 && !(WRECK.busy() && G.doneFor < 1.6) && !(end && G.sim.t - Math.max(...G.sim.hits.map(h => h.t)) < end)) finishPlayback();
  }
}
function lingerSim(dt) { G.sim.t += dt; WRECK.step(dt * (G.pace || G.W.pace), G.sim); } // keeps the payoff animations going behind the result
function finishPlayback() {
  const m = G.mode;
  G.doneFor = 0; Sfx.rolling(0);
  if (m === 'preview') {
    G.lastHits = G.sim.hits.slice();
    const short = !G.sandbox && !G.fromPart && G.sim.hits.length < G.W.targets.length; startRewind(); if (short) setMiss(diagnose(G.sim));
  } else if (m === 'run') {
    G.lastHits = G.sim.hits.slice(); $('playBar').hidden = true;
    showResult();
  } else if (m === 'spill') {
    const n = G.sim.mine.filter(d => d.st !== 0).length;
    G.spills++;
    G.mode = 'spilled'; $('playBar').hidden = true;
    $('spillTxt').textContent = n === 1 ? 'Oops. One knocked over.' : `Oops. ${n} knocked over.`;
    $('spillBar').hidden = false;
  }
  updateHud();
}
function startRewind() {
  G.sim.d.forEach(d => { if (d.st >= 4) { d.st = 2; d.ph = Math.PI / 2; } }); WRECK.mark(); FOLK.calm();
  G.rewind = { t: 0, from: G.sim.d.map(d => d.ph), at: G.sim.d.map(d => d.fellAt), T: Math.max(.1, G.sim.t), rollers: G.sim.rollers.map(r => [r.x, r.y, r.z]) };
  G.mode = 'rewind'; $('playTxt').textContent = 'Standing them back up'; $('playT').textContent = ''; FX.clear();
}
// last to fall, first to stand: the line runs backwards
function advanceRewind(dt) {
  const RW = G.rewind; RW.t += dt / (REDUCE ? .1 : .8); const e = 1 - Math.pow(1 - Math.min(1, RW.t), 3);
  G.sim.d.forEach((d, i) => { if (RW.at[i] < 0) return; const start = (1 - RW.at[i] / RW.T) * .6, k = Math.max(0, Math.min(1, (RW.t - start) / .4)); d.ph = RW.from[i] * (1 - k * k * (3 - 2 * k)); if (k >= 1) d.st = 0; });
  G.sim.rollers.forEach((r, i) => { const p = G.props[i]; if (!p) return; r.x = RW.rollers[i][0] + (p.x - RW.rollers[i][0]) * e; r.y = RW.rollers[i][1] + (p.y - RW.rollers[i][1]) * e; }); WRECK.rewind(Math.min(1, RW.t), G.sim);
  if (RW.t >= 1) { G.mode = 'edit'; G.sim = null; G.dir = null; G.lens = 1; G.lastHits = null; $('playBar').hidden = true; updateHud(); updateSelBar(); Music.setMood('build'); }
}
function play(mode, fromIdx, fromGad) {
  if (G.mode !== 'edit') return;
  if (!G.layout.length && !G.gadgets.length) { toast('Lay some dominoes first.'); return; }
  setMiss(null); $('missBar').hidden = true; $('resultCard').hidden = true; $('colorPop').hidden = true; WRECK.reset(); G.shown = 0;
  G.sim = makeSim(G.W, G.layout, G.props, G.gadgets); G.fromPart = fromGad != null || fromIdx != null;
  if (fromGad != null) fireGadget(G.sim, G.sim.gad[fromGad]);
  else if (fromIdx != null) topple(G.sim, fromIdx, 1, 3);
  else { startRun(G.sim); Sfx.s('click', .4, .8); }
  G.mode = mode; G.notes = 0; G.acc = 0; G.doneFor = 0; G.evp = 0; G.warp = 1; G.later = null;
  G.sel.clear(); G.selProp = -1; G.selGad = -1; G.gadVer++; updateSelBar(); endFly(); G.pace = null; G.lastH = 0; G.stop = 0; const first = G.W.wide && (() => { if (G.pre && fromGad == null && fromIdx == null) return G.pre; const q = makeSim(G.W, G.layout, G.props, G.gadgets); if (fromGad != null) fireGadget(q, q.gad[fromGad]); else if (fromIdx != null) topple(q, fromIdx, 1, 3); else startRun(q); return runToEnd(q, STEP); })(); if (first && mode !== 'run') FOLK.brief(first, paceOf(20 * G.W.k0));
  $('playTxt').textContent = mode === 'preview' ? 'Quick test' : G.cash ? 'Damage' : 'Show score';
  $('slowBtn').textContent = SAVE.settings.slow ? 'Full speed' : 'Slow motion'; $('slowBtn').hidden = mode === 'preview';
  $('playBar').hidden = false; $('spillBar').hidden = true;
  G.dir = mode === 'run' && SAVE.settings.follow && !REDUCE ? { t: 0, vx: 0, vz: 0, az0: cam.az, user: false } : null; if (G.dir && first) G.dir.shots = planShots(first); if (first && mode === 'run') FOLK.brief(first, paceOf(20 * G.W.k0), G.dir ? G.dir.shots : []);
  Music.setMood('run'); updateHud();
}
function stopPlayback() {
  if (G.mode === 'preview' || G.mode === 'run') { G.warp = 1; Sfx.rolling(0); startRewind(); toWide(); updateHud(); }
  else if (G.mode === 'spill') { G.doneFor = 99; finishPlayback(); }
}
function restand() {
  $('spillBar').hidden = true; $('resultCard').hidden = true; $('missBar').hidden = true;
  if (G.sim && !REDUCE) { startRewind(); $('playBar').hidden = false; } else { G.mode = 'edit'; G.sim = null; G.dir = null; G.lastHits = null; WRECK.reset(); FOLK.calm(); lens(FOV0, 1); Music.setMood('build'); }
  updateHud();
}
function toWide() { if (G.dir) { G.dir.user = false; G.dir.focus = null; G.dir.out = { ...G.home, k: 2.4 }; } }

// ---------- results ----------
// In rooms with an order, the first pair that went off the wrong way round. Equal numbers can go in either order.
function orderProblem(hits) {
  if (!G || !G.W.ordered || !hits) return null; let worst = null;
  const T = G.W.targets.map(t => ({ t, h: hits.find(h => h.id === t.id) })).filter(x => x.h);
  for (const a of T) for (const b of T) if (a.t.order < b.t.order && b.h.t < a.h.t && (!worst || b.h.t < worst.b.h.t)) worst = { a, b };
  return worst;
}
function evaluate() {
  const W = G.W, hits = G.sim.hits, L = G.L;
  const missing = W.targets.filter(t => !hits.find(h => h.id === t.id));
  let ok = !missing.length, why = '';
  if (G.sim.oops) { ok = false; why = diagnose(G.sim).text; }
  const wrong = ok && orderProblem(hits);
  if (wrong) { ok = false; why = `The ${wrong.b.t.label.toLowerCase()} went off before the ${wrong.a.t.label.toLowerCase()}. Give it a longer line so it arrives later.`; }
  const used = G.layout.length, fell = G.sim.nFell;
  return { ok, why, missing, used, fell, all: ok && fell >= L.chain, bonus: ok && G.sim.trickSet.has(L.bonus) };
}
function showResult() {
  if (G.sandbox) {
    G.mode = 'spilled'; toWide(); const s = G.cash ? G.sim.damage : scoreOf(G.sim), was = SAVE.chain[G.id] || 0, rec = G.sim.nFell > was; SAVE.best[G.id] = Math.max(SAVE.best[G.id] || 0, s); if (rec) SAVE.chain[G.id] = G.sim.nFell; persist();
    $('spillTxt').textContent = `${G.sim.nFell} of ${G.layout.length} fell. ${G.cash ? money(s) + ' of damage' : s.toLocaleString() + ' points'}${G.sim.tricks.length ? `, ${G.sim.tricks.length} trick${G.sim.tricks.length > 1 ? 's' : ''}` : ''}.${rec && was ? ' Your longest here!' : ''}`;
    if (rec && was) Sfx.s('star', .3);
    if (!G.sim.nFell && G.layout.length) $('spillTxt').textContent = 'The marble missed the line. Start one right in front of it.';
    $('spillBar').hidden = false; Music.jingle(G.sim.nFell > 0); return;
  }
  const r = evaluate(), L = G.L;
  if (!r.ok) { // no scolding card: go to the spot where it stopped and say why
    G.mode = 'miss'; const d = r.why ? { ...diagnose(G.sim), text: r.why } : diagnose(G.sim); setMiss(d);
    if (G.dir) { G.dir.focus = null; G.dir.out = { tx: d.x, ty: Math.max(0, d.z) + 6, tz: d.y, dist: Math.min(G.home.dist, 190 * (camera.aspect < 1 ? 1.5 : 1)), az: G.dir.az0, el: .8, k: 3 }; }
    $('missTxt').textContent = G.sim.oops ? 'Oh no' : r.missing.length === G.W.targets.length ? 'Not this time' : r.missing.length ? `${G.W.targets.length - r.missing.length} of ${G.W.targets.length} done` : 'Wrong order'; $('missBar').hidden = false; Music.jingle(false); return;
  }
  G.mode = 'done'; toWide(); if (G.dir) { const a = clearArea(); if (CW > 900) a[1] = 1 - 2 * 450 / CW; else if (CW > CH) { a[0] = -.98; a[1] = 1 - 2 * 400 / CW; } else a[2] = 0; G.dir.out = { ...fitPose(roomPoints().slice(0, 8), G.dir.az0, G.home.el, G.home.ty, a), k: 2.4 }; }
  const sc = G.cash ? G.sim.damage : scoreOf(G.sim), had = earned(), say = v => G.cash ? money(v) : v.toLocaleString(), rows = [], D = DAY.on && SAVE.day; let rec, best;
  if (D) { // the daily board: one domino for finishing it, and a run of days to keep going
    const S = SAVE.days, first = !D.done; rec = sc > D.best; D.best = best = Math.max(D.best, sc); if (first) { D.done = 1; S.n++; S.run = S.last === D.n - 1 ? S.run + 1 : 1; S.last = D.n; }
    rows.push([1, first, 'Today\'s topple', first ? 'That\'s one more domino earned.' : 'Done. Play it again for a better score.'], [S.run > 1, first, S.run > 1 ? `${S.run} days in a row` : 'Two days in a row', S.run > 1 ? '' : 'There\'s a new one tomorrow.']);
  } else {
    const m = SAVE.marks[G.id] || (SAVE.marks[G.id] = {}), before = { ...m }; rec = sc > (SAVE.best[G.id] || 0); m.job = 1; if (r.all) m.all = 1; if (r.bonus) m.bonus = 1; if (rec) SAVE.best[G.id] = sc; best = SAVE.best[G.id];
    rows.push([m.job, !before.job, 'Finish the job', ''], [m.all, !before.all, `Topple ${L.chain} in one run`, m.all ? '' : `${r.fell} went down this time`], [m.bonus, !before.bonus, TRICKS[L.bonus].name, m.bonus ? '' : TRICKS[L.bonus].how]);
  }
  persist(); $('resBig').textContent = SUCCESS[G.room]; $('resScore').textContent = say(sc); $('resBest').textContent = rec ? (D ? (G.cash ? 'of damage, today\'s best' : 'Today\'s best') : G.cash ? 'of damage, your best here' : 'Your best show here') : `Best ${say(best)}`;
  const key = $('resKey'); key.innerHTML = '';
  rows.forEach(([on, fresh, t, sub], i) => { const li = document.createElement('li'); li.className = (on ? 'on' : '') + (on && fresh ? ' new' : ''); li.style.setProperty('--i', i); li.innerHTML = '<b></b><div><strong></strong><span></span></div>'; li.querySelector('strong').textContent = t; li.querySelector('span').textContent = sub; key.append(li); });
  const won = SETS.LIST.filter(q => q.at > had && q.at <= earned()).pop(), box = $('resSet'); box.hidden = !won; if (won) { box.innerHTML = '<div><strong></strong><span></span></div><button class="pill dark">Use it</button>'; box.prepend(SETS.portrait(won.id, 132, 96)); box.querySelector('strong').textContent = `New dominoes: ${won.name}`; box.querySelector('span').textContent = 'They work in every room, and outside too.'; box.querySelector('button').onclick = e => { if (!DAY.on) { useSet(won.id); return; } SAVE.settings.set = won.id; persist(); e.target.textContent = 'In use'; e.target.disabled = true; toast('They\'re out for every board but today\'s.'); }; } // the daily board keeps the set it came with
  const tr = $('resTricks'); tr.innerHTML = ''; for (const t of G.sim.tricks) { const s = document.createElement('span'); s.textContent = TRICKS[t.id].name; tr.append(s); } tr.hidden = !G.sim.tricks.length;
  const idx = LEVELS.findIndex(l => l.id === G.id); $('resNext').textContent = D ? 'Share' : idx === LEVELS.length - 1 ? 'Back to the start' : houseOf(G.id) !== houseOf(LEVELS[idx + 1].id) ? 'Go ' + WORLDS[houseOf(LEVELS[idx + 1].id)].name.toLowerCase() : G.town ? 'Next' : 'Next room';
  Music.jingle(true);
  setTimeout(() => { if (G && G.mode === 'done') { $('resultCard').hidden = false; Sfx.s('star', .3); } }, REDUCE ? 200 : 1500);
}

// ---------- domino sets ----------
function useSet(id) { SAVE.settings.set = id; persist(); document.querySelectorAll('.scrim').forEach(s => { s.hidden = true; }); Sfx.s('blocks', .4, 1.2); if (G) { const at = G.id; saveLayout(); wipe((THEME[G.room] || THEME.house).bg, () => openRoom(at)); } else wipe(THEME[MENU.house].bg, openMenu); }
const PICS = {};
function renderSets() {
  const u = $('setList'), n = earned(), next = SETS.next(), cur = SETS.of(SAVE.settings.set || 'classic').id; u.innerHTML = '';
  $('setTxt').textContent = `You've earned ${n}. ` + (next ? `${next.name} at ${next.at}. Every board has three to earn, and today's topple is worth one a day.` : 'That\'s every set there is.');
  for (const s of SETS.LIST) {
    const ok = n >= s.at, b = document.createElement('button'), c = document.createElement('canvas'), p = PICS[s.id] || (PICS[s.id] = SETS.portrait(s.id, 330, 240)); c.width = 330; c.height = 240; const q = c.getContext('2d'); q.drawImage(p, 0, 0); if (!ok) { q.globalCompositeOperation = 'source-in'; q.fillStyle = 'rgba(43,29,42,.3)'; q.fillRect(0, 0, 330, 240); }
    b.disabled = !ok; b.setAttribute('aria-pressed', String(s.id === cur)); b.append(c); const t = document.createElement('strong'), w = document.createElement('span'); t.textContent = s.name; w.textContent = s.id === cur ? 'In use' : ok ? 'Use' : `${s.at - n} to go`; b.append(t, w); b.addEventListener('click', () => { Sfx.piece(s.id === 'classic' ? '' : s.id, 2, 7, 0, .4, 1); useSet(s.id); }); u.append(b);
  }
}
function shareDay() {
  const d = DAY.on, D = SAVE.day, L = levelDef(d.room), on = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric' }), text = `Topple House, ${on}\n${L.name}, ${dayHow(d)}\n${G.cash ? money(D.best) + ' of damage' : D.best.toLocaleString() + ' points'}${SAVE.days.run > 1 ? `, ${SAVE.days.run} days in a row` : ''}\nhttps://linglab.org/topple-house/`;
  const copy = () => navigator.clipboard.writeText(text).then(() => toast('Copied. Paste it anywhere.'), () => toast('Couldn\'t copy that here.'));
  if (navigator.share && TOUCH) navigator.share({ text }).catch(e => { if (e.name !== 'AbortError') copy(); }); else if (navigator.clipboard) copy(); else toast('Couldn\'t copy that here.');
}

// ---------- lessons: learn each mode by playing it ----------
// A step is finished when the player has done the thing, not when they've read about it.
const LESSON = { on: null, at: 0, seen: {}, cam: null, key: '', out: false };
const starter = () => G.props.find(p => p.start), propZ = p => layerZ(G.W, p.L || 'g', p.x, p.y) + 2;
const handAt = (x, y, z = 2) => toScreen(x, z, y).slice(0, 2);
const LESSONS = {
  mission: { room: 'playroom', steps: [
    { live: true, done: () => G.chk && G.chk.win,
      text: () => !G.layout.length ? 'Missions give each room a job. Here, knock down the block tower. Drag from the marble to the tower.' : G.chk && G.chk.n ? 'Pale dominoes won\'t fall. Start on the last linked one and drag to close the gap.' : 'Not there yet. Start on the last domino and carry on to the tower.',
      hand: () => G.layout.length ? null : [[33, 132], [70, 135], [120, 132], [152, 108], [166, 70], [178, 52], [200, 47]].map(p => handAt(...p)) },
    { next: true, text: () => TOUCH ? 'That line reaches. Now look around: pinch to zoom, and slide two fingers to move the view.' : 'That line reaches. Now look around: scroll to zoom, and right-drag to turn the room.',
      done: () => { const c = LESSON.cam || (LESSON.cam = { ...cam }); return !gesture && (Math.abs(cam.dist / c.dist - 1) > .05 || Math.hypot(cam.tx - c.tx, cam.tz - c.tz) > 8 || Math.abs(cam.az - c.az) > .12); } },
    { glow: 'prevBtn', text: () => 'Preview is a rehearsal, so nothing counts yet. Press it.', done: () => LESSON.seen.preview },
    { glow: 'runBtn', text: () => 'All set. Press Topple for the real thing.', done: () => LESSON.seen.done },
  ] },
  free: { room: 'free:playroom', steps: [
    { text: () => 'Freestyle has no goal, so the room is yours. First, ' + (TOUCH ? 'tap' : 'click') + ' the marble to pick it up.', done: () => G.selProp >= 0 || LESSON.moved(),
      hand: () => { const p = starter(); return p && [handAt(p.x, p.y, propZ(p))]; } },
    { text: () => G.selProp >= 0 ? 'Drag it somewhere new. It can go up on the furniture too.' : (TOUCH ? 'Tap' : 'Click') + ' the marble again, then drag it somewhere new.', done: () => !gesture && LESSON.moved(), end: () => setTool('build'),
      hand: () => { const p = starter(), T = Object.values(G.W.tops).filter(t => t.build).sort((a, b) => Math.hypot(a.rect[0] + a.rect[2] / 2 - p.x, a.rect[1] + a.rect[3] / 2 - p.y) - Math.hypot(b.rect[0] + b.rect[2] / 2 - p.x, b.rect[1] + b.rect[3] / 2 - p.y))[0]; return T && [handAt(p.x, p.y, propZ(p)), handAt(T.rect[0] + T.rect[2] / 2, T.rect[1] + T.rect[3] / 2, T.z)]; } },
    { text: () => G.layout.length > 5 && G.chk && G.chk.n === G.layout.length ? 'The marble isn\'t hitting that line. Start one right in front of it.' : 'Lay a line starting at the marble. Anywhere with a dashed edge can hold dominoes.', done: () => !gesture && G.layout.length > 5 && G.chk && G.chk.n < G.layout.length,
      hand: () => { const p = starter(); return G.layout.length ? null : [10, 28, 46].map(d => handAt(p.x + Math.cos(p.a) * d, p.y + Math.sin(p.a) * d, propZ(p))); } },
    { next: true, glow: 'tray', text: () => 'You have every part, as many as you like. Drag one out of the tray and put it in the line\'s path.', done: () => !gesture && G.gadgets.length > 0 },
    { glow: 'runBtn', text: () => 'Press Topple. Each room remembers its longest chain, so there\'s always one to beat.', done: () => LESSON.seen.spilled },
  ] },
};
LESSON.moved = () => { const p = starter(), q = LESSON.from; return !!(p && q && (Math.hypot(p.x - q[0], p.y - q[1]) > 10 || (p.L || 'g') !== q[2])); };
const isEmpty = id => !(SAVE.layouts[id] || []).length && !(SAVE.layouts[id + ':gad'] || []).length;
// which lesson, if any, a room should open with
function lessonFor(id) {
  if (!isEmpty(id)) return null;
  if (id === 'playroom') return !SAVE.learned.mission && !marksOf(id).job ? 'mission' : null;
  return id.startsWith(FREE) && !SAVE.learned.free && !Object.keys(SAVE.chain).length ? 'free' : null;
}
// replaying a lesson borrows the room: whatever was standing there is put aside and comes back afterwards
const PARTS = ['', ':gad', ':props', ':aim'];
function stash(id) { if (!isEmpty(id) || SAVE.layouts[id + ':props']) SAVE.stash = { id, was: PARTS.map(k => SAVE.layouts[id + k] || null) }; for (const k of PARTS) delete SAVE.layouts[id + k]; persist(); }
function unstash() { const t = SAVE.stash; if (!t) return; PARTS.forEach((k, i) => { if (t.was[i]) SAVE.layouts[t.id + k] = t.was[i]; else delete SAVE.layouts[t.id + k]; }); delete SAVE.stash; persist(); }
function beginLesson(kind) { $('stack').classList.add('teach'); $('hintBtn').hidden = true; const p = starter(); Object.assign(LESSON, { on: kind, at: 0, seen: {}, cam: null, key: '', out: false, from: p && [p.x, p.y, p.L || 'g'] }); if (kind === 'free') SAVE.settings.marbleTip = 1; }
function stopLesson() { $('stack').classList.remove('teach'); if (G && LESSON.on) $('hintBtn').hidden = !HINTS[G.room] || G.sandbox; LESSON.on = null; LESSON.out = false; LESSON.key = ''; $('lesson').hidden = true; $('hand').toggleAttribute('hidden', true); document.querySelectorAll('.glow').forEach(e => e.classList.remove('glow')); }
function endLesson() { // finished or skipped
  if (LESSON.on) { SAVE.learned[LESSON.on] = 1; persist(); }
  stopLesson(); if (SAVE.stash && G) { const id = G.id; wipe(THEME[G.room] ? THEME[G.room].bg : THEME.house.bg, () => openRoom(id)); } else if (G) coach();
}
function replayLesson(kind) { $('howSheet').hidden = true; const id = LESSONS[kind].room; Sfx.s('click', .3); wipe(THEME[roomOf(id)].bg, () => openRoom(id, kind)); }
function lessonFrame() {
  if (!LESSON.on) return;
  const S = LESSONS[LESSON.on].steps; LESSON.seen[G.mode] = 1;
  if (!LESSON.out) while (LESSON.at < S.length && (S[LESSON.at].done() || LESSON.seen[LESSON.on === 'free' ? 'spilled' : 'done'])) { const st = S[LESSON.at]; if (st.end) st.end(); LESSON.at++; Sfx.s('click', .25, 1.3); buzz(12); }
  // the first step of the mission has to stay true, or there's nothing to press Topple for
  let i = LESSON.at; if (i < S.length && S[0].live && G.mode === 'edit' && G.chk && !S[0].done()) i = 0;
  if (LESSON.at >= S.length && !LESSON.out) {
    SAVE.learned[LESSON.on] = 1; persist();
    if (LESSON.on === 'mission') { $('resNote').hidden = false; const back = SAVE.stash; stopLesson(); if (back) SAVE.stash = back; return; }
    LESSON.out = true;
  }
  const st = S[i], show = LESSON.out ? G.mode === 'spilled' || G.mode === 'edit' : G.mode === 'edit', txt = LESSON.out ? 'That\'s freestyle. Stand them up, add more, and go as big as you like.' : st.text(), key = i + txt + show;
  if (key !== LESSON.key) {
    LESSON.key = key; $('lesson').hidden = !show; $('lesText').textContent = txt; $('coach').hidden = true;
    $('lesDots').innerHTML = S.map((_, k) => `<b class="${k < i || LESSON.out ? 'on' : k === i ? 'now' : ''}"></b>`).join('');
    $('lesSkip').hidden = LESSON.out; $('lesNext').hidden = !(LESSON.out || st.next); $('lesNext').textContent = LESSON.out ? 'Done' : 'Next';
    document.querySelectorAll('.glow').forEach(e => e.classList.remove('glow')); if (show && !LESSON.out && st.glow) $(st.glow).classList.add('glow');
  }
  if (LESSON.on === 'free' && G.selProp >= 0) $('selBar').hidden = true;
}
function lessonHand() { // a finger showing the move
  const hd = $('hand'), st = LESSON.on && !LESSON.out && LESSONS[LESSON.on].steps[LESSON.at], P = st && st.hand && !gesture && G.mode === 'edit' && st.hand(); hd.toggleAttribute('hidden', !P); // (an svg has no .hidden)
  if (!P) return;
  if (P.length === 1) { const k = (G.time % 1.6) / 1.6; hd.style.transform = `translate(${P[0][0]}px, ${P[0][1] + (k < .5 ? 10 - 20 * k : 0)}px)`; hd.style.opacity = 1; return; }
  const q = Math.min(1, (G.time % 3.6) / 2.6) * (P.length - 1), i = Math.min(P.length - 2, Math.floor(q)), f = q - i; hd.style.transform = `translate(${P[i][0] + (P[i + 1][0] - P[i][0]) * f}px, ${P[i][1] + (P[i + 1][1] - P[i][1]) * f}px)`; hd.style.opacity = G.time % 3.6 > 2.9 ? 0 : 1;
}

// ---------- menu: the house itself ----------
const MENU = { on: false, house: 'house', veils: [], W: null, home: null, t: 0, az: 0, hover: null };
function openMenu() {
  stopLesson(); unstash();
  $('menu').hidden = false;
  resize(); if (TOWN_MENU()) arrangeTown(MENU.house, CW < CH ? 3 : 4); // the boards side by side, more to a row on a wide screen
  const W = buildWorld(HOUSES[MENU.house], true); MENU.W = W; MENU.on = true;
  buildRoom3D(W, MENU.house); R.topOutlines.visible = false; R.handle.visible = R.handleLine.visible = R.erase.visible = false;
  // your builds are standing in their rooms, and rooms you haven't finished are still dark
  const doms = [], K0 = R.group, free = SAVE.settings.free, pre = free ? FREE : '', next = nextUp(); MENU.veils = [];
  for (const r of W.rooms) {
    const [ox, oy] = HOUSE_OFFSETS[r.id];
    for (const d of heavy(unpackLayout(SAVE.layouts[pre + r.id]), levelDef(r.id).skin)) { const L = d.L === 'g' ? 'g' : r.id + ':' + d.L, x = d.x + ox, y = d.y + oy; doms.push({ ...d, x, y, L, z: layerZ(W, L, x, y) }); }
    for (const g of unpackGad(SAVE.layouts[pre + r.id + ':gad'])) { const o = buildGadgetMesh(g), x = g.x + ox, y = g.y + oy; o.grp.position.set(x, layerZ(W, g.L === 'g' ? 'g' : r.id + ':' + g.L, x, y), y); o.grp.rotation.y = -g.a; K0.add(o.grp); }
    const lit = free || !!marksOf(r.id).job, st = W.stairs.find(s => s.x >= r.x && s.x < r.x + r.w && s.y >= r.y && s.y < r.y + r.h), e = st ? 0 : r.elev, H = st ? 128 : MENU.house === 'nextdoor' ? 92 : TOWN.has(r.id) ? 70 : 64, dim = lit ? 0 : next && next.id === r.id ? .1 : TOWN.has(r.id) ? .28 : .56;
    const v = new T3.Mesh(new T3.BoxGeometry(r.w - 1, H, r.h - 1), new T3.MeshBasicMaterial({ color: lin(THEME[MENU.house].bg), transparent: true, opacity: dim, depthWrite: false, toneMapped: false })); v.position.set(r.x + r.w / 2, e + H / 2, r.y + r.h / 2); v.renderOrder = 8; v.userData = { id: r.id, base: dim }; K0.add(v); MENU.veils.push(v);
    if (lit) glowDisc(K0, r.x + r.w / 2, (st ? 0 : r.elev) + 1.4, r.y + r.h / 2, Math.min(r.w, r.h) * .62, '#ffcf80', .22);
  }
  for (const p of W.props) if (p.k === 'wheel') { const o = makeBallMesh('wheel', p.r, p.look); o.grp.position.set(p.x, p.r, p.y); o.grp.rotation.y = -p.a; }
  syncDominoes(doms, null, false, null); renderMenu(); fitMenu(); MENU.t = 0;
}
const TOWN_MENU = () => MENU.house === 'street' || MENU.house === 'city';
function fitMenu() {
  const [x0, y0, x1, y1] = MENU.W.bounds, P = []; for (const x of [x0, x1]) for (const y of [y0, y1]) P.push([x, 0, y], [x, y < y1 / 2 ? (TOWN_MENU() ? 70 : 105) : 40, y]);
  const wide = CW > CH * 1.1, area = clearArea(); if (wide) { area[0] = TOWN_MENU() ? -.33 : -.42; area[1] = .97; area[3] = .93; } MENU.home = fitPose(P, wide ? -.42 : -.3, wide ? .74 : .86, 20, area); Object.assign(cam, MENU.home); camera.near = cam.dist * .15; camera.far = cam.dist * 6; camera.updateProjectionMatrix(); applyCamera();
}
function menuFrame(dt) {
  MENU.t += dt; if (!REDUCE) { cam.az = MENU.home.az + Math.sin(MENU.t * .22) * .09; applyCamera(); }
  for (const v of MENU.veils) { const want = MENU.hover === v.userData.id ? 0 : v.userData.base; v.material.opacity += (want - v.material.opacity) * Math.min(1, dt * 8); v.visible = true; }
  updateTargets(null, false); FX.step(dt); WRECK.frame(dt, MENU.t, false, false, R.mood.lit);
}
function menuPick(sx, sy) { const h = rayFrom(sx, sy).intersectObjects(MENU.veils)[0]; return h ? h.object.userData.id : null; }
const pipsHtml = id => { const m = marksOf(id); return ['job', 'all', 'bonus'].map(k => `<b class="${m[k] ? 'on' : ''}"></b>`).join(''); };
function hopTo(h) { Sfx.s('click', .3); wipe(THEME[h].bg, () => { MENU.house = h; openMenu(); }); }
const isLight = hex => { const c = lin(hex); return c.r * .2126 + c.g * .7152 + c.b * .0722 > .24; };
const nextUp = () => !SAVE.settings.free && (LEVELS.find(l => HOUSES[MENU.house].includes(l.id) && !marksOf(l.id).job) || LEVELS.find(l => !marksOf(l.id).job)); // carry on in the world you're looking at
const tallest = L => fmtSize(L.tallest || (L.kmax || L.k0 || 1) * DH * L.unit, false); // the biggest domino you get to stand there
function renderMenu() {
  { // your dominoes, and today's board once you know how this works
    const n = earned(), nx = SETS.next(), cur = SETS.of(SAVE.settings.set || 'classic'), d = today(), b = $('todayBtn'), D = SAVE.day && SAVE.day.n === d.n && SAVE.day.done, run = SAVE.days.last >= d.n - 1 ? SAVE.days.run : 0, show = !SAVE.settings.free && (n > 0);
    b.hidden = !show; b.classList.toggle('on', !!D); b.lastElementChild.textContent = run > 1 ? run : ''; b.setAttribute('aria-label', `Today's topple: ${levelDef(d.room).name}, ${dayHow(d)}.${D ? ' Done.' : ''}${run > 1 ? ` ${run} days in a row.` : ''}`);
    $('setsBtn').hidden = SAVE.settings.free; $('setsN').textContent = `${n} ${n === 1 ? 'domino' : 'dominoes'} earned`; $('setsT').textContent = nx ? `${nx.name} at ${nx.at}` : 'Every set unlocked'; const c = $('setsPic'), q = c.getContext('2d'); q.clearRect(0, 0, c.width, c.height); q.drawImage(PICS[cur.id] || (PICS[cur.id] = SETS.portrait(cur.id, 330, 240)), 0, 0, c.width, c.height);
  }
  const free = SAVE.settings.free, host = $('strip'); host.innerHTML = ''; const next = nextUp();
  document.querySelectorAll('#menuMode button').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.free === '1') === free)));
  const RM = HOUSES[MENU.house], town = TOWN_MENU();
  $('menuTxt').textContent = free ? 'No goals and no limits. Pick a room and build the best chain you can.' : WORLDS[MENU.house].txt;
  for (const id of [...LEVELS.map(l => l.id).filter(id => RM.includes(id)), ...(town ? [] : [MENU.house])]) {
    const sb = isHouse(id), L = sb ? null : levelDef(id), b = document.createElement('button'); b.dataset.id = id; b.className = 'card' + (next && next.id === id ? ' next' : ''); b.style.setProperty('--c', sb ? '#fff8ea' : THEME[id].bg); if (sb || isLight(THEME[id].bg)) b.classList.add('light');
    const key = free && !sb ? FREE + id : id, n = (SAVE.layouts[key] || []).length;
    b.innerHTML = `<strong></strong><span></span><em>${sb || free ? '' : pipsHtml(id)}${town ? `<i>${tallest(L)}</i>` : ''}</em>`; b.children[0].textContent = sb ? 'Whole house' : L.name; b.children[1].textContent = free ? (n ? `${n.toLocaleString()} standing` : 'Empty') + (SAVE.chain[key] ? `. Best ${SAVE.chain[key].toLocaleString()}` : '') : sb ? (n ? `Sandbox, ${n} out` : 'Sandbox') : L.mission;
    b.setAttribute('aria-label', sb ? 'Whole house sandbox' : free ? `${L.name}, freestyle` : `${L.name}: ${L.mission}. ${nMarks(id)} of 3.`);
    b.addEventListener('click', () => goRoom(key)); b.addEventListener('pointerenter', () => { MENU.hover = id; }); b.addEventListener('pointerleave', () => { MENU.hover = null; }); host.append(b);
  }
  { const ids = Object.keys(WORLDS), at = ids.indexOf(MENU.house); // the way on to the next world, and back to the one before
    for (const [b, to, on] of [[$('hopBack'), ids[at - 1], 0], [$('hopBtn'), ids[at + 1], 1]]) { b.hidden = !to; if (!to) continue; const left = HOUSES[to].filter(id => !marksOf(id).job).length; if (on) b.firstChild.textContent = WORLDS[to].name; b.setAttribute('aria-label', `${WORLDS[to].go}. ${HOUSES[to].length} to play${left ? `, ${left} to finish` : ''}.`); b.style.setProperty('--c', THEME[to].bg); b.onclick = () => hopTo(to); } }
  if (next && RM.includes(next.id)) { const c = host.querySelector('.next'); host.scrollLeft = Math.max(0, c.offsetLeft - 40); } else host.scrollLeft = 0;
  if (next) { $('playNext').textContent = LEVELS.indexOf(next) === 0 && !nMarks(next.id) ? 'Start in the playroom' : `${HOUSES[houseOf(next.id)].some(id => marksOf(id).job) ? 'Next' : 'Start'}: ${next.name}`; } else $('playNext').textContent = 'Open the whole house';
  const sand = town ? 'house' : MENU.house, first = free && lessonFor(FREE + 'playroom'); if (first) $('playNext').textContent = 'Start in the playroom'; // the lesson is easier to follow in one room than in seven
  $('playNext').onclick = () => goRoom(next ? next.id : first ? FREE + 'playroom' : free && town ? FREE + RM[0] : sand);
  if (!next && !first) $('playNext').textContent = free && town ? `Play in the ${levelDef(RM[0]).name.toLowerCase()}` : 'Open the whole house';
  if (free) { const all = LEVELS.map(l => FREE + l.id).concat(['house', 'nextdoor']), top = Math.max(0, ...all.map(k => SAVE.chain[k] || 0)); $('tally').textContent = top ? `Longest chain so far: ${top.toLocaleString()} dominoes` : ''; return; }
  $('tally').textContent = '';
}
function renderTricks() { const u = $('trickList'); u.innerHTML = ''; $('trickHead').textContent = `Trick book, ${Object.keys(SAVE.tricks).length} of ${Object.keys(TRICKS).length}`; for (const k in TRICKS) { const li = document.createElement('li'); li.className = SAVE.tricks[k] ? 'on' : ''; li.innerHTML = '<b></b><div><strong></strong><span></span></div>'; li.querySelector('strong').textContent = TRICKS[k].name; li.querySelector('span').textContent = TRICKS[k].how; u.append(li); } }

// =====================================================================
// input
// =====================================================================
const pointers = new Map();
let gesture = null;
let spaceDown = false;

function nearestByScreen(list, sx, sy, radius, heightOf) {
  let best = -1, bd = radius;
  list.forEach((d, i) => {
    const [px, py, z] = toScreen(d.x, heightOf(d), d.y);
    if (z > 1) return;
    const dd = Math.hypot(px - sx, py - sy); if (dd < bd) { bd = dd; best = i; }
  });
  return best;
}
function pickDomino(sx, sy) { return nearestByScreen(G.layout, sx, sy, Math.max(26, 13 * (G.W.k0 || 1)), d => layerZ(G.W, d.L, d.x, d.y) + hOf(d) / 2); }
function pickProp(sx, sy) { if (!G.sandbox) return -1; return nearestByScreen(G.props, sx, sy, 26, p => layerZ(G.W, p.L || 'g', p.x, p.y) + p.r); }
function pickGadget(sx, sy) { return nearestByScreen(G.gadgets, sx, sy, 34, g => layerZ(G.W, g.L, g.x, g.y) + GADGETS[g.k].base + 3); }
function selZ() {
  if (G.selGad >= 0) { const g = G.gadgets[G.selGad]; return layerZ(G.W, g.L, g.x, g.y); }
  if (G.selProp >= 0) { const p = G.props[G.selProp]; return layerZ(G.W, p.L || 'g', p.x, p.y); }
  const [cx, cy] = selCentroid(); const d = G.layout[[...G.sel][0]];
  return layerZ(G.W, d ? d.L : 'g', cx, cy);
}
function selE() { let h = 9; for (const i of G.sel) h = Math.max(h, hOf(G.layout[i])); return selZ() + h + 3; }
function selCentroid() {
  if (G.selGad >= 0) { const g = G.gadgets[G.selGad]; return [g.x, g.y]; }
  if (G.selProp >= 0) { const p = G.props[G.selProp]; return [p.x, p.y]; }
  let x = 0, y = 0; for (const i of G.sel) { x += G.layout[i].x; y += G.layout[i].y; }
  return [x / G.sel.size, y / G.sel.size];
}
function handlePos() {
  const [cx, cy] = selCentroid();
  const e = selE();
  const px = handleRadiusWorld(cx, e, cy) / 9; // cm per pixel
  let rad = 34 * px;
  if (G.selGad >= 0) { const g = G.gadgets[G.selGad]; if (isLauncher(g)) return null; rad = Math.max(rad, GADGETS[g.k].len / 2 + 12 * px); return [cx + Math.cos(g.a) * rad, cy + Math.sin(g.a) * rad, cx, cy]; }
  if (G.sel.size > 1) for (const i of G.sel) rad = Math.max(rad, Math.hypot(G.layout[i].x - cx, G.layout[i].y - cy) + 16 * px);
  const ang = G.selProp >= 0 ? G.props[G.selProp].a : (G.sel.size === 1 ? G.layout[[...G.sel][0]].a : -Math.PI / 2);
  const hang = G.sel.size > 1 ? -Math.PI / 2 : ang;
  return [cx + Math.cos(hang) * rad, cy + Math.sin(hang) * rad, cx, cy];
}
function selectionValid(skip) {
  for (const i of G.sel) { const d = G.layout[i]; if (placeProblem(G.W, G.layout, d.x, d.y, d.a, skip, G.props, d.L, G.gadgets, d.k)) return false; }
  return true;
}
function propValid(p) {
  const L = p.L || 'g', d = 2 * p.r;
  if (G.gadgets.some(g => (g.L || 'g') === L && pointInPoly(p.x, p.y, gadgetPoly(g)))) return false;
  if (G.layout.some(o => (o.L || 'g') === L && Math.hypot(o.x - p.x, o.y - p.y) < p.r + 1)) return false;
  if (G.props.some(o => o !== p && (o.L || 'g') === L && Math.hypot(o.x - p.x, o.y - p.y) < p.r + o.r)) return false;
  if (L !== 'g') { // up on furniture: all of it on the top, clear of whatever else stands there
    const T = G.W.tops[L]; if (!T || !pointInPoly(p.x, p.y, T.poly) || closestOnPoly(p.x, p.y, T.poly)[2] < p.r * .6) return false;
    return !G.W.statics.some(s => s.ref !== T.f && s.z1 > T.z + .5 && s.z0 < T.z + d && (closestOnPoly(p.x, p.y, s.poly)[2] < p.r || pointInPoly(p.x, p.y, s.poly)));
  }
  for (const s of G.W.statics) { if (closestOnPoly(p.x, p.y, s.poly)[2] < p.r || pointInPoly(p.x, p.y, s.poly)) return false; }
  return inRoomOrDoor(G.W, p.x, p.y);
}
function localXY(e) { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }

function onDown(e) {
  if (!G) return;
  if (G.fly) { endFly(); return; } // a touch skips the fly-in
  $('colorPop').hidden = true;
  if (G.mode === 'preview') { stopPlayback(); return; }
  if (G.mode === 'miss') { restand(); return; }
  try { cv.setPointerCapture(e.pointerId); } catch (er) { /* synthetic pointer */ }
  const [sx, sy] = localXY(e);
  pointers.set(e.pointerId, [sx, sy]); LOUPE.at = e.pointerType === 'touch' && pointers.size === 1 ? [sx, sy] : null;
  if (G.mode !== 'edit') { // while a run plays, fingers steer the camera
    if (G.dir) G.dir.user = true;
    if (pointers.size === 2) startTwoFinger(); else gesture = { type: 'orbit', last: [sx, sy] };
    return;
  }
  if (e.pointerType === 'mouse' && (e.button === 2)) { gesture = { type: 'orbit', last: [sx, sy] }; return; }
  if (e.pointerType === 'mouse' && (e.button === 1 || spaceDown || e.shiftKey)) { gesture = { type: 'pan', last: [sx, sy] }; return; }
  if (pointers.size === 2) { startTwoFinger(); return; }
  if (pointers.size > 2) return;
  { const bp = boxPickAt(sx, sy); if (bp) { pointers.delete(e.pointerId); gesture = null; takeFromBox(bp); return; } }
  // a piece was picked up along the way: dragging on open floor goes straight back to building
  let wasHolding = false;
  if (G.tool === 'move' && G.autoMove && !overPiece(sx, sy) && floorPoint(sx, sy)) { setTool('build'); wasHolding = true; }
  if (G.tool === 'build') {
    // grabbing a gadget or its landing target while building just works
    if (pickReticle(sx, sy) >= 0 || touchGadget(sx, sy) >= 0) { setTool('move', true); onDownMove(sx, sy); return; }
    let fp = floorPoint(sx, sy);
    const hd = rayFrom(sx, sy).intersectObject(R.dom)[0]; // a finger on a domino means that domino, not the floor behind it
    const nd = !hd && e.pointerType === 'touch' ? nearestByScreen(G.layout, sx, sy, 15, d => layerZ(G.W, d.L, d.x, d.y) + hOf(d) / 2) : -1, onDom = hd ? hd.instanceId : nd;
    let off = null; if (onDom >= 0 && G.layout[onDom]) { const d = G.layout[onDom]; fp = [d.x, d.y, layerZ(G.W, d.L, d.x, d.y), d.L || 'g']; const b = toScreen(d.x, fp[2], d.y); if (Math.hypot(b[0] - sx, b[1] - sy) > 5) off = [b[0] - sx, b[1] - sy]; } // touched partway up a tall one: the line sets off from its foot
    if (!fp) { gesture = { type: 'orbit', last: [sx, sy] }; return; }
    pushUndo();
    const before = G.layout.length, gid = G.nextG++;
    const g = { type: 'stroke', before, full: false, L: fp[3], z: fp[2], sx, sy, off, wasHolding };
    g.stroke = makeStroke(G.W, G.layout, SAVE.settings.spacing, SAVE.settings.smart, i => onPlaced(i, g, gid), fp[3], G.gadgets, G.props);
    gesture = g;
    if (G.W.noPlace.some(n => pointInPoly(fp[0], fp[1], n.poly))) toast('Too slippery to build on the bath mat.');
    // starting next to the marble: the first domino squares itself up in its path
    const m = G.props.find(p => p.start && (p.L || 'g') === fp[3] && Math.hypot(p.x - fp[0], p.y - fp[1]) < Math.max(17, p.lead + 9 * G.W.k0));
    const mx = m && m.x + Math.cos(m.a) * m.lead, my = m && m.y + Math.sin(m.a) * m.lead;
    if (onDom >= 0 || !(m && !G.layout.some(d => Math.hypot(d.x - mx, d.y - my) < 5 * G.W.k0) && g.stroke.startAt(mx, my, m.a))) g.stroke.start(fp[0], fp[1]);
    updateHud();
  } else if (G.tool === 'gadget') {
    const fp = floorPoint(sx, sy);
    if (!fp) { gesture = { type: 'orbit', last: [sx, sy] }; return; }
    gesture = { type: 'place', sx, sy, fp };
  } else if (G.tool === 'erase') {
    pushUndo(); gesture = { type: 'erase', removed: 0 }; eraseAt(sx, sy);
  } else if (G.tool === 'move') onDownMove(sx, sy);
}
function overPiece(sx, sy) {
  if (pickReticle(sx, sy) >= 0 || touchGadget(sx, sy) >= 0) return true;
  if ((G.sel.size || G.selProp >= 0 || G.selGad >= 0) && handlePos()) { const [hx, hy] = handlePos(), [px, py] = toScreen(hx, selE(), hy); if (Math.hypot(px - sx, py - sy) < 26) return true; }
  return nearestByScreen(G.layout, sx, sy, 13, d => layerZ(G.W, d.L, d.x, d.y) + hOf(d) / 2) >= 0 || pickProp(sx, sy) >= 0;
}
function pickReticle(sx, sy) {
  const order = G.gadgets.map((g, i) => i).sort((a, b) => (b === G.selGad) - (a === G.selGad));
  for (const i of order) { const g = G.gadgets[i]; if (!isLauncher(g) || !g.aim) continue; const [px, py, z] = toScreen(g.aim[0], g.aim[2] + 1, g.aim[1]); if (z < 1 && Math.hypot(px - sx, py - sy) < 26) return i; }
  return -1;
}
function touchGadget(sx, sy) { // the gadget actually under the finger
  const h = rayFrom(sx, sy).intersectObject(R.gadGroup, true)[0]; if (!h) return -1;
  for (let o = h.object; o; o = o.parent) { const i = R.gadMeshes.findIndex(m => m.grp === o); if (i >= 0) return i; }
  return -1;
}
function onDownMove(sx, sy) {
  { const i = pickReticle(sx, sy); if (i >= 0) { pushUndo(); G.sel.clear(); G.selProp = -1; G.selGad = i; G.gadVer++; updateSelBar(); gesture = { type: 'aim', gi: i, moved: false, orig: snapshotSel() }; return; } }
    if ((G.sel.size || G.selProp >= 0 || G.selGad >= 0) && handlePos()) {
      const [hx, hy, cx, cy] = handlePos(), he = selE();
      const [px, py] = toScreen(hx, he, hy);
      if (Math.hypot(px - sx, py - sy) < 26) {
        pushUndo();
        const w0 = planeAt(sx, sy, he) || [hx, hy];
        gesture = { type: 'rotate', cx, cy, he, a0: Math.atan2(w0[1] - cy, w0[0] - cx), orig: snapshotSel() };
        return;
      }
    }
    const tg = touchGadget(sx, sy), gi = tg >= 0 ? tg : pickGadget(sx, sy);
    const pi = gi >= 0 ? -1 : pickProp(sx, sy);
    const di = gi >= 0 || pi >= 0 ? -1 : pickDomino(sx, sy);
    gesture = { type: 'tap', sx, sy, di, pi, gi, moved: false };
    if (di >= 0) {
      gesture.lp = setTimeout(() => {
        if (!gesture || gesture.type !== 'tap' || gesture.moved) return;
        const grp = G.layout[di].g; G.sel.clear(); G.selProp = -1;
        G.layout.forEach((d, i) => { if (d.g === grp) G.sel.add(i); });
        gesture.held = true; buzz(14);
        updateSelBar();
      }, 380);
    }
}
// ---------- holding a piece: turn it between two fingers ----------
// Two fingers on or around a domino, gadget or marble pick it up: it follows the fingers' midpoint and turns as
// they twist, like turning a real domino between finger and thumb. On a trackpad (Safari's rotate gesture),
// with option-scroll, or with [ and ], the piece under the pointer (or the selection) turns in place.
function pickAny(sx, sy) {
  const gi = pickGadget(sx, sy); if (gi >= 0) return G.gadgets[gi].lock ? null : { gi };
  const pi = pickProp(sx, sy); if (pi >= 0) return { pi };
  const di = pickDomino(sx, sy); if (di >= 0) return { di };
  return null;
}
function selHit(sx, sy) {
  if (G.selGad >= 0 && G.gadgets[G.selGad].lock) return false;
  if (G.selGad >= 0) return pickGadget(sx, sy) === G.selGad;
  if (G.selProp >= 0) return pickProp(sx, sy) === G.selProp;
  if (!G.sel.size) return false;
  const di = pickDomino(sx, sy); return di >= 0 && G.sel.has(di);
}
function beginHold(points) {
  if (!G || G.mode !== 'edit') return null;
  const cont = gesture && (gesture.type === 'drag' || gesture.type === 'rotate') ? gesture : null;
  if (!cont) {
    let pk = null;
    if (!points.some(q => selHit(q[0], q[1]))) {
      for (const q of points) { pk = pickAny(q[0], q[1]); if (pk) break; }
      if (!pk) return null;
      G.sel.clear(); G.selProp = -1; G.selGad = -1;
      if (pk.gi != null) G.selGad = pk.gi; else if (pk.pi != null) G.selProp = pk.pi; else G.sel.add(pk.di);
      G.gadVer++;
    }
    pushUndo();
  }
  const orig = snapshotSel(), H = { orig, revert: cont ? cont.orig : orig, he: selZ(), da: 0, moved: !!cont, snapped: null, clearAfter: G.tool !== 'move' };
  // what a lone domino can line up with: its neighbours, and the walls
  H.cands = [0, Math.PI / 4, Math.PI / 2, 3 * Math.PI / 4];
  if (orig.doms && orig.doms.length === 1) {
    const d = G.layout[orig.doms[0][0]];
    G.layout.forEach((o, j) => { if (j !== orig.doms[0][0] && o.L === d.L && Math.hypot(o.x - d.x, o.y - d.y) < 16) H.cands.push(o.a); });
  }
  updateSelBar(); return H;
}
const wrapPi = a => Math.atan2(Math.sin(a), Math.cos(a));
function snapTurn(H, da) {
  const o = H.orig; let best = null;
  if (o.doms && o.doms.length === 1) {
    const a1 = o.doms[0][3] + da;
    for (const c of H.cands) { let df = (c - a1) % Math.PI; if (df > Math.PI / 2) df -= Math.PI; if (df < -Math.PI / 2) df += Math.PI; if (Math.abs(df) < 5 * Math.PI / 180 && (best == null || Math.abs(df) < Math.abs(best))) best = df; }
  } else if (o.gad) {
    const a1 = o.gad[2] + da, st = Math.PI / 12, df = Math.round(a1 / st) * st - a1; if (Math.abs(df) < 4 * Math.PI / 180) best = df;
  } else {
    const st = Math.PI / 12, df = Math.round(da / st) * st - da; if (Math.abs(df) < 3 * Math.PI / 180) best = df;
  }
  const key = best == null ? null : Math.round((da + best) * 1000);
  if (key != null && key !== H.snapped) buzz(8);
  H.snapped = key;
  return best == null || H.noSnap ? da : da + best;
}
function aimZ(x, y, z0) {
  for (const id in G.W.tops) { const T = G.W.tops[id]; if (Math.abs(T.z - z0) < 3 && pointInPoly(x, y, T.poly)) return T.z; }
  return floorAt(G.W, x, y);
}
// place the held piece: turned by da about the point m0, which has moved to m
function holdApply(H, m0, m, da) {
  da = snapTurn(H, da);
  const c = Math.cos(da), s = Math.sin(da);
  const f = (x, y, a) => [m[0] + (x - m0[0]) * c - (y - m0[1]) * s, m[1] + (x - m0[0]) * s + (y - m0[1]) * c, a + da];
  applySel(H.orig, f);
  if (H.orig.gad && H.orig.aim) {
    // a catapult's landing target swings round with it
    const g = G.gadgets[G.selGad], [ax, ay] = f(H.orig.aim[0], H.orig.aim[1], 0);
    g.aim = [ax, ay, aimZ(ax, ay, H.orig.aim[2])];
    G.dragBad = !!placeGadgetProblem(G.W, G.layout, g, G.gadgets, g, G.props); G.gadVer++;
  }
  if (Math.abs(da) > .01 || Math.hypot(m[0] - m0[0], m[1] - m0[1]) > .3) H.moved = true;
  G.dirty = true;
}
function endHold(H) {
  if (!H.moved) { G.undo.pop(); }
  else {
    if (H.orig.gad && H.orig.aim && !G.dragBad) { const g = G.gadgets[G.selGad]; setAim(g, g.aim); }
    if (G.dragBad) {
      applySel(H.revert, (x, y, a) => [x, y, a]);
      if (H.revert.gad) { const g = G.gadgets[G.selGad]; g.L = H.revert.L; g.aim = H.revert.aim; G.gadVer++; }
      G.undo.pop(); toast("That spot is taken. It's back where it was.");
    }
    G.dragBad = false; changed();
  }
  if (H.clearAfter) { G.sel.clear(); G.selProp = -1; if (G.selGad >= 0) { G.selGad = -1; G.gadVer++; } }
  updateSelBar();
}
function fingerFrame(H) {
  const [a, b] = [...pointers.values()];
  const wa = planeAt(a[0], a[1], H.he), wb = planeAt(b[0], b[1], H.he);
  if (!wa || !wb) return null;
  return { m: [(wa[0] + wb[0]) / 2, (wa[1] + wb[1]) / 2], ang: Math.atan2(wb[1] - wa[1], wb[0] - wa[0]) };
}
// a turn that isn't from fingers on the screen: the selection, or the piece under the pointer, turns in place
function turnHold(sx, sy) {
  const pts = sx != null ? [[sx, sy]] : [];
  let H = null;
  if (G.sel.size || G.selGad >= 0 || G.selProp >= 0) {
    if (!pts.length || selHit(sx, sy) || !pickAny(sx, sy)) { pushUndo(); H = { orig: snapshotSel(), he: selZ(), da: 0, moved: false, snapped: null, clearAfter: false, cands: [0, Math.PI / 4, Math.PI / 2, 3 * Math.PI / 4] }; H.revert = H.orig; }
  }
  if (!H && pts.length) H = beginHold(pts);
  if (!H) return null;
  H.m0 = selCentroid(); return H;
}
let hoverXY = null, tpad = null, wheelHold = null;
function snapshotSel() {
  if (G.selGad >= 0) { const g = G.gadgets[G.selGad]; return { gad: [g.x, g.y, g.a], L: g.L, aim: g.aim && g.aim.slice() }; }
  if (G.selProp >= 0) { const p = G.props[G.selProp]; return { prop: [p.x, p.y, p.a], L: p.L || 'g' }; }
  return { doms: [...G.sel].map(i => [i, G.layout[i].x, G.layout[i].y, G.layout[i].a]) };
}
// ---------- launcher aiming ----------
const isLauncher = g => g && GADGETS[g.k].kind === 'launcher';
function faceAim(g) { if (isLauncher(g) && g.aim) g.a = Math.atan2(g.aim[1] - g.y, g.aim[0] - g.x); }
function planOf(g) { return launchPlan(G.W, { ...g, z: layerZ(G.W, g.L || 'g', g.x, g.y) }); }
function surfaceAt(x, y, z) {
  for (const id in G.W.tops) { const T = G.W.tops[id]; if (Math.abs(T.z - z) < 3 && pointInPoly(x, y, T.poly)) return T.f.label ? 'the ' + T.f.label.toLowerCase() : 'the furniture'; }
  return 'the floor';
}
function lockedTarget(g) { return g.aim ? G.W.targets.find(t => Math.hypot(t.x - g.aim[0], t.y - g.aim[1]) < .6) : null; }
function aimStatus(g) {
  const P = planOf(g), t = lockedTarget(g);
  if (P.clamped) return { bad: true, text: 'Too far: it falls short', P };
  if (P.blocked) return { bad: true, text: 'Something is in the way', P };
  return { bad: false, locked: !!t, text: t ? `Aimed at the ${t.label.toLowerCase()}` : `Lands on ${surfaceAt(...g.aim)}`, P };
}
// the first surface under the finger: floor, rug or any furniture top
function aimPoint(sx, sy) {
  const hits = rayFrom(sx, sy).intersectObjects([...R.pick, R.furn], true);
  for (const h of hits) {
    if (!h.face) continue;
    const n = h.face.normal.clone().transformDirection(h.object.matrixWorld);
    if (n.y > .5) return [h.point.x, h.point.z, h.point.y];
  }
  return null;
}
function setAim(g, p) {
  const prev = [g.aim, g.a];
  g.aim = snapAim(G.W, p[0], p[1], p[2]).aim; faceAim(g);
  if (placeGadgetProblem(G.W, G.layout, g, G.gadgets, g, G.props)) { [g.aim, g.a] = prev; return false; }
  G.gadVer++; return true;
}
// a new launcher aims at the nearest target it can reach, or straight ahead
function defaultAim(g) {
  let best = null, bd = 1e9;
  for (const t of G.W.targets) {
    const aim = snapAim(G.W, t.x, t.y, t.mounted ? t.z0 : t.base).aim, P = planOf({ ...g, aim });
    const d = Math.hypot(t.x - g.x, t.y - g.y);
    if (!P.clamped && !P.blocked && d < bd) { bd = d; best = aim; }
  }
  if (best) return best;
  const x = g.x + Math.cos(g.a) * 100, y = g.y + Math.sin(g.a) * 100;
  return [x, y, layerZ(G.W, layerAt(G.W, x, y), x, y)];
}
function placeGadget(fp) {
  const k = G.gadType;
  if (gadLeft(k) <= 0) { toast(`No ${GADGETS[k].name.toLowerCase()}s left for this room.`); return; }
  const a = Math.atan2(cam.tz - camera.position.z, cam.tx - camera.position.x);
  const gd = { k, x: fp[0], y: fp[1], a, L: fp[3], power: GADGETS[k].pdef };
  const why = placeGadgetProblem(G.W, G.layout, gd, G.gadgets, null, G.props);
  if (why) { toast(why === 'edge' ? 'It needs to sit fully on the surface.' : why === 'slippery' ? 'Too slippery here.' : "There isn't room for it there."); return; }
  if (isLauncher(gd)) {
    gd.aim = defaultAim(gd); faceAim(gd);
    if (placeGadgetProblem(G.W, G.layout, gd, G.gadgets, null, G.props)) { gd.a = a; gd.aim = [gd.x + Math.cos(a) * 100, gd.y + Math.sin(a) * 100, layerZ(G.W, 'g', gd.x, gd.y)]; }
  }
  pushUndo();
  G.gadgets.push(gd);
  setTool('move', true); G.selGad = G.gadgets.length - 1; G.gadVer++; Sfx.s('thud', .35);
  changed();
  if (isLauncher(gd)) { const t = lockedTarget(gd); toast(t ? `Aimed at the ${t.label.toLowerCase()}. Drag the ring to change it.` : 'Drag the ring to where the marble should land.'); }
  else toast('Aim it with the white handle and set the ' + GADGETS[gd.k].label.toLowerCase() + '.');
}
function onPlaced(i, g, gid) {
  if (G.layout.length > G.budget) {
    G.layout.pop(); g.stroke.placed.pop(); g.full = true;
    toast(G.sandbox ? `That's ${G.budget.toLocaleString()} dominoes, as many as the game can hold.` : `The box is empty. This room gives you ${G.budget}.`);
    return;
  }
  const d = G.layout[i], sc = SAVE.settings.color; d.c = sc >= 0 ? sc : i % PAL.length; d.g = gid; d.born = performance.now();
  if (R.set) Sfx.piece(R.set, d.c, i, 0, .17, 1); else Sfx.place(d.c, R.skin); buzz(5); FOLK.near(d); if (G.W.extras.length && G.layout.length < 400) { settleExtras(G.W, G.layout, G.gadgets); WRECK.aside(); }
  updateHud();
  if (SAVE.settings.shaky && Math.random() < 0.014) {
    const near = G.layout.some((o, j) => j !== i && Math.hypot(o.x - d.x, o.y - d.y) < DH + 1);
    if (near) { g.spill = i; g.full = true; }
  }
}
function eraseAt(sx, sy) {
  let n = 0;
  for (let i = G.layout.length - 1; i >= 0; i--) {
    const d = G.layout[i], [px, py, z] = toScreen(d.x, layerZ(G.W, d.L, d.x, d.y) + hOf(d) / 2, d.y);
    if (z < 1 && Math.hypot(px - sx, py - sy) < 22) { G.layout.splice(i, 1); n++; }
  }
  const fp = floorPoint(sx, sy);
  G.eraseAt = fp ? [fp[0], fp[1]] : null;
  if (fp) G.eraseR = handleRadiusWorld(fp[0], fp[2], fp[1]) / 9 * 22;
  if (n) { gesture.removed += n; updateHud(); Sfx.s('click', .2, .8); }
}
function startTwoFinger() {
  LOUPE.at = null;
  if (gesture && gesture.type === 'stroke') {
    const placed = G.layout.length - gesture.before;
    if (placed <= 3) { const u = G.undo.pop(); if (u) { G.layout = u.layout; G.props = u.props; } updateHud(); }
    else changed();
  }
  if (gesture && gesture.lp) clearTimeout(gesture.lp);
  const [a, b] = [...pointers.values()];
  if (G.mode === 'edit' && G.tool !== 'erase') {
    // pinching a piece means fingers close together around it; anything wider is the camera
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], gap = Math.hypot(a[0] - b[0], a[1] - b[1]), held = [mid, a, b].some(q => selHit(q[0], q[1]));
    const near = !!pickAny(mid[0], mid[1]) && gap < 130, busyDrag = gesture && (gesture.type === 'drag' || gesture.type === 'rotate'), H = held || near || busyDrag ? beginHold(held ? [mid, a, b] : [mid]) : null;
    if (H) { H.gap = gap;
      const fr = fingerFrame(H);
      if (fr) { H.m0 = fr.m; H.ang0 = fr.ang; gesture = { type: 'grip', H }; return; }
      endHold(H);
    }
  }
  gesture = { type: 'two', d: Math.hypot(a[0] - b[0], a[1] - b[1]), ang: Math.atan2(b[1] - a[1], b[0] - a[0]), mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] };
}
function panBy(fromS, toS) {
  const p0 = planeAt(fromS[0], fromS[1], cam.ty), p1 = planeAt(toS[0], toS[1], cam.ty);
  if (!p0 || !p1) return;
  cam.tx -= p1[0] - p0[0]; cam.tz -= p1[1] - p0[1];
  clampTarget(); applyCamera();
}
function clampTarget() {
  const [x0, y0, x1, y1] = G.W.bounds;
  cam.tx = Math.max(x0 - 80, Math.min(x1 + 80, cam.tx)); cam.tz = Math.max(y0 - 80, Math.min(y1 + 80, cam.tz));
}
function zoomBy(f, sx, sy) {
  const nd = Math.max(cam.minD, Math.min(cam.maxD, cam.dist * f)), k = nd / cam.dist;
  // scale the camera about the point under the fingers, so that point stays put on screen
  const p = sx != null ? planeAt(sx, sy, cam.ty) : null;
  if (p) { cam.tx = p[0] + (cam.tx - p[0]) * k; cam.tz = p[1] + (cam.tz - p[1]) * k; clampTarget(); }
  cam.dist = nd; applyCamera();
}
function orbitBy(dx, dy) {
  cam.az -= dx * 0.008; cam.el = Math.max(0.28, Math.min(1.45, cam.el + dy * 0.006));
  applyCamera();
}
function onMove(e) {
  if (!G) return;
  const [sx, sy] = localXY(e);
  if (!pointers.has(e.pointerId)) {
    if (e.pointerType === 'mouse') hoverXY = [sx, sy];
    if (G.tool === 'erase' && e.pointerType === 'mouse' && G.mode === 'edit') { const fp = floorPoint(sx, sy); G.eraseAt = fp ? [fp[0], fp[1]] : null; if (fp) G.eraseR = handleRadiusWorld(fp[0], fp[2], fp[1]) / 9 * 22; }
    return;
  }
  pointers.set(e.pointerId, [sx, sy]); if (LOUPE.at) LOUPE.at = [sx, sy];
  if (!gesture) return;
  moveTo(sx, sy, e);
}
function moveTo(sx, sy, e) {
  if (gesture.type === 'grip') {
    if (pointers.size < 2) return;
    const H = gesture.H, fr = fingerFrame(H); if (!fr) return;
    { const [a, b] = [...pointers.values()], gap = Math.hypot(a[0] - b[0], a[1] - b[1]); // spreading without twisting: they wanted to zoom
      if (H.gap && Math.abs(H.last || 0) < .22 && Math.abs(Math.log(gap / H.gap)) > .2) { applySel(H.orig, (x, y, a) => [x, y, a]); if (H.orig.gad) { const g = G.gadgets[G.selGad]; g.L = H.orig.L; g.aim = H.orig.aim; G.gadVer++; } H.moved = false; G.dragBad = false; endHold(H); gesture = { type: 'two', d: gap, ang: Math.atan2(b[1] - a[1], b[0] - a[0]), mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; return; } }
    H.da = wrapPi(fr.ang - H.ang0) + (H.turns || 0);
    if (Math.abs(H.da - (H.last || 0)) > Math.PI) { H.turns = (H.turns || 0) + (H.da < (H.last || 0) ? 2 * Math.PI : -2 * Math.PI); H.da = wrapPi(fr.ang - H.ang0) + H.turns; }
    H.last = H.da;
    holdApply(H, H.m0, fr.m, H.da);
  } else if (gesture.type === 'two') {
    if (pointers.size < 2) return;
    const [a, b] = [...pointers.values()];
    const d = Math.hypot(a[0] - b[0], a[1] - b[1]), ang = Math.atan2(b[1] - a[1], b[0] - a[0]), mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    panBy(gesture.mid, mid);
    if (gesture.d > 10) zoomBy(gesture.d / d, mid[0], mid[1]);
    let da = ang - gesture.ang; da = Math.atan2(Math.sin(da), Math.cos(da));
    if (Math.abs(da) < 0.5) { cam.az += da; applyCamera(); }
    gesture.d = d; gesture.ang = ang; gesture.mid = mid;
  } else if (gesture.type === 'pan') {
    panBy(gesture.last, [sx, sy]); gesture.last = [sx, sy];
  } else if (gesture.type === 'orbit') {
    orbitBy(sx - gesture.last[0], sy - gesture.last[1]); gesture.last = [sx, sy];
  } else if (gesture.type === 'stroke') {
    if (gesture.full) return;
    const events = e ? (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]) : [null];
    for (const ev of events) {
      if (gesture.full) break;
      if (Math.hypot(sx - gesture.sx, sy - gesture.sy) > 8) gesture.moved = true;
      let [ex, ey] = ev ? localXY(ev) : [sx, sy]; if (gesture.off) { const [ox, oy] = gesture.off, w = 1 - Math.hypot(ex - gesture.sx, ey - gesture.sy) / (Math.hypot(ox, oy) * 3.5); if (w > 0) { ex += ox * w; ey += oy * w; } } // the foot and the finger come together as it moves away
      // follow the finger on the stroke's own surface (a tabletop, or the floor under it)
      let q = null;
      if (gesture.L !== 'g') q = planeAt(ex, ey, gesture.z);
      else { const fp = floorPoint(ex, ey); q = fp && fp[3] === 'g' ? fp : planeAt(ex, ey, gesture.z); }
      if (q) gesture.stroke.move(q[0], q[1]);
    }
    if (gesture.spill != null) triggerSpill(gesture.spill);
  } else if (gesture.type === 'erase') {
    eraseAt(sx, sy);
  } else if (gesture.type === 'place') {
    if (Math.hypot(sx - gesture.sx, sy - gesture.sy) > 8) gesture = { type: 'orbit', last: [sx, sy] };
  } else if (gesture.type === 'tap') {
    if (Math.hypot(sx - gesture.sx, sy - gesture.sy) > 6) {
      gesture.moved = true; clearTimeout(gesture.lp);
      if (gesture.gi >= 0 && G.gadgets[gesture.gi].lock) { G.sel.clear(); G.selProp = -1; G.selGad = gesture.gi; G.gadVer++; updateSelBar(); gesture = null; toast(BOLTED); return; }
      if (gesture.gi >= 0) { G.sel.clear(); G.selProp = -1; G.selGad = gesture.gi; }
      else if (gesture.pi >= 0) { G.sel.clear(); G.selGad = -1; G.selProp = gesture.pi; }
      else if (gesture.di >= 0) { G.selGad = -1; if (!G.sel.has(gesture.di)) { G.sel.clear(); G.selProp = -1; G.sel.add(gesture.di); } }
      else { gesture = { type: 'orbit', last: [sx, sy] }; return; } // drag on empty floor turns the view
      pushUndo();
      const [cx, cy] = selCentroid(), he = selZ();
      const w0 = planeAt(gesture.sx, gesture.sy, he) || [cx, cy];
      gesture = { type: 'drag', he, w0, orig: snapshotSel() };
      updateSelBar();
    }
  } else if (gesture.type === 'aim') {
    const p = aimPoint(sx, sy); if (!p) return;
    gesture.moved = true;
    if (setAim(G.gadgets[gesture.gi], p)) updateSelBar();
  } else if (gesture.type === 'drag' && gesture.orig.gad) {
    // gadgets can hop between the floor and furniture tops
    const fp = floorPoint(sx, sy); if (!fp) return;
    const g = G.gadgets[G.selGad];
    g.x = fp[0]; g.y = fp[1]; g.L = fp[3]; faceAim(g); G.gadVer++; updateSelBar();
    G.dragBad = !!placeGadgetProblem(G.W, G.layout, g, G.gadgets, g, G.props);
  } else if (gesture.type === 'drag' && gesture.orig.prop) {
    // so can the marble
    const fp = floorPoint(sx, sy); if (!fp) return;
    const p = G.props[G.selProp]; p.x = fp[0]; p.y = fp[1]; p.L = fp[3]; G.dragBad = !propValid(p);
  } else if (gesture.type === 'drag') {
    const w = planeAt(sx, sy, gesture.he); if (!w) return;
    const dx = w[0] - gesture.w0[0], dy = w[1] - gesture.w0[1];
    applySel(gesture.orig, (x, y, a) => [x + dx, y + dy, a]);
  } else if (gesture.type === 'rotate') {
    const w = planeAt(sx, sy, gesture.he); if (!w) return;
    let da = Math.atan2(w[1] - gesture.cy, w[0] - gesture.cx) - gesture.a0;
    if (gesture.orig.gad) { const step = Math.PI / 72; da = Math.round((gesture.orig.gad[2] + da) / step) * step - gesture.orig.gad[2]; }
    const c = Math.cos(da), s = Math.sin(da);
    applySel(gesture.orig, (x, y, a) => [gesture.cx + (x - gesture.cx) * c - (y - gesture.cy) * s, gesture.cy + (x - gesture.cx) * s + (y - gesture.cy) * c, a + da]);
  }
}
function applySel(orig, f) {
  if (orig.gad) {
    const g = G.gadgets[G.selGad]; [g.x, g.y, g.a] = f(...orig.gad);
    G.dragBad = !!placeGadgetProblem(G.W, G.layout, g, G.gadgets, g, G.props); G.gadVer++;
    return;
  }
  if (orig.prop) { const p = G.props[G.selProp]; [p.x, p.y, p.a] = f(...orig.prop); G.dragBad = !propValid(p); }
  else {
    for (const [i, x, y, a] of orig.doms) { const d = G.layout[i]; [d.x, d.y, d.a] = f(x, y, a); }
    G.dragBad = !selectionValid(G.sel);
  }
}
function onUp(e) {
  if (!pointers.has(e.pointerId)) return;
  pointers.delete(e.pointerId); LOUPE.at = null;
  if (!gesture) return;
  if (gesture.type === 'grip') { endHold(gesture.H); gesture = pointers.size ? { type: 'two', d: 0, ang: 0, mid: [0, 0] } : null; return; }
  if (gesture.type === 'two') { if (pointers.size === 0) gesture = null; return; }
  if (pointers.size > 0) return;
  const g = gesture; gesture = null;
  if (g.type === 'stroke') {
    const n0 = g.stroke.placed.length, a = g.stroke.anchor;
    if (!n0 && a >= 0) { // a tap on a standing domino picks it up
      G.undo.pop(); setTool('move', true); G.sel.add(a); updateSelBar(); return;
    }
    const pi = g.moved ? -1 : pickProp(g.sx, g.sy);
    if (pi >= 0 && n0 <= 1 && G.layout.length <= g.before + 1) { // so does a tap on the marble, in freestyle
      const u = G.undo.pop(); G.layout = u.layout; setTool('move', true); G.selProp = pi; changed(); updateSelBar(); if (!LESSON.on) toast('Drag it anywhere, even up onto furniture. The white handle turns it.'); return;
    }
    if (g.wasHolding && n0 <= 1 && G.layout.length <= g.before + 1) { const u = G.undo.pop(); G.layout = u.layout; changed(); return; } // that was just a tap to let go
    if (!g.full && g.stroke.finish()) buzz(12);
    if (G.layout.length === g.before && !g.stroke.nudged) G.undo.pop();
    changed();
  } else if (g.type === 'erase') {
    G.eraseAt = null;
    if (!g.removed) G.undo.pop(); else changed();
  } else if (g.type === 'place') {
    placeGadget(g.fp);
  } else if (g.type === 'tap') {
    clearTimeout(g.lp);
    if (g.held) return;
    const now = performance.now();
    if (g.gi >= 0) { G.sel.clear(); G.selProp = -1; G.selGad = g.gi; G.gadVer++; }
    else if (g.pi >= 0) { G.sel.clear(); G.selGad = -1; G.selProp = g.pi; }
    else if (g.di >= 0) {
      if (G.sel.size === 1 && G.sel.has(g.di) && now - (G.lastTap || 0) < 320) { pushUndo(); flipSel(); }
      else { G.sel.clear(); G.selProp = -1; G.sel.add(g.di); }
      if (G.selGad >= 0) { G.selGad = -1; G.gadVer++; }
      G.lastTap = now;
    } else { if (G.autoMove) { setTool('build'); return; } G.sel.clear(); G.selProp = -1; if (G.selGad >= 0) { G.selGad = -1; G.gadVer++; } }
    updateSelBar();
  } else if (g.type === 'aim') {
    if (!g.moved) G.undo.pop(); else changed();
    updateSelBar();
  } else if (g.type === 'drag' || g.type === 'rotate') {
    if (G.dragBad) { applySel(g.orig, (x, y, a) => [x, y, a]); if (g.orig.prop) G.props[G.selProp].L = g.orig.L; if (g.orig.gad) { const gg = G.gadgets[G.selGad]; gg.L = g.orig.L; gg.aim = g.orig.aim; } G.undo.pop(); toast("That spot is taken. It's back where it was."); }
    G.dragBad = false; buildPropsIfMoved(); changed();
  }
}
function buildPropsIfMoved() { /* props are drawn from G.props each frame */ }
function triggerSpill(i) {
  gesture = null; pointers.clear();
  changed();
  WRECK.reset(); endFly(); G.pace = null; G.lastH = 0; G.stop = 0; G.sim = makeSim(G.W, G.layout, G.props, G.gadgets);
  const d = G.layout[i]; let best = null, bd = 1e9;
  G.layout.forEach((o, j) => { if (j === i) return; const dd = Math.hypot(o.x - d.x, o.y - d.y); if (dd < bd) { bd = dd; best = o; } });
  const s = best && ((best.x - d.x) * Math.cos(d.a) + (best.y - d.y) * Math.sin(d.a)) < 0 ? -1 : 1;
  topple(G.sim, i, s, 2.2);
  G.mode = 'spill'; G.acc = 0; G.doneFor = 0;
  $('playTxt').textContent = 'Wobble…'; $('playBar').hidden = false; G.evp = 0;
  updateHud();
}
function flipSel() {
  if (!G.sel.size) return;
  const [cx, cy] = selCentroid();
  const orig = snapshotSel();
  if (G.sel.size === 1) applySel(orig, (x, y, a) => [x, y, a + Math.PI]);
  else applySel(orig, (x, y, a) => [2 * cx - x, 2 * cy - y, a + Math.PI]);
  if (G.dragBad) { applySel(orig, (x, y, a) => [x, y, a]); G.undo.pop(); toast('No room to turn it around here.'); }
  G.dragBad = false; changed();
}
const BOLTED = 'That one\'s bolted to the floor. Drag its ring to aim it.';
function deleteSel() {
  if (G.selGad >= 0 && G.gadgets[G.selGad].lock) { toast(BOLTED); return; }
  pushUndo();
  if (G.selGad >= 0) { G.gadgets.splice(G.selGad, 1); G.selGad = -1; changed(); return; }
  const idx = [...G.sel].sort((a, b) => b - a); for (const i of idx) G.layout.splice(i, 1);
  G.sel.clear(); changed();
}

cv.addEventListener('pointerdown', onDown);
cv.addEventListener('pointermove', onMove);
cv.addEventListener('pointerup', onUp);
cv.addEventListener('pointercancel', onUp);
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => {
  if (!G) return; e.preventDefault();
  const [wx, wy] = localXY(e);
  if (e.altKey && G.mode === 'edit' && !pointers.size) {
    if (!wheelHold) { const H = turnHold(wx, wy); if (!H) return; wheelHold = { H }; }
    const H = wheelHold.H, dd = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    H.da += dd * (e.deltaMode ? 0.08 : 0.004); holdApply(H, H.m0, H.m0, H.da);
    clearTimeout(wheelHold.t); wheelHold.t = setTimeout(() => { const w = wheelHold; wheelHold = null; if (w) endHold(w.H); }, 260);
    return;
  }
  if (e.ctrlKey) zoomBy(Math.exp(e.deltaY * 0.01), wx, wy);
  else if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) orbitBy(-e.deltaX * .5, 0);
  else zoomBy(Math.exp(e.deltaY * 0.0012), wx, wy);
}, { passive: false });
// Safari reports trackpad pinch and rotate as gesture events (other browsers send pinch as ctrl-scroll and no rotate)
cv.addEventListener('gesturestart', e => {
  e.preventDefault();
  if (!G || pointers.size) { tpad = { skip: true }; return; } // touch screens are handled by the pointer code
  tpad = { r: 0, s: 1, H: G.mode === 'edit' && hoverXY ? turnHold(hoverXY[0], hoverXY[1]) : null };
});
cv.addEventListener('gesturechange', e => {
  e.preventDefault();
  if (!tpad || tpad.skip || pointers.size) return;
  const dr = (e.rotation - tpad.r) * Math.PI / 180; tpad.r = e.rotation;
  if (e.scale > 0) { zoomBy(tpad.s / e.scale, hoverXY && hoverXY[0], hoverXY && hoverXY[1]); tpad.s = e.scale; }
  if (tpad.H) { tpad.H.da += dr; holdApply(tpad.H, tpad.H.m0, tpad.H.m0, tpad.H.da); }
  else { cam.az += dr; applyCamera(); }
});
cv.addEventListener('gestureend', e => { e.preventDefault(); if (tpad && tpad.H) endHold(tpad.H); tpad = null; });
cv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') hoverXY = null; });
window.addEventListener('keydown', e => {
  if (!G || $('game').hidden) return;
  if ((e.key === '[' || e.key === ']') && G.mode === 'edit' && !pointers.size) {
    const H = turnHold(hoverXY && hoverXY[0], hoverXY && hoverXY[1]);
    if (H) { H.noSnap = true; holdApply(H, H.m0, H.m0, (e.key === ']' ? 1 : -1) * (e.shiftKey ? 5 : 15) * Math.PI / 180); endHold(H); }
  }
  if (e.code === 'Space' && e.target === document.body) { spaceDown = true; e.preventDefault(); }
  if ((e.metaKey || e.ctrlKey) && e.key === 'z') { e.preventDefault(); undo(); }
  if (e.key === 'Enter' && e.target === document.body && G.mode === 'edit') play('run');
  if ((e.key === 'Delete' || e.key === 'Backspace') && (G.sel.size || G.selGad >= 0) && G.mode === 'edit') deleteSel();
  if (e.key === 'Escape' && G.mode === 'preview') stopPlayback();
});
window.addEventListener('keyup', e => { if (e.code === 'Space') spaceDown = false; });

// ---------- buttons ----------
document.querySelectorAll('.tool').forEach(b => b.addEventListener('click', () => { if (G && G.mode === 'edit') { setTool(b.dataset.tool); if (b.dataset.tool === 'move') toast('Tap a piece to pick it up. Hold for its whole line.'); } }));
$('backBtn').addEventListener('click', () => { if (G && (G.mode === 'preview' || G.mode === 'run' || G.mode === 'spill' || G.mode === 'rewind')) { stopPlayback(); return; } closeRoom(); });
$('undoBtn').addEventListener('click', undo);
$('prevBtn').addEventListener('click', () => play('preview'));
$('runBtn').addEventListener('click', () => play('run'));
$('stopBtn').addEventListener('click', stopPlayback);
$('slowBtn').addEventListener('click', () => { SAVE.settings.slow = !SAVE.settings.slow; persist(); $('slowBtn').textContent = SAVE.settings.slow ? 'Full speed' : 'Slow motion'; $('slow').checked = SAVE.settings.slow; });
$('restandBtn').addEventListener('click', () => { restand(); toWide(); });
$('fixBtn').addEventListener('click', restand);
$('resBack').addEventListener('click', () => { if (SAVE.stash) { goRoom(G.id); return; } $('resNote').hidden = true; restand(); toWide(); });
$('resAgain').addEventListener('click', () => { $('resultCard').hidden = true; G.mode = 'edit'; G.sim = null; G.lastHits = null; FX.clear(); setDone(false, true); play('run'); });
$('resNext').addEventListener('click', () => { if (DAY.on) { shareDay(); return; } const idx = LEVELS.findIndex(l => l.id === G.id); saveLayout(); if (idx < LEVELS.length - 1) goRoom(LEVELS[idx + 1].id); else { MENU.house = 'house'; closeRoom(true); } });
$('flipBtn').addEventListener('click', () => { pushUndo(); flipSel(); });
function nudgePower(d) {
  if (G.selGad < 0) return;
  const g = G.gadgets[G.selGad], S = GADGETS[g.k], np = Math.max(S.pmin, Math.min(S.pmax, g.power + Math.sign(d) * S.pstep));
  if (np === g.power) return;
  pushUndo(); g.power = np; changed(); Sfx.s('ratchet', .2);
}
let powRepeat = 0;
for (const [id, d] of [['powDown', -10], ['powUp', 10]]) {
  const b = $(id);
  b.addEventListener('pointerdown', e => { e.preventDefault(); nudgePower(d); clearInterval(powRepeat); let n = 0; powRepeat = setInterval(() => { n++; if (n > 3) nudgePower(d); }, 90); });
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => clearInterval(powRepeat));
}
$('delBtn').addEventListener('click', () => { deleteSel(); if (G.autoMove) setTool('build'); });
$('testBtn').addEventListener('click', () => {
  if (G.selGad >= 0) { play('preview', null, G.selGad); return; }
  if (!G.sel.size) return;
  play('preview', [...G.sel].sort((a, b) => a - b)[0]);
});
$('lesSkip').addEventListener('click', endLesson);
$('lesNext').addEventListener('click', () => { if (LESSON.out) endLesson(); else { LESSON.at++; LESSON.key = ''; } });
$('learnMission').addEventListener('click', () => replayLesson('mission')); $('learnFree').addEventListener('click', () => replayLesson('free'));
$('viewBtn').addEventListener('click', () => { cam.view = (cam.view + 1) % CAMV.length; cam.el = G.W.wide ? [1.3, .76, .36][cam.view] : CAMV[cam.view].el; if (G.dir) G.dir.user = true; fitCamera(true); toast(CAMV[cam.view].name + ' view'); });
$('fitBtn').addEventListener('click', () => { if (G.dir) G.dir.user = true; fitCamera(false); });
$('hintBtn').addEventListener('click', () => { const h = HINTS[G.room]; if (!h) return; $('hintTxt').textContent = h[G.hint % h.length]; $('hintNo').textContent = `Hint ${G.hint % h.length + 1} of ${h.length}`; $('hintBox').hidden = false; });
$('hintMore').addEventListener('click', () => { G.hint++; $('hintBtn').click(); });
$('hintClose').addEventListener('click', () => { G.hint++; $('hintBox').hidden = true; });
// domino colours: each one is a note
function syncColor() { const c = SAVE.settings.color; $('colorBtn').style.setProperty('--sw', c < 0 ? `conic-gradient(${PAL.map((p, i) => `${p} ${i * 60}deg ${(i + 1) * 60}deg`).join(',')})` : PAL[c]); document.querySelectorAll('#colorPop button[data-c]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.c === c))); }
for (let c = -1; c < PAL.length; c++) { const b = document.createElement('button'); b.dataset.c = c; b.setAttribute('aria-label', c < 0 ? 'Every colour in turn' : NAMES[c]); b.style.background = c < 0 ? `conic-gradient(${PAL.map((p, i) => `${p} ${i * 60}deg ${(i + 1) * 60}deg`).join(',')})` : PAL[c]; b.addEventListener('click', () => { SAVE.settings.color = c; persist(); if (c >= 0) Sfx.s && Sfx.domino(c, 0, .4); syncColor(); $('colorPop').hidden = true; if (G && G.sel.size) { pushUndo(); let k = 0; for (const i of G.sel) G.layout[i].c = c < 0 ? k++ % PAL.length : c; saveLayout(); } else if (G && G.mode === 'edit') setTool('build'); }); $('colorPop').append(b); }
{ const b = document.createElement('button'); b.id = 'moreSets'; b.textContent = 'Sets'; $('colorPop').append(b); }
$('growBtn').addEventListener('click', () => { const g = G && G.W.grow; if (!g || G.mode !== 'edit') return; g.on = !g.on; Sfx.s('click', .3, g.on ? 1.3 : .9); buzz(8); if (G.tool !== 'build') setTool('build'); toast(g.on ? 'Each domino is bigger than the last again.' : 'New dominoes stay the size of the one they follow.'); updateHud(); });
$('colorBtn').addEventListener('click', () => { $('colorPop').hidden = !$('colorPop').hidden; });

// ---------- settings ----------
const pct = v => +v === 0 ? 'off' : Math.round(v * 100) + '%';
function openSheet(id) {
  const s = SAVE.settings; $('spacing').value = s.spacing; spLabel(); $('musicVol').value = s.music ? s.musicVol : 0; $('sfxVol').value = s.sfxVol; $('mvVal').textContent = pct($('musicVol').value); $('svVal').textContent = pct(s.sfxVol);
  for (const k of ['smart', 'shaky', 'slow', 'follow', 'loose', 'haptics']) $(k).checked = s[k];
  renderTricks(); if (id === 'setSheet') renderSets(); $(id).hidden = false; $(id).querySelector('.close').focus({ preventScroll: true });
}
$('setBtn').addEventListener('click', () => { if (G.mode === 'edit') openSheet('settings'); });
$('menuSet').addEventListener('click', () => openSheet('settings')); $('setsBtn').addEventListener('click', () => openSheet('setSheet')); $('todayBtn').addEventListener('click', () => goRoom('day')); $('moreSets').addEventListener('click', () => { $('colorPop').hidden = true; openSheet('setSheet'); }); $('menuHow').addEventListener('click', () => openSheet('howSheet'));
document.querySelectorAll('.scrim').forEach(s => { s.addEventListener('click', e => { if (e.target === s) s.hidden = true; }); s.querySelector('.close').addEventListener('click', () => { s.hidden = true; }); });
window.addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelectorAll('.scrim').forEach(s => { s.hidden = true; }); });
function spLabel() { const v = +$('spacing').value; $('spVal').textContent = `${v.toFixed(1)} cm`; }
$('spacing').addEventListener('input', () => { SAVE.settings.spacing = +$('spacing').value; spLabel(); persist(); });
for (const k of ['smart', 'shaky', 'slow', 'follow', 'loose', 'haptics']) $(k).addEventListener('change', e => { SAVE.settings[k] = e.target.checked; if (k === 'haptics') buzz(12); persist(); if (G) updateHud(); });
$('sfxVol').addEventListener('input', () => { const v = +$('sfxVol').value; SAVE.settings.sfxVol = v; Sfx.volume(v); $('svVal').textContent = pct(v); persist(); }); $('sfxVol').addEventListener('change', () => Sfx.domino(2, 0, .4));
$('musicVol').addEventListener('input', () => {
  const v = +$('musicVol').value; SAVE.settings.music = v > 0; if (v > 0) SAVE.settings.musicVol = v; $('mvVal').textContent = pct(v); persist();
  if (v > 0) { Music.start(v); Music.setVolume(v); } else Music.stop();
});
// browsers only allow sound after a tap or key press, so it all starts on the first one
let armed = true;
function firstGesture() { Sfx.start(); Music.wake(); if (!armed) return; armed = false; Sfx.volume(SAVE.settings.sfxVol); if (SAVE.settings.music && SAVE.settings.musicVol > 0) Music.start(SAVE.settings.musicVol); }
for (const ev of ['pointerdown', 'pointerup', 'keydown']) window.addEventListener(ev, firstGesture, true);
// Clear: one tap empties the room, and Undo brings it all back. Works from a finished or missed run too.
const RUNNING = ['preview', 'run', 'rewind', 'spill'];
const nothingOut = () => !G.layout.length && !G.gadgets.some(g => !g.lock) && !(G.sandbox && G.props.some((p, i) => { const q = G.W.props[i]; return Math.hypot(p.x - q.x, p.y - q.y) > .2 || (p.L || 'g') !== (q.L || 'g'); }));
$('clearBtn').addEventListener('click', () => {
  if (!G || RUNNING.includes(G.mode) || nothingOut()) return;
  if (G.mode !== 'edit') { // back from the result first
    for (const id of ['spillBar', 'resultCard', 'missBar', 'playBar']) $(id).hidden = true;
    G.mode = 'edit'; G.sim = null; G.dir = null; G.lastHits = null; G.warp = 1; WRECK.reset(); FOLK.calm(); lens(FOV0, 1); $('resNote').hidden = true; FX.clear(); setDone(false, true); Music.setMood('build'); fitCamera(false);
  }
  const step = Math.ceil(G.layout.length / 40); G.layout.forEach((d, i) => { if (i % step === 0) FX.dust(d.x, layerZ(G.W, d.L, d.x, d.y) + 2, d.y); });
  pushUndo(); G.layout = []; G.gadgets = G.gadgets.filter(g => g.lock); if (G.sandbox) G.props = G.W.props.map(p => ({ ...p })); G.selProp = -1; G.sel.clear(); G.selGad = -1; changed(); setTool('build');
  $('hintBox').hidden = true; $('colorPop').hidden = true; Sfx.s('blocks', .4, 1.25); buzz(12); toast('Cleared. Undo brings it all back.');
});
let resetTimer = 0;
$('resetAll').addEventListener('click', () => {
  const b = $('resetAll');
  if (!b.classList.contains('armed')) { b.classList.add('armed'); b.textContent = 'Tap again to reset'; clearTimeout(resetTimer); resetTimer = setTimeout(() => { b.classList.remove('armed'); b.textContent = 'Reset all rooms'; }, 3500); return; }
  clearTimeout(resetTimer); clearTimeout(saveTimer);
  SAVE.layouts = {}; SAVE.marks = {}; SAVE.best = {}; SAVE.tricks = {}; SAVE.chain = {}; SAVE.learned = {}; delete SAVE.stash;
  store(); try { localStorage.removeItem(OLDKEY); } catch (e) { /* storage unavailable */ }
  b.classList.remove('armed'); b.textContent = 'Reset all rooms'; $('settings').hidden = true;
  if (G) { G.layout = []; G.gadgets = G.gadgets.filter(g => g.lock); G.undo = []; changed(); setTool('build'); toast('Every room is back to empty.'); } else openMenu();
});

// tapping a room in the model opens it
let menuDown = null;
document.querySelectorAll('#menuMode button').forEach(b => b.addEventListener('click', () => { const f = b.dataset.free === '1'; if (f === SAVE.settings.free) return; SAVE.settings.free = f; persist(); Sfx.s('click', .3); wipe(f ? THEME.playroom.bg : THEME.house.bg, openMenu); }));
cv.addEventListener('pointerdown', e => { if (!G) menuDown = localXY(e); });
cv.addEventListener('pointerup', e => { if (G || !menuDown) return; const [x, y] = localXY(e), d = Math.hypot(x - menuDown[0], y - menuDown[1]); menuDown = null; const id = d < 12 && menuPick(x, y); if (id) goRoom(SAVE.settings.free ? FREE + id : id); });
cv.addEventListener('pointermove', e => { if (G || e.pointerType !== 'mouse' || !MENU.on) return; const [x, y] = localXY(e); MENU.hover = menuPick(x, y); cv.style.cursor = MENU.hover ? 'pointer' : ''; document.querySelectorAll('#strip .card').forEach(c => c.classList.toggle('hot', !!MENU.hover && c.dataset.id === MENU.hover)); });

// ---------- living inside Safari ----------
// no page zoom, no swipe-back from the edge mid-drag, no text loupe or callouts
document.addEventListener('gesturestart', e => e.preventDefault());
cv.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
document.addEventListener('dblclick', e => e.preventDefault());
// iOS can drop a page in the background without warning, so write the save at once and come back to the same room
const flush = () => { if (G) saveLayout(); clearTimeout(saveTimer); store(); try { if (G) sessionStorage.setItem('topple-room', G.id); else sessionStorage.removeItem('topple-room'); } catch (e) { /* storage unavailable */ } };
window.addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); else { lastT = performance.now(); PACE.busy = lastT; shadeFor = Math.max(shadeFor, .3); } });
let lost = false;
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; flush(); if (!document.hidden) setTimeout(() => location.reload(), 400); });
document.addEventListener('visibilitychange', () => { if (lost && !document.hidden) location.reload(); });
$('installTip').hidden = !(IOS && !HOMEAPP && window.top === window);
document.documentElement.classList.toggle('touch', TOUCH);

// ---------- boot ----------
new ResizeObserver(() => resize()).observe($('stage'));
function start(data) { // let the title paint before the heavy work begins
  const wait = ms => new Promise(r => setTimeout(r, ms)), go = () => requestAnimationFrame(() => setTimeout(() => begin(data)));
  Promise.race([document.fonts ? document.fonts.load('400 34px "Dela Gothic One"').catch(() => {}) : null, wait(400)]).then(go);
}
function begin(data) {
  syncColor(); setPR(PACE.max);
  if (!(data && data.room)) { try { const r = sessionStorage.getItem('topple-room'); if (r && knownRoom(r)) data = { room: r }; } catch (e) { /* storage unavailable */ } }
  { const nx = LEVELS.find(l => !marksOf(l.id).job); if (nx) MENU.house = houseOf(nx.id); } // open the menu at the house you're working through
  if (data && data.room) { resize(); openRoom(data.room); } else openMenu();
  requestAnimationFrame(frame);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (R && R.box) R.box.key = ''; });
}
if (window.claude && window.claude.hot) window.claude.hot.snapshot(() => { if (G) saveLayout(); return { room: G ? G.id : null }; });
const HOT = window.claude && window.claude.hot;
if (HOT && HOT.ready) HOT.ready(start); else start((HOT && HOT.data) || {});
})();
