[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/Kopler12/kopler-turkey-run/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/Kopler12/kopler-turkey-run/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

# Turkey Run — Escape Thanksgiving

A turkey escape game for the [make.fun bounty "Make the best turkey escape game"](https://make.fun/bounty/turkey-run-game-01).

Thanksgiving is coming, and you are the turkey. Outrun the farmer across the autumn
farm, jump the oven, the hay bales, the fences and the carving knives stuck in the
ground, duck under the flying blades, gobble corn, pie and the odd golden feather — and
reach the woods 1,500 metres out before the farmer catches you. Three hits and dinner
is served.

## How to play

Serve the `game/` folder with any static server (`node serve.ts`, then open
http://localhost:8080) and play in a desktop browser. No build step, no network
request, no files beyond `game/` — sound is synthesized with the Web Audio API.

| Key / mouse | Action |
| --- | --- |
| Space / ↑ / W / click | Jump (press again mid-air for a double jump) |
| ↓ / S | Duck under flying knives |
| P / Esc | Pause |
| M | Mute |
| Enter / Space / click | Start, or run again after the end screen |

## The game

- **Title screen** with the rules, **HUD** with score, distance, best score, lives
  (hearts), a progress bar to the woods and how many steps behind the farmer is.
- **The farmer chases you**: every hit costs a life and lets him lunge closer. At
  zero lives he catches you — **CAUGHT!** Reach 1,500 m and you are **ESCAPED!**
- **The farm fights back**: ovens with glowing doors, hay bales, fences, ground
  knives and flying blades, arriving faster the further you run. Pickups are corn
  (+10), pumpkin pie (+25) and a rare golden feather (+50); clean dodges score too.
- **Fair by design**: obstacles always leave room to land between them, the turkey's
  hitbox is smaller than its art, and a hit gives 1.5 s of mercy.
- **Sound**: gobbles, jump blips, corn chimes, a thud when you are hit, a fanfare when
  you escape — all synthesized, no audio files.

## Screenshots

The four screenshots are real renders of the game itself, staged deterministically
with `?shot=…&seed=1` (see `shots.json`): the run in play, the title screen, the
farmer right on the turkey's tail at one life left, and the escape at the woods.

## Structure

- `game/index.html` — the page: one canvas, one module script.
- `game/src/main.js` — boot and the one loop: title, play, paused, caught/escaped.
- `game/src/world.js` — the rules: running, jumping, ducking, spawning, collisions,
  score, lives, the farmer closing in, the 1,500 m finish line.
- `game/src/render.js` — all drawing: autumn farm, turkey, farmer, obstacles, HUD,
  screens.
- `game/src/config.js` — every tuning number and colour in one place.
- `game/src/input.js` — keyboard, mouse and touch.
- `game/src/audio.js` — synthesized sound effects.
- `game/src/shots.js` — the screenshot scenes and their autopilot.
- `game/src/random.js` — seeded random, so a seed replays the same run.
- `main.ts` — hands the game, its screenshots and a dossier to make.fun.
- `serve.ts` — a tiny static server for local play.

## License

MIT — see [LICENSE](LICENSE).
