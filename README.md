# pyarcade

A monorepo of small, browser-playable games by [pyforgedev](https://github.com/pyforgedev).

Every game lives in its own folder under `games/`, ships static files, and is playable straight from GitHub Pages.

## Games

<!-- Add one row per game, newest on top. The CI check verifies every folder in games/ is listed here. -->

| Game | Description | Play | Stack |
| --- | --- | --- | --- |
| [STACKPULSE](games/stackpulse/) | Kinetic block-stacking puzzle: 3 modes, Pulse Core, Pulse Blast | [Play](https://pyforgedev.github.io/pyarcade/games/stackpulse/) | Vanilla JS canvas |
| [Galaxy Shooter](games/galaxy-shooter/) | Vertical space shooter: alien waves, upgrades, bosses every 5 stages | [Play](https://pyforgedev.github.io/pyarcade/games/galaxy-shooter/) | React + Vite + Canvas |
| [Flappy Sky](games/flappy-sky/) | Flappy-style flyer: 3 birds, power-ups, dynamic sky, moving pipes | [Play](https://pyforgedev.github.io/pyarcade/games/flappy-sky/) | Vanilla JS canvas |
| [Snake.js](games/snake-js/) | Snake: 3 modes, combo multiplier, special pickups, 3 skins | [Play](https://pyforgedev.github.io/pyarcade/games/snake-js/) | Vanilla JS canvas |
| [Balloon Pop](games/balloon-pop/) | Balloon shooter: Time Attack & Survival, 3 weapons, 5 balloon types | [Play](https://pyforgedev.github.io/pyarcade/games/balloon-pop/) | Vanilla JS canvas |
| [Bastion Grid](games/bastion-grid/) | Tower defense: synergy grid, 3 commanders, 15-wave campaign, bosses | [Play](https://pyforgedev.github.io/pyarcade/games/bastion-grid/) | Vanilla JS canvas |

## Structure

```
index.html         GitHub Pages landing page (arcade hub linking every game)
games/<slug>/      one self-contained game (README.md, index.html, thumbnail, src/)
scripts/           repo maintenance checks
.github/           CI, Pages deploy, PR/issue templates
```

Shared code is only extracted into `shared/` once at least two games actually duplicate it.

## Run locally

No build step. From the repo root:

```
python3 -m http.server 8000
```

Then open `http://localhost:8000/games/<slug>/`. Single-file games need nothing else; a game with a `package.json` must be built first (`cd games/<slug> && npm ci && npm run build`) — the deploy pipeline publishes its `dist/`.

## Adding a game

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE) © pyforgedev
