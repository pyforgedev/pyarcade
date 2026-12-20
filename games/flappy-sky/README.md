# Flappy Sky — Upgraded Edition

A polished Flappy-style canvas game: smooth delta-time flight physics, three selectable birds with distinct perks, power-ups, a dynamic sky cycle and moving pipes. Pure HTML5 Canvas, CSS and Web Audio — no build step, single `index.html`.

Play: https://pyforgedev.github.io/pyarcade/games/flappy-sky/

![Flappy Sky gameplay](thumbnail.png)

## Features

- 60fps delta-time physics: velocity-based flight, bird tilt, squash-and-stretch flap animation, forgiving circular hitbox.
- Three birds: **Sunny** (balanced), **Nimbus** (lighter gravity), **Blaze** (snappier flap, golden stars give +3 instead of +2).
- Power-ups and progression: golden stars, **Bubble Shield** (absorbs one fatal pipe hit), **Slow-Mo Feather**, speed scaling, moving pipes from score 12+.
- Dynamic sky cycle every 10 points (Morning → Sunset → Night → Aurora) with parallax clouds, hills and scrolling ground.
- Procedural Web Audio SFX and optional BGM loop, no audio files.
- Responsive 3-column desktop HUD and compact mobile layout, in-game Guide modal, medals (Bronze / Silver / Gold / Platinum), `localStorage` persistence.

## Controls

| Input | Action |
| --- | --- |
| Space / ↑ / W / Tap | Start / Flap / Restart |
| P / Esc | Pause / Resume |
| M | Toggle SFX |
| B | Toggle BGM |
| R | Reset run |

## Run locally

Open `index.html` directly in a browser, or:

```
python3 -m http.server 8000
# http://localhost:8000/games/flappy-sky/
```

## Stack

Vanilla HTML/CSS/JS, Canvas 2D, Web Audio API. Single file, no build step. In-game UI copy is in Indonesian; the only network request is the Google Fonts stylesheet (falls back to system fonts offline).
