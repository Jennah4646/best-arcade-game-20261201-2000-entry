[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Jennah4646/best-arcade-game-20261201-2000-entry/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Jennah4646/best-arcade-game-20261201-2000-entry/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

# FLIPSHOT — The Flipyard

Gravity-flip slam arena arcade game for the [make.fun `best-arcade-game-20261201-2000` bounty](https://make.fun/bounty/best-arcade-game-20261201-2000) ($100 pool, Top-50 paid).

**The twist: the floor is the weapon.** You don't just dodge — you flip
gravity with SPACE and SLAM into the floor or ceiling, and the impact fires
a shockwave ring that shatters every spiked DRIFTER it touches. Longer falls
= bigger booms. Shooting is the backup. Stars dropped by shattered enemies
charge the FLIP BURST (screen-clearing nova at 100 stars) and bank relics at
25 / 50 / 75 stars (WIDE RING, SWIFT FLIP, EXTRA HEART). Every 5th wave the
THORN KING boss rolls in — 3 slam hits to crack, bolts bounce off.

- `main.ts` (Node 22 stdlib only) copies `game/` + `screenshots/` to
  `/output` and writes `/output/dossier.json` via `buildDossier` from
  `vendor/makefun-game.ts`.
- `game/` — the playable game as static files: `index.html` opens in
  desktop Chrome and plays offline, no network. ES modules under `game/src/`:
  `config.js` (tuning + palette), `rng.js` (seeded mulberry32),
  `sim.js` (pure deterministic sim, fixed 60 Hz), `render.js` (canvas
  two-tone world), `hud.js` (score / hearts / wave / burst meter),
  `audio.js` (synthesized WebAudio, no files), `input.js` (keyboard +
  mouse), `shots.js` (deterministic staged screenshots, seed 7),
  `main.js` (boot + loop).
- `screenshots/` — 4 real renders of the game's own code: `01-slam.jpg`
  (cover — the shockwave shattering six drifters), `02-opening.jpg`,
  `03-boss.jpg`, `04-gameover.jpg`.

Controls: ←/→ or A/D move, SPACE flip gravity, mouse click / auto-fire
shoots, B = FLIP BURST at 100 stars, P pause, R instant restart, M mute.
Deterministic: seeded RNG, fixed timestep, no `Date` / `Math.random` in the
sim — the same seed replays identically (see `work/sim-tests.mjs`, 22/22).

Play: open `game/index.html` in desktop Chrome, or serve it with any
static server. Run the entrypoint: `MAKEFUN_OUTPUT_DIR=out node main.ts`.

## Files

- `main.ts` — the entrypoint the grader runs
- `game/` — the game (see above)
- `screenshots/` — 4 staged renders (seed 7)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `.makefun/owner.json` — claim file naming the entry wallet
- `LICENSE` — MIT
