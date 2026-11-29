# CRUMBLEPEAK — build notes

What it is: a 2D side-view voxel sandbox on a floating shard in a twilight void. The twist is the
crumble: the island is decaying, and the player has to keep building outward while it eats itself.
Six peakstones are buried in the core; all six wins. Falling into the void or losing the last block
of island mass loses. Anchor stone (3 rock, Q) shields itself and its 3×3 neighbourhood, the only
permanent defence. Every peakstone pulled tightens the gap between crumble waves, so the last stones
are a race.

## Files

```
game/index.html        the page (canvas, CSS scaling, module entry)
game/src/config.js     tuning, palette, block registry, modes, player/start/crumble constants,
                       crumbleInterval() — the one function the world and the HUD share
game/src/world.js      seeded island generation, grid reads/writes, crumble waves, cracks, debris, dust puffs
game/src/player.js     axis-by-axis box physics, press-edge jump buffer, reach/overlap tests, animation state
game/src/blocks.js     mining, placing, anchor crafting, score, peakstone pickup flash
game/src/render.js     starfield + parallax isles, 3-variant 16px textures, 3-stage cracks, peak glow,
                       the pixel miner (bob/walk/jump/squash/swing + rim light), debris and dust, cursor
game/src/hud.js        peakstone pips, island-mass bar, crumble-speed meter, clock/score, pack, controls, toasts
game/src/screens.js    title, pause, win (with the rising-mote celebration), game over
game/src/audio.js      WebAudio synth SFX (locked until the first gesture)
game/src/input.js      held keys, mouse aim/clicks, one-shot action flags, click/tap guard on blur
game/src/random.js     mulberry32 PRNG plus hash2() for per-tile texture variants and crack patterns
game/src/shots.js      deterministic ?shot= staging on top of the real step function
game/src/main.js       seeded run state, camera, fixed 1/60 s loop, state machine, audio dispatch
```

## Design decisions

- The crumble picks exposed (2+ open neighbours) rim blocks, weighted by distance from the island's
  heart; anchor-adjacent and peakstone cells are never picked. Cracks hold for ~1.15 s and deepen in
  three stages (light → deep → about to fall), then the block pops into four spinning debris chunks
  with a dust puff at the vacated cell and a shake kick. Waves start at 4.5 s; the gap between them is
  `crumbleInterval(found, waves)`: 3.4 s with no peakstones, 1.3 s with all six, squeezed up to a
  further 0.35 s as waves accumulate. Waves grow 5 → 16 blocks.
- The island's mass counts every solid cell; the HUD bar is mass/mass₀. Lose at zero.
- The miner is a 1.1 × 2.5 tile box (drawn at 80 px tall) that steps one block up a wall, so built
  spokes stay climbable. A jump is buffered on the key's press edge, not while it is held.
- The miner sprite is pre-rendered once per pose into small canvases (coloured, dark outline, amber
  silhouette for the glow), so the per-frame cost is a handful of blits rather than hundreds of rects.
  Idle bob, two walk frames, tucked air legs, landing squash and a pick swing all read off `player.body`.
- Block textures are 16 px canvases with three variants per block. The variant is `hash2(x, y, id) % 3`,
  so it never changes between frames; each carries a lit top/left bevel, and exposed faces get warm sky
  rim light on top and cool void shade below and to the right.
- Cracks are generated from `hash2(x, y)` and cached; stage shows one, two or three long fracture
  branches with a dark underlay, orange body and hot core, so they stay readable at screenshot scale.
- Peakstones are sealed in small hollows in the deep rock and glow faintly through it, so a miner
  has a hint where to dig without a minimap.
- Shots stage the real gameplay loop (real physics, real waves, seeded RNG) rather than drawing a
  composite scene; the only shortcuts are `{ free: true }` placements used to build the bridge in
  the `build` scene, a couple of stat fields set for the `end` summary and the hand-set crack stages.
  The `build` scene spreads its in-frame cracks across all three stages so one frame shows the
  escalation.
- The `edge` cover is a late-run beat: real waves erode the island to ~63% mass, one more real wave
  pops the old lip so the debris below is genuinely falling, then the miner is placed on the fresh
  rim and two lip blocks are cracked to stage two for the swing. `crop()` then pins the miner's
  chest at 64% of the width and their feet at 38% of the height, so the rim, the cracks and the fall
  own the right side of the frame instead of a small subject under a wide sky. `build` uses the same
  crop (62% / 38%) for a tighter bridge composition. No extra painting: every frame is still the
  live renderer.

## Verification

- `node --check` on every module.
- A DOM-free Node smoke test exercised generation, walk/jump (including that a held jump cannot
  bunny-hop), mining a peakstone, placing, anchor crafting, 60 s of full-speed waves, dust/debris
  counts, the shake bound, anchor protection and the score formula.
- All four `?shot=` scenes rendered in headless Chrome at 1280×720 with `?seed=7` (profile outside
  the repo) and inspected for composition, HUD legibility, texture variants, crack stages and the
  larger animated miner; the walk, swing, counter-flash and win screens were rendered separately.
  The `edge` render was repeated and compared byte for byte, confirming the staged frame is
  deterministic; the HUD reads 63% mass, 00:30 and 3.3 s crumble, with the rim lip at stage two.
- No console errors in the shot page; live loop, input, crumble and state changes exercised in Chrome.
- `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` writes `out/dossier.json` (checked).

Limits: mouse mining is click-per-block (no drag), there is no touch control, and the title island's
framing is fixed at 1280×720 design resolution.
