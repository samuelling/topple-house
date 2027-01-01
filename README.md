# Topple House

A 3D domino-toppling game that starts in a model house and ends with a marble slab 4.9 km tall coming down on a city. Each board is a puzzle with a job to do. Indoors, you lay lines of dominoes across the floor and up on the furniture, drop them off table edges, and send marbles around with catapults, trebuchets, ramps, pulley lifts, trampolines, a wind-up toy truck and firecrackers. Then the lab leaks into the domino box: from there every domino is bigger than the last, and the game moves out through the playroom wall into yards, streets, fields and a city, where the dominoes flatten things and people run.

The menu is the place itself: finished rooms light up with your builds standing in them. There are two houses (each also a sandbox with every door open) and two worlds outside them, 28 boards in all.

Play it at **https://linglab.org/topple-house/**, or open `index.html` directly in a browser. It's touch-first and works on a phone.

## Rooms

| Room | Job | Bonus trick | When it's done |
| --- | --- | --- | --- |
| Playroom | Knock over the block tower | Double act: two lines falling at once | The tower comes down |
| Bedroom | Ring the bell on the nightstand with the catapult that's bolted down across the room | Bounce: use the trampoline | Dawn breaks |
| Living room | Flip the lamp switch and knock the remote off the coffee table | High ground: 8 dominoes on furniture | The lamp goes out, the TV comes on |
| Kitchen | Tip the cereal, then ring the spoon chime | Contraption: two different gadgets | Cereal everywhere |
| Bathroom | Knock the duck off the rim of the tub, and flush | Lift-off: use the catapult | Splash |
| Hallway & stairs | Press the doorbell with the catapult bolted at the foot of the stairs | Soft landing: one falls off the bench onto another | Ding-dong |
| Study | Knock the trophy off the top shelf | Contraption | The room brightens |
| Whole house | Sandbox | | |

**Next door** (the button beside Missions and Freestyle) has six bigger, stranger rooms. Each has at least three solutions that hit the targets in different ways, and `tools/nextdoor.js` proves them.

| Room | Job | Bonus trick | When it's done |
| --- | --- | --- | --- |
| Garage | Flatten the paint cans and hit the door button. Dominoes won't stand on the oil | Stunt jump: get the truck off the ground | Paint everywhere, and the van's headlights come on |
| Garden | Knock down three gnomes: in the sandpit, on the picnic table, up the treehouse | Big bang: ten dominoes with one firecracker | Golden hour |
| Attic | Drum, then cymbal, then gong | Chain reaction: one firecracker sets off another | Stage light |
| Party room | Start the record, squash the cake, burst the piñata | Double bounce: one marble, two trampolines | The dance floor wakes up |
| Laboratory | Red, yellow, then blue lever, around the acid | Mad machine: four different gadgets | Whoever is on the slab sits up and waves |
| Rooftop | Open the valve and release the clamp (either order), then hit the rocket across the gap | Domino effect: 120 in one run | Liftoff |
| Whole house | Sandbox | | |

**Outside** is seven boards where each domino you lay is bigger than the one before. Labels say how big a domino each thing takes.

| Board | Biggest domino | Job | Bonus trick |
| --- | --- | --- | --- |
| Playroom again | 56 cm | Break down the wall | Growth spurt: sizes five times apart in one run |
| Front yard | 1.4 m | Flatten the doghouse and the lemonade stand | Flamingo dance: six flamingos in one run |
| Back yard | 2.8 m | Flatten the greenhouse and the shed | Timber: drop the tree on something |
| Parking lot | 5.7 m | Squash four cars and the bus, not the ice cream truck | Stunt jump |
| Stone circle | 7.2 m | Topple the circle, and bring the tall stone down on the gift shop | Counting sheep |
| Roadside | 8.4 m | Flatten the motel, the diner and the gas station (it blows up) | Hole in one: set the giant donut rolling |
| The first house | 11 m | Flatten the house, not the one next door | Two for one |

**Far out** goes on from there, in concrete and then in marble.

| Board | Biggest domino | Job | Bonus trick |
| --- | --- | --- | --- |
| County fair | 16 m | Haunted house, tea cups, giant slide | Loose wheel: set the Ferris wheel rolling |
| Row houses | 17 m | All ten | Bull in a china shop |
| Main Street | 18 m | Bank, theater and parking garage, not the bakery | Urban renewal: eight buildings |
| Power plant | 34 m | Drop the chimneys on the cooling towers | Double act |
| Wind farm | 96 m | Ten turbines, each taking the next | Double act |
| Harbor | 108 m | Sink the cruise ship, flatten both warehouses | Tidal wave |
| Skyline | 179 m | Seven towers, round two corners | Timber |
| The last domino | 4.9 km | Everything | Double act |

`tools/bigger.js` plays at least two different solutions through each of these.

**Freestyle**, the switch above the room list, opens any of these with no goal, every part and up to 3,000 dominoes. The starting marble moves too: tap it, then drag it anywhere, furniture included. Freestyle builds are saved separately from missions, and each room remembers its longest chain.

Each board has three dominoes to earn, in any order and over as many runs as you like: finish the job, topple a set number in one run (`chain` in `LEVELS`), and pull off the bonus trick. Small things stand around to break, and shuffle aside when you build where they are. Indoors a run scores 10 a domino, 250 a trick and 500 a target; outside it's counted in damage. The 29 tricks fill a trick book.

## Reasons to come back

**Domino sets.** Every domino you earn counts toward the next set: toast (3), books (8), piano keys (16), ice (26), gold (38), neon (52) and townhouses (70). They work on every board at every size, and each has its own sound. Piano keys run up and down the scale indoors and play Grieg's "In the Hall of the Mountain King" when the big slabs fall. Pick one from "dominoes earned" on the menu, or from the colour button while building. They live in `src/sets.js`; the thresholds are in `LIST`.

**Today's topple** (the Today button on the menu, once you've earned your first domino) is one board a day, the same for everyone, in a set you may not have yet and with a twist: a tight number of dominoes, each one bigger than the last, at night, or on the moon, where things fall at a third of the speed, the streets are grey dust with craters and the rooms float in space. Every board comes round once before any repeats. Finishing it earns one domino and keeps a run of days going; Share copies the result as text. It's worked out from the date alone (`today()` in `src/ui.js`), so there's no server. `tools/day.js` proves that every board can be won with every twist it's allowed (`twistsFor` in `src/engine.js` leaves out six pairs nobody has shown a way through).

## Controls

- **Build**: drag to lay a line on the floor or any tabletop with a dashed edge. Lines steer like a car, so they never kink too sharply to fall. Starting beside the marble squares the first domino up to it; letting go just short of a target, gadget or table edge finishes the line. Start on a domino to branch off it; tap one to pick it up.
- **Linked**: the game quietly plays the run after every change. Dominoes it won't reach turn pale, and a cross marks where one that falls off the furniture will land.
- **Gadgets**: drag one out of the tray (or tap it, then tap the room). Catapults and trebuchets throw to wherever you drop their ring; the ring turns green on a target, red when the shot can't be made.
- **Truck and firecracker**: the truck drives straight ahead when something hits it, over things dominoes won't stand on, and jumps if there's a ramp in its way. The firecracker's ring shows how far its blast reaches, up onto furniture too.
- **Clear**, under the Home button, empties the room in one tap, from a finished or missed run too. Undo brings it all back, and dominoes you've earned stay earned.
- **Turn a piece**: two fingers on it and twist; on a computer `[` / `]`, option-scroll, or a trackpad twist in Safari.
- **Preview** is a double-speed test. **Topple** is the show: the camera rides along (touch to take over), hits play in slow motion, and it counts. After a miss the camera goes to where the run stopped and says why.
- **Branching**: start on any standing domino and the new line sets off toward your finger from the nearest spot its fall will reach.
- **Growing**, on the boards outside: each domino is bigger than the last. Tap it to carry on at one size.
- **Bolted down**: some catapults are fixed to the floor. Drag the ring to aim them.
- **Colours**: every domino colour is a note, so the order you lay them is the tune the line plays. The same button has the way to the other domino sets.
- **Camera**: two fingers pan, pinch and turn; drag empty space to orbit. On a computer, right-drag and scroll.
- The cardboard **parts box** beside each room holds what's left; tap a part to pick it up.

## On an iPhone

- **Loupe**: a fingertip hides about five dominoes, so while you draw, move or aim by touch, a magnifier shows what's under it. It keeps out of the line's way.
- **Two layouts**: upright, controls sit along the bottom; on its side, tools go under the left thumb and Topple under the right.
- **Zoomed in**, dragging near the edge slides the room along. Two fingers grip a piece only when they're close together around it; spreading them zooms.
- **Add to Home Screen** (Safari's Share menu) opens it full screen, and it works offline (`manifest.webmanifest`, `sw.js`).
- **Haptics** use the system tick of a native switch (`<input switch>`), since iOS Safari has no vibration API. The app version (below) uses Core Haptics.
- **Battery and memory**: frames are skipped when nothing moves, resolution steps down if frames run long, textures are freed between rooms, and the save is written the moment the page is hidden so a purged tab reopens where you were.

## The iPhone app

**Being released on the App Store (Dec 2026):** app 6851353783, version 1.0 build 1 submitted Dec 29. Apple came back that night asking for a screen recording and seven standard answers (guideline 2.1, no fault with the app); both were sent and the same build resubmitted Dec 30. Waiting for review; it goes on sale by itself once approved. The answers are in `store/REVIEW-NOTES.md`. `ios/ToppleHouse.xcodeproj` is the same game as an iPhone and iPad app (iOS 17 and up). Open it in Xcode, plug in a phone, pick it at the top and press Run. The team and bundle ID (`com.samuelling.topplehouse`) are already set.

- The game itself is a web page inside the app: `ios/ToppleHouse/Game.bundle`, written by `build.py` alongside the website, with fonts and three.js bundled. **Change the game in `src/`, run `python3 build.py`, and both the site and the app get it.** Nothing loads from the network.
- `GameView.swift` is the shell: it serves the bundle, reopens the page if iOS reclaims it, and keeps a second copy of the save in the app's own files, which iCloud backs up.
- `Haptics.swift` gives every falling domino a click and every target a knock.
- Music follows the silent switch and mixes with whatever is already playing.
- `ToppleHouseUITests` plays the playroom with real touches (Cmd-U). The "iPhone app" workflow on GitHub does the same on a Mac when started by hand.
- `tools/mini.sh` builds, tests, installs and uploads it on the Mac mini, through the same build runner as Gold Infinity (tasks `th-pull`, `th-build-sim`, `th-test`, `th-build-phone`, `th-phone`, `th-archive`, `th-upload`).
- The title stays up until the first picture is really drawn (`unveil` in `src/ui.js`): on a phone's first launch, preparing the shaders can take a few seconds.
- The megaZINE mark on the first screen (`#mega`) matches FlowScape's. In the app it opens Safari.
- The App Store listing (name, description, keywords, review notes) is in `store/LISTING.md`, with the screenshots beside it. `privacy.html` and `support.html` are the pages it links to.

## Lessons

New players learn each mode by playing it: Missions in the playroom, Freestyle in the first freestyle room they open. Steps advance when the player does the thing. Both can be replayed from the ? on the house screen; a replay puts the room's current build aside and brings it back afterwards. The steps are in `LESSONS` in `src/ui.js`.

## Music

An original lo-fi chillhop soundtrack in the spirit of late-90s French space pop: a warm analog-style bass, strummed Rhodes chords, a gliding synth lead with vibrato, a chorused string-machine pad, a soft bell arpeggio, a dusty boom-bap kit at 84 BPM with swing, vinyl crackle and a dark repeating echo.

Every instrument is synthesised once at startup into a sample (band-limited synth waveforms, an FM Rhodes, synthesised drums), then a lookahead sequencer plays a 20-bar song (two sections plus a drumless breakdown) from them. The mix sounds muffled, like it's coming from the next room, while you build; the filter opens when a preview or run starts, and a short phrase plays when a run wins or misses.

Music starts on your first tap (browsers block sound before that). The note button on the menu and in the room header turns it on and off, and the Workbench has a volume slider. It pauses when the tab is hidden.

## How it's built

```
src/engine.js   physics, rooms, gadgets, tricks, line drawing, the silent check: plain JS, no DOM
src/art.js      the look: themes, textures, furniture, walls, light and particles (three.js r128)
src/nextdoor.js the look of the six rooms next door
src/town.js     the boards outside: buildings, stone and marble, and how things come apart
src/world.js    everything around those boards: land, sky, water, scenery, traffic and people
src/sets.js     the domino sets: how each one is drawn and when it's unlocked
src/ui.js       game flow, camera, touch input, menu
src/music.js    the soundtrack
src/sfx.js      sound effects
src/page.html   markup and styles
build.py        assembles everything into index.html
tools/          headless solvers used to tune the rooms
```

Rebuild with `python3 build.py` after editing anything in `src/`. It also writes `sw.js`, stamped with the new version so home-screen copies update. `python3 build.py other.html` adds a copy without the offline parts, for hosting elsewhere.

Rooms are drawn up in real centimetres and shrunk by `ROOM_SCALE` (0.75) so the dominoes read big in them. Each room's `THEME` in `art.js` sets its colours, wallpaper and time of day, and an optional `after` for the light once the job is done. Walls that face the camera drop out of the way. Static furniture is merged per material, and shadows only redraw when something moves.

### Physics model

Units are centimetres and seconds. Dominoes are 8 × 4 × 1.2 cm.

- A falling domino is a rigid slab pivoting on its front bottom edge (φ̈ = 3g/2H · sin φ). Its top edge sweeps forward, and anything it meets within a strip slightly wider than the domino gets toppled, nudged or triggered. Chains run at about 0.9 m/s, and gaps longer than a domino is tall break them.
- Surfaces are layers: the floor (including the stepped stairs) plus every furniture top. Dominoes only interact with others on the same layer. On a tabletop, once a falling domino's centre of mass passes the edge it tumbles off as a free body and knocks whatever it lands on.
- Marbles and the toilet roll are full 3D balls: gravity, bouncing landings, rolling friction, falling off ledges and down stairs, and full-height walls (the walls are only drawn cut away).
- Catapults and trebuchets (launching from 9 and 46 cm up) fire when any falling domino or ball hits them. Each throw is solved from the aim point: the launcher faces it and picks the arc (from a preferred list of angles) whose parabola lands the marble there without clipping walls or furniture, then the marble flies with the normal ball physics. Ramps are sloped support surfaces with a rolling-ball acceleration of 5/7·g·sinθ·cosθ. Lifts rise at 55 cm/s and push their marble off at 70 cm/s. Trampolines relaunch a landing marble at 66°, at full spring the first time and 60% as much each time the same marble comes back, so nothing bounces for ever. The truck is a ball with a motor: it holds 125 cm/s for as far as it's wound, carries a ramp's slope into a jump, and stops against anything solid. A firecracker burns for 0.8 s, then topples, pushes and triggers everything inside its radius, measured in 3D. Every arc preview runs the same ball physics.

### Outside

- A board's `unit` is how many centimetres one of its units stands for, so the same physics runs from a 56 cm domino to a 4.9 km one. `grow` is how much bigger each domino gets and `kmax` the most; `pace` slows time as things get bigger, because big things fall slowly.
- A domino tips anything up to 2.05 times its own height (`TIP`). Buildings (`blocks`) have a `need`: a shorter domino just leans on them. Trees, chimneys, towers and the Ferris wheel (`giants`, `props`) fall and roll by the same rules. `boom` makes a building go up a moment after it's hit.
- A finished line is played through once in silence, so the camera can be in place before each big moment and people know which way to run. People only ever run: nobody gets hit.
- Scenery past the edge of a board is instanced and sinks out of the way when it would block the view.

### Adding a gadget

Gadgets live in the `GADGETS` registry in `src/engine.js`: footprint, base height, one adjustable setting (`pmin`/`pmax`/`pstep`, a `label` and a `fmt`) and a `kind`. Behaviour hangs off the kind in four places:

- `fireGadget` – what happens when a domino or ball hits it
- `stepGadgets` – anything it does over time after firing (the lift rising)
- `stepBall` / `gadgetSurface` – how marbles collide with it or roll on it
- `predictArc` – the dotted preview

In `ui.js`, `buildGadgetMesh` builds the model and `animateGadget` moves it during a run. Next on the list: a **mousetrap** that snaps when touched and flings what's on its bar.

### Tools

```
node tools/solve.js   # proves the job, the count and the bonus can all be done in each of the first seven rooms
node tools/nextdoor.js # the same next door, with at least two different ways to win each room (add a room's name to check just that one)
node tools/bigger.js  # the same for the 15 boards outside
node tools/day.js     # today's topple: every board can be won with every twist it can come with
node tools/bounce.js  # drops marbles on trampolines all over every room and checks that none gets stuck
node tools/aim.js     # from every floor spot, aim each launcher at each goal and count hits
```

## Moving to iPhone

`src/engine.js` has no browser dependencies and holds all the rules: rooms, physics, gadgets and the stroke builder that lays out dominoes. A native version ports that file to Swift, and only the rendering and touch layer gets rebuilt (SceneKit or RealityKit with the same geometry).

## License

Free to use, change and share, but not for money: PolyForm Noncommercial 1.0.0, in `LICENSE`. Nobody may sell Topple House, or anything made from it, without Sam's permission; ask at [megazine.org/contact](https://megazine.org/contact/).

Parts made by other people keep their own licenses, copied in `ios/ToppleHouse/Game.bundle/LICENSES.txt`: three.js (MIT), and the fonts Dela Gothic One and Figtree (SIL Open Font License). Grieg's "In the Hall of the Mountain King" (1875) is in the public domain.
