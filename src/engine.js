// ===ENGINE START===
// Units: centimetres, seconds. Plan x/y with y growing "down" the screen; z is height.
const DH = 8, DW = 4, DT = 1.2;      // domino height, width, thickness (jumbo toppling dominoes)
const ROOM_SCALE = 0.75;              // rooms are drawn up in "real" centimetres, then shrunk so the dominoes read big in them
const WT = 10 * ROOM_SCALE;           // wall thickness
const GRAV = 981;
const STAIR_DOWN_REACH = 1.55, STAIR_UP_REACH = 0.75;
const CHW = DW / 2 + 0.6;            // half-width of a falling domino's contact edge (allows for wobble)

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
const TARGET_H = { bell: 7, switch: 9, remote: 2, cereal: 22, chime: 11, duck: 12, doorbell: 12, trophy: 18, blocks: 27, cans: 24, gnome: 15, drum: 20, cymbal: 20, gong: 26, record: 7, cake: 15, lever: 14, valve: 14, rocket: 40 };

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
    budget: 90, bonus: 'double',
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
      { k: 'basket', cx: 62, cy: 60, r: 17, top: 35, label: 'Laundry' },
    ],
    noPlace: [], stairs: [],
    targets: [{ id: 'bell', k: 'bell', x: 125, y: 121, r: 6, hitR: 9, on: 'ns', label: 'Bedside bell' }],
    props: [{ k: 'marble', x: 28, y: 352, a: 0, start: true }],
    toolbox: { catapult: 1, trampoline: 1 },
    budget: 80, bonus: 'bounce',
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
    budget: 130, bonus: 'high',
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
    budget: 150, bonus: 'combo',
  },
  {
    id: 'bathroom', name: 'Bathroom', mission: 'Rubber duck',
    goal: 'Knock the rubber duck off the rim of the tub.', w: 240, h: 240, floor: 'bath', elev: 100,
    doors: [{ side: 'L', a: 40, b: 90, link: true }],
    decor: [],
    furniture: [
      { id: 'tub', k: 'tub', x: 70, y: 10, w: 160, h: 70, top: 52, label: 'Bathtub' },
      { id: 'toilet', k: 'toilet', x: 172, y: 158, w: 58, h: 72, top: 42, label: 'Toilet' },
      { id: 'sink', k: 'sink', x: 10, y: 140, w: 50, h: 58, top: 82, build: true, label: 'Sink' },
    ],
    noPlace: [{ x: 72, y: 98, w: 140, h: 44, label: 'Bath mat' }],
    stairs: [],
    targets: [{ id: 'duck', k: 'duck', x: 150, y: 76, r: 7, hitR: 15, on: 'tub', z0: 0, label: 'Rubber duck' }],
    props: [
      { k: 'marble', x: 24, y: 222, a: 0, start: true },
      { k: 'roll', x: 150, y: 168, label: 'Toilet roll' },
    ],
    toolbox: { catapult: 1, trampoline: 1 },
    budget: 60, bonus: 'liftoff',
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
    toolbox: { catapult: 1, ramp: 1 },
    budget: 100, bonus: 'long',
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
    budget: 80, bonus: 'combo',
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
    budget: 150, bonus: 'stunt',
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
    budget: 150, bonus: 'bang',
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
    budget: 160, bonus: 'chain',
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
    budget: 160, bonus: 'pingpong',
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
    budget: 200, bonus: 'machine',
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
    budget: 220, bonus: 'epic',
  },
];
const SANDBOX_TOOLBOX = { catapult: 20, trebuchet: 20, ramp: 20, lift: 20, trampoline: 20, truck: 20, cracker: 20 };

// Whole-house sandbox: rooms at offsets, interior doors open.
const HOUSE_OFFSETS = {
  bedroom: [0, 0], hallway: [300, 0], bathroom: [500, 0], living: [0, 380], kitchen: [500, 240], study: [300, 470], playroom: [500, 600],
  attic: [0, 0], roof: [300, 0], lab: [600, 0], garage: [0, 380], party: [300, 380], garden: [600, 380],
};
// the two houses, each one a sandbox with every inside door open
const HOUSES = {
  house: ['bedroom', 'hallway', 'bathroom', 'living', 'kitchen', 'study', 'playroom'],
  nextdoor: ['attic', 'roof', 'lab', 'garage', 'party', 'garden'],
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
  }
  for (const k in HOUSE_OFFSETS) HOUSE_OFFSETS[k] = HOUSE_OFFSETS[k].map(v => v * S);
})();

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
  long: { name: 'Marathon', how: 'Sixty dominoes fall in one run.' },
  epic: { name: 'Domino effect', how: 'A hundred and twenty dominoes fall in one run.' },
};

// ---------- Geometry helpers ----------
function rectPoly(x, y, w, h) { return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; }
function circlePoly(cx, cy, r, n = 14) {
  const p = []; for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2; p.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]); } return p;
}
function domPoly(d) {
  const c = Math.cos(d.a), s = Math.sin(d.a), ht = DT / 2, hw = DW / 2;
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
  const W = { statics: [], targets: [], props: [], stairs: [], noPlace: [], holes: [], rooms: [], decor: [], furniture: [], walls: [], doors: [], gaps: [], tops: {}, sandbox, ordered: false, toolbox: {} };
  for (const id of levelIds) {
    const L = LEVELS.find(l => l.id === id);
    const [ox, oy] = sandbox ? HOUSE_OFFSETS[id] : [0, 0];
    W.rooms.push({ id, x: ox, y: oy, w: L.w, h: L.h, floor: L.floor, name: L.name, elev: sandbox || L.stairs.length ? L.elev || 0 : 0 });
    if (L.ordered && !sandbox) W.ordered = true;
    if (!sandbox) { W.toolbox = { ...(L.toolbox || {}) }; W.open = !!L.wall; }
    for (const s of L.stairs) W.stairs.push({ ...s, x: s.x + ox, y: s.y + oy, poly: rectPoly(s.x + ox, s.y + oy, s.w, s.h) });
  }
  if (sandbox) W.toolbox = { ...SANDBOX_TOOLBOX };
  // second pass needs floor heights, which need every room and stair in place
  for (const id of levelIds) {
    const L = LEVELS.find(l => l.id === id);
    const [ox, oy] = sandbox ? HOUSE_OFFSETS[id] : [0, 0];
    const fid = k => sandbox ? id + ':' + k : k;
    const { walls, doors, gaps } = wallsFor(L, !sandbox);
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
    for (const p of L.props) {
      if (sandbox && p.start && id !== 'bedroom' && id !== 'garage') continue; // one marble per house
      const q = { ...p, x: p.x + ox, y: p.y + oy, a: p.a || 0, r: p.k === 'roll' ? 5.5 : 2.2, L: p.on ? fid(p.on) : 'g' };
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
function supportAt(W, x, y, maxZ, gadgets) {
  let best = inRoomOrDoor(W, x, y) ? floorAt(W, x, y) : (W.open ? PIT : W.sandbox ? -1 : floorAt(W, x, y)), L = 'g';
  for (const s of staticsNear(W, x - 1, y - 1, x + 1, y + 1)) {
    if (s.kind === 'target') continue;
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
function placeProblem(W, doms, x, y, a, skip, props, L, gadgets) {
  L = L || 'g';
  const P = domPoly({ x, y, a });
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
    if (!zOverlap(z, z + DH, s.z0, s.z1)) continue;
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
    if (Math.abs(d.x - x) > 6 || Math.abs(d.y - y) > 6) continue;
    if (satOverlap(P, domPoly(d), 0.15)) return 'crowded';
  }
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
    if (!zOverlap(z, gadgetTop({ ...g, z }), s.z0, s.z1)) continue;
    if (satOverlap(P, s.poly, 0.1)) return 'blocked';
  }
  for (const p of (props || W.props)) if ((p.L || 'g') === L && (closestOnPoly(p.x, p.y, P)[2] < p.r + 0.3 || pointInPoly(p.x, p.y, P))) return 'blocked';
  for (const o of gadgets) if (o !== skipG && (o.L || 'g') === L && satOverlap(P, gadgetPoly(o), 0.2)) return 'blocked';
  for (const d of doms) if ((d.L || 'g') === L && Math.abs(d.x - g.x) < 30 && Math.abs(d.y - g.y) < 30 && satOverlap(P, domPoly(d), 0.1)) return 'crowded';
  return null;
}

// ---------- Simulation ----------
function makeBall(W, p) {
  const z = layerZ(W, p.L || 'g', p.x, p.y) + p.r;
  return { k: p.k, x: p.x, y: p.y, z, r: p.r, a: p.a || 0, start: !!p.start, vx: 0, vy: 0, vz: 0, moving: false, src: null, born: 0, label: p.label };
}
function makeSim(W, doms, props, gadgets) {
  const sim = {
    W, t: 0,
    d: doms.map(d => {
      const L = d.L || 'g';
      return { x: d.x, y: d.y, a: d.a, c: d.c, L, z: layerZ(W, L, d.x, d.y), st: 0, s: 1, ph: 0, om: 0, he: DH, R: 0, lean: null, fellAt: -1 };
    }),
    rollers: (props || W.props).map(p => makeBall(W, p)),
    gad: (gadgets || []).map(g => {
      const o = { ...g, L: g.L || 'g', z: layerZ(W, g.L || 'g', g.x, g.y), fired: -1, released: false, power: g.power || GADGETS[g.k].pdef };
      if (GADGETS[g.k].kind === 'launcher') { o.plan = launchPlan(W, o); o.a = o.plan.a; }
      return o;
    }),
    hits: [], hitSet: new Set(), quiet: 0, events: [],
    tricks: [], trickSet: new Set(), nFell: 0, nHigh: 0, nStairs: 0, twoFor: 0, kindsUsed: new Set(), tick: 0,
  };
  sim.idx = new DomIndex(sim.d);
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
function topple(sim, i, s, om, by) {
  const d = sim.d[i]; if (d.st !== 0) return;
  sim.nFell++;
  if (sim.nFell >= 60) trick(sim, 'long', d.x, d.y, d.z + DH);
  if (sim.nFell >= 120) trick(sim, 'epic', d.x, d.y, d.z + DH);
  if (d.L !== 'g' && ++sim.nHigh >= 8) trick(sim, 'high', d.x, d.y, d.z + DH);
  if (d.L === 'g' && sim.W.stairs.length && stairAt(sim.W, d.x, d.y) && ++sim.nStairs >= 12) trick(sim, 'stairs', d.x, d.y, d.z + DH);
  if (by === 'land') trick(sim, 'landing', d.x, d.y, d.z + DH);
  if (by && by.src && by.k !== 'truck') trick(sim, 'relay', d.x, d.y, d.z + DH);
  d.st = 1; d.s = s; d.ph = 0.02; d.om = om; d.fellAt = sim.t;
  d.he = d.L === 'g' ? DH * reachFactor(sim.W, d.x, d.y, Math.cos(d.a) * s, Math.sin(d.a) * s) : DH;
  d.R = 0;
  sim.events.push({ t: sim.t, type: 'fall', i });
}
function hitTarget(sim, tg, dx, dy, by) { // by: what did it, for the solution checker
  if (sim.hitSet.has(tg.id)) return;
  sim.hitSet.add(tg.id); sim.hits.push({ id: tg.id, t: sim.t, dx: dx || 0, dy: dy || 1, by: by || 'domino' });
  sim.events.push({ t: sim.t, type: 'target', id: tg.id });
}
// ---------- aiming ----------
const BALL_R = 2.2, TRUCK_R = 4.2;
function cupOf(g) { const S = GADGETS[g.k]; return [g.x + Math.cos(g.a) * (S.len / 2 - 3), g.y + Math.sin(g.a) * (S.len / 2 - 3), g.z + S.armZ]; }
// Does a marble flying along this parabola clip a wall or a piece of furniture before it lands?
function arcBlocked(W, x0, y0, z0, vx, vy, vz, T) {
  const N = 48;
  for (let k = 2; k < N * .9; k++) {
    const t = T * k / N, x = x0 + vx * t, y = y0 + vy * t, z = z0 + vz * t - GRAV * t * t / 2;
    if (z - BALL_R < floorAt(W, x, y) - .5) return true;
    for (const s of staticsNear(W, x - 3, y - 3, x + 3, y + 3)) {
      if (s.kind === 'target') continue;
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
  let best = null;
  for (const deg of S.arcs) {
    const th = deg * Math.PI / 180, den = 2 * Math.cos(th) ** 2 * (D * Math.tan(th) - h);
    if (den <= 0) continue;
    const v = Math.sqrt(GRAV * D * D / den), vh = v * Math.cos(th), vz = v * Math.sin(th), T = D / vh;
    const plan = { a, v: [ux * vh, uy * vh, vz], from: [x0, y0, z0], aim, clamped, blocked: arcBlocked(W, x0, y0, z0, ux * vh, uy * vh, vz, T) };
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
  g.gone = g.released = true; gadgetUsed(sim, g);
  sim.events.push({ t: sim.t, type: 'boom', g });
  for (const j of sim.idx.near(g.x, g.y, R)) {
    const o = sim.d[j], dx = o.x - g.x, dy = o.y - g.y, D = Math.hypot(dx, dy, o.z + 4 - z0); if (o.st !== 0 || D > R) continue;
    topple(sim, j, dx * Math.cos(o.a) + dy * Math.sin(o.a) >= 0 ? 1 : -1, 3 + 6 * (1 - D / R), 'blast'); n++;
  }
  if (n >= 10) trick(sim, 'bang', g.x, g.y, g.z + 26);
  for (const r of sim.rollers) {
    const dx = r.x - g.x, dy = r.y - g.y, dz = r.z - z0, D = Math.hypot(dx, dy, dz); if (D > R || r.z < -50) continue;
    const L = Math.hypot(dx, dy) || 1, k = 160 * (1 - D / R) + 60; r.vx += dx / L * k; r.vy += dy / L * k; r.vz += 60 + k * .5; r.moving = r.blown = true;
  }
  for (const t of sim.W.targets) {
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
const BOUNCE_KEEP = .6, BOUNCE_MIN = 95;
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
  const W = sim.W, D = sim.d, d = D[i], R = d.R;
  const ux = Math.cos(d.a) * d.s, uy = Math.sin(d.a) * d.s;
  const px = d.x + ux * DT / 2, py = d.y + uy * DT / 2;
  const reach = d.he + 2, z0 = d.z, z1 = d.z + DH;
  let leanU = 1e9, lean = null;
  for (const j of sim.idx.near(px + ux * reach / 2, py + uy * reach / 2, reach / 2 + 4)) {
    if (j === i) continue; const o = D[j]; if (o.st !== 0 || o.L !== d.L) continue;
    const u = uminInStrip(domPoly(o), px, py, ux, uy, CHW);
    if (u === null || u < -0.3 || u > R) continue;
    const dot = ux * Math.cos(o.a) + uy * Math.sin(o.a);
    if (Math.abs(dot) >= 0.22) topple(sim, j, dot > 0 ? 1 : -1, Math.max(1.5, (d.om || 3) * 0.72 * Math.abs(dot)));
    if (u >= 0.8 && u < leanU) { leanU = u; lean = { kind: 'dom', j, k: Math.max(0.3, Math.abs(dot)), u0: u }; }
  }
  for (const r of sim.rollers) {
    if (Math.abs(r.x - px) > reach + r.r || Math.abs(r.y - py) > reach + r.r) continue;
    if (!zOverlap(z0, z1, r.z - r.r, r.z + r.r)) continue;
    const u = uminInStrip(circlePoly(r.x, r.y, r.r, 12), px, py, ux, uy, CHW);
    if (u === null || u < -0.3 || u > R) continue;
    if (!d.rh) d.rh = new Set(); if (d.rh.has(r)) continue; d.rh.add(r);
    const sp = Math.max(70, (d.om || 3) * d.he * 1.3);
    r.vx += ux * sp; r.vy += uy * sp; r.moving = true;
    sim.events.push({ t: sim.t, type: 'roll' });
  }
  for (const g of sim.gad) {
    if (g.gone || g.L !== d.L || Math.abs(g.x - px) > reach + 25 || Math.abs(g.y - py) > reach + 25) continue;
    const u = uminInStrip(gadgetPoly(g), px, py, ux, uy, CHW);
    if (u === null || u < -0.3 || u > R) continue;
    fireGadget(sim, g);
    if (u < leanU) { leanU = u; lean = { kind: 'static', u0: Math.max(0, u) }; }
  }
  for (const s of staticsNear(W, px - reach, py - reach, px + reach, py + reach)) {
    if (!zOverlap(z0, z1, s.z0, s.z1)) continue;
    const u = uminInStrip(s.poly, px, py, ux, uy, CHW);
    if (u === null || u < -0.3 || u > R) continue;
    if (s.kind === 'target') hitTarget(sim, s.ref, ux, uy);
    if (u < leanU) { leanU = u; lean = { kind: 'static', u0: Math.max(0, u) }; }
  }
  return allowLean ? lean : null;
}
// A domino on a furniture top whose tip has gone over the edge tumbles off.
function checkEdge(sim, d) {
  if (d.L === 'g' || d.ph < 0.45) return false;
  const T = sim.W.tops[d.L];
  const ux = Math.cos(d.a) * d.s, uy = Math.sin(d.a) * d.s;
  const px = d.x + ux * DT / 2, py = d.y + uy * DT / 2;
  // centre of mass beyond the edge?
  const cx = px + ux * DH / 2 * Math.sin(d.ph), cy = py + uy * DH / 2 * Math.sin(d.ph);
  if (pointInPoly(cx, cy, T.poly)) return false;
  d.st = 4; d.fx = cx; d.fy = cy; d.fz = d.z + DH / 2 * Math.cos(d.ph);
  const sp = Math.max(30, d.om * DH * 0.5);
  sim.events.push({ t: sim.t, type: 'edge', i: sim.d.indexOf(d) }); trick(sim, 'edge', cx, cy, d.z);
  d.vx = ux * sp; d.vy = uy * sp; d.vz = 10; d.spin = d.ph; d.spinRate = Math.max(6, d.om);
  return true;
}
function landDomino(sim, d, i) {
  const W = sim.W;
  const [sz, SL] = supportAt(W, d.fx, d.fy, d.fz, sim.gad);
  const ux = Math.cos(d.a) * d.s, uy = Math.sin(d.a) * d.s;
  d.st = 5; d.lz = sz; d.L2 = SL;
  sim.events.push({ t: sim.t, type: 'land', i });
  // knock what it lands on
  for (const j of sim.idx.near(d.fx, d.fy, 8)) {
    const o = sim.d[j]; if (o.st !== 0 || j === i) continue;
    if (Math.abs(o.z - sz) > 3) continue;
    if (Math.hypot(o.x - d.fx, o.y - d.fy) > 6) continue;
    const dot = ux * Math.cos(o.a) + uy * Math.sin(o.a);
    topple(sim, j, dot >= 0 ? 1 : -1, 4, 'land');
  }
  for (const s of staticsNear(W, d.fx - 10, d.fy - 10, d.fx + 10, d.fy + 10)) {
    if (s.kind !== 'target' || !zOverlap(sz, sz + 6, s.z0, s.z1)) continue;
    if (closestOnPoly(d.fx, d.fy, s.poly)[2] < 4 || pointInPoly(d.fx, d.fy, s.poly)) hitTarget(sim, s.ref, ux, uy);
  }
  for (const r of sim.rollers) if (Math.hypot(r.x - d.fx, r.y - d.fy) < r.r + 5 && Math.abs(r.z - r.r - sz) < 4) { r.vx += ux * 60; r.vy += uy * 60; r.moving = true; }
  for (const g of sim.gad) if (!g.gone && Math.abs(g.z - sz) < 4 && pointInPoly(d.fx, d.fy, gadgetPoly(g))) fireGadget(sim, g);
}
// A truck is a roller with a motor: on the ground it holds its speed until its spring runs down.
function stepTruck(sim, r, dt) {
  const S = GADGETS.truck, c = Math.cos(r.a), n = Math.sin(r.a);
  r.drive -= S.speed * dt;
  if (r.drive > 0 && r.air < .02) { r.vx = c * S.speed; r.vy = n * S.speed; }
  r.ground = null; stepBall(sim, r, dt);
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
    if (s.z1 <= bottom + 1.5 || s.z0 >= nz + r.r) continue;
    const [cx, cy, dist] = closestOnPoly(nx, ny, s.poly);
    const inside = pointInPoly(nx, ny, s.poly);
    if (dist >= r.r && !inside) continue;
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
  for (const j of sim.idx.near(nx, ny, r.r + 5)) {
    const o = D[j]; if (o.st !== 0) continue;
    if (!zOverlap(o.z, o.z + DH, nz - r.r, nz + r.r)) continue;
    const P = domPoly(o), [, , dist] = closestOnPoly(nx, ny, P);
    if (dist > r.r && !pointInPoly(nx, ny, P)) continue;
    const vn = (r.vx * Math.cos(o.a) + r.vy * Math.sin(o.a));
    if (!truck && (sp < 1 || Math.abs(vn) / sp < 0.2)) { r.vx = -r.vx * 0.3; r.vy = -r.vy * 0.3; continue; }
    topple(sim, j, vn > 0 ? 1 : -1, Math.min(9, Math.max(1.6, Math.abs(vn) / DH * 1.4)), r);
    if (!truck) { r.vx *= 0.4; r.vy *= 0.4; }
  }
  // ground contact
  const [sz, , gref] = supportAt(W, nx, ny, r.z - r.r + 2.5, sim.gad);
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
}
function stepSim(sim, dt) {
  sim.t += dt;
  const D = sim.d;
  let active = false;
  const k = 3 * GRAV / (2 * DH);
  for (let i = 0; i < D.length; i++) {
    const d = D[i];
    if (d.st === 1) {
      active = true;
      d.om += k * Math.sin(d.ph) * dt; d.ph += d.om * dt;
      if (d.ph >= Math.PI / 2) { d.ph = Math.PI / 2; d.st = 2; d.om = 0; }
      d.R = d.he * Math.sin(d.ph);
      if (checkEdge(sim, d)) continue;
      const lean = contacts(sim, i, true);
      if (lean && d.st === 1) {
        d.st = 3; d.lean = lean; d.om = 0;
        d.ph = Math.asin(Math.min(1, lean.u0 / d.he)); d.R = d.he * Math.sin(d.ph);
        if (lean.kind === 'static') d.st = 2;
      }
    } else if (d.st === 3) {
      active = true;
      const o = D[d.lean.j];
      const want = Math.asin(Math.min(1, (d.lean.u0 + DH * Math.sin(o.ph) * d.lean.k) / d.he));
      if (want > d.ph) { d.ph = want; d.R = d.he * Math.sin(d.ph); contacts(sim, i, false); }
      if (o.st === 2 || o.st >= 4) d.st = 2;
    } else if (d.st === 4) { // tumbling through the air
      active = true;
      d.vz -= GRAV * dt; d.fx += d.vx * dt; d.fy += d.vy * dt; d.fz += d.vz * dt; d.spin += d.spinRate * dt;
      const [sz] = supportAt(sim.W, d.fx, d.fy, d.fz + 1, sim.gad);
      if (d.fz - 1 <= sz) { d.fz = sz; landDomino(sim, d, i); }
    }
  }
  if (sim.tick++ % 8 === 0 && !sim.trickSet.has('double')) {
    const two = twoFronts(sim); if (two) { sim.twoFor += 8 * dt; if (sim.twoFor >= 1) trick(sim, 'double', two[1].x, two[1].y, two[1].z + DH); }
  }
  if (stepGadgets(sim)) active = true;
  for (const r of sim.rollers) { if (!r.moving) continue; active = true; if (r.k === 'truck') stepTruck(sim, r, dt); else stepBall(sim, r, dt); }
  sim.quiet = active ? 0 : sim.quiet + dt;
}
function simDone(sim) { return sim.quiet > 0.35 || sim.t > 45; }
function runToEnd(sim, dt = 1 / 480) { while (!simDone(sim)) stepSim(sim, dt); return sim; }

// Where a gadget's marble will go, ignoring dominoes: a list of [x, y, z] points.
function predictArc(W, g, gadgets) {
  const S = GADGETS[g.k];
  if (S.kind === 'ramp' || S.kind === 'boom') return null;
  const others = gadgets.filter(o => o !== g);
  const sim = makeSim(W, [], [], [g, ...others]);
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
function makeStroke(W, doms, base, smart, onPlace, layer, gadgets, props) {
  const L = layer || 'g';
  const pp = (x, y, a, skip) => placeProblem(W, doms, x, y, a, skip, props, L, gadgets);
  const add = (x, y, a) => { doms.push({ x, y, a, L }); return doms.length - 1; };
  return {
    last: null, head: null, locked: false, firstIdx: -1, placed: [], anchor: -1, nudged: null, L,
    start(x, y) {
      let best = -1, bd = 4.5;
      doms.forEach((d, i) => { if ((d.L || 'g') !== L) return; const dd = Math.hypot(d.x - x, d.y - y); if (dd < bd) { bd = dd; best = i; } });
      if (best >= 0) { this.anchor = best; this.last = [doms[best].x, doms[best].y]; return; }
      this.last = [x, y];
      if (!pp(x, y, 0)) { this.firstIdx = add(x, y, 0); this.placed.push(this.firstIdx); onPlace && onPlace(this.firstIdx); }
    },
    attach(x, y) {
      const A = doms[this.anchor];
      let dx = x - A.x, dy = y - A.y; const Ln = Math.hypot(dx, dy); dx /= Ln; dy /= Ln;
      let nx = Math.cos(A.a), ny = Math.sin(A.a);
      if (dx * nx + dy * ny < -0.2) { nx = -nx; ny = -ny; }
      let j = -1, ju = 1e9;
      const px = A.x + nx * DT / 2, py = A.y + ny * DT / 2;
      doms.forEach((o, i) => {
        if (i === this.anchor || (o.L || 'g') !== L || Math.abs(o.x - A.x) > 12 || Math.abs(o.y - A.y) > 12) return;
        const u = uminInStrip(domPoly(o), px, py, nx, ny, CHW);
        if (u !== null && u > -0.3 && u < DH && u < ju) { ju = u; j = i; }
      });
      const side = (nx * dy - ny * dx) >= 0 ? 1 : -1, tx = -ny * side, ty = nx * side;
      let q = null;
      if (j >= 0) {
        const o = doms[j], ox = o.x, oy = o.y;
        const sk = new Set([j]);
        if (!pp(ox - tx * 1.1, oy - ty * 1.1, o.a, sk)) { o.x = ox - tx * 1.1; o.y = oy - ty * 1.1; this.nudged = j; }
        const bx = o.x + tx * (DW + 0.35), by = o.y + ty * (DW + 0.35);
        if (!pp(bx, by, o.a)) q = [bx, by, o.a];
        else if (this.nudged === j) { o.x = ox; o.y = oy; this.nudged = null; }
      }
      if (!q) {
        const ang = Math.atan2(ny, nx), want = Math.atan2(dy, dx);
        let dlt = Math.atan2(Math.sin(want - ang), Math.cos(want - ang));
        dlt = Math.max(-0.7, Math.min(0.7, dlt));
        const sp = spacingAt(W, A.x, A.y, nx, ny, base, smart, L);
        for (const f of [1, 0.85, 1.15]) {
          const qa = ang + dlt, qx = A.x + Math.cos(qa) * sp * f, qy = A.y + Math.sin(qa) * sp * f;
          if (!pp(qx, qy, qa)) { q = [qx, qy, qa]; break; }
        }
      }
      this.anchor = -2;
      if (!q) return;
      const i = add(q[0], q[1], q[2]);
      this.placed.push(i); this.firstIdx = i; this.last = [q[0], q[1]]; onPlace && onPlace(i);
    },
    // put the first domino squarely in front of the starting marble, facing the way it will roll
    startAt(x, y, a) {
      if (pp(x, y, a)) return false;
      this.firstIdx = add(x, y, a); this.placed.push(this.firstIdx); this.last = [x, y]; this.head = a; this.locked = true;
      onPlace && onPlace(this.firstIdx); return true;
    },
    move(x, y) {
      if (this.anchor >= 0) {
        const A = doms[this.anchor];
        if (Math.hypot(x - A.x, y - A.y) < 3.5) return;
        this.attach(x, y);
        if (this.placed.length) this.head = doms[this.placed[0]].a;
      }
      for (let guard = 0; guard < 400; guard++) {
        const [lx, ly] = this.last, dx = x - lx, dy = y - ly, Ln = Math.hypot(dx, dy);
        if (Ln < 0.01) return;
        let a = Math.atan2(dy, dx), turn = 0;
        if (this.head != null) {
          turn = Math.atan2(Math.sin(a - this.head), Math.cos(a - this.head));
          if (Math.abs(turn) > 1.2 && Ln < 15) return;            // finger is beside or behind the line's end: wait for it to move on
          a = this.head + Math.max(-MAX_TURN, Math.min(MAX_TURN, turn));
        }
        const ux = Math.cos(a), uy = Math.sin(a), sp = spacingAt(W, lx, ly, ux, uy, base, smart, L);
        if (Ln < sp) return;
        const qx = lx + ux * sp, qy = ly + uy * sp;
        if (this.firstIdx >= 0 && this.placed.length === 1 && this.anchor === -1 && !this.locked) {
          const f = doms[this.firstIdx];
          if (!pp(f.x, f.y, a, new Set([this.firstIdx]))) f.a = a;
        }
        if (!pp(qx, qy, a)) {
          const n = this.placed.length;
          if (n >= 2 || (n === 1 && (this.locked || this.anchor === -2))) {
            // each domino splits the difference between the way in and the way out
            const k = this.placed[n - 1], p1 = doms[k], first = n === 1;
            if (Math.hypot(p1.x - lx, p1.y - ly) < .1 && !(first && this.locked)) {
              const h0 = this.head != null ? this.head : a, mid = h0 + Math.atan2(Math.sin(a - h0), Math.cos(a - h0)) / 2;
              if (!pp(p1.x, p1.y, mid, new Set([k]))) p1.a = mid;
            }
          }
          const i = add(qx, qy, a); this.placed.push(i); if (this.firstIdx < 0) this.firstIdx = i; onPlace && onPlace(i);
        }
        this.last = [qx, qy]; this.head = a;
      }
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
            if (!pp(qx, qy, a)) { const i = add(qx, qy, a); this.placed.push(i); this.last = [qx, qy]; this.head = a; onPlace && onPlace(i); added++; ok = true; break; }
          }
          if (!ok) { if (Math.abs(off) < 1 && !pp(d.x, d.y, d.a + off, new Set([this.placed[this.placed.length - 1]]))) d.a += off; return added; }
        }
        if (added) return added;
      }
      for (let k = 0; k < 5; k++) {
        const li = this.placed[this.placed.length - 1], d = doms[li];
        const z = layerZ(W, L, d.x, d.y), ux = Math.cos(d.a), uy = Math.sin(d.a), px = d.x + ux * DT / 2, py = d.y + uy * DT / 2;
        const polys = [];
        for (const g of (gadgets || [])) if ((g.L || 'g') === L && GADGETS[g.k].kind !== 'ramp' && GADGETS[g.k].kind !== 'tramp') polys.push(gadgetPoly(g));
        for (const t of W.targets) if (zOverlap(z, z + DH, t.z0, t.z1)) polys.push(t.poly);
        for (const p of (props || W.props)) if (p.k === 'roll' && (p.L || 'g') === L) polys.push(circlePoly(p.x, p.y, p.r, 12));
        let best = null;
        for (const P of polys) {
          const u = uminInStrip(P, px, py, ux, uy, CHW * .8);
          if (u !== null && u > -.3 && u < DH - .8) return added;        // it already reaches
          const [cx, cy] = closestOnPoly(d.x, d.y, P), mx = P.reduce((s, p) => s + p[0], 0) / P.length, my = P.reduce((s, p) => s + p[1], 0) / P.length;
          const tx = (cx * 2 + mx) / 3, ty = (cy * 2 + my) / 3, dd = Math.hypot(cx - d.x, cy - d.y);
          const off = Math.atan2(uy * -(tx - d.x) + ux * (ty - d.y), ux * (tx - d.x) + uy * (ty - d.y));
          if (dd < 20 && Math.abs(off) < 1.1 && (!best || dd < best.dd)) best = { dd, off };
        }
        if (!best) return added;
        const a = d.a + Math.max(-MAX_TURN, Math.min(MAX_TURN, best.off));
        let ok = false;
        for (const s of [Math.min(base, Math.max(2.6, best.dd - 3)), 3.4, 2.6]) {
          const qx = d.x + Math.cos(a) * s, qy = d.y + Math.sin(a) * s;
          if (!pp(qx, qy, a)) { const i = add(qx, qy, a); this.placed.push(i); this.last = [qx, qy]; this.head = a; onPlace && onPlace(i); added++; ok = true; break; }
        }
        if (!ok) { if (Math.abs(best.off) < .9 && !pp(d.x, d.y, d.a + best.off * .8, new Set([li]))) d.a += best.off * .8; return added; }
      }
      return added;
    },
  };
}

// ---------- checking a build without showing it ----------
// Plays the run silently: which dominoes will fall, and which are loose.
function dryRun(W, doms, props, gadgets) {
  const sim = makeSim(W, doms, props, gadgets); startRun(sim);
  while (!simDone(sim)) stepSim(sim, 1 / 480);
  return sim;
}
// After a miss: where did it stop, and why? Returns { x, y, z, text }.
function diagnose(sim) {
  const W = sim.W, D = sim.d, left = W.targets.filter(t => !sim.hitSet.has(t.id));
  let last = null; for (const d of D) if (d.fellAt >= 0 && (!last || d.fellAt > last.fellAt)) last = d;
  const balls = sim.rollers.filter(b => b.thrown || b.start), ball = balls.reduce((m, b) => !m || b.born >= m.born ? b : m, null);
  const lastT = last ? last.fellAt : -1;
  if (!last) return { x: ball ? ball.x : 0, y: ball ? ball.y : 0, z: ball ? ball.z : 0, text: ball && ball.z < -50 ? 'The marble got away.' : 'The marble stopped here without touching anything.' };
  // a throw, a lift or a truck that didn't get to anything
  const miss = sim.rollers.filter(b => b.thrown && !b.scored).pop(), what0 = miss && (miss.k === 'truck' ? 'The truck' : 'The thrown marble');
  const missed = miss && { x: miss.x, y: miss.y, z: Math.max(0, miss.z), text: miss.z < -50 ? what0 + ' fell down the gap.' : what0 + (miss.k === 'truck' ? ' stopped here.' : ' ended up here.') };
  if (missed && miss.born > lastT) return missed;
  const ux = Math.cos(last.a) * last.s, uy = Math.sin(last.a) * last.s;
  // the nearest thing still standing that this one could have been meant for
  let best = null;
  for (const o of D) { if (o.st !== 0 || o.L !== last.L) continue; const d = Math.hypot(o.x - last.x, o.y - last.y); if (d < 48 && (!best || d < best.d)) best = { d, x: o.x, y: o.y, what: 'dom' }; }
  for (const g of sim.gad) { if (g.fired >= 0 || g.L !== last.L) continue; const d = closestOnPoly(last.x, last.y, gadgetPoly(g))[2]; if (d < 26 && (!best || d < best.d)) best = { d, x: g.x, y: g.y, what: 'the ' + GADGETS[g.k].name.toLowerCase() }; }
  for (const t of left) { if (Math.abs(t.z0 - last.z) > 6) continue; const d = closestOnPoly(last.x, last.y, t.poly)[2]; if (d < 26 && (!best || d < best.d)) best = { d, x: t.x, y: t.y, what: 'the ' + t.label.toLowerCase() }; }
  if (best) {
    const ahead = ((best.x - last.x) * ux + (best.y - last.y) * uy) / (Math.hypot(best.x - last.x, best.y - last.y) || 1);
    const what = best.what === 'dom' ? 'the next domino' : best.what;
    return { x: last.x, y: last.y, z: last.z, text: ahead < .5 ? `This one fell away from ${what}. Turn it, or curve the line round.` : `Too far from here to ${what}: ${best.d.toFixed(0)} cm, and a domino reaches about 7.` };
  }
  return missed || { x: last.x, y: last.y, z: last.z, text: 'The line ends here with nothing in front of it.' };
}
// ===ENGINE END===
if (typeof module !== 'undefined') module.exports = { TRICKS, HOUSES, ROOM_SCALE, dryRun, diagnose, launchPlan, snapAim, LEVELS, GADGETS, gadgetSurface, buildWorld, makeSim, startRun, stepSim, runToEnd, makeStroke, placeProblem, placeGadgetProblem, predictArc, floorAt, layerZ, layerAt, supportAt, gadgetPoly, fireGadget, simDone, stepTruck, DH, DW, DT };
