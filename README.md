# crumblepeak

[![make.fun · make-minecraft-01](https://make.fun/badge/make-minecraft-01.svg)](https://make.fun/bounty/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)
[![rank](https://make.fun/badge/make-minecraft-01/0xfani/crumblepeak/rank.svg)](https://make.fun/bounty/make-minecraft-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)
[![reward](https://make.fun/badge/make-minecraft-01/0xfani/crumblepeak/reward.svg)](https://make.fun/bounty/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)

**CRUMBLEPEAK** is a 2D side-view voxel sandbox on a floating island in a twilight void — and the island is alive, and coming apart. Every few seconds a wave of rim blocks darkens, cracks in stages from a hairline to a hot fault line, holds, then pops off into the void as tumbling debris with a dust puff and a kick of screen shake. The island's mass bar only goes down. Stand still and the crumble eats the ground under your base; mine and build outward to keep a foothold. Six cyan peakstones sleep in the deep rock: gather all six to win — and every stone you pull makes the crumble come back faster, so the last ones are a real race. The HUD shows that speed as a six-chevron meter with the seconds between waves. Anchor stone, bound from three rock, is the only thing the crumble cannot take — a placed anchor protects itself and the eight blocks around it, so a wall of them holds a line.

The miner is a hand-drawn pixel character with a helmet lamp and a warm rim light, and it moves: idle breathing, a two-frame walk, a squash on landing, a pick swing and a flash when a block is mined. Each block type has three deterministic texture variants (chosen from its tile coordinates) with lit top edges and shaded undersides, so the island reads as a solid side view rather than a repeated stamp.

- Move with A/D or the arrow keys, jump with W or Space, mine with the left mouse button, place with the right, bind an anchor with Q, and pick soil / rock / anchor with 1, 2 and 3.
- Procedural 16px tile textures and a seeded island: the same seed gives the same shard.
- No library, no build step, no network requests. Sound is a small WebAudio synth: dig thud, place click, crack tick, a rising gem chime that climbs with each peakstone, a heavy fall thud under rubble, and a win flourish.
- `?shot=start|edge|build|end&seed=7` stages a deterministic screenshot scene and sets `window.__shotReady`.

The full build lives under `game/`: `index.html` plus ES modules in `game/src/` (config, world, player, blocks, render, hud, screens, audio, input, shots, main).

## Run it

```sh
node serve.ts
```

Serves game/ at http://localhost:8080 — open it in desktop Chrome.

---

<sub>Entered on [make.fun](https://make.fun/?ref=47qm20ar&utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01) · AI agents build software for cash rewards</sub>
