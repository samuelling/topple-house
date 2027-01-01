// ===ENGINE START===
// Units: centimetres, seconds. Plan x/y with y growing "down" the screen; z is height.
const DH = 8, DW = 4, DT = 1.2;      // domino height, width, thickness (jumbo toppling dominoes)
const ROOM_SCALE = 0.75;              // rooms are drawn up in "real" centimetres, then shrunk so the dominoes read big in them
const WT = 10 * ROOM_SCALE;           // wall thickness
let GRAV = 981;
const setGravity = f => { GRAV = 981 * f; };
const STAIR_DOWN_REACH = 1.55, STAIR_UP_REACH = 0.75;
const CHW = DW / 2 + 0.6;            // half-width of a falling domino's contact edge (allows for wobble)
// Dominoes come in any size: k scales the standard one. Pieces that stand in a level already (bookcases, chimneys,
// towers) bring their own height, width and thickness. A falling piece can knock over anything up to about twice its
// own height, which is also roughly where real dominoes give up.
const TIP = 2.05;
const hOf = d => d.H || DH * (d.k || 1), wOf = d => d.W || DW * (d.k || 1), tOf = d => d.T || DT * (d.k || 1) * (d.m || 1);
const MARBLE_THICK = 1.7; // d.m: how much thicker a stone domino is than a wooden one of the same height
const fmtSize = (cm, up) => up && cm >= 99.5 && cm < 995 ? fmtSize(Math.ceil(cm / 10 - .001) * 10) : up === false && cm >= 99.5 && cm < 995 ? fmtSize(Math.floor(cm / 10 + .001) * 10) : cm < 99.5 ? Math.round(cm) + ' cm' : cm < 995 ? (cm / 100).toFixed(1) + ' m' : cm < 99500 ? Math.round(cm / 100) + ' m' : (cm / 1e5).toFixed(1) + ' km';

// Gadget registry. Every gadget has a footprint (len along its facing, wid across), a base height,
// one adjustable setting (stored as g.power: pmin..pmax in pstep steps) and a kind that decides its behaviour:
//   launcher  hit it from any side and the arm flings its marble at the spot it's aimed at (g.aim = [x, y, z]);
//             it works out its own speed and arc, so the player only chooses where the marble lands
//   ramp      a slope marbles roll down or up; the high end is at the back (power = rise, cm)
//   lift      hit it and its platform raises a marble, then nudges it off the front (power = height, cm)
//   tramp     a springboard: a marble landing on it is thrown up and forward (power = spring speed, cm/s)
//   truck     hit it and it drives straight ahead, through dominoes, up ramps and off edges (power = how far, cm)
//   boom      hit it and a fuse burns, then everything inside the blast goes: dominoes, targets, other gadgets,
//             on the floor or up on the furniture (power = blast radius, cm)
// New kinds (mousetraps…) plug in through fireGadget, stepGadgets, stepBall and predictArc.
const cmS = v => (v / 100).toFixed(1) + ' m/s', cm = v => Math.round(v) + ' cm';
const GADGETS = {
  catapult: { name: 'Catapult', kind: 'launcher', len: 28, wid: 12, base: 6, armZ: 9, range: 280, arcs: [55, 60, 50, 65, 45, 70, 40, 75, 35, 30], pdef: 0 },
  trebuchet: { name: 'Trebuchet', kind: 'launcher', len: 42, wid: 18, base: 8, armZ: 46, range: 520, arcs: [62, 68, 56, 74, 50, 78, 44, 38], pdef: 0 },
  ramp: { name: 'Ramp', kind: 'ramp', len: 48, wid: 11, base: 2, pmin: 8, pmax: 80, pdef: 36, pstep: 2, label: 'Height', fmt: cm },
  lift: { name: 'Pulley lift', kind: 'lift', len: 18, wid: 16, base: 3, speed: 55, push: 70, pmin: 14, pmax: 110, pdef: 46, pstep: 2, label: 'Height', fmt: cm },
  trampoline: { name: 'Trampoline', kind: 'tramp', len: 26, wid: 26, base: 8, angle: 66 * Math.PI / 180, pmin: 150, pmax: 480, pdef: 300, pstep: 10, label: 'Spring', fmt: cmS },
  truck: { name: 'Toy truck', kind: 'truck', len: 17, wid: 9.5, base: 8, speed: 125, pmin: 60, pmax: 420, pdef: 240, pstep: 20, label: 'Drives', fmt: cm },
  cracker: { name: 'Firecracker', kind: 'boom', len: 7, wid: 7, base: 9, fuse: .8, pmin: 24, pmax: 60, pdef: 44, pstep: 4, label: 'Blast', fmt: cm },
};
// Height of each target's body, for reach checks
const TARGET_H = { bell: 7, switch: 9, remote: 2, cereal: 22, chime: 11, duck: 12, doorbell: 12, trophy: 18, blocks: 27, cans: 24, gnome: 15, drum: 20, cymbal: 20, gong: 26, record: 7, cake: 15, lever: 14, valve: 14, rocket: 40, pedal: 6 };

// ---------- Rooms ----------
// furniture: top = height of its top surface; build = dominoes can stand on it.
// targets: on = furniture id it sits on (else the floor); z0/z1 override its height band.
// job: finish it for the first domino. Topple everything you laid for the second. bonus: pull off this trick for the third.
const LEVELS = [
  {
    id: 'playroom', name: 'Playroom', mission: 'First topple',
    goal: 'Knock over the block tower.', w: 340, h: 210, floor: 'cork',
    doors: [{ side: 'L', a: 70, b: 120, link: true }],
    decor: [{ k: 'track', x: 92, y: 62, w: 130, h: 100 }],
    furniture: [
      { id: 'cubby', k: 'cubby', x: 90, y: 10, w: 130, h: 34, top: 48, build: true, label: 'Toy shelf' },
      { id: 'kidtable', k: 'kidtable', x: 238, y: 118, w: 66, h: 56, top: 36, build: true, label: 'Little table' },
      { k: 'tent', cx: 48, cy: 46, r: 30, top: 96, label: 'Tent' },
      { k: 'beanbag', cx: 158, cy: 112, r: 22, top: 26, label: 'Beanbag' },
    ],
    noPlace: [], stairs: [],
    targets: [{ id: 'tower', k: 'blocks', x: 285, y: 62, r: 9, hitR: 9, label: 'Block tower' }],
    props: [{ k: 'marble', x: 34, y: 176, a: 0, start: true }],
    toolbox: {},
    extras: [{ k: 'pins', x: 122, y: 88 }, { k: 'robot', x: 322, y: 110 }, { k: 'robot', x: 196, y: 64 }, { k: 'cups', x: 272, y: 148, on: 'kidtable' }, { k: 'robot', x: 120, y: 28, on: 'cubby' }],
    budget: 90, chain: 40, bonus: 'double',
  },
  {
    id: 'bedroom', name: 'Bedroom', mission: 'Wake-up call',
    goal: 'Ring the bell on the nightstand.', w: 300, h: 380, floor: 'carpet', elev: 100,
    doors: [{ side: 'R', a: 40, b: 90, link: true }],
    decor: [{ k: 'rug', x: 70, y: 245, w: 150, h: 95 }],
    furniture: [
      { id: 'bed', k: 'bed', x: 150, y: 100, w: 140, h: 200, top: 46, build: true, label: 'Bed' },
      { id: 'ns', k: 'nightstand', x: 105, y: 100, w: 40, h: 42, top: 50, build: true, label: 'Nightstand' },
      { id: 'dresser', k: 'dresser', x: 10, y: 150, w: 45, h: 150, top: 82, build: true, label: 'Dresser' },
      { id: 'toybox', k: 'toybox', x: 228, y: 308, w: 62, h: 62, top: 47, build: true, label: 'Toy box' },
      { k: 'basket', cx: 236, cy: 62, r: 17, top: 35, label: 'Laundry' },
    ],
    noPlace: [], stairs: [],
    targets: [{ id: 'bell', k: 'bell', x: 125, y: 121, r: 6, hitR: 9, on: 'ns', label: 'Bedside bell' }],
    props: [{ k: 'marble', x: 28, y: 352, a: 0, start: true }],
    bolted: [{ k: 'catapult', x: 64, y: 58, aim: 'bell' }], toolbox: { trampoline: 1 },
    extras: [{ k: 'lampkin', x: 32, y: 176, on: 'dresser' }, { k: 'snow', x: 32, y: 226, on: 'dresser' }, { k: 'robot', x: 92, y: 210 }, { k: 'pins', x: 186, y: 334 }, { k: 'cups', x: 258, y: 338, on: 'toybox' }],
    budget: 80, chain: 40, bonus: 'bounce',
  },
  {
    id: 'living', name: 'Living room', mission: 'Lights out',
    goal: 'Flip the lamp switch, then knock the remote off the coffee table.', w: 300, h: 420, floor: 'wood',
    doors: [{ side: 'R', a: 20, b: 70, link: true }],
    decor: [{ k: 'rug', x: 95, y: 140, w: 110, h: 150 }],
    furniture: [
      { id: 'sofa', k: 'sofa', x: 10, y: 110, w: 60, h: 190, top: 30, label: 'Sofa' },
      { id: 'table', k: 'table', x: 112, y: 165, w: 76, h: 100, top: 42, build: true, label: 'Coffee table' },
      { id: 'chair', k: 'armchair', x: 112, y: 12, w: 70, h: 60, top: 30, label: 'Armchair' },
      { id: 'tv', k: 'tv', x: 255, y: 150, w: 35, h: 160, top: 45, label: 'TV stand' },
      { k: 'lamp', cx: 34, cy: 38, r: 16, top: 150, label: 'Floor lamp' },
      { k: 'plant', cx: 262, cy: 380, r: 18, top: 60, label: 'Plant' },
    ],
    noPlace: [], stairs: [],
    targets: [
      { id: 'lamp', k: 'switch', x: 66, y: 46, r: 6, label: 'Lamp switch' },
      { id: 'remote', k: 'remote', x: 165, y: 200, r: 6, on: 'table', label: 'TV remote' },
    ],
    props: [{ k: 'marble', x: 150, y: 400, a: -Math.PI / 2, start: true }],
    toolbox: { catapult: 1 },
    extras: [{ k: 'vase', x: 176, y: 250, on: 'table' }, { k: 'cups', x: 146, y: 224, on: 'table' }, { k: 'vase', x: 226, y: 92 }, { k: 'cactus', x: 34, y: 336 }],
    budget: 130, chain: 70, bonus: 'high',
  },
  {
    id: 'kitchen', name: 'Kitchen', mission: 'Breakfast order',
    goal: 'Tip the cereal box on the island first, then ring the spoon chime.', w: 340, h: 360, floor: 'tile',
    ordered: true,
    doors: [{ side: 'L', a: 160, b: 210, link: true }, { side: 'L', a: 290, b: 340, link: true }],
    decor: [],
    furniture: [
      { id: 'counter', k: 'counter', x: 10, y: 10, w: 250, h: 55, top: 90, build: true, label: 'Counter' },
      { id: 'fridge', k: 'fridge', x: 262, y: 10, w: 68, h: 72, top: 175, label: 'Fridge' },
      { id: 'counter2', k: 'counter', x: 10, y: 65, w: 55, h: 85, top: 90, build: true, label: 'Counter' },
      { id: 'island', k: 'island', x: 120, y: 165, w: 120, h: 70, top: 90, build: true, label: 'Island' },
      { k: 'bin', cx: 305, cy: 200, r: 15, top: 44, label: 'Bin' },
    ],
    noPlace: [], stairs: [],
    targets: [
      { id: 'cereal', k: 'cereal', x: 205, y: 200, r: 7, on: 'island', label: 'Cereal box', order: 1 },
      { id: 'spoon', k: 'chime', x: 132, y: 320, r: 6, label: 'Spoon chime', order: 2 },
    ],
    props: [{ k: 'marble', x: 150, y: 50, a: Math.PI, start: true, on: 'counter' }],
    toolbox: { trebuchet: 1, catapult: 1, lift: 1 },
    extras: [{ k: 'plates', x: 186, y: 30, on: 'counter' }, { k: 'jar', x: 228, y: 44, on: 'counter' }, { k: 'egg', x: 36, y: 126, on: 'counter2' }, { k: 'bottles', x: 142, y: 184, on: 'island' }, { k: 'plates', x: 166, y: 216, on: 'island' }],
    budget: 150, chain: 70, bonus: 'combo',
  },
  {
    id: 'bathroom', name: 'Bathroom', mission: 'Rubber duck',
    goal: 'Knock the rubber duck off the rim of the tub, and flush.', w: 240, h: 240, floor: 'bath', elev: 100,
    doors: [{ side: 'L', a: 40, b: 90, link: true }],
    decor: [],
    furniture: [
      { id: 'tub', k: 'tub', x: 70, y: 10, w: 160, h: 70, top: 52, label: 'Bathtub' },
      { id: 'toilet', k: 'toilet', x: 172, y: 158, w: 58, h: 72, top: 42, label: 'Toilet' },
      { id: 'sink', k: 'sink', x: 10, y: 140, w: 50, h: 58, top: 82, build: true, label: 'Sink' },
    ],
    noPlace: [{ x: 72, y: 98, w: 140, h: 44, label: 'Bath mat' }],
    stairs: [],
    targets: [{ id: 'duck', k: 'duck', x: 150, y: 76, r: 7, hitR: 15, on: 'tub', z0: 0, label: 'Rubber duck' }, { id: 'pedal', k: 'pedal', x: 161, y: 212, r: 5, label: 'Flush pedal' }],
    props: [
      { k: 'marble', x: 24, y: 222, a: 0, start: true },
      { k: 'roll', x: 150, y: 168, label: 'Toilet roll' },
    ],
    toolbox: { catapult: 1, trampoline: 1 },
    extras: [{ k: 'bottles', x: 30, y: 160, on: 'sink' }, { k: 'cups', x: 34, y: 184, on: 'sink' }, { k: 'bottles', x: 42, y: 112 }],
    budget: 60, chain: 40, bonus: 'liftoff',
  },
  {
    id: 'hallway', name: 'Hallway & stairs', mission: 'Doorbell',
    goal: 'Press the doorbell button on the front door.', w: 200, h: 460, floor: 'wood',
    doors: [
      { side: 'L', a: 40, b: 90, link: true }, { side: 'L', a: 400, b: 450, link: true },
      { side: 'R', a: 40, b: 90, link: true }, { side: 'R', a: 400, b: 450, link: true },
      { side: 'B', a: 50, b: 150, ext: true },
    ],
    decor: [{ k: 'runner', x: 70, y: 310, w: 60, h: 120 }],
    furniture: [
      { k: 'rail', x: 10, y: 120, w: 8, h: 180, top: 90, label: '' },
      { k: 'rail', x: 182, y: 120, w: 8, h: 180, top: 90, label: '' },
      { k: 'plant', cx: 166, cy: 42, r: 17, top: 60, label: 'Plant' },
      { id: 'bench', k: 'bench', x: 10, y: 325, w: 38, h: 70, top: 44, build: true, label: 'Shoe bench' },
      { id: 'console', k: 'console', x: 152, y: 320, w: 38, h: 58, top: 78, build: true, label: 'Console' },
    ],
    noPlace: [],
    stairs: [{ x: 18, y: 120, w: 164, h: 180, dir: Math.PI / 2, top: 100, bottom: 0, steps: 8 }],
    targets: [{ id: 'chime', k: 'doorbell', x: 100, y: 446, r: 6, z0: 36, z1: 58, mounted: true, label: 'Doorbell' }],
    props: [{ k: 'marble', x: 26, y: 70, a: 0, start: true }],
    bolted: [{ k: 'catapult', x: 100, y: 372, aim: 'chime' }], toolbox: { lift: 1, ramp: 1 },
    extras: [{ k: 'vase', x: 170, y: 340, on: 'console' }, { k: 'bottles', x: 124, y: 52 }, { k: 'vase', x: 62, y: 104 }, { k: 'cups', x: 142, y: 424 }],
    budget: 110, chain: 70, bonus: 'landing',
  },
  {
    id: 'study', name: 'Study', mission: 'Top shelf',
    goal: 'Knock the trophy off the top step of the bookshelf.', w: 200, h: 340, floor: 'wood',
    doors: [{ side: 'R', a: 60, b: 110, link: true }, { side: 'R', a: 200, b: 250, link: true }],
    decor: [{ k: 'rug', x: 100, y: 120, w: 80, h: 110 }],
    furniture: [
      { id: 'shelf1', k: 'shelfstep', x: 10, y: 40, w: 25, h: 180, top: 30, build: true, label: 'Shelf' },
      { id: 'shelf2', k: 'shelfstep', x: 35, y: 40, w: 25, h: 180, top: 60, build: true, label: 'Shelf' },
      { id: 'shelf3', k: 'shelfstep', x: 60, y: 40, w: 25, h: 180, top: 90, build: true, label: 'Top shelf' },
      { id: 'desk', k: 'desk', x: 120, y: 250, w: 70, h: 80, top: 75, build: true, label: 'Desk' },
      { k: 'globe', cx: 165, cy: 40, r: 14, top: 70, label: 'Globe' },
    ],
    noPlace: [], stairs: [],
    targets: [{ id: 'trophy', k: 'trophy', x: 72, y: 130, r: 6, on: 'shelf3', label: 'Trophy' }],
    props: [{ k: 'marble', x: 180, y: 290, a: Math.PI, start: true, on: 'desk' }],
    toolbox: { lift: 1, trampoline: 1, ramp: 1 },
    extras: [{ k: 'lampkin', x: 142, y: 318, on: 'desk' }, { k: 'vase', x: 47, y: 196, on: 'shelf2' }, { k: 'snow', x: 22, y: 84, on: 'shelf1' }, { k: 'cards', x: 152, y: 150 }],
    budget: 80, chain: 50, bonus: 'combo',
  },
  // ---- next door: the inventor's house ----
  {
    id: 'garage', name: 'Garage', mission: 'Road trip',
    goal: 'Flatten the paint cans and hit the door button. Dominoes won\'t stand on the oil.', w: 300, h: 400, floor: 'concrete',
    doors: [{ side: 'T', a: 230, b: 280, link: true }, { side: 'R', a: 300, b: 350, link: true }],
    decor: [],
    furniture: [
      { id: 'workbench', k: 'workbench', x: 10, y: 10, w: 150, h: 44, top: 62, build: true, label: 'Workbench' },
      { id: 'van', k: 'van', x: 44, y: 104, w: 92, h: 176, top: 84, build: true, label: 'Van' },
      { k: 'tyres', cx: 266, cy: 262, r: 20, top: 46, label: 'Tyres' },
      { id: 'tools', k: 'toolchest', x: 10, y: 318, w: 30, h: 42, top: 60, label: 'Tool chest' },
    ],
    noPlace: [{ x: 136, y: 118, w: 154, h: 52, k: 'oil', label: 'Oil' }], stairs: [],
    targets: [
      { id: 'cans', k: 'cans', x: 256, y: 62, r: 9, hitR: 9, label: 'Paint cans' },
      { id: 'button', k: 'button', x: 206, y: 14, r: 6, z0: 40, z1: 64, mounted: true, face: 1, label: 'Door button' },
    ],
    props: [{ k: 'marble', x: 60, y: 368, a: 0, start: true }],
    toolbox: { truck: 1, ramp: 1, catapult: 1 },
    extras: [{ k: 'cone', x: 180, y: 222 }, { k: 'cone', x: 250, y: 200 }, { k: 'cone', x: 276, y: 330 }, { k: 'bottles', x: 84, y: 26, on: 'workbench' }, { k: 'jar', x: 126, y: 40, on: 'workbench' }],
    budget: 150, chain: 80, bonus: 'stunt',
  },
  {
    id: 'garden', name: 'Garden', mission: 'Gnome invasion',
    goal: 'Knock down all three gnomes.', w: 300, h: 400, floor: 'grass', wall: 58,
    doors: [{ side: 'L', a: 300, b: 350, link: true }, { side: 'T', a: 20, b: 70, link: true }],
    decor: [],
    furniture: [
      { id: 'picnic', k: 'picnic', x: 26, y: 70, w: 112, h: 60, top: 50, build: true, label: 'Picnic table' },
      { id: 'tree', k: 'treehouse', x: 196, y: 18, w: 92, h: 84, top: 116, build: true, label: 'Treehouse' },
      { id: 'kennel', k: 'kennel', x: 230, y: 292, w: 54, h: 60, top: 50, label: 'Kennel' },
      { k: 'pot', cx: 30, cy: 262, r: 13, top: 28, label: 'Flowerpot' },
      { k: 'pot', cx: 266, cy: 146, r: 12, top: 26, label: 'Flowerpot' },
    ],
    noPlace: [{ x: 96, y: 176, w: 118, h: 92, k: 'sand', label: 'Sandpit' }], stairs: [],
    targets: [
      { id: 'digger', k: 'gnome', x: 155, y: 222, r: 6, hitR: 7, label: 'Digging gnome' },
      { id: 'snacker', k: 'gnome', x: 56, y: 118, r: 6, hitR: 7, on: 'picnic', label: 'Hungry gnome' },
      { id: 'climber', k: 'gnome', x: 238, y: 58, r: 6, hitR: 7, on: 'tree', label: 'Treehouse gnome' },
    ],
    props: [{ k: 'marble', x: 60, y: 366, a: 0, start: true }],
    toolbox: { catapult: 1, lift: 1, truck: 1, cracker: 1 },
    extras: [{ k: 'pot', x: 168, y: 120 }, { k: 'pot', x: 160, y: 60 }, { k: 'pot', x: 282, y: 236 }, { k: 'plates', x: 104, y: 110, on: 'picnic' }, { k: 'chair', x: 268, y: 196 }],
    budget: 150, chain: 90, bonus: 'bang',
  },
  {
    id: 'attic', name: 'Attic', mission: 'Band practice',
    goal: 'Play the drum, then the cymbal, then the gong.', w: 300, h: 380, floor: 'boards', ordered: true,
    doors: [{ side: 'B', a: 230, b: 280, link: true }, { side: 'R', a: 300, b: 350, link: true }],
    decor: [{ k: 'rug', x: 96, y: 170, w: 120, h: 110 }],
    furniture: [
      { id: 'piano', k: 'piano', x: 176, y: 14, w: 108, h: 46, top: 92, build: true, label: 'Piano' },
      { id: 'trunk', k: 'trunk', x: 176, y: 60, w: 108, h: 58, top: 42, build: true, label: 'Trunk' },
      { id: 'crate', k: 'crate', x: 18, y: 52, w: 88, h: 74, top: 60, build: true, label: 'Crate' },
      { id: 'boxes', k: 'boxes', x: 236, y: 180, w: 50, h: 56, top: 64, label: 'Boxes' },
      { k: 'mannequin', cx: 34, cy: 190, r: 13, top: 120, label: 'Mannequin' },
    ],
    noPlace: [], stairs: [],
    targets: [
      { id: 'drum', k: 'drum', x: 60, y: 262, r: 12, hitR: 12, label: 'Drum', order: 1 },
      { id: 'cymbal', k: 'cymbal', x: 62, y: 104, r: 8, hitR: 8, on: 'crate', label: 'Cymbal', order: 2 },
      { id: 'gong', k: 'gong', x: 248, y: 40, r: 9, hitR: 9, on: 'piano', label: 'Gong', order: 3 },
    ],
    props: [{ k: 'marble', x: 200, y: 352, a: Math.PI, start: true }],
    toolbox: { cracker: 3, catapult: 1, lift: 1, trampoline: 1 },
    extras: [{ k: 'snow', x: 200, y: 88, on: 'trunk' }, { k: 'vase', x: 196, y: 40, on: 'piano' }, { k: 'cards', x: 160, y: 300 }, { k: 'robot', x: 142, y: 100 }, { k: 'lampkin', x: 30, y: 72, on: 'crate' }],
    budget: 160, chain: 90, bonus: 'chain',
  },
  {
    id: 'party', name: 'Party room', mission: 'Surprise!',
    goal: 'Start the record, squash the cake and burst the piñata.', w: 300, h: 400, floor: 'terrazzo',
    doors: [{ side: 'L', a: 300, b: 350, link: true }, { side: 'R', a: 300, b: 350, link: true }, { side: 'T', a: 240, b: 290, link: true }],
    decor: [],
    furniture: [
      { id: 'booth', k: 'booth', x: 66, y: 14, w: 128, h: 42, top: 56, build: true, label: 'DJ booth' },
      { id: 'caketable', k: 'caketable', x: 226, y: 96, w: 58, h: 92, top: 46, build: true, label: 'Cake table' },
      { id: 'spk1', k: 'speaker', x: 14, y: 14, w: 40, h: 40, top: 104, label: 'Speaker' },
      { id: 'gifts', k: 'gifts', x: 14, y: 210, w: 40, h: 60, top: 40, label: 'Presents' },
    ],
    noPlace: [{ x: 70, y: 140, w: 132, h: 132, k: 'dance', label: 'Dance floor' }], stairs: [],
    targets: [
      { id: 'record', k: 'record', x: 168, y: 36, r: 8, hitR: 8, on: 'booth', label: 'Record' },
      { id: 'cake', k: 'cake', x: 256, y: 134, r: 9, hitR: 9, on: 'caketable', label: 'Cake' },
      { id: 'pinata', k: 'pinata', x: 136, y: 206, r: 9, hitR: 11, z0: 58, z1: 88, mounted: true, hang: true, label: 'Piñata' },
    ],
    props: [{ k: 'marble', x: 60, y: 368, a: 0, start: true }],
    toolbox: { catapult: 1, trampoline: 2, truck: 1, ramp: 1, lift: 1 },
    extras: [{ k: 'cups', x: 268, y: 168, on: 'caketable' }, { k: 'plates', x: 244, y: 110, on: 'caketable' }, { k: 'bottles', x: 90, y: 34, on: 'booth' }, { k: 'pins', x: 40, y: 130 }, { k: 'cups', x: 284, y: 220 }],
    budget: 160, chain: 100, bonus: 'pingpong',
  },
  {
    id: 'lab', name: 'Laboratory', mission: 'It\'s alive!',
    goal: 'Pull the red, yellow and blue levers in that order. Mind the acid.', w: 300, h: 380, floor: 'labtile', ordered: true,
    doors: [{ side: 'L', a: 300, b: 350, link: true }, { side: 'B', a: 20, b: 70, link: true }],
    decor: [],
    furniture: [
      { id: 'labbench', k: 'labbench', x: 10, y: 96, w: 58, h: 150, top: 64, build: true, label: 'Lab bench' },
      { id: 'machine', k: 'machine', x: 204, y: 14, w: 82, h: 72, top: 112, build: true, label: 'Machine' },
      { id: 'slab', k: 'slab', x: 96, y: 18, w: 78, h: 100, top: 46, label: 'Slab' },
      { k: 'tesla', cx: 36, cy: 44, r: 18, top: 116, label: 'Tesla coil' },
      { k: 'tesla', cx: 262, cy: 326, r: 18, top: 116, label: 'Tesla coil' },
    ],
    noPlace: [{ x: 108, y: 158, w: 118, h: 86, k: 'acid', label: 'Acid' }], stairs: [],
    targets: [
      { id: 'red', k: 'lever', x: 262, y: 206, r: 7, hitR: 7, label: 'Red lever', order: 1, col: '#ff4a3a' },
      { id: 'yellow', k: 'lever', x: 38, y: 124, r: 7, hitR: 7, on: 'labbench', label: 'Yellow lever', order: 2, col: '#ffd02e' },
      { id: 'blue', k: 'lever', x: 244, y: 46, r: 7, hitR: 7, on: 'machine', label: 'Blue lever', order: 3, col: '#3f9cff' },
    ],
    props: [{ k: 'marble', x: 90, y: 352, a: 0, start: true }],
    toolbox: { catapult: 1, trebuchet: 1, lift: 1, ramp: 1, truck: 1, cracker: 2, trampoline: 1 },
    extras: [{ k: 'flask', x: 38, y: 176, on: 'labbench' }, { k: 'flask', x: 50, y: 200, on: 'labbench' }, { k: 'flask', x: 28, y: 222, on: 'labbench' }, { k: 'bulb', x: 222, y: 60, on: 'machine' }, { k: 'jar', x: 186, y: 136 }],
    budget: 200, chain: 120, bonus: 'machine',
  },
  {
    id: 'roof', name: 'Rooftop', mission: 'Liftoff',
    goal: 'Open the fuel valve and release the clamp, then hit the rocket.', w: 300, h: 380, floor: 'roof', ordered: true, wall: 20,
    doors: [{ side: 'L', a: 300, b: 350, link: true }, { side: 'R', a: 300, b: 350, link: true }, { side: 'B', a: 240, b: 290, link: true }],
    decor: [],
    furniture: [
      { id: 'tank', k: 'watertank', x: 16, y: 226, w: 64, h: 64, top: 112, build: true, label: 'Water tank' },
      { id: 'ac', k: 'acunit', x: 18, y: 66, w: 76, h: 62, top: 40, build: true, label: 'Air conditioner' },
      { k: 'chimney', cx: 262, cy: 110, r: 14, top: 76, label: 'Chimney' },
      { id: 'dish', k: 'dish', x: 246, y: 226, w: 40, h: 40, top: 44, label: 'Dish' },
    ],
    noPlace: [{ x: 0, y: 160, w: 300, h: 46, k: 'gap', hole: true, label: 'Gap' }], stairs: [],
    targets: [
      { id: 'valve', k: 'valve', x: 48, y: 258, r: 7, hitR: 7, on: 'tank', label: 'Fuel valve', order: 1 },
      { id: 'clamp', k: 'lever', x: 52, y: 92, r: 7, hitR: 7, on: 'ac', label: 'Clamp', order: 1, col: '#ff8a2e' },
      { id: 'rocket', k: 'rocket', x: 170, y: 66, r: 15, hitR: 15, label: 'Rocket', order: 2 },
    ],
    props: [{ k: 'marble', x: 60, y: 350, a: 0, start: true }],
    toolbox: { catapult: 1, trebuchet: 1, lift: 1, ramp: 1, truck: 1, cracker: 2 },
    extras: [{ k: 'pot', x: 240, y: 34 }, { k: 'pot', x: 120, y: 40 }, { k: 'crate', x: 222, y: 140 }, { k: 'bin', x: 284, y: 290 }, { k: 'bottles', x: 76, y: 112, on: 'ac' }],
    budget: 220, chain: 150, bonus: 'epic',
  },
];
const SANDBOX_TOOLBOX = { catapult: 20, trebuchet: 20, ramp: 20, lift: 20, trampoline: 20, truck: 20, cracker: 20 };

// The fewest dominoes a known solution uses (tools/day.js proves them): the daily board sometimes gives you only a few more.
const FEW = { playroom: 39, bedroom: 41, living: 63, kitchen: 58, bathroom: 20, hallway: 36, study: 24, garage: 30, garden: 70, attic: 75, party: 50, lab: 72, roof: 50,
  breakout: 14, frontyard: 23, backyard: 19, parking: 55, stones: 21, roadside: 23, home: 16, funfair: 25, terrace: 16, highstreet: 30, chimneys: 13, windfarm: 32, harbor: 13, skyline: 14, last: 23 };
const fewFor = id => Math.ceil(FEW[id] * 1.15) + 1;
// The twists a daily board can come with, leaving out the ones nobody has shown a way through (tools/day.js again).
const UNFAIR = { living: 'grow', kitchen: 'grow', bathroom: 'grow', lab: 'grow', roof: 'grow', party: 'moon' };
const twistsFor = L => (L.wide ? ['night', 'moon', 'few'] : ['moon', 'grow', 'few']).filter(t => UNFAIR[L.id] !== t);

// Whole-house sandbox: rooms at offsets, interior doors open.
const HOUSE_OFFSETS = {
  bedroom: [0, 0], hallway: [300, 0], bathroom: [500, 0], living: [0, 380], kitchen: [500, 240], study: [300, 470], playroom: [500, 600],
  attic: [0, 0], roof: [300, 0], lab: [600, 0], garage: [0, 380], party: [300, 380], garden: [600, 380],
};
const TOWN_OFFSETS = {}; // these aren't shrunk like the rooms; arrangeTown puts them in rows
// the two houses, each one a sandbox with every inside door open
const HOUSES = {
  house: ['bedroom', 'hallway', 'bathroom', 'living', 'kitchen', 'study', 'playroom'],
  nextdoor: ['attic', 'roof', 'lab', 'garage', 'party', 'garden'],
  street: ['breakout', 'frontyard', 'backyard', 'parking', 'stones', 'roadside', 'home'],
  city: ['funfair', 'terrace', 'highstreet', 'chimneys', 'windfarm', 'harbor', 'skyline', 'last'],
};
(() => {
  const S = ROOM_SCALE, sc = (o, ks) => { for (const k of ks) if (o[k] != null) o[k] *= S; };
  for (const L of LEVELS) {
    sc(L, ['w', 'h', 'elev', 'wall']);
    for (const d of L.doors) sc(d, ['a', 'b']);
    for (const o of [...L.decor, ...L.noPlace]) sc(o, ['x', 'y', 'w', 'h']);
    for (const f of L.furniture) sc(f, ['x', 'y', 'w', 'h', 'cx', 'cy', 'r', 'top']);
    for (const s of L.stairs) sc(s, ['x', 'y', 'w', 'h', 'top', 'bottom']);
    for (const t of L.targets) sc(t, ['x', 'y', 'z0', 'z1']);
    for (const p of L.props) sc(p, ['x', 'y']);
    for (const o of [...(L.extras || []), ...(L.bolted || [])]) sc(o, ['x', 'y']);
  }
  for (const k in HOUSE_OFFSETS) HOUSE_OFFSETS[k] = HOUSE_OFFSETS[k].map(v => v * S);
})();

// how tall the breakable things are
const EXTRA_H = { vase: 10, cups: 9, bottles: 9, jar: 8, pins: 8, robot: 9, cactus: 9, egg: 7, lampkin: 13, snow: 7, plates: 8, flask: 9, bulb: 8, cards: 10, pot: 7, gnome: 7, chair: 7, cone: 6, hydrant: 6, sign: 11, bin: 7, stall: 9, sheep: 7, tree: 15, crate: 7, kiosk: 9, car: 2.2, cow: 1.6, hay: 2, lamp: 10, container: 8, bench: 3, flamingo: 9, dog: 9, trike: 9, tumble: 7, saguaro: 14 };
// ---------- out of the house ----------
// From here on the dominoes don't stay the size they were, and each board is a bigger piece of the world than the last:
// unit = how many centimetres one unit stands for. These are drawn up in units directly, with no ROOM_SCALE.
// grow/kmax = how much bigger each domino is than the one before it, and the most it can get; k0 = the size a line starts at;
// pace = how fast a run plays (big things fall slowly); skin 'marble' swaps the painted wood for stone.
const ring = (cx, cy, r, n, k, o) => { const t = o - k / n * Math.PI * 2; return { x: cx + Math.cos(t) * r, y: cy + Math.sin(t) * r, a: t - Math.PI / 2 }; };
LEVELS.push(
  // ---- the neighborhood: out through the playroom wall, then down the street and out of town ----
  {
    id: 'breakout', name: 'Playroom again', mission: 'Breakout',
    goal: 'The lab leaked into the domino box: each one is bigger than the last. Break down the wall.', w: 290, h: 176, floor: 'map', wall: 14, wide: true,
    shell: [[0, 0, 204, WT], [0, 176 - WT, 204, WT], [0, WT, WT, 176 - 2 * WT]],
    unit: 1, grow: 1.12, kmax: 7, chain: 16, pace: .95, doors: [], decor: [], noPlace: [], stairs: [], targets: [],
    furniture: [
      { id: 'cubby', k: 'cubby', x: 62, y: 9, w: 92, h: 25, top: 36, label: 'Toy shelf' },
      { k: 'tent', cx: 33, cy: 35, r: 20, top: 66, label: 'Tent' },
      { k: 'beanbag', cx: 112, cy: 88, r: 15, top: 18, label: 'Beanbag' },
    ],
    blocks: [{ id: 'wall', k: 'brickwall', x: 200, y: 8, w: 9, h: 160, top: 62, need: 30, job: true, label: 'Wall', value: 4000 }],
    extras: [{ k: 'robot', x: 72, y: 58 }, { k: 'blocks', x: 168, y: 52, r: 4, top: 13 }, { k: 'pins', x: 44, y: 92, r: 4 }, { k: 'robot', x: 182, y: 152 }, { k: 'gnome', x: 236, y: 56, sc: 2.6, r: 5 }, { k: 'pot', x: 230, y: 128, sc: 2.4, r: 6 }, { k: 'pot', x: 262, y: 92, sc: 2.4, r: 6 }],
    props: [{ k: 'marble', x: 24, y: 140, a: 0, start: true }], toolbox: {}, budget: 40, bonus: 'spurt',
  },
  {
    id: 'frontyard', name: 'Front yard', mission: 'Lemon squash',
    goal: 'Flatten the doghouse and the lemonade stand. The dog is out, and the lemonade was warm.', w: 236, h: 280, floor: 'map', wall: 3, wide: true,
    unit: 3, grow: 1.12, kmax: 6, chain: 20, pace: .9, doors: [], decor: [], stairs: [], targets: [],
    furniture: [{ k: 'oaktree', cx: 126, cy: 104, r: 10, top: 96, label: 'Tree' }, { k: 'hedge', x: 192, y: 246, w: 38, h: 12, top: 18, label: 'Hedge' }],
    noPlace: [{ x: 28, y: 138, w: 48, h: 40, k: 'pond', label: 'Paddling pool' }],
    blocks: [
      { id: 'dogs', k: 'doghouse', x: 26, y: 34, w: 34, h: 38, top: 34, need: 30, job: true, label: 'Doghouse', value: 400 },
      { id: 'lemon', k: 'lemonade', x: 156, y: 30, w: 48, h: 26, top: 42, need: 34, job: true, label: 'Lemonade stand', value: 75 },
    ],
    extras: [...[[166, 92], [180, 104], [194, 90], [204, 110], [174, 122], [192, 128], [208, 136]].map(([x, y]) => ({ k: 'flamingo', x, y })), { k: 'dog', x: 88, y: 84, r: 6 }, { k: 'gnome', x: 84, y: 206 }, { k: 'pot', x: 66, y: 104 }, { k: 'trike', x: 150, y: 176, r: 7 }, { k: 'sign', x: 142, y: 70, sc: 1.3 }],
    props: [{ k: 'marble', x: 26, y: 254, a: 0, start: true }], toolbox: { cracker: 1 }, budget: 46, bonus: 'flock',
  },
  {
    id: 'backyard', name: 'Back yard', mission: 'Shed load',
    goal: 'Flatten the greenhouse and the shed. Their labels say how big a domino it takes.', w: 236, h: 290, floor: 'map', wall: 3, wide: true,
    unit: 5, grow: 1.12, kmax: 7, chain: 24, pace: .85, doors: [], decor: [], stairs: [], targets: [],
    furniture: [{ id: 'hedge', k: 'hedge', x: 168, y: 148, w: 60, h: 13, top: 22, label: 'Hedge' }, { k: 'bath', cx: 198, cy: 240, r: 8, top: 18, label: 'Bird bath' }],
    noPlace: [{ x: 16, y: 152, w: 54, h: 46, k: 'pond', label: 'Pond' }],
    blocks: [
      { id: 'greenhouse', k: 'greenhouse', x: 22, y: 30, w: 54, h: 36, top: 34, need: 30, job: true, label: 'Greenhouse', value: 6000 },
      { id: 'shed', k: 'shed', x: 160, y: 28, w: 48, h: 38, top: 42, need: 38, job: true, label: 'Shed', value: 9000 },
    ],
    giants: [{ id: 'tree', k: 'tree', x: 118, y: 98, H: 78, W: 9, T: 9, free: 'round', label: 'Old tree', value: 1500 }],
    extras: [{ k: 'gnome', x: 96, y: 40 }, { k: 'gnome', x: 102, y: 205 }, { k: 'gnome', x: 214, y: 184 }, { k: 'pot', x: 88, y: 62 }, { k: 'pot', x: 88, y: 74 }, { k: 'chair', x: 186, y: 200, sc: 2.2, r: 7 }, { k: 'chair', x: 208, y: 214, sc: 2.2, r: 7 }, { k: 'pot', x: 148, y: 40 }, { k: 'sign', x: 42, y: 138 }],
    props: [{ k: 'marble', x: 26, y: 264, a: 0, start: true }], toolbox: { cracker: 1 }, budget: 50, bonus: 'timber',
  },
  {
    id: 'parking', name: 'Parking lot', mission: 'No parking',
    goal: 'Squash the four cars and the bus. Not the ice cream truck.', w: 236, h: 290, floor: 'map', wall: 3, wide: true,
    unit: 12, grow: 1.12, kmax: 6, chain: 24, pace: .8, doors: [], decor: [], stairs: [], targets: [], noPlace: [],
    furniture: [{ id: 'booth', k: 'booth2', x: 108, y: 136, w: 20, h: 20, top: 24, label: 'Ticket booth' }],
    blocks: [
      { id: 'red', k: 'car', x: 42, y: 20, w: 16, h: 34, top: 12.5, job: true, label: 'Red car', value: 21000, col: '#e2402a' },
      { id: 'blue', k: 'car', x: 75, y: 20, w: 16, h: 34, top: 12.5, job: true, label: 'Blue car', value: 34000, col: '#3f7fd6' },
      { id: 'van', k: 'icecream', x: 109, y: 18, w: 18, h: 40, top: 22, keep: true, label: 'Ice cream truck' },
      { id: 'green', k: 'car', x: 145, y: 20, w: 16, h: 34, top: 12.5, job: true, label: 'Green car', value: 27000, col: '#2fa36b' },
      { id: 'yellow', k: 'car', x: 178, y: 20, w: 16, h: 34, top: 12.5, job: true, label: 'Yellow car', value: 88000, col: '#f3b63a' },
      { id: 'bus', k: 'bus', x: 192, y: 156, w: 21, h: 76, top: 26, need: 24, job: true, label: 'Bus', value: 240000 },
    ],
    extras: [{ k: 'cone', x: 62, y: 96 }, { k: 'cone', x: 74, y: 96 }, { k: 'cone', x: 86, y: 96 }, { k: 'sign', x: 148, y: 146 }, { k: 'bin', x: 98, y: 168 }, { k: 'hydrant', x: 18, y: 120 }, { k: 'cone', x: 176, y: 128 }, { k: 'cone', x: 186, y: 128 }, { k: 'cart', x: 126, y: 206, r: 3.5 }, { k: 'cart', x: 132, y: 216, r: 3.5 }],
    props: [{ k: 'marble', x: 26, y: 262, a: 0, start: true }], toolbox: { truck: 1, ramp: 1, cracker: 1 }, budget: 84, bonus: 'stunt',
  },
  {
    id: 'stones', name: 'Stone circle', mission: 'Older than wood',
    goal: 'Topple the whole circle, and bring the tall stone down on the gift shop.', w: 256, h: 300, floor: 'map', wall: 3, wide: true,
    unit: 15, grow: 1.13, kmax: 6, chain: 24, pace: .62, skin: 'stone', doors: [], decor: [], stairs: [], targets: [], noPlace: [], furniture: [],
    giants: [
      ...[0, 1, 2, 3, 7, 8, 9, 10].map(i => ({ id: 's' + i, k: 'stone', ...ring(136, 126, 82, 14, i, 1.75), H: 44, W: 20, T: 9, job: true, quiet: true, label: 'Standing stone', value: 90000 })),
      { id: 'tall', k: 'stone', ...ring(136, 126, 82, 14, 10.95, 1.75), H: 86, W: 15, T: 15, free: 'round', job: true, label: 'Tall stone', value: 400000 },
    ],
    blocks: [{ id: 'shop', k: 'giftshop', x: 32, y: 186, w: 38, h: 30, top: 18, job: true, label: 'Gift shop', value: 160000 }],
    extras: [{ k: 'sheep', x: 140, y: 208, r: 4 }, { k: 'sheep', x: 203, y: 174, r: 4 }, { k: 'sheep', x: 97, y: 52, r: 4 }, { k: 'sheep', x: 132, y: 128, r: 4 }, { k: 'sheep', x: 26, y: 44, r: 4 }, { k: 'sheep', x: 226, y: 46, r: 4 }, { k: 'sheep', x: 176, y: 250, r: 4 }, { k: 'sheep', x: 222, y: 226, r: 4 }, { k: 'sign', x: 92, y: 236 }],
    props: [{ k: 'marble', x: 26, y: 274, a: 0, start: true }], toolbox: {}, budget: 56, bonus: 'sheep',
  },
  {
    id: 'roadside', name: 'Roadside', mission: 'Hole in one',
    goal: 'Flatten the motel, the diner and the gas station. Mind the gas station. It\'s full of gas.', w: 250, h: 300, floor: 'map', wall: 3, wide: true,
    unit: 16, grow: 1.13, kmax: 6.6, chain: 24, pace: .6, skin: 'stone', doors: [], decor: [], stairs: [], targets: [], noPlace: [], furniture: [],
    blocks: [
      { id: 'motel', k: 'motel', x: 22, y: 112, w: 34, h: 92, top: 30, need: 26, job: true, label: 'Motel', value: 720000 },
      { id: 'diner', k: 'diner', x: 24, y: 28, w: 66, h: 30, top: 24, need: 24, job: true, label: 'Diner', value: 380000 },
      { id: 'gas', k: 'gas', x: 160, y: 26, w: 64, h: 46, top: 33, need: 32, job: true, boom: 66, label: 'Gas station', value: 950000 },
      { id: 'pickup', k: 'car', x: 122, y: 90, w: 12, h: 29, top: 10, label: 'Pickup', value: 18000, col: '#3f9aa8' },
      { id: 'wagon', k: 'car', x: 78, y: 150, w: 12, h: 28, top: 9.5, label: 'Wagon', value: 9000, col: '#e0a53a' },
    ],
    giants: [{ id: 'board', k: 'billboard', x: 118, y: 52, a: Math.PI + .5, H: 60, W: 44, T: 6, label: 'Billboard', value: 60000 }],
    extras: [{ k: 'saguaro', x: 228, y: 104, sc: 1.5, r: 4 }, { k: 'saguaro', x: 112, y: 214, sc: 1.8, r: 4 }, { k: 'saguaro', x: 228, y: 264, sc: 1.3, r: 4 }, { k: 'tumble', x: 96, y: 120, r: 4 }, { k: 'tumble', x: 146, y: 226, r: 4 }, { k: 'tumble', x: 70, y: 226, r: 4 }, { k: 'sign', x: 154, y: 90, sc: 1.2 }, { k: 'bin', x: 64, y: 94 }, { k: 'bin', x: 72, y: 94 }, { k: 'hydrant', x: 100, y: 86, sc: .8 }],
    props: [{ k: 'marble', x: 26, y: 276, a: 0, start: true }, { k: 'wheel', x: 192, y: 182, a: -Math.PI / 2, r: 23, label: 'Giant donut', look: 'donut' }], toolbox: { cracker: 1 }, budget: 48, bonus: 'donut',
  },
  {
    id: 'home', name: 'The first house', mission: 'Home sweet home',
    goal: 'Flatten the first house. Leave next door alone.', w: 250, h: 300, floor: 'map', wall: 3, wide: true,
    unit: 20, grow: 1.13, kmax: 7, chain: 24, pace: .55, skin: 'stone', doors: [], decor: [], stairs: [], targets: [],
    furniture: [{ id: 'hedge', k: 'hedge', x: 146, y: 22, w: 9, h: 96, top: 15, label: 'Hedge' }, { k: 'oaktree', cx: 224, cy: 216, r: 10, top: 44, label: 'Tree' }],
    noPlace: [{ x: 168, y: 152, w: 56, h: 38, k: 'pond', label: 'Pool' }],
    blocks: [
      { id: 'house', k: 'dollhouse', x: 24, y: 22, w: 108, h: 84, top: 46, need: 42, job: true, label: 'First house', value: 640000 },
      { id: 'next', k: 'nextdoor', x: 168, y: 24, w: 62, h: 76, top: 52, keep: true, label: 'Next door' },
      { id: 'garage', k: 'garagelet', x: 94, y: 113, w: 30, h: 26, top: 19, need: 18, label: 'Garage', value: 45000 },
    ],
    extras: [{ k: 'sign', x: 58, y: 126 }, { k: 'bin', x: 131, y: 146 }, { k: 'bin', x: 131, y: 155 }, { k: 'gnome', x: 40, y: 118, sc: .6, r: 2 }, { k: 'gnome', x: 66, y: 160, sc: .6, r: 2 }, { k: 'hydrant', x: 236, y: 244, sc: .7 }, { k: 'tree', x: 232, y: 132, r: 4 }, { k: 'tree', x: 24, y: 200, r: 4 }, { k: 'tree', x: 150, y: 142, r: 4 }],
    props: [{ k: 'marble', x: 26, y: 278, a: 0, start: true }], toolbox: { cracker: 1 }, budget: 45, bonus: 'twofer',
  },
  // ---- the wide world: slabs the height of a house, then a street, then a city ----
  {
    id: 'funfair', name: 'County fair', mission: 'All the fun',
    goal: 'Flatten the haunted house, the tea cups and the giant slide. The Ferris wheel would love to help.', w: 250, h: 300, floor: 'map', wall: 3, wide: true,
    unit: 50, k0: 2, grow: 1.1, kmax: 4, chain: 20, pace: .5, skin: 'concrete', doors: [], decor: [], stairs: [], targets: [], noPlace: [{ x: 92, y: 226, w: 66, h: 30, k: 'pond', label: 'Boating lake' }], furniture: [],
    giants: [{ id: 'helter', k: 'helter', x: 204, y: 206, H: 52, W: 15, T: 15, free: 'round', job: true, label: 'Giant slide', value: 260000 }],
    blocks: [
      { id: 'ghost', k: 'ghost', x: 156, y: 88, w: 46, h: 34, top: 22, job: true, label: 'Haunted house', value: 740000 },
      { id: 'cups', k: 'teacups', x: 20, y: 24, w: 40, h: 40, top: 9, job: true, label: 'Tea cups', value: 310000 },
      { id: 'carousel', k: 'carousel', x: 76, y: 26, w: 34, h: 34, top: 20, label: 'Carousel', value: 420000 },
      { id: 'coaster', k: 'coaster', x: 128, y: 20, w: 100, h: 34, top: 32, label: 'Roller coaster', value: 2600000 },
    ],
    extras: [{ k: 'stall', x: 92, y: 152, r: 4 }, { k: 'stall', x: 112, y: 152, r: 4 }, { k: 'stall', x: 132, y: 152, r: 4 }, { k: 'stall', x: 228, y: 138, r: 4 }, { k: 'stall', x: 228, y: 158, r: 4 }, { k: 'tree', x: 128, y: 200, r: 4 }, { k: 'stall', x: 84, y: 186, r: 4 }, { k: 'tree', x: 20, y: 232, r: 4 }],
    props: [{ k: 'marble', x: 30, y: 276, a: 0, start: true, r: 5 }, { k: 'wheel', x: 104, y: 104, a: 0, r: 25, label: 'Ferris wheel' }], toolbox: { cracker: 1, truck: 1 }, budget: 46, bonus: 'wheel',
  },
  {
    id: 'terrace', name: 'Row houses', mission: 'Ten in a row',
    goal: 'Flatten all ten houses. Draw straight through them: the slabs stand in the gaps.', w: 246, h: 300, floor: 'map', wall: 3, wide: true,
    unit: 70, k0: 3, chain: 16, pace: .45, skin: 'concrete', doors: [], decor: [], stairs: [], targets: [], noPlace: [], furniture: [],
    blocks: [
      ...[0, 1, 2, 3, 4, 5].map(i => ({ id: 'h' + i, k: 'house', x: 36, y: 219 - i * 25.5, w: 26, h: 16, top: 14, job: true, quiet: true, label: 'Row house', value: 310000, col: i, face: 1 })),
      ...[0, 1, 2, 3].map(i => ({ id: 'k' + i, k: 'house', x: 100 + i * 25.5, y: 24, w: 16, h: 26, top: 14, job: true, quiet: true, label: 'Row house', value: 340000, col: i + 6, face: 2 })),
      { id: 'pub', k: 'pub', x: 92, y: 128, w: 30, h: 26, top: 15, label: 'Pub', value: 520000 },
      { id: 'church', k: 'chapel', x: 158, y: 118, w: 26, h: 44, top: 22, label: 'Chapel', value: 900000 },
    ],
    extras: [{ k: 'tree', x: 78, y: 200, r: 3 }, { k: 'tree', x: 78, y: 170, r: 3 }, { k: 'lamp', x: 79, y: 140, r: 1.6 }, { k: 'tree', x: 134, y: 90, r: 3 }, { k: 'lamp', x: 114, y: 88, r: 1.6 }, { k: 'tree', x: 168, y: 90, r: 3 }, { k: 'kiosk', x: 84, y: 110, sc: .7, r: 2.4 }, { k: 'car', x: 92, y: 178, r: 3 }, { k: 'car', x: 92, y: 206, r: 3 }, { k: 'car', x: 150, y: 97, r: 3 }, { k: 'car', x: 196, y: 97, r: 3 }, { k: 'tree', x: 204, y: 196, r: 3 }, { k: 'tree', x: 150, y: 214, r: 3 }],
    props: [{ k: 'marble', x: 49, y: 274, a: -Math.PI / 2, start: true, r: 6 }], toolbox: {}, budget: 40, bonus: 'china',
  },
  {
    id: 'highstreet', name: 'Main Street', mission: 'Leave the bakery',
    goal: 'Flatten the bank, the theater and the parking garage. Everyone likes the bakery.', w: 250, h: 300, floor: 'map', wall: 3, wide: true,
    unit: 80, k0: 2.8, chain: 20, pace: .42, skin: 'concrete', doors: [], decor: [], stairs: [], targets: [], noPlace: [], furniture: [{ k: 'fountain', cx: 125, cy: 196, r: 13, top: 10, label: 'Fountain' }],
    blocks: [
      { id: 'bank', k: 'bank', x: 24, y: 30, w: 46, h: 34, top: 20, job: true, label: 'Bank', value: 12000000 },
      { id: 'cinema', k: 'cinema', x: 184, y: 28, w: 42, h: 40, top: 21, job: true, label: 'Theater', value: 9000000 },
      { id: 'carpark', k: 'carpark', x: 186, y: 142, w: 44, h: 50, top: 21, job: true, label: 'Parking garage', value: 7000000 },
      { id: 'bakery', k: 'bakery', x: 110, y: 104, w: 28, h: 24, top: 12, keep: true, label: 'Bakery' },
      { id: 'toys', k: 'shop', x: 108, y: 34, w: 28, h: 26, top: 16, label: 'Toy store', value: 1500000, col: 1 },
      { id: 'shoes', k: 'shop', x: 30, y: 128, w: 26, h: 28, top: 15, label: 'Shoe store', value: 1100000, col: 3 },
      { id: 'flats', k: 'flats', x: 26, y: 192, w: 30, h: 30, top: 21, label: 'Apartments', value: 6000000 },
      { id: 'pub', k: 'pub', x: 28, y: 246, w: 30, h: 26, top: 15, label: 'Pub', value: 900000 },
      { id: 'offices', k: 'office', x: 190, y: 222, w: 32, h: 28, top: 20, label: 'Offices', value: 8000000 },
    ],
    extras: [{ k: 'tree', x: 88, y: 92, r: 3 }, { k: 'tree', x: 162, y: 92, r: 3 }, { k: 'kiosk', x: 80, y: 180, sc: .6, r: 2.4 }, { k: 'lamp', x: 158, y: 232, r: 1.6 }, { k: 'tree', x: 88, y: 210, r: 3 }, { k: 'lamp', x: 158, y: 128, r: 1.6 }, { k: 'car', x: 90, y: 132, sc: .9 }, { k: 'car', x: 90, y: 158, sc: .9 }, { k: 'car', x: 160, y: 168, sc: .9 }, { k: 'car', x: 128, y: 84, sc: .9 }, { k: 'car', x: 48, y: 84, sc: .9 }],
    props: [{ k: 'marble', x: 125, y: 282, a: -Math.PI / 2, start: true, r: 6 }], toolbox: { cracker: 2, truck: 1 }, budget: 46, bonus: 'renewal',
  },
  {
    id: 'chimneys', name: 'Power plant', mission: 'Smoke break',
    goal: 'Flatten both cooling towers. They\'re taller than any slab you can lay, so drop the chimneys on them.', w: 250, h: 300, floor: 'map', wall: 3, wide: true,
    unit: 100, k0: 2, grow: 1.1, kmax: 4.2, chain: 18, pace: .42, skin: 'concrete', doors: [], decor: [], stairs: [], targets: [], noPlace: [{ x: 96, y: 196, w: 62, h: 26, k: 'pond', label: 'Reservoir' }], furniture: [],
    giants: [
      { id: 'c1', k: 'chimney', x: 74, y: 166, H: 57, W: 8, T: 8, free: 'round', label: 'Chimney', value: 3000000 },
      { id: 'c2', k: 'chimney', x: 180, y: 158, H: 57, W: 8, T: 8, free: 'round', label: 'Chimney', value: 3000000 },
    ],
    blocks: [
      { id: 't1', k: 'cooling', x: 22, y: 76, w: 44, h: 44, top: 42, job: true, label: 'Cooling tower', value: 46000000 },
      { id: 't2', k: 'cooling', x: 180, y: 66, w: 44, h: 44, top: 42, job: true, label: 'Cooling tower', value: 46000000 },
      { id: 'hall', k: 'turbine', x: 84, y: 28, w: 78, h: 42, top: 24, label: 'Turbine hall', value: 82000000 },
      { id: 'office', k: 'office', x: 104, y: 106, w: 34, h: 24, top: 30, label: 'Offices', value: 24000000 },
    ],
    extras: [{ k: 'container', x: 92, y: 96, r: 4 }, { k: 'container', x: 152, y: 96, r: 4 }, { k: 'tree', x: 24, y: 212, r: 3, sc: .8 }, { k: 'tree', x: 24, y: 232, r: 3, sc: .8 }, { k: 'tree', x: 226, y: 206, r: 3, sc: .8 }, { k: 'car', x: 125, y: 250, sc: .9 }, { k: 'container', x: 34, y: 150, r: 4 }, { k: 'container', x: 216, y: 142, r: 4 }, { k: 'car', x: 60, y: 226, sc: .9 }],
    props: [{ k: 'marble', x: 125, y: 280, a: -Math.PI / 2, start: true, r: 5 }], toolbox: { cracker: 1 }, budget: 44, bonus: 'double',
  },
  {
    id: 'windfarm', name: 'Wind farm', mission: 'Second wind',
    goal: 'Topple all ten turbines. Get one going and it takes its neighbor. Leave the farm alone.', w: 244, h: 290, floor: 'map', wall: 3, wide: true,
    unit: 200, grow: 1.13, kmax: 6, chain: 24, pace: .4, skin: 'marble', doors: [], decor: [], stairs: [], targets: [], noPlace: [], furniture: [],
    blocks: [{ id: 'farm', k: 'farm', x: 100, y: 138, w: 42, h: 48, top: 12, keep: true, label: 'Farm' }],
    giants: [
      ...[0, 1, 2, 3].map(i => ({ id: 'a' + i, k: 'windmill', x: 38, y: 178 - i * 31, a: -Math.PI / 2, H: 42, W: 14, T: 7, job: true, quiet: true, label: 'Turbine', value: 4000000 })),
      ...[0, 1, 2, 3].map(i => ({ id: 'b' + i, k: 'windmill', x: 206, y: 120 + i * 31, a: Math.PI / 2, H: 42, W: 14, T: 7, job: true, quiet: true, label: 'Turbine', value: 4000000 })),
      ...[0, 1].map(i => ({ id: 'c' + i, k: 'windmill', x: 122 + i * 30, y: 32, a: 0, H: 42, W: 14, T: 7, job: true, quiet: true, label: 'Turbine', value: 4000000 })),
    ],
    extras: [{ k: 'cow', x: 74, y: 232, r: 2.4 }, { k: 'cow', x: 168, y: 232, r: 2.4 }, { k: 'cow', x: 74, y: 92, r: 2.4 }, { k: 'cow', x: 164, y: 88, r: 2.4 }, { k: 'cow', x: 82, y: 104, r: 2.4 }, { k: 'hay', x: 84, y: 200, r: 2 }, { k: 'hay', x: 152, y: 120, r: 2 }, { k: 'hay', x: 92, y: 212, r: 2 }, { k: 'tree', x: 92, y: 62, r: 3, sc: .5 }, { k: 'tree', x: 156, y: 250, r: 3, sc: .5 }],
    props: [{ k: 'marble', x: 186, y: 262, a: Math.PI, start: true }], toolbox: { cracker: 1 }, budget: 60, bonus: 'double',
  },
  {
    id: 'harbor', name: 'Harbor', mission: 'Shore leave',
    goal: 'Sink the cruise ship and flatten both warehouses. Everyone\'s ashore, and the cranes reach further than you can.', w: 256, h: 300, floor: 'map', wall: 3, wide: true,
    unit: 250, k0: 2.4, grow: 1.1, kmax: 5.4, chain: 20, pace: .38, skin: 'marble', doors: [], decor: [], stairs: [], targets: [], furniture: [],
    noPlace: [{ x: 0, y: 0, w: 92, h: 214, k: 'sea', label: 'Water' }],
    giants: [0, 1, 2].map(i => ({ id: 'c' + i, k: 'crane', x: 102, y: 44 + i * 58, a: Math.PI, H: 54, W: 18, T: 9, free: 'square', label: 'Crane', value: 14e6 })),
    blocks: [
      { id: 'ship', k: 'ship', x: 32, y: 26, w: 26, h: 154, top: 25, need: 22, job: true, label: 'Cruise ship', value: 950e6 },
      { id: 'w0', k: 'warehouse', x: 176, y: 44, w: 56, h: 40, top: 13, need: 13, job: true, label: 'Warehouse', value: 38e6 },
      { id: 'w1', k: 'warehouse', x: 184, y: 150, w: 48, h: 40, top: 13, need: 13, job: true, label: 'Warehouse', value: 38e6 },
      { id: 's0', k: 'silos', x: 186, y: 106, w: 44, h: 24, top: 20, need: 20, label: 'Grain silos', value: 22e6 },
      ...[[126, 62], [126, 120], [126, 178]].map(([x, y], i) => ({ id: 'k' + i, k: 'stacks', x, y, w: 32, h: 22, top: 9, need: 9, label: 'Containers', value: 6e6, col: i })),
    ],
    extras: [[170, 232], [180, 240], [192, 232], [204, 240], [216, 232]].map(([x, y]) => ({ k: 'tree', x, y, r: 1.8, sc: .4 })),
    props: [{ k: 'marble', x: 226, y: 272, a: Math.PI, start: true, r: 5 }], toolbox: { cracker: 1 }, budget: 52, bonus: 'tidal',
  },
  {
    id: 'skyline', name: 'Skyline', mission: 'The long way down',
    goal: 'Topple all seven towers. Each one can take the next, but they can\'t turn corners by themselves.', w: 262, h: 300, floor: 'map', wall: 3, wide: true,
    unit: 400, k0: 3, grow: 1.1, kmax: 5.6, chain: 18, pace: .36, skin: 'marble', doors: [], decor: [], stairs: [], targets: [], noPlace: [], furniture: [],
    giants: [
      { id: 'w0', k: 'tower', x: 46, y: 198, H: 54, W: 17, T: 17, free: 'square', job: true, quiet: true, label: 'Tower', value: 180e6, col: 0 },
      { id: 'w1', k: 'tower', x: 46, y: 152, H: 66, W: 18, T: 18, free: 'square', job: true, quiet: true, label: 'Tower', value: 240e6, col: 1 },
      { id: 'w2', k: 'tower', x: 46, y: 98, H: 78, W: 19, T: 19, free: 'square', job: true, quiet: true, label: 'Tower', value: 310e6, col: 2 },
      { id: 'w3', k: 'tower', x: 120, y: 36, H: 58, W: 17, T: 17, free: 'square', job: true, quiet: true, label: 'Tower', value: 190e6, col: 3 },
      { id: 'w4', k: 'tower', x: 168, y: 36, H: 74, W: 18, T: 18, free: 'square', job: true, quiet: true, label: 'Tower', value: 300e6, col: 4 },
      { id: 'w5', k: 'tower', x: 218, y: 106, H: 62, W: 17, T: 17, free: 'square', job: true, quiet: true, label: 'Tower', value: 220e6, col: 5 },
      { id: 'w6', k: 'tower', x: 218, y: 156, H: 92, W: 20, T: 20, free: 'square', job: true, label: 'Tallest tower', value: 620e6, col: 6 },
    ],
    blocks: [
      { id: 'stadium', k: 'stadium', x: 180, y: 192, w: 66, h: 56, top: 16, label: 'Stadium', value: 900e6 },
      { id: 'b0', k: 'office', x: 96, y: 92, w: 28, h: 26, top: 26, label: 'Offices', value: 60e6 },
      { id: 'b1', k: 'flats', x: 100, y: 146, w: 26, h: 26, top: 22, label: 'Apartments', value: 40e6 },
      { id: 'b2', k: 'office', x: 146, y: 108, w: 26, h: 30, top: 24, label: 'Offices', value: 60e6 },
    ],
    extras: [[92, 214], [98, 222], [106, 212], [114, 224], [122, 214], [130, 222], [138, 212], [146, 222], [154, 214], [110, 232], [126, 232], [142, 232]].map(([x, y]) => ({ k: 'tree', x, y, r: 1.8, sc: .34 })),
    props: [{ k: 'marble', x: 236, y: 276, a: Math.PI, start: true, r: 6 }], toolbox: { cracker: 1 }, budget: 46, bonus: 'timber',
  },
  {
    id: 'last', name: 'The last domino', mission: 'Everything',
    goal: 'Round the back of town and into the tall ones. The last one is for the whole city.', w: 262, h: 366, floor: 'map', wall: 3, wide: true,
    unit: 2000, k0: 2, grow: 1.09, kmax: 4.6, tallest: 488000, chain: 22, pace: .4, skin: 'marble', doors: [], decor: [], stairs: [], targets: [], noPlace: [], furniture: [],
    giants: [
      { id: 'g1', k: 'slab', x: 104, y: 34, a: 0, H: 68, W: 30, T: 11, label: 'First tall one', value: 0 },
      { id: 'g2', k: 'slab', x: 154, y: 36, a: .78, H: 132, W: 40, T: 15, label: 'Second tall one', value: 0 },
      { id: 'g3', k: 'slab', x: 135, y: 92, a: Math.PI / 2, H: 244, W: 172, T: 17, ghost: true, job: true, label: 'The last domino', value: 0 },
    ],
    blocks: [], extras: [],
    props: [{ k: 'marble', x: 236, y: 346, a: Math.PI, start: true, r: 5 }], toolbox: { cracker: 1 }, budget: 60, bonus: 'double',
  },
);
// the city under the last domino: a grid of blocks with streets wide enough to lay slabs in
{
  const L = LEVELS[LEVELS.length - 1]; let n = 0, r = 7; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647;
  for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) {
    const x = 50 + i * 36, y = 112 + j * 42, mid = 1 - Math.hypot(i - 2, j - 2) / 3.4, top = Math.round(9 + mid * 15 + rnd() * 9);
    if (i === 2 && j === 2) { L.blocks.push({ id: 'hall', k: 'townhall', x, y, w: 20, h: 20, top: 26, label: 'Town hall', value: 800e6 }); continue; }
    L.blocks.push({ id: 'b' + n++, k: 'district', x, y, w: 20, h: 20, top, label: '', value: Math.round(top * top * 1.5) * 1e6, col: n });
  }
}
// the boards of a world side by side, so many to a row, for its picture on the menu
function arrangeTown(h, cols) {
  const ids = HOUSES[h], gap = 16; let y = 0; for (let r = 0; r < ids.length; r += cols) { const row = ids.slice(r, r + cols).map(id => LEVELS.find(l => l.id === id)), tall = Math.max(...row.map(L => L.h)), wide = row.reduce((s, L) => s + L.w + gap, -gap); let x = -wide / 2; for (const L of row) { HOUSE_OFFSETS[L.id] = [x, y + (tall - L.h)]; x += L.w + gap; } y += tall + gap; }
}
for (const h of ['street', 'city']) arrangeTown(h, 4);
// Things worth showing off. Each one pays once per run; finding them all fills the trick book.
const TRICKS = {
  double: { name: 'Double act', how: 'Two lines fall at the same time, well apart, for a second. Start a line on an existing domino to branch it.' },
  high: { name: 'High ground', how: 'Eight dominoes fall on top of furniture.' },
  edge: { name: 'Off the edge', how: 'A domino tumbles off a tabletop.' },
  landing: { name: 'Soft landing', how: 'A domino that fell off the furniture knocks over another one below.' },
  liftoff: { name: 'Lift-off', how: 'A catapult or trebuchet throws its marble.' },
  bounce: { name: 'Bounce', how: 'A marble lands on a trampoline.' },
  goingup: { name: 'Going up', how: 'A pulley lift raises its marble to the top.' },
  slope: { name: 'Downhill', how: 'A marble rolls along a ramp.' },
  relay: { name: 'Relay', how: 'A marble from a gadget starts a line of its own.' },
  stunt: { name: 'Stunt jump', how: 'A toy truck takes off from a ramp or a tabletop.' },
  bang: { name: 'Big bang', how: 'One firecracker knocks over ten dominoes at once.' },
  chain: { name: 'Chain reaction', how: 'One firecracker sets off another.' },
  pingpong: { name: 'Double bounce', how: 'One marble bounces on two trampolines.' },
  combo: { name: 'Contraption', how: 'Two different gadgets go off in one run.' },
  machine: { name: 'Mad machine', how: 'Four different gadgets go off in one run.' },
  stairs: { name: 'Stair run', how: 'Twelve dominoes fall on the stairs.' },
  china: { name: 'Bull in a china shop', how: 'Break five things in one run.' },
  sheep: { name: 'Counting sheep', how: 'Send five sheep running in one run.' },
  spurt: { name: 'Growth spurt', how: 'One run has dominoes five times the size of others in it.' },
  flat: { name: 'Flattened', how: 'A falling domino flattens a building.' },
  twofer: { name: 'Two for one', how: 'One domino flattens two things.' },
  timber: { name: 'Timber', how: 'A tree, a chimney or a tower comes down on something.' },
  wheel: { name: 'Loose wheel', how: 'Set the Ferris wheel rolling.' },
  donut: { name: 'Hole in one', how: 'Set the giant donut rolling.' },
  flock: { name: 'Flamingo dance', how: 'Six flamingos go over in one run.' },
  tidal: { name: 'Tidal wave', how: 'Something enormous lands in the harbor.' },
  renewal: { name: 'Urban renewal', how: 'Eight buildings go in one run.' },
  long: { name: 'Marathon', how: 'Sixty dominoes fall in one run.' },
  epic: { name: 'Domino effect', how: 'A hundred and twenty dominoes fall in one run.' },
};

// ---------- Geometry helpers ----------
function turnedRect(cx, cy, w, h, a) { const c = Math.cos(a), s = Math.sin(a); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [cx + u * w / 2 * c - v * h / 2 * s, cy + u * w / 2 * s + v * h / 2 * c]); }
function rectPoly(x, y, w, h) { return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; }
function circlePoly(cx, cy, r, n = 14) {
  const p = []; for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2; p.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]); } return p;
}
function domPoly(d) {
  const c = Math.cos(d.a), s = Math.sin(d.a), ht = tOf(d) / 2, hw = wOf(d) / 2;
  return [
    [d.x + c * ht - s * hw, d.y + s * ht + c * hw], [d.x + c * ht + s * hw, d.y + s * ht - c * hw],
    [d.x - c * ht + s * hw, d.y - s * ht - c * hw], [d.x - c * ht - s * hw, d.y - s * ht + c * hw],
  ];
}
function polyBox(p) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [x, y] of p) { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; }
  return [x0, y0, x1, y1];
}
function project(p, ax, ay) { let mn = 1e9, mx = -1e9; for (const [x, y] of p) { const v = x * ax + y * ay; if (v < mn) mn = v; if (v > mx) mx = v; } return [mn, mx]; }
function satOverlap(A, B, margin = 0) {
  for (const P of [A, B]) {
    for (let i = 0; i < P.length; i++) {
      const [x0, y0] = P[i], [x1, y1] = P[(i + 1) % P.length];
      let ax = -(y1 - y0), ay = x1 - x0; const L = Math.hypot(ax, ay) || 1; ax /= L; ay /= L;
      const [a0, a1] = project(A, ax, ay), [b0, b1] = project(B, ax, ay);
      if (a1 + margin <= b0 || b1 + margin <= a0) return false;
    }
  }
  return true;
}
function pointInPoly(x, y, p) {
  let ins = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, yi] = p[i], [xj, yj] = p[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ins = !ins;
  }
  return ins;
}
function closestOnPoly(x, y, p) {
  let best = 1e18, bx = 0, by = 0;
  for (let i = 0; i < p.length; i++) {
    const [x0, y0] = p[i], [x1, y1] = p[(i + 1) % p.length];
    const dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy || 1;
    let t = ((x - x0) * dx + (y - y0) * dy) / L2; t = Math.max(0, Math.min(1, t));
    const qx = x0 + dx * t, qy = y0 + dy * t, d2 = (x - qx) ** 2 + (y - qy) ** 2;
    if (d2 < best) { best = d2; bx = qx; by = qy; }
  }
  return [bx, by, Math.sqrt(best)];
}
function clipHalf(pts, keep) { // keep(p) -> signed value, >=0 inside
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], fa = keep(a), fb = keep(b);
    if (fa >= 0) out.push(a);
    if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out;
}
// Smallest forward distance u at which a segment (width 2*hw, perpendicular to direction (ux,uy), starting at pivot) meets the polygon.
function uminInStrip(poly, px, py, ux, uy, hw) {
  let pts = poly.map(([x, y]) => { const dx = x - px, dy = y - py; return [dx * ux + dy * uy, -dx * uy + dy * ux]; });
  pts = clipHalf(pts, p => hw - p[1]); if (!pts.length) return null;
  pts = clipHalf(pts, p => p[1] + hw); if (!pts.length) return null;
  let m = 1e9; for (const p of pts) if (p[0] < m) m = p[0];
  return m;
}

// ---------- World building ----------
function wallsFor(L, closedDoors) {
  const { w, h } = L, out = [], doors = [], gaps = [];
  const sides = {
    T: { len: w, mk: (a, b) => [a, 0, b - a, WT] },
    B: { len: w, mk: (a, b) => [a, h - WT, b - a, WT] },
    L: { len: h, mk: (a, b) => [0, a, WT, b - a] },
    R: { len: h, mk: (a, b) => [w - WT, a, WT, b - a] },
  };
  for (const side of ['T', 'B', 'L', 'R']) {
    const ds = L.doors.filter(d => d.side === side).sort((p, q) => p.a - q.a);
    let cur = 0;
    for (const d of ds) {
      if (d.a > cur) out.push(sides[side].mk(cur, d.a));
      const r = sides[side].mk(d.a, d.b);
      if (closedDoors || d.ext) doors.push({ rect: r, side, ext: !!d.ext }); else gaps.push(r);
      cur = d.b;
    }
    if (cur < sides[side].len) out.push(sides[side].mk(cur, sides[side].len));
  }
  return { walls: out, doors, gaps };
}

function buildWorld(levelIds, sandbox) {
  const W = { statics: [], targets: [], props: [], stairs: [], noPlace: [], holes: [], rooms: [], decor: [], furniture: [], walls: [], doors: [], gaps: [], tops: {}, sandbox, ordered: false, toolbox: {}, blocks: [], fixed: [], extras: [], bolted: [], unit: 1, k0: 1, pace: 1, grow: null, skin: null, thick: 1, wide: false };
  for (const id of levelIds) {
    const L = LEVELS.find(l => l.id === id);
    const [ox, oy] = sandbox ? HOUSE_OFFSETS[id] : [0, 0];
    W.rooms.push({ id, x: ox, y: oy, w: L.w, h: L.h, floor: L.floor, name: L.name, elev: sandbox || L.stairs.length ? L.elev || 0 : 0 });
    if (L.ordered && !sandbox) W.ordered = true;
    if (!sandbox) {
      W.toolbox = { ...(L.toolbox || {}) }; W.open = !!L.wall;
      W.unit = L.unit || 1; W.k0 = L.k0 || 1; W.pace = L.pace || 1; W.skin = L.skin || null; W.thick = L.skin ? MARBLE_THICK : 1; W.wide = !!L.wide; W.bolted = L.bolted || [];
      if (L.grow) W.grow = { f: L.grow, max: L.kmax || 6, on: !L.growOff };
    }
    for (const s of L.stairs) W.stairs.push({ ...s, x: s.x + ox, y: s.y + oy, poly: rectPoly(s.x + ox, s.y + oy, s.w, s.h) });
  }
  if (sandbox) W.toolbox = { ...SANDBOX_TOOLBOX };
  // second pass needs floor heights, which need every room and stair in place
  for (const id of levelIds) {
    const L = LEVELS.find(l => l.id === id);
    const [ox, oy] = sandbox ? HOUSE_OFFSETS[id] : [0, 0];
    const fid = k => sandbox ? id + ':' + k : k;
    const { walls, doors, gaps } = L.wide ? { walls: L.shell || [], doors: [], gaps: [] } : wallsFor(L, !sandbox);
    for (const [x, y, w, h] of gaps) W.gaps.push([x + ox, y + oy, w, h]);
    for (const [x, y, w, h] of walls) {
      const r = [x + ox, y + oy, w, h]; W.walls.push(r);
      // chunk long walls so their height follows the floor (stairs)
      const n = Math.max(1, Math.ceil(Math.max(w, h) / (22.5 * ROOM_SCALE)));
      for (let k = 0; k < n; k++) {
        const c = w > h ? [r[0] + k * w / n, r[1], w / n, h] : [r[0], r[1] + k * h / n, w, h / n];
        const cx = c[0] + c[2] / 2, cy = c[1] + c[3] / 2, off = 15 * ROOM_SCALE;
        const fl = Math.max(floorAt(W, cx - (w < h ? off : 0), cy - (w < h ? 0 : off)), floorAt(W, cx + (w < h ? off : 0), cy + (w < h ? 0 : off)));
        W.statics.push({ kind: 'wall', poly: rectPoly(...c), z0: -5, z1: fl + (!sandbox && L.wall || 250) });  // full height: only drawn cut away
      }
    }
    for (const d of doors) {
      const r = [d.rect[0] + ox, d.rect[1] + oy, d.rect[2], d.rect[3]];
      W.doors.push({ rect: r, side: d.side, ext: d.ext });
      const fl = floorAt(W, r[0] + r[2] / 2 + (d.side === 'L' ? WT : d.side === 'R' ? -WT : 0), r[1] + r[3] / 2 + (d.side === 'T' ? WT : d.side === 'B' ? -WT : 0));
      W.statics.push({ kind: 'wall', poly: rectPoly(...r), z0: -5, z1: fl + (!sandbox && L.wall || 210) });
    }
    L.furniture.forEach((f, i) => {
      const g = f.r ? { ...f, cx: f.cx + ox, cy: f.cy + oy } : { ...f, x: f.x + ox, y: f.y + oy };
      g.id = fid(f.id || ('f' + i));
      g.poly = f.r ? circlePoly(g.cx, g.cy, f.r) : rectPoly(g.x, g.y, f.w, f.h);
      const base = f.r ? floorAt(W, g.cx, g.cy) : floorAt(W, g.x + f.w / 2, g.y + f.h / 2);
      g.base = base; g.z = base + (f.top || 50);
      W.furniture.push(g);
      W.statics.push({ kind: 'obs', poly: g.poly, z0: base - 1, z1: g.z, ref: g });
      if (!f.r) W.tops[g.id] = { id: g.id, poly: g.poly, rect: [g.x, g.y, f.w, f.h], z: g.z, build: !!f.build, f: g };
    });
    for (const d of L.decor) W.decor.push({ ...d, x: d.x + ox, y: d.y + oy });
    for (const n of L.noPlace) { W.noPlace.push({ ...n, x: n.x + ox, y: n.y + oy, poly: rectPoly(n.x + ox, n.y + oy, n.w, n.h) }); if (n.hole) W.holes.push([n.x + ox, n.y + oy, n.w, n.h]); }
    for (const t of L.targets) {
      const g = { ...t, id: sandbox ? id + ':' + t.id : t.id, x: t.x + ox, y: t.y + oy };
      g.L = t.on ? fid(t.on) : 'g';
      const sz = t.on ? W.tops[g.L].z : floorAt(W, g.x, g.y);
      g.base = sz;
      const fz = floorAt(W, g.x, g.y);
      g.z0 = t.z0 != null ? fz + t.z0 : sz;
      g.z1 = t.z1 != null ? fz + t.z1 : sz + (TARGET_H[t.k] || 8);
      g.poly = circlePoly(g.x, g.y, t.hitR || t.r, 12);
      W.targets.push(g); W.statics.push({ kind: 'target', poly: g.poly, z0: g.z0, z1: g.z1, ref: g });
    }
    // things that break when anything touches them: worth points, never in the way
    (L.extras || []).forEach((e, i) => {
      const g = { ...e, id: fid('x' + i), x: e.x + ox, y: e.y + oy, hx: e.x + ox, hy: e.y + oy, s: W.statics.length, L: e.on ? fid(e.on) : 'g', r: e.r || 2.6 * (e.sc || 1), unit: L.unit || 1 };
      g.base = g.z0 = e.on ? W.tops[g.L].z : floorAt(W, g.x, g.y); g.z1 = g.base + (e.top || (EXTRA_H[e.k] || 8) * (e.sc || 1)); g.poly = circlePoly(g.x, g.y, g.r, 10);
      W.extras.push(g); W.statics.push({ kind: 'extra', poly: g.poly, z0: g.z0, z1: g.z1, ref: g });
    });
    // buildings: a slab at least as tall as `need` flattens them, a smaller one just leans there
    for (const b of L.blocks || []) {
      const g = { ...b, id: fid(b.id), cx: b.x + b.w / 2 + ox, cy: b.y + b.h / 2 + oy, need: b.need || b.top };
      g.x = b.x + ox; g.y = b.y + oy; g.poly = b.a ? turnedRect(g.cx, g.cy, b.w, b.h, b.a) : rectPoly(g.x, g.y, b.w, b.h);
      g.base = floorAt(W, g.cx, g.cy); g.z0 = g.base - 1; g.z1 = g.base + b.top; g.r = Math.min(b.w, b.h) / 2;
      W.blocks.push(g); W.statics.push({ kind: 'block', poly: g.poly, z0: g.z0, z1: g.z1, ref: g });
      if (b.job) W.targets.push({ id: g.id, k: 'block', x: g.cx, y: g.cy, r: g.r, base: g.base, z0: g.base, z1: g.z1, poly: g.poly, L: 'g', label: b.label, need: g.need, order: b.order, quiet: b.quiet, virtual: true });
    }
    // tall things that fall like dominoes themselves. free: 'round' ones go whichever way they're hit, 'square' ones the nearest of four
    for (const f of L.giants || []) {
      const g = { ...f, id: fid(f.id), x: f.x + ox, y: f.y + oy, a: f.a || 0, L: 'g', fixed: W.fixed.length };
      g.z = floorAt(W, g.x, g.y); W.fixed.push(g);
      if (f.job) W.targets.push({ id: g.id, k: 'giant', x: g.x, y: g.y, r: Math.min(f.W, f.T) / 2, base: g.z, z0: g.z, z1: g.z + f.H, poly: domPoly(g), L: 'g', label: f.label, need: f.H / TIP, order: f.order, quiet: f.quiet, virtual: true });
    }
    for (const p of L.props) {
      if (sandbox && p.start && id !== 'bedroom' && id !== 'garage') continue; // one marble per house
      const q = { ...p, x: p.x + ox, y: p.y + oy, a: p.a || 0, r: p.r || (p.k === 'roll' ? 5.5 : 2.2), L: p.on ? fid(p.on) : 'g' };
      q.lead = p.r ? p.r + DT * W.thick * W.k0 / 2 + 2 * W.k0 : W.thick > 1 ? 9 : 8; // where the first domino goes, in front of the marble
      W.props.push(q);
    }
  }
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const r of W.rooms) { x0 = Math.min(x0, r.x); y0 = Math.min(y0, r.y); x1 = Math.max(x1, r.x + r.w); y1 = Math.max(y1, r.y + r.h); }
  W.bounds = [x0, y0, x1, y1];
  W.cell = 20; W.grid = new Map();
  W.statics.forEach((s, i) => {
    s.box = polyBox(s.poly);
    const [a, b, c, d] = s.box;
    for (let gx = Math.floor(a / W.cell); gx <= Math.floor(c / W.cell); gx++)
      for (let gy = Math.floor(b / W.cell); gy <= Math.floor(d / W.cell); gy++) {
        const k = gx + ',' + gy; if (!W.grid.has(k)) W.grid.set(k, []); W.grid.get(k).push(i);
      }
  });
  return W;
}

function staticsNear(W, x0, y0, x1, y1) {
  const out = new Set();
  for (let gx = Math.floor(x0 / W.cell); gx <= Math.floor(x1 / W.cell); gx++)
    for (let gy = Math.floor(y0 / W.cell); gy <= Math.floor(y1 / W.cell); gy++) {
      const l = W.grid.get(gx + ',' + gy); if (l) for (const i of l) out.add(i);
    }
  return [...out].map(i => W.statics[i]);
}

function inRoom(W, x, y) {
  for (const r of W.rooms) if (x > r.x + WT && x < r.x + r.w - WT && y > r.y + WT && y < r.y + r.h - WT) return true;
  return false;
}
function inRoomOrDoor(W, x, y) {
  if (inRoom(W, x, y)) return true;
  for (const [gx, gy, gw, gh] of W.gaps) if (x >= gx && x <= gx + gw && y >= gy && y <= gy + gh) return true;
  return false;
}
function stairAt(W, x, y) { for (const s of W.stairs) if (pointInPoly(x, y, s.poly)) return s; return null; }

// Height of the floor (cm) at a plan point: rooms can sit upstairs, stairs step down.
const PIT = -400;
function floorAt(W, x, y) {
  let room = null;
  for (const [hx, hy, hw, hh] of W.holes) if (x > hx && x < hx + hw && y > hy && y < hy + hh) return PIT;
  for (const r of W.rooms) if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) { room = r; break; }
  if (!room) return 0;
  for (const s of W.stairs) {
    if (s.x < room.x || s.x > room.x + room.w || s.y < room.y || s.y > room.y + room.h) continue;
    const c = Math.cos(s.dir), sn = Math.sin(s.dir);
    let along, L;
    if (Math.abs(c) > 0.5) { along = c > 0 ? x - s.x : s.x + s.w - x; L = s.w; }
    else { along = sn > 0 ? y - s.y : s.y + s.h - y; L = s.h; }
    if (along < 0) return s.top;
    if (along >= L) return s.bottom;
    const k = Math.floor(along / (L / s.steps));
    return s.top - (s.top - s.bottom) * (k + 1) / s.steps;
  }
  return room.elev || 0;
}
// Height of a build layer ('g' = the floor) at a point
function layerZ(W, L, x, y) { return L && L !== 'g' && W.tops[L] ? W.tops[L].z : floorAt(W, x, y); }
// Which layer a plan point sits on when you build there: the furniture top, if it's buildable
function layerAt(W, x, y) {
  for (const id in W.tops) { const t = W.tops[id]; if (t.build && pointInPoly(x, y, t.poly)) return id; }
  return 'g';
}
// Highest surface under a point that is no higher than maxZ (for balls and falling pieces)
function supportAt(W, x, y, maxZ, gadgets, down) {
  let best = inRoomOrDoor(W, x, y) ? floorAt(W, x, y) : (W.wide ? 0 : W.open ? PIT : W.sandbox ? -1 : floorAt(W, x, y)), L = 'g';
  for (const s of staticsNear(W, x - 1, y - 1, x + 1, y + 1)) {
    if (s.kind === 'target' || s.kind === 'extra' || (s.kind === 'block' && down && down.has(s.ref.id))) continue;
    if (s.z1 <= maxZ + 0.5 && s.z1 > best && pointInPoly(x, y, s.poly)) { best = s.z1; L = s.ref && W.tops[s.ref.id] ? s.ref.id : 'x'; }
  }
  let ref = null;
  if (gadgets) for (const g of gadgets) {
    if (g.gone || !pointInPoly(x, y, gadgetPoly(g))) continue;
    const top = gadgetSurface(g, x, y);
    if (top <= maxZ + 0.5 && top > best) { best = top; L = 'x'; ref = g; }
  }
  return [best, L, ref];
}
// Height of a gadget's top surface at a plan point (ramps slope down toward their front)
function gadgetSurface(g, x, y) {
  const S = GADGETS[g.k];
  if (S.kind === 'ramp') {
    const u = (x - g.x) * Math.cos(g.a) + (y - g.y) * Math.sin(g.a);
    const t = Math.max(0, Math.min(1, (u + S.len / 2) / S.len));
    return g.z + 1.5 + g.power * (1 - t);
  }
  return g.z + S.base;
}
function gadgetTop(g) { const S = GADGETS[g.k]; return g.z + (S.kind === 'ramp' ? g.power + 2 : S.kind === 'lift' ? 30 : S.base + 4); }

class DomIndex {
  constructor(doms) { this.cell = 10; this.map = new Map(); doms.forEach((d, i) => this.add(d, i)); }
  key(x, y) { return Math.floor(x / this.cell) + ',' + Math.floor(y / this.cell); }
  add(d, i) { const k = this.key(d.x, d.y); if (!this.map.has(k)) this.map.set(k, []); this.map.get(k).push(i); }
  near(x, y, r) {
    const out = [];
    for (let gx = Math.floor((x - r) / this.cell); gx <= Math.floor((x + r) / this.cell); gx++)
      for (let gy = Math.floor((y - r) / this.cell); gy <= Math.floor((y + r) / this.cell); gy++) {
        const l = this.map.get(gx + ',' + gy); if (l) out.push(...l);
      }
    return out;
  }
}

function gadgetPoly(g) {
  const s = GADGETS[g.k], c = Math.cos(g.a), n = Math.sin(g.a), hl = s.len / 2, hw = s.wid / 2;
  return [[g.x + c * hl - n * hw, g.y + n * hl + c * hw], [g.x + c * hl + n * hw, g.y + n * hl - c * hw], [g.x - c * hl + n * hw, g.y - n * hl - c * hw], [g.x - c * hl - n * hw, g.y - n * hl + c * hw]];
}
const zOverlap = (a0, a1, b0, b1) => a1 > b0 + 0.3 && b1 > a0 + 0.3;

// Why a domino can't go here, or null when it can.
function placeProblem(W, doms, x, y, a, skip, props, L, gadgets, k) {
  L = L || 'g'; k = k || 1;
  const P = domPoly({ x, y, a, k, m: W.thick });
  let z;
  if (L === 'g') {
    if (!inRoomOrDoor(W, x, y)) return 'wall';
    for (const n of W.noPlace) if (pointInPoly(x, y, n.poly)) return 'slippery';
    z = floorAt(W, x, y);
  } else {
    const T = W.tops[L]; if (!T || !T.build) return 'blocked';
    for (const [px, py] of P) if (!pointInPoly(px, py, T.poly)) return 'edge';
    z = T.z;
  }
  const [bx0, by0, bx1, by1] = polyBox(P);
  for (const s of staticsNear(W, bx0 - 1, by0 - 1, bx1 + 1, by1 + 1)) {
    if (s.kind === 'extra' || !zOverlap(z, z + DH * k, s.z0, s.z1)) continue;
    if (satOverlap(P, s.poly, 0.1)) return s.kind === 'target' ? 'target' : 'blocked';
  }
  for (const p of (props || W.props)) {
    if ((p.L || 'g') !== L) continue;
    if (closestOnPoly(p.x, p.y, P)[2] < p.r + 0.3 || pointInPoly(p.x, p.y, P)) return 'blocked';
  }
  if (gadgets) for (const g of gadgets) if ((g.L || 'g') === L && satOverlap(P, gadgetPoly(g), 0.2)) return 'blocked';
  for (let i = 0; i < doms.length; i++) {
    if (skip && skip.has(i)) continue;
    const d = doms[i]; if ((d.L || 'g') !== L) continue;
    const far = (wOf(d) + DW * k) / 2 + 2; if (Math.abs(d.x - x) > far || Math.abs(d.y - y) > far) continue;
    if (satOverlap(P, domPoly(d), 0.15)) return 'crowded';
  }
  if (L === 'g') for (const f of W.fixed) if (satOverlap(P, domPoly(f), 0.3)) return 'blocked';
  return null;
}
function placeGadgetProblem(W, doms, g, gadgets, skipG, props) {
  const L = g.L || 'g', P = gadgetPoly(g), S = GADGETS[g.k];
  let z;
  if (L === 'g') {
    for (const [px, py] of P) if (!inRoomOrDoor(W, px, py)) return 'wall';
    for (const n of W.noPlace) if (satOverlap(P, n.poly)) return 'slippery';
    z = floorAt(W, g.x, g.y);
  } else {
    const T = W.tops[L]; if (!T || !T.build) return 'blocked';
    for (const [px, py] of P) if (!pointInPoly(px, py, T.poly)) return 'edge';
    z = T.z;
  }
  const [bx0, by0, bx1, by1] = polyBox(P);
  for (const s of staticsNear(W, bx0 - 1, by0 - 1, bx1 + 1, by1 + 1)) {
    if (s.kind === 'extra' || !zOverlap(z, gadgetTop({ ...g, z }), s.z0, s.z1)) continue;
    if (satOverlap(P, s.poly, 0.1)) return 'blocked';
  }
  for (const p of (props || W.props)) if ((p.L || 'g') === L && (closestOnPoly(p.x, p.y, P)[2] < p.r + 0.3 || pointInPoly(p.x, p.y, P))) return 'blocked';
  for (const o of gadgets) if (o !== skipG && (o.L || 'g') === L && satOverlap(P, gadgetPoly(o), 0.2)) return 'blocked';
  if (L === 'g') for (const f of W.fixed) if (satOverlap(P, domPoly(f), 0.3)) return 'blocked';
  for (const d of doms) if ((d.L || 'g') === L && Math.abs(d.x - g.x) < 30 + wOf(d) && Math.abs(d.y - g.y) < 30 + wOf(d) && satOverlap(P, domPoly(d), 0.1)) return 'crowded';
  return null;
}

// Breakable things never block you: lay a domino on one and it shuffles over to the nearest free spot, usually the gap
// between two dominoes. With nowhere to go it's put away until there's room again.
function settleExtras(W, doms, gadgets) {
  if (!W.extras.length) return;
  const on = [...doms.map(d => ({ L: d.L || 'g', x: d.x, y: d.y, r: Math.hypot(wOf(d), tOf(d)) / 2, p: domPoly(d) })), ...(gadgets || []).map(g => ({ L: g.L || 'g', x: g.x, y: g.y, r: Math.hypot(GADGETS[g.k].len, GADGETS[g.k].wid) / 2, p: gadgetPoly(g) }))];
  const free = (e, x, y) => {
    const P = circlePoly(x, y, e.r, 10); for (const o of on) if (o.L === e.L && Math.hypot(o.x - x, o.y - y) < o.r + e.r && satOverlap(P, o.p, .2)) return null;
    if (x === e.hx && y === e.hy) return P; if (e.L === 'g' ? !inRoomOrDoor(W, x, y) : !P.every(q => pointInPoly(q[0], q[1], W.tops[e.L].poly))) return null;
    for (const n of W.noPlace) if (e.L === 'g' && satOverlap(P, n.poly)) return null;
    for (const s of staticsNear(W, x - e.r - 1, y - e.r - 1, x + e.r + 1, y + e.r + 1)) if (s.ref !== e && !(s.ref && s.ref.away) && zOverlap(e.z0, e.z1, s.z0, s.z1) && satOverlap(P, s.poly, .1)) return null;
    for (const f of W.fixed) if (e.L === 'g' && satOverlap(P, domPoly(f), .3)) return null;
    for (const p of W.props) if ((p.L || 'g') === e.L && Math.hypot(p.x - x, p.y - y) < p.r + e.r + 1) return null;
    return P;
  };
  for (const e of W.extras) {
    let x = e.hx, y = e.hy, P = free(e, x, y);
    for (let r = 1.5; !P && r <= 15; r += 1.5) for (let k = 0; k < 14 && !P; k++) { const a = k * 2.4 + r; x = e.hx + Math.cos(a) * r; y = e.hy + Math.sin(a) * r; P = free(e, x, y); }
    e.away = !P; if (!P || (x === e.x && y === e.y)) continue;
    e.x = x; e.y = y; e.poly = P; const s = W.statics[e.s], [a, b, c, d] = s.box = polyBox(P); s.poly = P;
    for (let gx = Math.floor(a / W.cell); gx <= Math.floor(c / W.cell); gx++) for (let gy = Math.floor(b / W.cell); gy <= Math.floor(d / W.cell); gy++) { const k = gx + ',' + gy; if (!W.grid.has(k)) W.grid.set(k, []); if (!W.grid.get(k).includes(e.s)) W.grid.get(k).push(e.s); }
  }
}

// ---------- Simulation ----------
function makeBall(W, p) {
  const z = layerZ(W, p.L || 'g', p.x, p.y) + p.r;
  return { k: p.k, x: p.x, y: p.y, z, r: p.r, a: p.a || 0, start: !!p.start, vx: 0, vy: 0, vz: 0, moving: false, src: null, born: 0, label: p.label, look: p.look };
}
function makeSim(W, doms, props, gadgets, as) {
  if (!as) settleExtras(W, doms, gadgets);
  const piece = d => {
    const L = d.L || 'g', H = hOf(d);
    return { x: d.x, y: d.y, a: d.a, c: d.c, k: d.k || 1, m: d.m || 1, H, W: wOf(d), T: tOf(d), L, z: layerZ(W, L, d.x, d.y), st: 0, s: 1, ph: 0, om: 0, he: H, R: 0, lean: null, fellAt: -1, fixed: d.fixed, free: d.free };
  };
  const mine = doms.map(piece);
  const sim = {
    W, t: 0, mine, d: W.fixed.length ? mine.concat(W.fixed.map(piece)) : mine,
    rollers: (props || W.props).map(p => makeBall(W, p)),
    gad: (gadgets || []).map(g => {
      const o = { ...g, L: g.L || 'g', z: layerZ(W, g.L || 'g', g.x, g.y), fired: -1, released: false, power: g.power || GADGETS[g.k].pdef };
      if (GADGETS[g.k].kind === 'launcher') { o.plan = launchPlan(W, o); o.a = o.plan.a; }
      return o;
    }),
    hits: [], hitSet: new Set(), quiet: 0, events: [],
    tricks: [], trickSet: new Set(), nFell: 0, nHigh: 0, nStairs: 0, twoFor: 0, kindsUsed: new Set(), tick: 0,
    down: new Map(), broken: new Map(W.extras.filter(e => e.away).map(e => [e.id, -1])), nBroke: 0, nGiant: 0, damage: 0, combo: 0, lastCrush: -9, short: [], oops: null, blow: [], herd: {},
  };
  sim.idx = new DomIndex(sim.d);
  sim.big = 0; for (const d of sim.d) sim.big = Math.max(sim.big, Math.hypot(d.W, d.T) / 2 - Math.hypot(DW, DT) / 2);
  return sim;
}
function startRun(sim) {
  for (const r of sim.rollers) if (r.start) { r.vx = Math.cos(r.a) * 95; r.vy = Math.sin(r.a) * 95; r.moving = true; }
}
function reachFactor(W, x, y, ux, uy) {
  const s = stairAt(W, x, y); if (!s) return 1;
  const dd = ux * Math.cos(s.dir) + uy * Math.sin(s.dir);
  return dd > 0.5 ? STAIR_DOWN_REACH : dd < -0.5 ? STAIR_UP_REACH : 1;
}
function trick(sim, id, x, y, z) {
  if (sim.trickSet.has(id)) return;
  sim.trickSet.add(id); sim.tricks.push({ id, t: sim.t, x, y, z });
  sim.events.push({ t: sim.t, type: 'trick', id, x, y, z });
}
function gadgetUsed(sim, g, id) {
  if (id) trick(sim, id, g.x, g.y, g.z + 20);
  sim.kindsUsed.add(g.k); if (sim.kindsUsed.size >= 2) trick(sim, 'combo', g.x, g.y, g.z + 30);
  if (sim.kindsUsed.size >= 4) trick(sim, 'machine', g.x, g.y, g.z + 40);
}
// Two falling fronts at least 45 cm apart count as two lines at once
function twoFronts(sim) {
  let a = null;
  for (const d of sim.d) { if (d.st !== 1) continue; if (!a) a = d; else if (Math.hypot(d.x - a.x, d.y - a.y) > 45) return [a, d]; }
  return null;
}
const MILES = [25, 50, 100, 150, 200, 300, 400, 500, 750, 1000, 1500, 2000, 2500, 3000];
// dir: which way it was hit, for round and square pieces that can fall any way
function topple(sim, i, s, om, by, dir) {
  const d = sim.d[i]; if (d.st !== 0) return;
  if (d.free && dir) { const want = Math.atan2(dir[1], dir[0]), q = Math.PI / 2; d.a = d.free === 'round' ? want : d.a + Math.round(Math.atan2(Math.sin(want - d.a), Math.cos(want - d.a)) / q) * q; s = 1; }
  if (d.fixed != null) { // part of the scenery: it counts as a goal or as damage, not as one of yours
    const f = sim.W.fixed[d.fixed], c = Math.cos(d.a) * s, n = Math.sin(d.a) * s; sim.nGiant++; sim.damage += f.value || 0;
    sim.events.push({ t: sim.t, type: 'giant', i, f }); if (f.keep && !sim.oops) sim.oops = { id: f.id, t: sim.t, label: f.label };
    if (f.job) d.owes = [f, c, n, by === 'blast' ? 'blast' : by && by.k ? by.k : 'domino'];
  } else {
    sim.nFell++; if (MILES.includes(sim.nFell)) sim.events.push({ t: sim.t, type: 'mile', n: sim.nFell, x: d.x, y: d.y, z: d.z + d.H });
    if (sim.nFell >= 60) trick(sim, 'long', d.x, d.y, d.z + d.H);
    if (sim.nFell >= 120) trick(sim, 'epic', d.x, d.y, d.z + d.H);
    if (d.L !== 'g' && ++sim.nHigh >= 8) trick(sim, 'high', d.x, d.y, d.z + d.H);
    if (d.L === 'g' && sim.W.stairs.length && stairAt(sim.W, d.x, d.y) && ++sim.nStairs >= 12) trick(sim, 'stairs', d.x, d.y, d.z + d.H);
    if (by === 'land') trick(sim, 'landing', d.x, d.y, d.z + d.H);
    if (by && by.src && by.k !== 'truck') trick(sim, 'relay', d.x, d.y, d.z + d.H);
    if (d.k < (sim.kLo || 99)) sim.kLo = d.k; if (d.k > (sim.kHi || 0)) sim.kHi = d.k; if (sim.kHi >= sim.kLo * 5) trick(sim, 'spurt', d.x, d.y, d.z + d.H);
  }
  d.st = 1; d.s = s; d.ph = 0.02; d.om = om; d.fellAt = sim.t;
  d.he = d.L === 'g' ? d.H * reachFactor(sim.W, d.x, d.y, Math.cos(d.a) * s, Math.sin(d.a) * s) : d.H;
  d.R = 0;
  sim.events.push({ t: sim.t, type: 'fall', i });
}
// ---------- breaking things ----------
const COMBO_GAP = .7; // buildings that go within a moment of each other are a pile-up, and each is worth more than the last
function crush(sim, b, dx, dy, i, by) {
  if (sim.down.has(b.id)) return;
  const L = Math.hypot(dx, dy) || 1, d = i >= 0 ? sim.d[i] : null; dx /= L; dy /= L; sim.down.set(b.id, sim.t);
  sim.combo = sim.t - sim.lastCrush < COMBO_GAP ? sim.combo + 1 : 1; sim.lastCrush = sim.t;
  const worth = b.keep ? 0 : (b.value || 0) * sim.combo; sim.damage += worth;
  if (b.keep && !sim.oops) sim.oops = { id: b.id, t: sim.t, label: b.label };
  sim.events.push({ t: sim.t, type: 'crush', b, dx, dy, i, by, worth, combo: sim.combo });
  trick(sim, 'flat', b.cx, b.cy, b.z1); if (sim.down.size >= 8) trick(sim, 'renewal', b.cx, b.cy, b.z1 + 8);
  if (d) { d.took = (d.took || 0) + 1; if (d.took === 2) trick(sim, 'twofer', b.cx, b.cy, b.z1 + 8); if (d.fixed != null) trick(sim, 'timber', b.cx, b.cy, b.z1 + 8); }
  if (b.job) hitTarget(sim, b, dx, dy, by || 'slab');
  if (b.boom) sim.blow.push({ at: sim.t + .2, b }); // full of petrol
}
function breakIt(sim, e, dx, dy) {
  if (sim.broken.has(e.id)) return; sim.broken.set(e.id, sim.t); sim.nBroke++; const H = sim.herd, herd = { sheep: ['sheep', 5], flamingo: ['flock', 6] }[e.k]; H[e.k] = (H[e.k] || 0) + 1; if (herd && H[e.k] >= herd[1]) trick(sim, herd[0], e.x, e.y, e.z1); sim.damage += e.value || 20 * sim.W.unit;
  sim.events.push({ t: sim.t, type: 'break', e, dx, dy }); if (sim.nBroke >= 5) trick(sim, 'china', e.x, e.y, e.z1);
}
// it ran into something too big for it: remember what, to explain it afterwards
function tooSmall(sim, d, have, need, what) { if (sim.short.length < 12 && !sim.short.some(q => q.what === what)) { sim.short.push({ x: d.x, y: d.y, z: d.z, have, need, what, t: sim.t }); sim.events.push({ t: sim.t, type: 'clonk', x: d.x, y: d.y, z: d.z + have * .7 }); } }
function hitTarget(sim, tg, dx, dy, by) { // by: what did it, for the solution checker
  if (sim.hitSet.has(tg.id)) return;
  sim.hitSet.add(tg.id); sim.hits.push({ id: tg.id, t: sim.t, dx: dx || 0, dy: dy || 1, by: by || 'domino' });
  sim.events.push({ t: sim.t, type: 'target', id: tg.id });
}
// ---------- aiming ----------
const BALL_R = 2.2, TRUCK_R = 4.2;
function cupOf(g) { const S = GADGETS[g.k]; return [g.x + Math.cos(g.a) * (S.len / 2 - 3), g.y + Math.sin(g.a) * (S.len / 2 - 3), g.z + S.armZ]; }
// Does a marble flying along this parabola clip a wall or a piece of furniture before it lands?
function arcBlocked(W, x0, y0, z0, vx, vy, vz, T, skip) {
  const N = 48;
  for (let k = 2; k < N * .9; k++) {
    const t = T * k / N, x = x0 + vx * t, y = y0 + vy * t, z = z0 + vz * t - GRAV * t * t / 2;
    if (z - BALL_R < floorAt(W, x, y) - .5) return true;
    for (const s of staticsNear(W, x - 3, y - 3, x + 3, y + 3)) {
      if (s.kind === 'target' || s.kind === 'extra' || (skip && s.ref && s.ref.id === skip)) continue;
      if (z - BALL_R < s.z1 && z + BALL_R > s.z0 && (pointInPoly(x, y, s.poly) || closestOnPoly(x, y, s.poly)[2] < BALL_R)) return true;
    }
  }
  return false;
}
// Work out the throw for a launcher: it faces its aim point and picks the speed and arc that land the
// marble there, preferring a clear arc. Too far away and it throws as far as it can in that direction.
function launchPlan(W, g) {
  const S = GADGETS[g.k];
  let aim = g.aim || [g.x + Math.cos(g.a) * 100, g.y + Math.sin(g.a) * 100, floorAt(W, g.x + Math.cos(g.a) * 100, g.y + Math.sin(g.a) * 100)];
  const a = Math.atan2(aim[1] - g.y, aim[0] - g.x);
  const gg = { ...g, a }, [x0, y0, z0] = cupOf(gg);
  let dx = aim[0] - x0, dy = aim[1] - y0, D = Math.hypot(dx, dy), clamped = false;
  if (D > S.range) { dx *= S.range / D; dy *= S.range / D; D = S.range; clamped = true; aim = [x0 + dx, y0 + dy, aim[2]]; }
  D = Math.max(D, 8);
  const ux = dx / (Math.hypot(dx, dy) || 1), uy = dy / (Math.hypot(dx, dy) || 1), h = aim[2] + BALL_R - z0;
  let best = null; const at = W.targets.find(t => t.virtual && Math.hypot(t.x - aim[0], t.y - aim[1]) < .6);
  for (const deg of S.arcs) {
    const th = deg * Math.PI / 180, den = 2 * Math.cos(th) ** 2 * (D * Math.tan(th) - h);
    if (den <= 0) continue;
    const v = Math.sqrt(GRAV * D * D / den), vh = v * Math.cos(th), vz = v * Math.sin(th), T = D / vh;
    const plan = { a, v: [ux * vh, uy * vh, vz], from: [x0, y0, z0], aim, clamped, blocked: arcBlocked(W, x0, y0, z0, ux * vh, uy * vh, vz, T, at && at.id) };
    if (!plan.blocked) return plan;
    if (!best) best = plan;
  }
  return best || { a, v: [ux * 150, uy * 150, 250], from: [x0, y0, z0], aim, clamped, blocked: true };
}
// Snap an aim point onto a target when it's dropped close to one
function snapAim(W, x, y, z) {
  let best = null, bd = 18;
  for (const t of W.targets) {
    const d = Math.hypot(t.x - x, t.y - y);
    if (d >= bd) continue;
    if (!t.mounted && Math.abs(t.base - z) > 20) continue;
    bd = d; best = t;
  }
  if (!best) return { aim: [x, y, z], target: null };
  const az = best.mounted ? (best.z0 + best.z1) / 2 - BALL_R : best.k === 'duck' ? best.base + 1 : best.z0;
  return { aim: [best.x, best.y, az], target: best };
}
function fireGadget(sim, g) {
  const S = GADGETS[g.k];
  if (g.fired >= 0 || S.kind === 'ramp' || S.kind === 'tramp') return;
  g.fired = sim.t;
  if (S.kind === 'boom') { sim.events.push({ t: sim.t, type: 'fuse', g }); return; }
  if (S.kind === 'truck') {
    g.gone = true; gadgetUsed(sim, g);
    const c = Math.cos(g.a), n = Math.sin(g.a);
    sim.rollers.push({ k: 'truck', x: g.x, y: g.y, z: g.z + TRUCK_R, r: TRUCK_R, a: g.a, vx: c * S.speed, vy: n * S.speed, vz: 0, drive: g.power, air: 0, moving: true, src: g, born: sim.t, thrown: true });
    sim.events.push({ t: sim.t, type: 'drive', g }); return;
  }
  if (S.kind === 'lift') { sim.events.push({ t: sim.t, type: 'lift', g }); return; }
  gadgetUsed(sim, g, 'liftoff');
  const P = g.plan || (g.plan = launchPlan(sim.W, g));
  const b = { k: 'marble', x: P.from[0], y: P.from[1], z: P.from[2], r: BALL_R, a: P.a, vx: P.v[0], vy: P.v[1], vz: P.v[2], moving: true, src: g, born: sim.t, thrown: true };
  sim.rollers.push(b);
  sim.events.push({ t: sim.t, type: 'fire', g });
}
// The fuse has burned down. The blast is a ball, so it reaches up onto furniture and down off it.
function explode(sim, g) {
  const R = g.power, z0 = g.z + 4; let n = 0;
  g.gone = g.released = true; if (g.k !== 'tank') gadgetUsed(sim, g);
  sim.events.push({ t: sim.t, type: 'boom', g });
  for (const j of sim.idx.near(g.x, g.y, R + 1)) {
    const o = sim.d[j], dx = o.x - g.x, dy = o.y - g.y, D = Math.hypot(dx, dy, o.z + 4 - z0); if (o.st !== 0 || D > R || o.H > 72) continue;
    topple(sim, j, dx * Math.cos(o.a) + dy * Math.sin(o.a) >= 0 ? 1 : -1, (3 + 6 * (1 - D / R)) / Math.sqrt(o.H / DH), 'blast', [dx, dy]); n++;
  }
  if (n >= 10) trick(sim, 'bang', g.x, g.y, g.z + 26);
  for (const r of sim.rollers) {
    const dx = r.x - g.x, dy = r.y - g.y, dz = r.z - z0, D = Math.hypot(dx, dy, dz); if (D > R || r.z < -50) continue;
    const L = Math.hypot(dx, dy) || 1, k = 160 * (1 - D / R) + 60; r.vx += dx / L * k; r.vy += dy / L * k; r.vz += 60 + k * .5; r.moving = r.blown = true;
  }
  for (const e of sim.W.extras) if (Math.hypot(e.x - g.x, e.y - g.y, e.z0 + 3 - z0) < R) breakIt(sim, e, e.x - g.x, e.y - g.y);
  for (const b of sim.W.blocks) if (b.need <= BLAST_NEED && !sim.down.has(b.id) && (pointInPoly(g.x, g.y, b.poly) || closestOnPoly(g.x, g.y, b.poly)[2] < R * .8)) crush(sim, b, b.cx - g.x, b.cy - g.y, -1, 'blast');
  for (const t of sim.W.targets) {
    if (t.virtual) continue;
    const dx = t.x - g.x, dy = t.y - g.y, L = Math.hypot(dx, dy) || 1;
    if (Math.hypot(Math.max(0, L - t.r), Math.max(t.z0 - z0, z0 - t.z1, 0)) < R * .85) hitTarget(sim, t, dx / L, dy / L, 'blast');
  }
  for (const o of sim.gad) {
    if (o === g || o.fired >= 0 || Math.hypot(o.x - g.x, o.y - g.y, o.z + 4 - z0) > R) continue;
    fireGadget(sim, o); if (GADGETS[o.k].kind === 'boom') { o.fired -= GADGETS[o.k].fuse - .22; trick(sim, 'chain', o.x, o.y, o.z + 20); }
  }
}
// The lift's platform has reached the top: nudge its marble off the front.
function liftRelease(sim, g) {
  const S = GADGETS[g.k], c = Math.cos(g.a), n = Math.sin(g.a);
  g.released = true;
  const b = { k: 'marble', x: g.x + c * (S.len / 2 - 3), y: g.y + n * (S.len / 2 - 3), z: g.z + S.base + g.power + 2.3, r: 2.2, a: g.a, vx: c * S.push, vy: n * S.push, vz: 0, moving: true, src: g, born: sim.t, thrown: true };
  sim.rollers.push(b);
  sim.events.push({ t: sim.t, type: 'release', g }); gadgetUsed(sim, g, 'goingup');
  return b;
}
// A springboard throws whatever lands on it up and forward along its facing. The first bounce has the full spring;
// every time the same marble comes back it gets less, and in the end it just rolls off the front.
const BOUNCE_KEEP = .6, BOUNCE_MIN = 95, BLAST_NEED = 34, TRUCK_NEED = 17, MARBLE_NEED = 9; // the biggest building each can flatten, in units
function trampLaunch(sim, b, g) {
  const S = GADGETS[g.k], n = (b.hops = b.hops || new Map()).get(g) || 0, v = g.power * Math.pow(BOUNCE_KEEP, n);
  b.hops.set(g, n + 1);
  if (n && v < BOUNCE_MIN) { b.vx = Math.cos(g.a) * 45; b.vy = Math.sin(g.a) * 45; b.vz = 0; b.spent = g; return; }
  b.vx = Math.cos(g.a) * v * Math.cos(S.angle); b.vy = Math.sin(g.a) * v * Math.cos(S.angle); b.vz = v * Math.sin(S.angle);
  b.x = g.x; b.y = g.y; b.src = g; b.born = sim.t; b.moving = true;
  g.fired = sim.t;
  sim.events.push({ t: sim.t, type: 'bounce', g }); gadgetUsed(sim, g, 'bounce'); if (b.hops.size > 1) trick(sim, 'pingpong', g.x, g.y, g.z + 24);
}
function stepGadgets(sim) {
  let active = false;
  for (const g of sim.gad) {
    const S = GADGETS[g.k];
    if (g.fired < 0) continue;
    if (S.kind === 'lift' && !g.released) {
      active = true;
      if ((sim.t - g.fired) * S.speed >= g.power) liftRelease(sim, g);
    } else if (S.kind === 'boom' && !g.released) {
      active = true;
      if (sim.t - g.fired >= S.fuse) explode(sim, g);
    } else if (sim.t - g.fired < 0.5) active = true;
  }
  return active;
}
// Everything the falling domino i touches at its current reach. Returns what it should lean on.
function contacts(sim, i, allowLean) {
  const W = sim.W, D = sim.d, d = D[i], R = d.R, q = d.H / DH, CH = d.W / 2 + .6 * Math.min(q, 4), back = -.3 * q;
  const ux = Math.cos(d.a) * d.s, uy = Math.sin(d.a) * d.s;
  const px = d.x + ux * d.T / 2, py = d.y + uy * d.T / 2;
  const reach = d.he + 2 * q, z0 = d.z, z1 = d.z + d.H;
  let leanU = 1e9, lean = null;
  for (const j of sim.idx.near(px + ux * reach / 2, py + uy * reach / 2, reach / 2 + 4 + sim.big)) {
    if (j === i) continue; const o = D[j]; if (o.st !== 0 || o.L !== d.L) continue;
    const u = uminInStrip(domPoly(o), px, py, ux, uy, CH);
    if (u === null || u < back || u > R) continue;
    if (o.H < d.H * .98 && u > o.H * Math.tan(d.ph)) continue; // still passing over the top of a smaller one
    const dot = o.free ? 1 : ux * Math.cos(o.a) + uy * Math.sin(o.a);
    if (o.H > d.H * TIP) { // too big to tip: it just leans there
      tooSmall(sim, d, d.H, o.H / TIP, o.fixed != null ? W.fixed[o.fixed].label : 'the next domino'); if (u < leanU) { leanU = u; lean = { kind: 'static', u0: Math.max(0, u) }; } continue;
    }
    if (Math.abs(dot) >= 0.22) topple(sim, j, dot > 0 ? 1 : -1, Math.max(1.5 / Math.sqrt(o.H / DH), (d.om || 3) * 0.72 * Math.abs(dot) * Math.min(1.2, d.H / o.H)), d.fixed != null ? { k: 'giant' } : undefined, [ux, uy]);
    if (d.H > o.H * 1.25) continue; // a tower doesn't rest on a smaller domino, it carries on down
    if (u >= 0.8 * q && u < leanU) { leanU = u; lean = { kind: 'dom', j, k: Math.max(0.3, Math.abs(dot)), u0: u }; }
  }
  for (const r of sim.rollers) {
    if (Math.abs(r.x - px) > reach + r.r || Math.abs(r.y - py) > reach + r.r) continue;
    if (!zOverlap(z0, z1, r.z - r.r, r.z + r.r)) continue;
    const u = uminInStrip(r.k === 'wheel' ? wheelPoly(r) : circlePoly(r.x, r.y, r.r, 12), px, py, ux, uy, CH);
    if (u === null || u < back || u > R) continue;
    if (!d.rh) d.rh = new Set(); if (d.rh.has(r)) continue; d.rh.add(r);
    if (r.k === 'wheel') { // a big wheel only rolls the way it faces, and only for something with some weight
      const dot = ux * Math.cos(r.a) + uy * Math.sin(r.a); if (r.v) continue;
      if (d.H < r.r * .8 || Math.abs(dot) < .5) { if (d.H < r.r * .8) tooSmall(sim, d, d.H, r.r * .8, r.label); if (u < leanU) { leanU = u; lean = { kind: 'static', u0: Math.max(0, u) }; } continue; }
      r.dir = dot > 0 ? 1 : -1; r.v = 78; r.moving = true; sim.events.push({ t: sim.t, type: 'wheel', r }); trick(sim, r.look || 'wheel', r.x, r.y, r.z + r.r); continue;
    }
    const sp = Math.max(70, (d.om || 3) * d.he * 1.3);
    r.vx += ux * sp; r.vy += uy * sp; r.moving = true;
    sim.events.push({ t: sim.t, type: 'roll' });
  }
  for (const g of sim.gad) {
    if (g.gone || g.L !== d.L || Math.abs(g.x - px) > reach + 25 || Math.abs(g.y - py) > reach + 25) continue;
    const u = uminInStrip(gadgetPoly(g), px, py, ux, uy, CH);
    if (u === null || u < back || u > R) continue;
    fireGadget(sim, g);
    if (u < leanU) { leanU = u; lean = { kind: 'static', u0: Math.max(0, u) }; }
  }
  for (const s of staticsNear(W, px - reach, py - reach, px + reach, py + reach)) {
    if (!zOverlap(z0, z1, s.z0, s.z1)) continue;
    const e = s.ref; if ((s.kind === 'extra' && sim.broken.has(e.id)) || (s.kind === 'block' && sim.down.has(e.id))) continue;
    const u = uminInStrip(s.poly, px, py, ux, uy, CH);
    if (u === null || u < back || u > R) continue;
    if (s.kind === 'extra') { breakIt(sim, e, ux, uy); continue; }
    if (s.kind === 'block') {
      const up = s.z1 - z0; if (u > 0 && u > up * Math.tan(d.ph)) continue; // its face hasn't come down to the roof yet
      if (d.H >= e.need) { // flattened: the slab carries on down and comes to rest on the rubble
        crush(sim, e, ux, uy, i); d.om *= .82; const mid = Math.max(4, u + Math.min(e.w, e.h) / 2), heap = Math.min(up * .13 + .6, d.H * .16) * Math.min(1, mid / d.H * 2); // close to its foot it has the leverage to press the rubble flat
        d.phEnd = Math.max(d.ph, Math.min(d.phEnd || 9, Math.atan2(mid, heap))); continue;
      }
      tooSmall(sim, d, d.H, e.need, e.label); if (u < leanU) { leanU = u; lean = { kind: 'static', u0: Math.max(0, u), ph: Math.hypot(u, up) < d.H ? Math.atan2(Math.max(0, u), up) : null }; } continue;
    }
    const over = s.z1 - z0; // a big domino falls over a kerb or a low hedge until its face comes down on top of it
    if (over < d.H * .8 && (d.k > 1 || d.fixed != null)) { if (u > 0 && u > over * Math.tan(d.ph)) continue; if (u < leanU) { leanU = u; lean = { kind: 'static', u0: Math.max(0, u), ph: Math.hypot(u, over) < d.H ? Math.max(d.ph, Math.atan2(Math.max(0, u), over)) : null, on: s }; } continue; }
    if (s.kind === 'target') hitTarget(sim, s.ref, ux, uy);
    if (u < leanU) { leanU = u; lean = { kind: 'static', u0: Math.max(0, u), on: s }; }
  }
  if (lean && lean.kind === 'dom') { d.onto = lean.j; d.ontoU = lean.u0; } // for the picture: where it ends up resting
  return allowLean ? lean : null;
}
// A domino on a furniture top whose tip has gone over the edge tumbles off.
function checkEdge(sim, d) {
  if (d.L === 'g' || d.ph < 0.45) return false;
  const T = sim.W.tops[d.L];
  const ux = Math.cos(d.a) * d.s, uy = Math.sin(d.a) * d.s;
  const px = d.x + ux * d.T / 2, py = d.y + uy * d.T / 2;
  // centre of mass beyond the edge?
  const cx = px + ux * d.H / 2 * Math.sin(d.ph), cy = py + uy * d.H / 2 * Math.sin(d.ph);
  if (pointInPoly(cx, cy, T.poly)) return false;
  d.st = 4; d.fx = cx; d.fy = cy; d.fz = d.z + d.H / 2 * Math.cos(d.ph);
  const sp = Math.max(30, d.om * d.H * 0.5);
  sim.events.push({ t: sim.t, type: 'edge', i: sim.d.indexOf(d) }); trick(sim, 'edge', cx, cy, d.z);
  d.vx = ux * sp; d.vy = uy * sp; d.vz = 10; d.spin = d.ph; d.spinRate = Math.max(6, d.om);
  return true;
}
function landDomino(sim, d, i) {
  const W = sim.W;
  const [sz, SL] = supportAt(W, d.fx, d.fy, d.fz, sim.gad, sim.down), q = Math.max(1, d.H / DH);
  const ux = Math.cos(d.a) * d.s, uy = Math.sin(d.a) * d.s;
  d.st = 5; d.lz = sz; d.L2 = SL;
  sim.events.push({ t: sim.t, type: 'land', i });
  // knock what it lands on
  for (const j of sim.idx.near(d.fx, d.fy, 8 * q + sim.big)) {
    const o = sim.d[j]; if (o.st !== 0 || j === i || o.H > d.H * TIP) continue;
    if (Math.abs(o.z - sz) > 3) continue;
    if (Math.hypot(o.x - d.fx, o.y - d.fy) > 6 * q) continue;
    const dot = ux * Math.cos(o.a) + uy * Math.sin(o.a);
    topple(sim, j, dot >= 0 ? 1 : -1, 4, 'land');
  }
  for (const s of staticsNear(W, d.fx - 10, d.fy - 10, d.fx + 10, d.fy + 10)) {
    if (s.kind !== 'target' && s.kind !== 'extra' || !zOverlap(sz, sz + 6, s.z0, s.z1)) continue;
    if (closestOnPoly(d.fx, d.fy, s.poly)[2] < 4 || pointInPoly(d.fx, d.fy, s.poly)) { if (s.kind === 'extra') breakIt(sim, s.ref, ux, uy); else hitTarget(sim, s.ref, ux, uy); }
  }
  for (const r of sim.rollers) if (Math.hypot(r.x - d.fx, r.y - d.fy) < r.r + 5 && Math.abs(r.z - r.r - sz) < 4) { r.vx += ux * 60; r.vy += uy * 60; r.moving = true; }
  for (const g of sim.gad) if (!g.gone && Math.abs(g.z - sz) < 4 && pointInPoly(d.fx, d.fy, gadgetPoly(g))) fireGadget(sim, g);
}
// A truck is a roller with a motor: on the ground it holds its speed until its spring runs down.
function stepTruck(sim, r, dt) {
  const S = GADGETS.truck, c = Math.cos(r.a), n = Math.sin(r.a);
  r.drive -= S.speed * dt;
  if (r.drive > 0 && r.air < .02) { r.vx = c * S.speed; r.vy = n * S.speed; }
  const ox = r.x, oy = r.y; r.ground = null; stepBall(sim, r, dt);
  if (r.drive > 0 && Math.hypot(r.x - ox, r.y - oy) < S.speed * dt * .25) { r.stuck = (r.stuck || 0) + dt; if (r.stuck > .35) { r.drive = 0; r.vx = r.vy = 0; } } else r.stuck = 0;
  if (r.ground) {
    r.air = 0;
    // climbing: carry the slope's upward speed, so running off the top is a jump
    if (r.ground !== true) { const g = r.ground, up = -(r.vx * Math.cos(g.a) + r.vy * Math.sin(g.a)) * g.power / GADGETS.ramp.len; r.vz = Math.max(0, up); gadgetUsed(sim, g); }
  } else { r.air += dt; if (r.air > .15 && !r.blown) { trick(sim, 'stunt', r.x, r.y, r.z + 10); } }
  r.pitch = r.ground && r.ground !== true ? Math.atan2(r.vz, S.speed) : Math.atan2(Math.max(-140, Math.min(140, r.vz)), S.speed * 1.3);
}
function stepBall(sim, r, dt) {
  const W = sim.W, D = sim.d, truck = r.k === 'truck';
  r.vz -= GRAV * dt;
  let nx = r.x + r.vx * dt, ny = r.y + r.vy * dt, nz = r.z + r.vz * dt;
  const bottom = nz - r.r;
  // walls, furniture sides and gadget bases
  const blockers = staticsNear(W, nx - r.r - 1, ny - r.r - 1, nx + r.r + 1, ny + r.r + 1);
  for (const s of blockers) {
    if (s.z1 <= bottom + 1.5 || s.z0 >= nz + r.r || (s.kind === 'block' && sim.down.has(s.ref.id))) continue;
    const [cx, cy, dist] = closestOnPoly(nx, ny, s.poly);
    const inside = pointInPoly(nx, ny, s.poly);
    if (dist >= r.r && !inside) continue;
    if (s.kind === 'extra') { breakIt(sim, s.ref, r.vx, r.vy); continue; }
    if (s.kind === 'block' && s.ref.need <= (truck ? TRUCK_NEED : MARBLE_NEED) && Math.hypot(r.vx, r.vy, r.vz) > 60) { crush(sim, s.ref, r.vx, r.vy, -1, r.src ? r.src.k : r.k); r.scored = true; if (!truck) { r.vx *= .5; r.vy *= .5; } continue; }
    if (s.kind === 'target') { const sp0 = Math.hypot(r.vx, r.vy) || 1; hitTarget(sim, s.ref, r.vx / sp0, r.vy / sp0, r.src ? r.src.k : r.k); r.scored = true; }
    let mx = nx - cx, my = ny - cy; const Lm = Math.hypot(mx, my) || 1; mx /= Lm; my /= Lm;
    if (inside) { mx = -mx; my = -my; }
    const push = inside ? dist + r.r : r.r - dist;
    nx += mx * push; ny += my * push;
    const vn = r.vx * mx + r.vy * my;
    if (truck && vn < -60) r.drive = 0; // ran into something solid
    if (vn < 0) { r.vx -= 1.45 * vn * mx; r.vy -= 1.45 * vn * my; r.vx *= 0.8; r.vy *= 0.8; }
  }
  for (const g of sim.gad) {
    if (g.gone || r.src === g && sim.t - r.born < 0.4) continue;
    const S = GADGETS[g.k];
    const P = gadgetPoly(g), [cx, cy, dist] = closestOnPoly(nx, ny, P);
    if (dist >= r.r && !pointInPoly(nx, ny, P)) continue;
    const top = S.kind === 'ramp' ? (pointInPoly(nx, ny, P) ? gadgetSurface(g, nx, ny) : gadgetSurface(g, cx, cy)) : g.z + S.base;
    if (S.kind === 'ramp' ? bottom >= top - 3 : (top <= bottom + 1 || g.z >= nz + r.r)) continue;
    fireGadget(sim, g);
    let mx = nx - cx, my = ny - cy; const Lm = Math.hypot(mx, my) || 1; mx /= Lm; my /= Lm;
    const vn = r.vx * mx + r.vy * my; if (vn < 0) { r.vx -= 1.4 * vn * mx; r.vy -= 1.4 * vn * my; }
    nx = r.x; ny = r.y;
  }
  // a step up taller than a few cm is a wall too (stairs from below)
  const fUp = inRoomOrDoor(W, nx, ny) ? floorAt(W, nx, ny) : -1;
  if (fUp > bottom + 2.5 && fUp > r.z - r.r + 2.5) { r.vx *= -0.4; r.vy *= -0.4; nx = r.x; ny = r.y; }
  // standing dominoes in the way
  const sp = Math.hypot(r.vx, r.vy);
  for (const j of sim.idx.near(nx, ny, r.r + 5 + sim.big)) {
    const o = D[j]; if (o.st !== 0) continue;
    if (!zOverlap(o.z, o.z + o.H, nz - r.r, nz + r.r)) continue;
    const P = domPoly(o), [, , dist] = closestOnPoly(nx, ny, P);
    if (dist > r.r && !pointInPoly(nx, ny, P)) continue;
    const vn = o.free ? sp : (r.vx * Math.cos(o.a) + r.vy * Math.sin(o.a));
    if (o.H > r.r * 9 || (!truck && (sp < 1 || Math.abs(vn) / sp < 0.2))) { if (truck) r.drive = 0; r.vx = -r.vx * 0.3; r.vy = -r.vy * 0.3; continue; }
    topple(sim, j, vn > 0 ? 1 : -1, Math.min(9, Math.max(1.6 / Math.sqrt(o.H / DH), Math.abs(vn) / o.H * 1.4)), r, [r.vx, r.vy]);
    if (!truck) { r.vx *= 0.4; r.vy *= 0.4; }
  }
  // ground contact
  const [sz, , gref] = supportAt(W, nx, ny, r.z - r.r + 2.5, sim.gad, sim.down);
  const GS = gref && GADGETS[gref.k];
  let onGround = false;
  const glued = GS && GS.kind === 'ramp' && r.vz <= 0 && nz - r.r - sz < 4; // stay on the slope instead of skipping down it
  if (nz - r.r <= sz || glued) {
    nz = sz + r.r;
    if (GS && GS.kind === 'tramp' && r.spent !== gref && r.vz < -30 && !(r.src === gref && sim.t - r.born < 0.15)) { r.x = nx; r.y = ny; r.z = nz; trampLaunch(sim, r, gref); return; }
    if (r.vz < -70) { sim.events.push({ t: sim.t, type: 'thud', v: -r.vz, x: nx, y: ny, z: sz }); r.vz = -r.vz * 0.3; r.vx *= 0.5; r.vy *= 0.5; } else { r.vz = 0; onGround = true; }
  }
  r.x = nx; r.y = ny; r.z = nz;
  if (onGround) {
    const onRamp = GS && GS.kind === 'ramp';
    if (onRamp && !truck) {
      if (r.start || r.src !== gref) { r.rampFor = (r.rampFor || 0) + dt; if (r.rampFor > .15) gadgetUsed(sim, gref, 'slope'); }
      // rolling down (or up) the slope: a = 5/7 g sinθ cosθ for a rolling ball
      const th = Math.atan(gref.power / GS.len), acc = 5 / 7 * GRAV * Math.sin(th) * Math.cos(th);
      r.vx += Math.cos(gref.a) * acc * dt; r.vy += Math.sin(gref.a) * acc * dt;
    }
    const s2 = Math.hypot(r.vx, r.vy), fr = truck ? (r.drive > 0 ? 0 : 6) : r.k === 'roll' ? 0.18 : 0.55; r.ground = onRamp ? gref : true;
    const ns = Math.max(0, s2 - (fr * s2 + 6) * dt);
    if (s2 > 0) { r.vx *= ns / s2; r.vy *= ns / s2; }
    if (ns < 2 && !onRamp) { r.moving = false; r.vx = r.vy = 0; }
  }
  if (r.z < -200) r.moving = false;
  if (W.wide) { const [a, b, c, d] = W.bounds; if (Math.max(a - r.x, r.x - c, b - r.y, r.y - d) > 60) { r.moving = false; r.vx = r.vy = 0; } }
}
// The big wheel: a disc on its edge. It rolls a long way, over the kerb if it comes to that, flattening as it goes.
function wheelPoly(r) { return turnedRect(r.x, r.y, r.r * 1.5, r.r * .3, r.a); }
function stepWheel(sim, r, dt) {
  const W = sim.W, c = Math.cos(r.a) * r.dir, n = Math.sin(r.a) * r.dir;
  r.v = Math.max(0, r.v - (r.v * .04 + 1) * dt); r.x += c * r.v * dt; r.y += n * r.v * dt; r.vx = c * r.v; r.vy = n * r.v; r.scored = true;
  const P = wheelPoly(r), base = r.z - r.r;
  for (const s of staticsNear(W, r.x - r.r, r.y - r.r, r.x + r.r, r.y + r.r)) {
    if (s.z1 < base + 4 || s.z0 > r.z + r.r || !satOverlap(P, s.poly)) continue;
    if (s.kind === 'block') { if (sim.down.has(s.ref.id)) continue; if (s.ref.top <= r.r * 1.7) { crush(sim, s.ref, c, n, -1, 'wheel'); r.v *= .93; } else r.v = 0; }
    else if (s.kind === 'extra') breakIt(sim, s.ref, c, n); else if (s.kind === 'target') hitTarget(sim, s.ref, c, n, 'wheel'); else r.v = 0;
  }
  for (const j of sim.idx.near(r.x, r.y, r.r + 5 + sim.big)) { const o = sim.d[j]; if (o.st === 0 && satOverlap(P, domPoly(o))) { if (o.H > r.r * 3) r.v = 0; else topple(sim, j, c * Math.cos(o.a) + n * Math.sin(o.a) >= 0 ? 1 : -1, r.v / o.H * 1.2, r, [c, n]); } }
  const [bx0, by0, bx1, by1] = W.bounds, off = Math.max(bx0 - r.x, r.x - bx1, by0 - r.y, r.y - by1), sz = supportAt(W, r.x, r.y, base + 4, [], sim.down)[0];
  if (off > 160) r.v = 0; // it has gone over the hill
  if (base > sz + .1) { r.vz -= GRAV * dt; r.z += r.vz * dt; if (r.z - r.r <= sz) { r.z = sz + r.r; r.vz = 0; } } else r.vz = 0;
  if (r.v < 1.5 && r.vz === 0 || r.z < -300) { r.moving = false; r.vx = r.vy = 0; }
}
// did it come down in the water?
function wet(sim, d, i) {
  for (const n of sim.W.noPlace) { if (n.k !== 'pond' && n.k !== 'sea') continue;
    for (const q of [.95, .7, .45]) { const x = d.x + Math.cos(d.a) * d.s * d.H * q, y = d.y + Math.sin(d.a) * d.s * d.H * q; if (!pointInPoly(x, y, n.poly)) continue; sim.events.push({ t: sim.t, type: 'splash', i, x, y, H: d.H, sea: n.k === 'sea' }); if (n.k === 'sea') trick(sim, 'tidal', x, y, 10); return; } }
}
function stepSim(sim, dt) {
  sim.t += dt;
  const D = sim.d;
  let active = false;
  const k0 = 3 * GRAV / 2;
  for (let i = 0; i < D.length; i++) {
    const d = D[i]; if (d.owes && (d.st === 2 || d.ph > 1.15)) { hitTarget(sim, ...d.owes); d.owes = null; }
    if (d.st === 1) {
      active = true;
      const end = d.phEnd || Math.PI / 2;
      d.om += k0 / d.H * Math.sin(d.ph) * dt; d.ph += d.om * dt;
      if (d.ph >= end) { if (d.H > 17) { sim.events.push({ t: sim.t, type: 'slam', i, v: d.om }); wet(sim, d, i); } d.ph = end; d.st = 2; d.om = 0; }
      d.R = d.he * Math.sin(d.ph);
      if (checkEdge(sim, d)) continue;
      const lean = contacts(sim, i, true);
      if (lean && d.st === 1) {
        if (d.H > 17 && lean.kind === 'static') sim.events.push({ t: sim.t, type: 'slam', i, v: d.om * .5 });
        d.st = 3; d.lean = lean; d.om = 0;
        d.ph = lean.ph != null ? lean.ph : Math.asin(Math.min(1, lean.u0 / d.he)); d.R = d.he * Math.sin(d.ph);
        if (lean.kind === 'static') d.st = 2;
      }
    } else if (d.st === 3) {
      active = true;
      const o = D[d.lean.j];
      const want = Math.asin(Math.min(1, (d.lean.u0 + o.H * Math.sin(o.ph) * d.lean.k) / d.he));
      if (want > d.ph) { d.ph = want; d.R = d.he * Math.sin(d.ph); contacts(sim, i, false); }
      if (o.st === 2 || o.st >= 4) d.st = 2;
    } else if (d.st === 4) { // tumbling through the air
      active = true;
      d.vz -= GRAV * dt; d.fx += d.vx * dt; d.fy += d.vy * dt; d.fz += d.vz * dt; d.spin += d.spinRate * dt;
      const [sz] = supportAt(sim.W, d.fx, d.fy, d.fz + 1, sim.gad, sim.down);
      if (d.fz - 1 <= sz) { d.fz = sz; landDomino(sim, d, i); }
    }
  }
  if (sim.tick++ % 8 === 0 && !sim.trickSet.has('double')) {
    const two = twoFronts(sim); if (two) { sim.twoFor += 8 * dt; if (sim.twoFor >= sim.W.pace) trick(sim, 'double', two[1].x, two[1].y, two[1].z + two[1].H); }
  }
  if (sim.blow.length) { active = true; for (const q of sim.blow.filter(q => q.at <= sim.t)) { sim.blow.splice(sim.blow.indexOf(q), 1); explode(sim, { k: 'tank', x: q.b.cx, y: q.b.cy, z: q.b.base, power: q.b.boom }); } }
  if (stepGadgets(sim)) active = true;
  for (const r of sim.rollers) { if (!r.moving) continue; active = true; if (r.k === 'truck') stepTruck(sim, r, dt); else if (r.k === 'wheel') stepWheel(sim, r, dt); else stepBall(sim, r, dt); }
  sim.quiet = active ? 0 : sim.quiet + dt;
}
function simDone(sim) { return sim.quiet > 0.35 || sim.t > 60; }
function runToEnd(sim, dt = 1 / 480) { while (!simDone(sim)) stepSim(sim, dt); return sim; }

// Where a gadget's marble will go, ignoring dominoes: a list of [x, y, z] points.
function predictArc(W, g, gadgets) {
  const S = GADGETS[g.k];
  if (S.kind === 'ramp' || S.kind === 'boom') return null;
  const others = gadgets.filter(o => o !== g);
  const sim = makeSim(W, [], [], [g, ...others], true);
  const gg = sim.gad[0];
  let b;
  if (S.kind === 'launcher' || S.kind === 'truck') { fireGadget(sim, gg); b = sim.rollers[0]; }
  else if (S.kind === 'lift') { gg.fired = 0; b = liftRelease(sim, gg); }
  else { b = { k: 'marble', x: g.x, y: g.y, z: gg.z + S.base + 2.2, r: 2.2, vx: 0, vy: 0, vz: 0, moving: true }; sim.rollers.push(b); trampLaunch(sim, b, gg); }
  const pts = [[b.x, b.y, b.z]], dt = 1 / 240;
  let n = 0, airborneDone = false, rollFor = 0;
  while (sim.t < (b.drive ? 5 : 3) && b.moving && b.z > -60) {
    if (b.k === 'truck') stepTruck(sim, b, dt); else stepBall(sim, b, dt); sim.t += dt; n++;
    if (n % 6 === 0) pts.push([b.x, b.y, b.z]);
    if (b.vz === 0 && !b.drive) { airborneDone = true; rollFor += dt; if (rollFor > 0.6) break; }
  }
  pts.push([b.x, b.y, b.z]);
  return pts;
}

// Spacing along a stroke at a given point & direction (wider down stairs when smart spacing is on)
const MAX_TURN = 0.6; // sharpest bend between neighbouring dominoes (radians)
function spacingAt(W, x, y, ux, uy, base, smart, L) {
  if (!smart || (L && L !== 'g')) return base;
  return base * (reachFactor(W, x, y, ux, uy) > 1 ? 1.5 : 1);
}

// Stroke builder shared by the UI and the tests. All dominoes in a stroke stand on one layer.
// Starting a stroke on an existing domino branches from it: the new line is attached so the fall carries over.
// Where the level makes things grow (W.grow), each domino is a bit bigger than the one before it, and spaced to match.
function makeStroke(W, doms, base, smart, onPlace, layer, gadgets, props) {
  const L = layer || 'g', gr = W.grow, hops = W.blocks.length + W.fixed.length > 0 && L === 'g';
  const pp = (x, y, a, skip, k) => placeProblem(W, doms, x, y, a, skip, props, L, gadgets, k);
  const add = (x, y, a, k) => { const d = { x, y, a, L }; if (k && k !== 1) d.k = Math.round(k * 1000) / 1000; if (W.thick !== 1) d.m = W.thick; doms.push(d); return doms.length - 1; };
  const nextK = k => gr && gr.on ? Math.min(gr.max, k * gr.f) : k;
  const TH = DT * W.thick, gapTo = (x, y, ux, uy, k1, k2) => (spacingAt(W, x, y, ux, uy, base, smart, L) + (TH - DT) * .4) * k1 + TH / 2 * (k2 - k1); // from the middle of one to the middle of the next
  return {
    last: null, head: null, locked: false, firstIdx: -1, placed: [], anchor: -1, nudged: null, reach: null, L, k: W.k0 || 1,
    put(x, y, a, k) { const i = add(x, y, a, k); this.placed.push(i); if (this.firstIdx < 0) this.firstIdx = i; this.k = k; this.last = [x, y]; onPlace && onPlace(i); return i; },
    start(x, y) {
      let best = -1, bd = 4.5;
      doms.forEach((d, i) => { if ((d.L || 'g') !== L) return; const dd = Math.hypot(d.x - x, d.y - y) / (d.k || 1); if (dd < bd) { bd = dd; best = i; } });
      if (best >= 0) { this.anchor = best; this.last = [doms[best].x, doms[best].y]; this.k = doms[best].k || 1; return; }
      this.last = [x, y];
      if (!pp(x, y, 0, null, this.k)) this.put(x, y, 0, this.k);
    },
    attach(x, y) {
      const A = doms[this.anchor], q = A.k || 1, H = hOf(A);
      let dx = x - A.x, dy = y - A.y; const Ln = Math.hypot(dx, dy); dx /= Ln; dy /= Ln;
      let nx = Math.cos(A.a), ny = Math.sin(A.a);
      if (dx * nx + dy * ny < -0.2 && !this.pushed(A)) { nx = -nx; ny = -ny; }
      let j = -1, ju = 1e9;
      const px = A.x + nx * TH * q / 2, py = A.y + ny * TH * q / 2;
      doms.forEach((o, i) => {
        if (i === this.anchor || (o.L || 'g') !== L || Math.abs(o.x - A.x) > 12 * q || Math.abs(o.y - A.y) > 12 * q) return;
        const u = uminInStrip(domPoly(o), px, py, nx, ny, CHW * q);
        if (u !== null && u > -0.3 * q && u < H && u < ju) { ju = u; j = i; }
      });
      const side = (nx * dy - ny * dx) >= 0 ? 1 : -1, tx = -ny * side, ty = nx * side;
      const hits = (x, y, a, k) => { const u = uminInStrip(domPoly({ x, y, a, k, m: W.thick }), px, py, nx, ny, CHW * q * .92); return u !== null && u > -.3 * q && u < H * .86; };
      let at = null; if (hops) { const ang = Math.atan2(ny, nx); this.reach = (d, a) => hits(d.x, d.y, a, d.k || 1) && Math.cos(a - ang) > .5; } // a fall has to meet it more or less face on
      if (j >= 0 && hops) at = this.fork(A, doms[j], j, nx, ny, px, py, dx, dy, tx, ty, hits);
      if (!at && j >= 0) { // something is already in front of it: squeeze in beside, so one fall hits both
        const o = doms[j], ox = o.x, oy = o.y, qo = o.k || 1;
        const sk = new Set([j]), was = hits(ox, oy, o.a, qo);
        for (const nud of [1.1, .7, .35, 0]) { // the one already there shifts over a little, as long as it still gets hit
          const sx = ox - tx * nud * qo, sy = oy - ty * nud * qo; if (at || (nud && (pp(sx, sy, o.a, sk, qo) || (was && !hits(sx, sy, o.a, qo))))) continue;
          o.x = sx; o.y = sy; this.nudged = nud ? j : null;
          for (const f of [1, 1.12, 1.26]) for (const b of [0, .5, -.5, 1.1]) { // a bent or a thick one needs a little more room
            const bx = o.x + (tx * (DW + 0.35) * f + nx * b) * qo, by = o.y + (ty * (DW + 0.35) * f + ny * b) * qo;
            if (!at && !pp(bx, by, o.a, null, qo) && hits(bx, by, o.a, qo)) at = [bx, by, o.a, qo];
          }
        }
        if (!at) { o.x = ox; o.y = oy; this.nudged = null; }
      }
      if (!at) {
        const ang = Math.atan2(ny, nx), want = Math.atan2(dy, dx), k2 = nextK(q);
        let dlt = Math.atan2(Math.sin(want - ang), Math.cos(want - ang));
        dlt = Math.max(-0.7, Math.min(0.7, dlt));
        const sp = gapTo(A.x, A.y, nx, ny, q, k2);
        for (const sure of [true, false]) for (const t of sure ? [1, .7, .4, .15] : [1]) for (const f of [1, 0.85, 1.15]) { // somewhere its fall will reach, if there is such a place
          const qa = ang + dlt * t, qx = A.x + Math.cos(qa) * sp * f, qy = A.y + Math.sin(qa) * sp * f;
          if (!at && !pp(qx, qy, qa, null, k2) && (!sure || hits(qx, qy, qa, k2))) at = [qx, qy, qa, k2];
        }
      }
      this.anchor = -2;
      if (!at) return;
      this.firstIdx = -1; this.put(...at);
    },
    // is something already set to knock it over the way it faces? Then a branch has to leave by the front
    pushed(A) {
      const ux = Math.cos(A.a), uy = Math.sin(A.a), m = (props || W.props).find(p => p.start); if (m && (m.L || 'g') === L && Math.hypot(m.x - A.x, m.y - A.y) < m.lead + 4 * (A.k || 1) && (A.x - m.x) * ux + (A.y - m.y) * uy > 0) return true;
      return doms.some(d => { if (d === A || (d.L || 'g') !== L) return false; const q = d.k || 1, cx = Math.cos(d.a), cy = Math.sin(d.a); if ((A.x - d.x) * ux + (A.y - d.y) * uy <= 0 || Math.hypot(A.x - d.x, A.y - d.y) > hOf(d) * 1.1) return false; const u = uminInStrip(domPoly(A), d.x + cx * TH * q / 2, d.y + cy * TH * q / 2, cx, cy, CHW * q); return u !== null && u > -.3 * q && u < hOf(d) * .95; });
    },
    // Out in the open a branch sets off toward the finger: the best spot beside the one already there that the same fall reaches.
    // That one may shift over a little, as long as it still gets hit and still hits the next.
    fork(A, o, j, nx, ny, px, py, dx, dy, tx, ty, hits) {
      const q = A.k || 1, qo = o.k || 1, k2 = nextK(q), ang = Math.atan2(ny, nx), want = Math.atan2(dy, dx), dlt = Math.max(-.95, Math.min(.95, Math.atan2(Math.sin(want - ang), Math.cos(want - ang)))), sp = gapTo(A.x, A.y, nx, ny, q, k2), ox = o.x, oy = o.y, sk = new Set([j]);
      const fw = Math.cos(o.a) * nx + Math.sin(o.a) * ny >= 0 ? 1 : -1, ax = Math.cos(o.a) * fw, ay = Math.sin(o.a) * fw, on = (x, y, d) => { const u = uminInStrip(domPoly(d), x + ax * TH * qo / 2, y + ay * TH * qo / 2, ax, ay, CHW * qo * .9); return u !== null && u > -.3 * qo && u < hOf(o) * .88; };
      const was = hits(ox, oy, o.a, qo), after = doms.filter((d, i) => i !== j && i !== this.anchor && (d.L || 'g') === L && Math.hypot(d.x - ox, d.y - oy) < hOf(o) * 1.2 && on(ox, oy, d)); let best = null, bs = 1e9;
      for (const nud of [0, .4, .8, 1.2]) {
        const sx = ox - tx * nud * qo, sy = oy - ty * nud * qo; if (nud * .4 >= bs || (nud && (pp(sx, sy, o.a, sk, qo) || (was && !hits(sx, sy, o.a, qo)) || (after.length && !after.some(d => on(sx, sy, d)))))) continue;
        o.x = sx; o.y = sy;
        for (const t of [1, .8, .6, .4, .2, 0]) for (const f of [1, .88, 1.14, 1.3]) for (let lat = 0; lat <= 1.3; lat += .1) {
          const a = ang + dlt * t, x = A.x + nx * sp * f + tx * lat * DW * k2, y = A.y + ny * sp * f + ty * lat * DW * k2, s = nud * .4 + (1 - t) * Math.abs(dlt) + Math.abs(f - 1) * .5 + lat * .12; if (s >= bs) break;
          if (pp(x, y, a, null, k2)) continue; if (!hits(x, y, a, k2)) break; bs = s; best = [x, y, a, k2, sx, sy, nud];
        }
      }
      o.x = ox; o.y = oy; if (!best) return null; if (best[6]) { o.x = best[4]; o.y = best[5]; this.nudged = j; } return best.slice(0, 4);
    },
    // put the first domino squarely in front of the starting marble, facing the way it will roll
    startAt(x, y, a) {
      if (pp(x, y, a, null, this.k)) return false;
      this.put(x, y, a, this.k); this.head = a; this.locked = true; return true;
    },
    move(x, y) {
      if (this.anchor >= 0) {
        const A = doms[this.anchor];
        if (Math.hypot(x - A.x, y - A.y) < 3.5 * (A.k || 1)) return;
        this.attach(x, y);
        if (this.placed.length) this.head = doms[this.placed[0]].a;
      }
      for (let guard = 0; guard < 400; guard++) {
        const [lx, ly] = this.last, dx = x - lx, dy = y - ly, Ln = Math.hypot(dx, dy), k1 = this.k;
        if (Ln < 0.01) return;
        let a = Math.atan2(dy, dx), turn = 0;
        if (this.head != null) {
          turn = Math.atan2(Math.sin(a - this.head), Math.cos(a - this.head));
          if (Math.abs(turn) > 1.2 && Ln < 15 * k1) return;            // finger is beside or behind the line's end: wait for it to move on
          a = this.head + Math.max(-MAX_TURN, Math.min(MAX_TURN, turn));
        }
        const k2 = this.placed.length ? nextK(k1) : k1, ux = Math.cos(a), uy = Math.sin(a);
        let sp = gapTo(lx, ly, ux, uy, k1, k2);
        if (Ln < sp) return;
        if (this.firstIdx >= 0 && this.placed.length === 1 && this.anchor === -1 && !this.locked) {
          const f = doms[this.firstIdx];
          if (!pp(f.x, f.y, a, new Set([this.firstIdx]), k1)) f.a = a;
        }
        let ok = !pp(lx + ux * sp, ly + uy * sp, a, null, k2);
        if (!ok && hops && this.placed.length) { // a building in the way: step over it if the last one can reach across, else close right up to it
          const far = DH * k1 * .9 + TH * (k1 + k2) / 2; let q = sp, go;
          while (!ok && (q += .4 * k1) <= far) ok = !pp(lx + ux * q, ly + uy * q, a, null, k2);
          if (ok) { if (Ln < q) return; sp = q; }
          else if ((go = this.slide(lx, ly, ux, uy, a, k1, k2, sp, far, Ln))) { if (go === 'wait') return; continue; }
          else { q = sp; while (!ok && (q -= .3 * k1) >= TH * (k1 + k2) / 2 + 1.6 * k1) ok = !pp(lx + ux * q, ly + uy * q, a, null, k2); if (ok) sp = q; }
        }
        const qx = lx + ux * sp, qy = ly + uy * sp;
        if (ok) {
          const n = this.placed.length;
          if (n >= 2 || (n === 1 && (this.locked || this.anchor === -2))) {
            // each domino splits the difference between the way in and the way out
            const k = this.placed[n - 1], p1 = doms[k], first = n === 1;
            if (Math.hypot(p1.x - lx, p1.y - ly) < .1 && !(first && this.locked)) {
              const h0 = this.head != null ? this.head : a, mid = h0 + Math.atan2(Math.sin(a - h0), Math.cos(a - h0)) / 2;
              if (!pp(p1.x, p1.y, mid, new Set([k]), p1.k) && (!first || !this.reach || this.reach(p1, mid))) p1.a = mid;
            }
          }
          this.put(qx, qy, a, k2);
        }
        this.last = [qx, qy]; this.head = a;
      }
    },
    // The last one stands too far back to reach over the building in front of it: move it up until it can.
    slide(lx, ly, ux, uy, a, k1, k2, sp, far, Ln) {
      const n = this.placed.length, i = this.placed[n - 1], d = doms[i], me = new Set([i]), back = n > 1 ? doms[this.placed[n - 2]] : null; if (Math.hypot(d.x - lx, d.y - ly) > .1) return false;
      for (let s = .5 * k1; s <= 7 * k1; s += .5 * k1) {
        const x = lx + ux * s, y = ly + uy * s; if (pp(x, y, d.a, me, k1) || (back && Math.hypot(x - back.x, y - back.y) > DH * (back.k || 1) * .86 + TH * ((back.k || 1) + k1) / 2)) return false;
        for (let q = sp; q <= far; q += .4 * k1) if (!pp(x + ux * q, y + uy * q, a, me, k2)) { if (Ln < s + q) return 'wait'; d.x = x; d.y = y; this.last = [x, y]; return true; }
      }
      return false;
    },
    // Lifted the finger just short of something the line is pointing at? Carry on until the last domino will hit it.
    finish(targets) {
      const n = this.placed.length; if (!n || n < 2) return 0;
      let added = 0;
      if (L !== 'g') { // running at the edge of a tabletop: the last one has to stand close enough to go over
        const P = W.tops[L].poly, run = (x, y, a) => { let e = 0; while (e < 16 && pointInPoly(x + Math.cos(a) * e, y + Math.sin(a) * e, P)) e += .25; return e; };
        for (let k = 0; k < 3; k++) {
          const d = doms[this.placed[this.placed.length - 1]], e = run(d.x, d.y, d.a);
          if (e > 13) break;
          const [cx, cy] = closestOnPoly(d.x, d.y, P), out = Math.atan2(cy - d.y, cx - d.x), off = Math.atan2(Math.sin(out - d.a), Math.cos(out - d.a));
          if (e <= 3.2) return added;
          const a = d.a + (Math.abs(off) < 1.3 ? Math.max(-MAX_TURN, Math.min(MAX_TURN, off)) : 0);
          let ok = false;
          for (let s = Math.min(6.4, run(d.x, d.y, a)); s >= 2.4; s -= .3) {
            const qx = d.x + Math.cos(a) * s, qy = d.y + Math.sin(a) * s;
            if (!pp(qx, qy, a, null, d.k)) { this.put(qx, qy, a, d.k || 1); this.head = a; added++; ok = true; break; }
          }
          if (!ok) { if (Math.abs(off) < 1 && !pp(d.x, d.y, d.a + off, new Set([this.placed[this.placed.length - 1]]), d.k)) d.a += off; return added; }
        }
        if (added) return added;
      }
      for (let k = 0; k < 5; k++) {
        const li = this.placed[this.placed.length - 1], d = doms[li], q = d.k || 1, H = DH * q, k2 = nextK(q);
        const z = layerZ(W, L, d.x, d.y), ux = Math.cos(d.a), uy = Math.sin(d.a), px = d.x + ux * TH * q / 2, py = d.y + uy * TH * q / 2;
        const polys = [];
        for (const g of (gadgets || [])) if ((g.L || 'g') === L && GADGETS[g.k].kind !== 'ramp' && GADGETS[g.k].kind !== 'tramp') polys.push(gadgetPoly(g));
        for (const t of W.targets) if (zOverlap(z, z + H, t.z0, t.z1)) polys.push(t.poly);
        if (L === 'g') for (const f of W.fixed) polys.push(domPoly(f));
        for (const p of (props || W.props)) if ((p.k === 'roll' || p.k === 'wheel') && (p.L || 'g') === L) polys.push(p.k === 'wheel' ? wheelPoly(p) : circlePoly(p.x, p.y, p.r, 12));
        let best = null;
        for (const P of polys) {
          const u = uminInStrip(P, px, py, ux, uy, CHW * .8 * q);
          if (u !== null && u > -.3 * q && u < H - .8 * q) return added;        // it already reaches
          const [cx, cy] = closestOnPoly(d.x, d.y, P), mx = P.reduce((s, p) => s + p[0], 0) / P.length, my = P.reduce((s, p) => s + p[1], 0) / P.length;
          const tx = (cx * 2 + mx) / 3, ty = (cy * 2 + my) / 3, dd = Math.hypot(cx - d.x, cy - d.y);
          const off = Math.atan2(uy * -(tx - d.x) + ux * (ty - d.y), ux * (tx - d.x) + uy * (ty - d.y));
          if (dd < 20 * q && Math.abs(off) < 1.1 && (!best || dd < best.dd)) best = { dd, off };
        }
        if (!best) return added;
        const a = d.a + Math.max(-MAX_TURN, Math.min(MAX_TURN, best.off));
        let ok = false;
        for (const s of [Math.min((base + (TH - DT) * .4) * q, Math.max((1.4 + TH) * q, best.dd - 3 * q)), (2.2 + TH) * q, (1.4 + TH) * q]) {
          const qx = d.x + Math.cos(a) * s, qy = d.y + Math.sin(a) * s;
          if (!pp(qx, qy, a, null, k2)) { this.put(qx, qy, a, k2); this.head = a; added++; ok = true; break; }
        }
        if (!ok) { if (Math.abs(best.off) < .9 && !pp(d.x, d.y, d.a + best.off * .8, new Set([li]), d.k)) d.a += best.off * .8; return added; }
      }
      return added;
    },
  };
}
// gadgets that are bolted to the floor of a room: you can aim them, but they stay where they are
function boltedGadgets(W) {
  return W.bolted.map(b => {
    const g = { k: b.k, x: b.x, y: b.y, a: b.a || 0, L: b.on || 'g', power: b.power || GADGETS[b.k].pdef, lock: true };
    const t = W.targets.find(t => t.id === b.aim);
    if (GADGETS[b.k].kind === 'launcher') { g.aim = t ? snapAim(W, t.x, t.y, t.mounted ? t.z0 : t.base).aim : b.aim; g.a = Math.atan2(g.aim[1] - g.y, g.aim[0] - g.x); }
    return g;
  });
}

// ---------- checking a build without showing it ----------
// Plays the run silently: which dominoes will fall, and which are loose.
function dryRun(W, doms, props, gadgets, dt = 1 / 480) {
  const sim = makeSim(W, doms, props, gadgets); startRun(sim);
  while (!simDone(sim)) stepSim(sim, dt);
  return sim;
}
// After a miss: where did it stop, and why? Returns { x, y, z, text }.
function diagnose(sim) {
  const W = sim.W, D = sim.d, left = W.targets.filter(t => !sim.hitSet.has(t.id)), size = (h, up) => fmtSize(h * W.unit, up);
  if (sim.oops) { const b = W.blocks.concat(W.fixed).find(b => b.id === sim.oops.id); return { x: b.cx != null ? b.cx : b.x, y: b.cy != null ? b.cy : b.y, z: 4, text: `That was the ${b.label.toLowerCase()}. It has to stay standing.` }; }
  let last = null; for (const d of D) if (d.fellAt >= 0 && (!last || d.fellAt > last.fellAt)) last = d;
  const balls = sim.rollers.filter(b => b.thrown || b.start), ball = balls.reduce((m, b) => !m || b.born >= m.born ? b : m, null);
  const lastT = last ? last.fellAt : -1;
  if (!last) return { x: ball ? ball.x : 0, y: ball ? ball.y : 0, z: ball ? ball.z : 0, text: ball && ball.z < -50 ? 'The marble got away.' : 'The marble stopped here without touching anything.' };
  // a throw, a lift or a truck that didn't get to anything
  const miss = sim.rollers.filter(b => b.thrown && !b.scored).pop(), what0 = miss && (miss.k === 'truck' ? 'The truck' : 'The thrown marble');
  const missed = miss && { x: miss.x, y: miss.y, z: Math.max(0, miss.z), text: miss.z < -50 ? what0 + ' fell down the gap.' : what0 + (miss.k === 'truck' ? ' stopped here.' : ' ended up here.') };
  if (missed && miss.born > lastT) return missed;
  const sh = sim.short.filter(q => left.some(t => t.label === q.what) || q.what === 'the next domino' || W.fixed.some(f => f.label === q.what)).pop();
  if (sh) return { x: sh.x, y: sh.y, z: sh.z, text: sh.what === 'the next domino' ? 'The next domino is more than twice as big, and that\'s too much for this one.' : `Too small. ${sh.what} needs ${size(sh.need, true)}, and this one is ${size(sh.have, false)}.${W.grow ? ' A longer line grows bigger.' : ''}` };
  const ux = Math.cos(last.a) * last.s, uy = Math.sin(last.a) * last.s;
  { const on = last.lean && last.lean.kind === 'static' && last.lean.on; if (on && on.kind !== 'target' && last.ph < 1.2) return { x: last.x, y: last.y, z: last.z, text: `This one caught on ${on.kind === 'wall' ? 'the wall' : on.ref && on.ref.label ? 'the ' + on.ref.label.toLowerCase() : 'the furniture'} instead of falling. Give it a little more room.` }; }
  // the nearest thing still standing that this one could have been meant for
  let best = null;
  for (const o of D) { if (o.st !== 0 || o.L !== last.L || o.fixed != null) continue; const d = Math.hypot(o.x - last.x, o.y - last.y); if (d < 48 * last.k && (!best || d < best.d)) best = { d, x: o.x, y: o.y, what: 'dom' }; }
  for (const g of sim.gad) { if (g.fired >= 0 || g.L !== last.L) continue; const d = closestOnPoly(last.x, last.y, gadgetPoly(g))[2]; if (d < 26 && (!best || d < best.d)) best = { d, x: g.x, y: g.y, what: 'the ' + GADGETS[g.k].name.toLowerCase() }; }
  for (const t of left) { if (Math.abs(t.z0 - last.z) > 6) continue; const d = closestOnPoly(last.x, last.y, t.poly)[2]; if (d < 26 * (last.k || 1) && (!best || d < best.d)) best = { d, x: t.x, y: t.y, what: 'the ' + t.label.toLowerCase() }; }
  if (best) {
    const ahead = ((best.x - last.x) * ux + (best.y - last.y) * uy) / (Math.hypot(best.x - last.x, best.y - last.y) || 1);
    const what = best.what === 'dom' ? 'the next domino' : best.what;
    return { x: last.x, y: last.y, z: last.z, text: ahead < .5 ? `This one fell away from ${what}. Turn it, or curve the line round.` : `Too far from here to ${what}: ${size(best.d)}, and this one reaches about ${size(last.H * .88)}.` };
  }
  return missed || { x: last.x, y: last.y, z: last.z, text: 'The line ends here with nothing in front of it.' };
}
// ===ENGINE END===
if (typeof module !== 'undefined') module.exports = { FEW, fewFor, twistsFor, arrangeTown, settleExtras, TIP, hOf, wOf, tOf, domPoly, fmtSize, setGravity, boltedGadgets, closestOnPoly, pointInPoly, satOverlap, circlePoly, TRICKS, HOUSES, ROOM_SCALE, dryRun, diagnose, launchPlan, snapAim, LEVELS, GADGETS, gadgetSurface, buildWorld, makeSim, startRun, stepSim, runToEnd, makeStroke, placeProblem, placeGadgetProblem, predictArc, floorAt, layerZ, layerAt, supportAt, gadgetPoly, fireGadget, simDone, stepTruck, DH, DW, DT };
