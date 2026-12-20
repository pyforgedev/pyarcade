# Balloon Pop — Upgraded Edition

An arcade balloon shooter on a 60fps HTML5 Canvas with procedural Web Audio. Pop balloons before time or lives run out, pick the right weapon for each balloon type and build combos. No build step, single `index.html`.

Play: https://pyforgedev.github.io/pyarcade/games/balloon-pop/

![Balloon Pop gameplay](thumbnail.png)

## Features

- 60fps canvas engine: delta-time physics, clean pause/resume (no leaked spawn timers), lock-on crosshair, recoil, blast rings, particle bursts.
- Two modes: **Time Attack** (45s; golden balloons add +3s) and **Survival** (5 lives, endless escalating waves; missing a regular or golden balloon costs a life).
- Three weapons: **Shotgun** (wide splash, multi-pop), **Sniper** (one-shots armored balloons, 1.5x on golden), **Rapid Dart** (near-zero cooldown).
- Five balloon types: Classic (+10), Golden Star (+50 + time bonus), Armored (2 hits, +35), Freeze (slows all balloons 55% for 4.5s), Bomb hazard (do not shoot).
- Combo multiplier up to x5, live accuracy tracking, five achievements, per-mode best scores in `localStorage`.

## Controls

| Input | Action |
| --- | --- |
| Mouse click / tap | Shoot at the pointer |
| 1 / 2 / 3 | Shotgun / Sniper / Rapid Dart |
| P / Esc | Pause / resume |
| M | Toggle SFX |
| B | Toggle BGM |
| R | Reset run |

## Run locally

Open `index.html` directly in a browser, or:

```
python3 -m http.server 8000
# http://localhost:8000/games/balloon-pop/
```

## Stack

Vanilla HTML/CSS/JS, Canvas 2D, Web Audio API. Single file, no build step, plus a `favicon/` folder. In-game UI copy is in Indonesian; the only network request is the Google Fonts stylesheet (falls back to system fonts offline).
