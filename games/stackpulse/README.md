# STACKPULSE — Kinetic Block Cascade

A kinetic block-stacking puzzle game built with HTML5 Canvas and synthesized Web Audio. No external dependencies; runs fully offline in a single `index.html`.

Play: https://pyforgedev.github.io/pyarcade/games/stackpulse/

![STACKPULSE gameplay](thumbnail.png)

## Features

- Three modes: Endless, Sprint 40, Blitz 2:00.
- Modern controls: ghost preview, wall-kick, lock delay, stash (`C` / `Shift`), 3-next queue, DAS/ARR.
- Pulse Core ★ and Pulse Blast (`E`): clear lines containing gold Core blocks for bonus points and Pulse Blast charge, then blast the bottom three rows.
- Auto speed-up: fall speed increases every 30 seconds and on each level up.
- Responsive: full HUD and touch buttons for phones and tablets.

## Controls

| Key | Action |
| --- | --- |
| ← / → | Move |
| ↑ / Z | Rotate |
| ↓ | Soft drop |
| Space | Hard drop |
| C / Shift | Stash |
| E | Pulse Blast |
| P | Pause |

## Run locally

Open `index.html` directly in a modern browser, or:

```
python3 -m http.server 8000
# http://localhost:8000/games/stackpulse/
```

## Stack

Vanilla HTML/CSS/JS, Canvas 2D, Web Audio API. Single file, no build step. In-game UI copy is in Indonesian.
