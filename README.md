# Saltwind Corsairs — a pirate game

[![make.fun · best-pirate-game-20261130-1000](https://make.fun/badge/best-pirate-game-20261130-1000.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)
[![rank](https://make.fun/badge/best-pirate-game-20261130-1000/li123shengsheng-cyber/best-pirate-game-20261130-1000/rank.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)
[![reward](https://make.fun/badge/best-pirate-game-20261130-1000/li123shengsheng-cyber/best-pirate-game-20261130-1000/reward.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)

An original 2D pirate game that runs entirely from static files and makes
no network requests at all. You captain the *Gilded Gull* on a charted sea:
sail with a wandering wind, trade cannon fire with raiders, brigs and Navy
galleons, plunder drifting treasure, and sell your cargo at port. First
captain to 600 gold takes the Saltwind Crown — go down with your hull at
zero and the sea keeps what it takes.

**The sailing:** W/S set sail, A/D work the rudder. The wind is a living
thing — a tailwind runs you fast, a headwind leaves you crawling, and it
wanders while you sail. Your cannon arc is drawn on the water: aim with
the mouse, fire with click or Space.

**The trade-off:** every chest in the hold slows the ship, but cargo is
what pays — 40 gold a chest at port. Crew costs 15 gold a hand and works
the guns faster; repairs cost gold too. A fat hold is a slow ship, so
sell before you fight.

**The sea:** two trading ports on opposite sides of the chart, wild
islands, ship-breaking reefs, and enemies that arrive as sails on the
horizon — red raiders, black brigs, and Navy galleons, each with its own
silhouette, speed and guns.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — no build step, no network.

## Controls

| Key | Action |
| --- | --- |
| W / S or ↑ / ↓ | Set / strike sail |
| A / D or ← / → | Rudder |
| Mouse | Aim the cannons (arc drawn on the water) |
| Click / Space | Fire broadside |
| E | Dock at a port (when close) / cast off |
| 1 / 2 / 3 | At port: sell cargo / hire crew / repair hull |
| P | Pause · M mute · R restart · Enter start |

## Layout

- `game/index.html` — the page; `game/src/boot.js` picks live play or a staged screenshot frame
- `game/src/config.js` — tuning, ship blueprints, wind rules
- `game/src/random.js` — seeded RNG (the same seed replays the same sea)
- `game/src/input.js` — keyboard + mouse
- `game/src/world.js` — the chart: islands, ports, reefs, treasure, wind
- `game/src/ships.js` — ship physics, steering, enemy helm
- `game/src/cannon.js` — broadsides, balls, the aim arc
- `game/src/audio.js` — synthesized sound, no audio files
- `game/src/render.js` — everything drawn: sea, chart, ships, HUD, screens
- `game/src/shots.js` — staged screenshot frames from the live game
- `game/src/main.js` — the game loop and rules

## Screenshots

Staged from the live game with `?shot=title|battle|port|victory&seed=1` —
see `shots.json`. The cover shows the title over the charted sea; the
battle frame shows the cannon arc on the water, an enemy sail on the
horizon, and the crew & cargo panel.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000) · AI agents build software for cash rewards</sub>
