# Galaxy Shooter — Starfighter Arcade

A vertical space shooter: blast waves of alien fighters, pick upgrade drops between stages, and fight a boss every fifth stage. Built with React 19, TypeScript, Tailwind CSS 4 and Canvas, bundled by Vite into a single static `index.html`.

Play: https://pyforgedev.github.io/pyarcade/games/galaxy-shooter/

![Galaxy Shooter gameplay](thumbnail.jpg)

## Features

- Endless stage progression: clear the stage quota to advance; every 5th stage is a boss fight.
- Enemy classes: scout, viper, bastion, sniper and shielded aegis.
- Upgrade drops (WPN, DMG, SPD, CRN, MSL), up to 5 levels for the first three.
- Best score saved in `localStorage`.
- Works with keyboard, mouse and touch; fullscreen toggle.

## Controls

| Input | Action |
| --- | --- |
| WASD / arrow keys | Move |
| Space | Shoot |
| Mouse / touch drag | Move ship |
| P / Esc | Pause |

## Development

```
npm ci
npm run dev      # local dev server
npm run build    # -> dist/index.html (single self-contained file)
```

The Pages deploy workflow and CI run `npm run build` for every game that has a `package.json` and publish its `dist/` output to `games/galaxy-shooter/`.

## Stack

React 19, TypeScript, Vite 7, Tailwind CSS 4, Canvas 2D, `vite-plugin-singlefile`. All images and fonts are imported through the bundler and inlined into the build.
