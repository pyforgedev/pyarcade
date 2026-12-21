# Bastion Grid: Forged

A tactical synergy tower defense game on a 60fps HTML5 Canvas: place turrets next to each other to wire conduit synergies, pick a commander doctrine, draft relics between waves and hold the line against a 15-wave campaign with Siege Dreadnought bosses. Key art, commander portraits, boss art and synthesized announcer voice-overs are embedded inline — single `index.html`, no build step.

Play: https://pyforgedev.github.io/pyarcade/games/bastion-grid/

![Bastion Grid gameplay](thumbnail.png)

## Features

- **Circuit synergy grid** — place turrets orthogonally adjacent to wire live conduits:
  - Shatter Link (Pulse + Cryo): +35% crit damage against chilled enemies.
  - Storm Coil (Mortar + Arc): +2 Arc chain jumps and an electrified Mortar shock blast.
  - Overclock Pair (same type): +18% faster fire rate for linked twin turrets.
- **Three commander doctrines** — Cmdr. Kael (Orbital Barrage), Cmdr. Lyra (Cryo Stasis), Cmdr. Orion (Grid Overcharge), each with a passive bonus and an active ability.
- **Tactical relic draft** — clear waves 3, 6, 9 and 12 to draft 1 of 3 permanent citadel upgrades.
- **15-wave campaign + endless mode** — armored Siege Dreadnought bosses on waves 5, 10 and 15.
- Medals, per-run score and voice-over announcer, all offline.

## Controls

| Input | Action |
| --- | --- |
| 1 – 4 | Select turret blueprint (Pulse, Cryo, Mortar, Arc) |
| Click / tap tile | Deploy turret, or inspect an existing one (upgrade, target mode, sell) |
| Space | Activate commander overdrive |
| N | Launch next wave |
| P | Pause / resume |
| Esc | Close guide |

## Run locally

Open `index.html` directly in a browser, or:

```
python3 -m http.server 8000
# http://localhost:8000/games/bastion-grid/
```

## Stack

Vanilla HTML/CSS/JS, Canvas 2D, Web Audio API (synthesized SFX, music and announcer voice), inline base64 WebP art. Single file, no build step. The only network request is the Google Fonts stylesheet (falls back to system fonts offline).
