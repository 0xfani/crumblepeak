# CRUMBLEPEAK — build notes

What it is: a 2D side-view voxel sandbox on a floating shard in a twilight void. The twist is the
crumble: the island is decaying, and the player has to keep building outward while it eats itself.
Six peakstones are buried in the core; all six wins. Falling into the void or losing the last block
of island mass loses. Anchor stone (3 rock, Q) shields itself and its 3×3 neighbourhood, the only
permanent defence.

## Files

```
game/index.html        the page (canvas, CSS scaling, module entry)
game/src/config.js     tuning, palette, block registry, modes, player/start/crumble constants
game/src/world.js      seeded island generation, grid reads/writes, crumble waves, cracks, debris
game/src/player.js     axis-by-axis box physics, jump/coyote buffer, reach/overlap tests
game/src/blocks.js     mining, placing, anchor crafting, score
game/src/render.js     starfield + parallax isles, 16px procedural textures, cracks, glow, miner, debris
game/src/hud.js        peakstone pips, island-mass bar, clock/score, pack, control hint, toasts
game/src/screens.js    title, pause, win, game over
game/src/audio.js      WebAudio synth SFX (locked until the first gesture)
game/src/input.js      held keys, mouse aim/clicks, one-shot action flags
game/src/shots.js      deterministic ?shot= staging on top of the real step function
game/src/main.js       seeded run state, camera, fixed 1/60 s loop, state machine, audio dispatch
```

## Design decisions

- The crumble picks exposed (2+ open neighbours) rim blocks, weighted by distance from the island's
  heart; anchor-adjacent and peakstone cells are never picked. Cracks hold for ~1.15 s, then the
  block pops into four debris chunks with a dust trail and shake. Waves start at 4.5 s and tighten
  from 3.4 s toward 1.25 s, with 5 → 16 blocks per wave, so pressure ramps naturally.
- The island's mass counts every solid cell; the HUD bar is mass/mass₀. Lose at zero.
- The miner is a 0.72 × 1.72 tile box; it can step one block up a wall so built spokes are climbable.
- Peakstones are sealed in small hollows in the deep rock and glow faintly through it, so a miner
  has a hint where to dig without a minimap.
- Shots stage the real gameplay loop (real physics, real waves, seeded RNG) rather than drawing a
  composite scene; the only shortcuts are `{ free: true }` placements used to build the bridge in
  the `build` scene and a couple of stat fields set for the `end` summary.

## Verification

- `node --check` on every module; all four `?shot=` scenes rendered in headless Chrome at
  1280×720 with `?seed=7` and inspected for composition, HUD, cracks and debris.
- Live loop, input, crumble and state changes exercised in Chrome via the served page.
- `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` writes `out/dossier.json` (checked).

Limits: mouse-only mining is click-per-block (no drag), there is no touch control, and the title
island's framing is fixed at 1280×720 design resolution.
