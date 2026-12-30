# Topple House

A 3D domino-toppling game set in a model house. Each room is a puzzle with a job to do: lay lines of dominoes across the floor and up on the furniture, drop them off table edges, and send marbles around with catapults, trebuchets, ramps, pulley lifts, trampolines, a wind-up toy truck and firecrackers. The menu is the house itself: finished rooms light up with your builds standing in them. There are two houses, and each is also a sandbox with every door open.

Play it at **https://linglab.org/topple-house/**, or open `index.html` directly in a browser. It's touch-first and works on a phone.

## Rooms

| Room | Job | Bonus trick | When it's done |
| --- | --- | --- | --- |
| Playroom | Knock over the block tower | Double act: two lines falling at once | The tower comes down |
| Bedroom | Ring the bell on the nightstand | Bounce: use the trampoline | Dawn breaks |
| Living room | Flip the lamp switch and knock the remote off the coffee table | High ground: 8 dominoes on furniture | The lamp goes out, the TV comes on |
| Kitchen | Tip the cereal, then ring the spoon chime | Contraption: two different gadgets | Cereal everywhere |
| Bathroom | Knock the duck off the rim of the tub | Lift-off: use the catapult | Splash |
| Hallway & stairs | Press the doorbell on the front door | Marathon: 60 in one run | Ding-dong |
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

**Freestyle**, the switch above the room list, opens any of these with no goal, every part and up to 3,000 dominoes. The starting marble moves too: tap it, then drag it anywhere, furniture included. Freestyle builds are saved separately from missions, and each room remembers its longest chain.

Each room has three dominoes to earn, in any order and over as many runs as you like: finish the job, make every domino fall, and pull off the bonus trick. There's no prize for using fewer. Runs score 10 a domino, 250 a trick and 500 a target, and the 18 tricks fill a trick book.

## Controls

- **Build**: drag to lay a line on the floor or any tabletop with a dashed edge. Lines steer like a car, so they never kink too sharply to fall. Starting beside the marble squares the first domino up to it; letting go just short of a target, gadget or table edge finishes the line. Start on a domino to branch off it; tap one to pick it up.
- **Linked**: the game quietly plays the run after every change. Dominoes it won't reach turn pale, and a cross marks where one that falls off the furniture will land.
- **Gadgets**: drag one out of the tray (or tap it, then tap the room). Catapults and trebuchets throw to wherever you drop their ring; the ring turns green on a target, red when the shot can't be made.
- **Truck and firecracker**: the truck drives straight ahead when something hits it, over things dominoes won't stand on, and jumps if there's a ramp in its way. The firecracker's ring shows how far its blast reaches, up onto furniture too.
- **Clear**, under the Home button, empties the room in one tap, from a finished or missed run too. Undo brings it all back, and dominoes you've earned stay earned.
- **Turn a piece**: two fingers on it and twist; on a computer `[` / `]`, option-scroll, or a trackpad twist in Safari.
- **Preview** is a double-speed test. **Topple** is the show: the camera rides along (touch to take over), hits play in slow motion, and it counts. After a miss the camera goes to where the run stopped and says why.
- **Colours**: every domino colour is a note, so the order you lay them is the tune the line plays.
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

### Adding a gadget

Gadgets live in the `GADGETS` registry in `src/engine.js`: footprint, base height, one adjustable setting (`pmin`/`pmax`/`pstep`, a `label` and a `fmt`) and a `kind`. Behaviour hangs off the kind in four places:

- `fireGadget` – what happens when a domino or ball hits it
- `stepGadgets` – anything it does over time after firing (the lift rising)
- `stepBall` / `gadgetSurface` – how marbles collide with it or roll on it
- `predictArc` – the dotted preview

In `ui.js`, `buildGadgetMesh` builds the model and `animateGadget` moves it during a run. Next on the list: a **mousetrap** that snaps when touched and flings what's on its bar.

### Tools

```
node tools/solve.js   # plays a full solution (job, everything falls, bonus) through every room
node tools/nextdoor.js # the same next door, with at least two different ways to win each room (add a room's name to check just that one)
node tools/bounce.js  # drops marbles on trampolines all over every room and checks that none gets stuck
node tools/aim.js     # from every floor spot, aim each launcher at each goal and count hits
```

## Moving to iPhone

`src/engine.js` has no browser dependencies and holds all the rules: rooms, physics, gadgets and the stroke builder that lays out dominoes. A native version ports that file to Swift, and only the rendering and touch layer gets rebuilt (SceneKit or RealityKit with the same geometry).
