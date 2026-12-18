# house_building

An animated film, about 26 minutes long (15 chapters, all built), showing how a five-storey apartment
building is built in Israel (cast-in-place concrete frame, block walls). It
runs live in the browser with three.js and is served by GitHub Pages from the
root of `main`. `PLAN.md` (Hebrew) is the plan of the film, chapter by chapter.

The owner's instructions for this project:

- Work directly on `main` and push every finished chapter, so it can be watched.
- The film is built chapter by chapter, in the order of `PLAN.md`.
- The building is concrete and blocks, the way buildings are built in Israel.
- Captions: the simplest words that still say the whole thing. A professional
  term is explained the first time it appears. Do not thin out the content.
- Nothing appears from nowhere. A material is seen arriving (a truck), then lifted by the
  crane or carried by workers, and the start of the work is shown from close by with the
  workers doing it. After that the film may run fast. The film may get longer for this.
- The captions are spoken: the film has a narration track. Do not edit the text of a caption
  without an explicit instruction from the owner. A change that moves captions in time (a
  `hold`, a new or removed beat, a longer scene) is allowed only when needed, and then the audio
  moves with it (see "The narration" below). Prefer changes that keep every beat's length.
- Skills come from the `Rami5743/AI_TOOLS` repository (load it as its own
  `CLAUDE.md` says). The Hebrew rules there apply to every Hebrew text here.

## How the film works

Everything on screen is a pure function of the time `t`. Nothing is simulated
frame to frame, so any moment can be drawn directly (seeking, capture).

- `js/engine/timing.js` — the clock. A chapter is a list of beats
  `[id, caption, { hold, min }]`. A caption's length comes from its syllables
  (5.05 a second). `layout()` gives every beat `T[id] = { t0, t1, end, d }`.
- `js/engine/anim.js` — `Anim`: channels of keys per property (`set`, `tween`),
  and helpers (`show`, `hide`, `grow`, `drop`, `lift`, `pop`, `move`, `fade`,
  `stretch`, `stagger`). `fn(t0, t1, f)` is a free track and `each(f)` runs on
  every frame. Two tweens on one property must not overlap in time.
- `js/engine/camera.js` — `cam.cut(t, shot)` and `cam.to(t0, t1, shot)`, a shot
  being `{ az, el, d, at: [x, y, z], fov }`.
- `js/world/spec.js` — every dimension of the site and the building. Chapters
  take coordinates from here, never from literals of their own.
- `js/world/geo.js` — geometry helpers with UVs in metres: `BoxBatch` (many
  boxes, one draw call), `stretchBox` (a box that grows without stretching its
  texture), `prism`, `flat`, `rbox`, `cyl`, `merged`, `mound`, `sweep` (a curved plate),
  `pushedHeap` (the soil ahead of a blade, which slumps when the blade leaves) and `tube` (a hollow
  pipe with a dark bore: sleeves and loose pipe lengths are drawn hollow).
- `js/world/mats.js` — all materials and their canvas-drawn textures.
- `js/world/env.js` — sky, sun, street, neighbours, trees (static).
- `js/world/site.js` — the lot: vegetation strips, the pit and the lanes of soil that fill it.
- `js/world/mover.js`, `vehicles.js`, `machines.js`, `people.js`, `rebar.js` — things that
  move (a `Mover` drives along paths), trucks, earth-moving machines, people, reinforcement.
- `js/world/logistics.js` — `truckDelivery` (a crane truck drives in and sets its load down in
  the yard; open the gate around it) and `carry` (a walker carries a thing in his hands).
- `js/world/cranes.js` — the tower crane (`state: { slew, trolley, hook }`, `aim(x, z)`), the mobile
  crane that erects it, and the concrete bucket.
- `js/world/structure.js` — one storey of the frame with y = 0 at its floor: walls with their
  openings, columns, their reinforcement, block-outs and forms. Every storey is built from it.
- `js/world/plan.js` — the plan of a storey: block walls (outer, party, partitions) with their
  window and door openings (`blockWalls(k)`, `openings(k)`). Two apartments per storey. Also the
  finishes that follow the plan: `interiorSkin`, `floorRects`, `joinery`, and for the outside
  `facadeSkin(k, e, opts)`, `balconySkin`, `roofSkin`, `balconyRails`.
- `js/world/tower.js` — the building as a stack that opens: `world.tower.body[k]` holds what stands
  in storey k, `upper[k]` everything above its walls. `tower.open(A, k, t0, t1)` lifts the top away
  for a view into storey k (`world.scaffold.open` does the same for the scaffold).
- `js/world/scaffold.js` — the scaffold around the building, in levels of 2 m.
- `js/world/foundation.js` — the plan of the foundation grid (caps and beams as rectangles,
  and the outline of their union, where formwork and waterproofing go).
- `js/chapters/NN-name.js` — one chapter: `{ id, title, number, beats, build(ctx) }`.
  `build` receives `{ scene, A, M, T, t0, t1, cam, world, label }` and anchors
  every animation to a beat: an animation starts with the caption that speaks
  of it. Chapters are listed in `js/chapters/index.js`. Things that later
  chapters need are put on `world`.
- `js/main.js`, `index.html`, `css/style.css` — the player page.

Coordinates: metres, x along the street, +z towards the street (the front),
y up. The camera's azimuth 0 looks from the front, positive towards +x.

## The narration

`narration/live/he-narration.m4a` is the spoken captions, one track as long as the film. The page
plays the picture on the audio's clock (`js/engine/narration-clock.mjs`), and plays silently if the
track's length differs from the film's by more than 0.1 s. `narration/plan.json` gives every
sentence its captions and their times, `narration/live/takes.json` names the recorded take of each
sentence (under `narration/raw-takes/`) and where a take is cut between two captions. The takes
were recorded for the exact text of the captions (`narration/README.md`, `production-workflow.md`).

- Caption text stays as it is unless the owner says otherwise. A new text needs a new recording.
- When a change moves a cue (check with `node tools/cues.mjs --list` before and after), move the
  audio in the same commit: `node tools/narration-plan.mjs` (the new times), put the takes of
  `takes.json` in one folder under their sentence names, `python3 tools/assemble-narration.py
  --takes DIR --cuts CUTS.json --out narration.wav`, encode it as the live `.m4a` (AAC, mono,
  24 kHz), and set `?v=` of the `<audio>` in `index.html` to the first 12 digits of
  `git hash-object` of the new file. Then listen at a few moved places on the page.
- `CAPTION_TAIL_MS` in `timing.js` lets a caption stay up to 250 ms longer for a take that runs
  over. It does not move beats.

## Rules learned here

- Do not use material `clippingPlanes`: with a texture map the surface renders
  black. Reveal things with `stretchBox`, scale or position instead.
- A material cloned with `own()` needs `THREE.Color` values, not numbers.
- Scenery that never moves is merged (`merged(group)`) to keep draw calls low.
- Reader-facing text (the page, the captions) carries no talk about how the
  film was made.

- A view into the ground (chapter 4): an opaque panel drawn with
  `depthFunc: AlwaysDepth` and `renderOrder` 10 covers what is in front of it and
  writes its own depth. Whatever should show in front of it (machines, the cage,
  the concrete) gets `renderOrder` 20 and is depth-tested as usual. A panel must
  stay opaque (reveal it by scaling), or it leaves the opaque pass.
- The whole of the underground at once is shown as orange shapes with
  `depthTest: false`.
- While something is drawn through the walls of the building with `depthTest: false` (the risers and
  the lift in chapter 11) the camera stands still and only zooms (`fov`), and views change by a cut:
  drawn over the facade, such shapes seem to slide across it when the camera goes round.
- Chapter 3's `A.each` owns the visibility of the lime stakes. `world.lime.since[i]` is the time
  stake i is set, and no stake shows before it.
- An `A.each` that overrides something another chapter animates must restore
  it when the time is before its own start, or seeking backwards breaks.
- `T.x.end` is the start of the next beat. A camera move that is followed by a
  `cam.cut` must end before the cut (end it at `T.x.end - 0.6`, cut at `t0 - 0.3`),
  or the cut is swallowed by the move.
- Chapter 14 changes the light for the evening by tweening `world.env.sun`, `world.env.hemi`,
  `scene.backgroundIntensity`, `scene.environmentIntensity` and the fog colour. Tweens restore
  themselves on seeking back, so nothing else is needed.
- From the end of chapter 6 the pit is filled: `groundAt(x, z, t)` returns 0 after
  `pitState.filledAt`. The ground around the building is at y = 0, the top of the
  ground-floor slab at `B.y0`, and the lift pit stays open down to the lean concrete.
- The concrete pump (`concretePump`) stands in the yard at (18.8, -3) facing north,
  and mixers back in through the gate to its hopper. Its hose reaches the whole pit.
- The tower crane (`world.crane`) stands at `CRANE` from chapter 7. Slew 0 points the jib to +x,
  positive towards -z. Its three state values are tweened in time order, one move after another.
- A storey is built from `structure.js` with y = 0 at its floor and placed at `floorY(k)`. Chapter 9
  builds each part once and clones it per storey (clones share geometry). The slab over storey k
  has its top at `floorY(k + 1)`; the roof (`floorY(5)`) has no balcony projections.
- An `InstancedMesh` whose `count` is animated needs `frustumCulled = false`: its bounding
  sphere is computed on first render, when the count is still 0.
- Whatever belongs to a storey from chapter 9 on is added to `world.tower.body[k]` (or
  `upper[k]` for the slab above), not to the chapter's own group, so that the opened view works.
- Machines enter by the gate and the ramp of the pit (`groundAt` in `site.js`
  gives the ground height once the pit is dug). After chapter 4 starter bars
  stand at the foot of the ramp: only narrow machines pass.

- The tower crane's `ride(obj, t0, t1, from, to, dy, sling)` hangs a load on the hook, with sling
  legs when `sling = [halfX, halfZ, cornerHeight]` is given. A truck's load and the crane's load
  are two objects swapped at the moment of the lift (each helper writes the position every frame).
- `person.pose({ kneel, ground })` puts a worker on his knees. `people.js` also has `waterSpray`.
- `geo.js` `talus()` is crumbled soil at a dug face (chapter 3).
- The dozer's blade is described by `DOZER_BLADE` in `machines.js` (cutting edge, reach of the wings,
  the curve of its face). Soil that a blade pushes is one object from start to end: it grows in
  front of the blade, rides with it, and stays as the pile when the machine backs away.
- A pile is trimmed down to `PILE.keep` above the floor of the pit: a low head of clean concrete
  that later sits inside the cap. Rubble is carried away, it does not stay on the ground.
- Whatever a chapter's own `A.each` writes (position, visibility) it must write on every frame and
  for every time: a channel writes a value only when it changes, so it does not undo an override.
- The block walls and the scaffold are created in chapter 9 (`world.blocks`, `world.scaffold`) and
  follow the frame up. `world.blocks.cut(k, t0, t1, h)` lowers the partitions of a storey for a
  view of its floor. The solar heaters are placed in chapter 13, after the roof is sealed.
- The walkway at the foot of scaffold level j is `levels[j].planks`. It is laid when level j - 1
  goes up, so the top of the standing scaffold always has planks: whoever works there stands on them.
- `A.stretch(box, t0, t1, to, ease)` has no "from": build the box in its starting extent.
- The site gate slides: its two leaves run along the outside of the fence (`world.gate.open(t)`,
  `close(t)`). Loads that a truck sets down in the yard go north of the office (z < 0.5), not
  beside it. The top of the gravel yard is at y = 0.07, the sidewalk at 0.14.
- Chapter 1 puts on `world` what chapter 14 takes away again: `fenceRuns` (each run with its
  stretch boxes and posts), `gate.parts`, `sign`, `office`, `officeDest`, `officeFeet`.
- A truck that only stands at the kerb (z = 18.0, heading 180) leaves the lane free for nothing
  else: whatever leaves the lot meanwhile turns left to the far lane (z = 22.4).
- A machine's nose and tail reach past its position: stop it so that its hull, not its centre,
  ends at a wall, a slope or a fence. `node tools/audit.mjs` lists every such contact.

## Checking work

```bash
node tools/cues.mjs --list                      # captions: lengths, line fit, timeline
node tools/shots.mjs --t 3,intro:goal+1 --out DIR   # frames at given moments (960x540)
node tools/shots.mjs --chapter intro --every 4 --sheet --out DIR   # contact sheets
node tools/cues.mjs --srt subtitles/house-building.he.srt   # the subtitle file, after captions change
node tools/audit.mjs --chapter ID                  # movers that touch something (slow for the whole film)
node tools/video.mjs --out DIR/film.mp4            # the whole film as a video file (about two hours)
```

A chapter is finished only after its frames were looked at: nothing floating,
nothing intersecting, captions matching what is on screen, the camera on the
action. Frames go to the scratchpad, never into the repository.
