# SNAKE.JS — Upgraded Edition

A polished Snake game on HTML5 Canvas with interpolated 60fps movement, three game modes, combo multiplier, special pickups and three snake skins. Pure Canvas/CSS/Web Audio — no build step, single `index.html`.

Play: https://pyforgedev.github.io/pyarcade/games/snake-js/

![SNAKE.JS gameplay](thumbnail.png)

## Features

- Smooth 60fps interpolated movement: decoupled logic ticks and rendering, particle bursts, progressive speed scaling.
- Two-step input queue so rapid double-turns (e.g. UP → LEFT) never cause accidental self-collisions.
- Three modes: **Time Rush** (60s countdown; red apples +2s, golden berries +5s), **Classic** (endless, lethal walls), **Portal** (wrap-around walls with neon center obstacles).
- Combo multiplier up to x4, timed Golden Berries (+30 × combo) and Chrono Ice (movement 30% slower for 5s).
- Three skins (Emerald Neon, Cyber Cyan, Solar Gold); best score per mode and achievements persist in `localStorage`.
- Desktop and mobile controls: arrows / WASD, swipe on canvas, on-screen D-pad, 3-2-1 resume countdown.

## Controls

| Input | Action |
| --- | --- |
| Arrow keys / WASD / swipe | Turn |
| Enter / Space | Start / restart |
| Space / P | Pause / resume |
| Esc | Close guide, pause / resume |
| M | Toggle SFX |
| B | Toggle BGM |
| R | Reset run |

## Run locally

Open `index.html` directly in a browser, or:

```
python3 -m http.server 8000
# http://localhost:8000/games/snake-js/
```

## Stack

Vanilla HTML/CSS/JS, Canvas 2D, Web Audio API. Single file, no build step, plus a `favicon/` folder. In-game UI copy is in Indonesian; the only network request is the Google Fonts stylesheet (falls back to system fonts offline).
