[![Competition](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![Rank](https://make.fun/badge/best-soccer-game-20261207-1600/ice-makefun/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![Reward](https://make.fun/badge/best-soccer-game-20261207-1600/ice-makefun/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

# Senja Cup

A 5-a-side arcade soccer game for the [best soccer game competition](https://make.fun/bounty/best-soccer-game-20261207-1600): **Senja Strikers** (amber) vs **Pelita United** (teal), two minutes under the floodlights at the Senja ground. Most goals wins.

## How it plays

- You control the amber player nearest the ball (white ring + arrow); control switches automatically as play moves.
- Teammates hold formation, make runs and chase the ball; opponents press, tackle, dribble and shoot; both keepers hold their line and rush out when the ball comes close.
- The ball has real momentum: dribble into space, shoot across the keeper, or pass to a teammate in a better spot. Walls keep the ball in play; only the goal mouths are open.
- Kick-off after every goal, a live commentary feed, and a full-time screen with the result and match stats.

## Controls

| Key | Action |
| --- | --- |
| WASD / arrow keys | Move |
| Space | Shoot at goal |
| X | Pass to a teammate |
| Click | Shoot toward the cursor |
| Shift | Sprint (drains stamina) |
| P | Pause |
| M | Mute |
| R | Restart after full time |
| Enter | Kick off from the title screen |

## Screenshots

Four real renders of the game's own code: the title screen, a mid-match attack, the cover (2–1 with 47 seconds left), and a goal celebration.

## Files

- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library.
- `game/index.html` + `game/src/` — the game, plain static files, no network requests, no libraries: `world.js` (physics, AI, goals, clock), `render.js` (pitch, players, scoreboard), `input.js`, `audio.js` (WebAudio synth), `shots.js` (deterministic screenshot poses), `selftest.js` (`?selftest=1` runs the headless rule checks).
- `screenshots/` — 4 JPEGs, 1280×720.
- `vendor/makefun-game.ts` — the kit's library, unchanged.
- `serve.ts` — serves `game/` on http://localhost:8123 for play-testing.

## Play it

```sh
node serve.ts
# open http://localhost:8123 in desktop Chrome
```

## License

MIT — see [LICENSE](LICENSE).
