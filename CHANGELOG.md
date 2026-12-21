# Changelog

All notable changes to this repository are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/);
versions use [Semantic Versioning](https://semver.org/).
Game-scoped entries use the game slug as scope, e.g. `Added (snake): ...`.

## [Unreleased]

### Added

- Repository structure: README, MIT license, contributing guide, CI, GitHub Pages deploy.
- Root landing page (`index.html`) as the arcade hub.
- Added (stackpulse): STACKPULSE — kinetic block-stacking puzzle (Endless, Sprint 40, Blitz 2:00, Pulse Core/Blast, touch controls).
- Added (galaxy-shooter): Galaxy Shooter — vertical space shooter with enemy classes, upgrade drops and bosses every 5 stages.
- Added (flappy-sky): Flappy Sky — Flappy-style flyer with 3 birds, power-ups, dynamic sky cycle and moving pipes.
- Added (snake-js): Snake.js — Snake with 3 modes, combo multiplier, special pickups, 3 skins and favicon set.
- Added (balloon-pop): Balloon Pop — balloon shooter with Time Attack and Survival modes, 3 weapons, 5 balloon types, combo and accuracy tracking.
- Added (bastion-grid): Bastion Grid: Forged — tower defense with synergy conduits, 3 commander doctrines, relic drafts and a 15-wave campaign with bosses.
- CI and Pages deploy now build any game with a `package.json` (`npm ci && npm run build`) and publish its `dist/` output.

[Unreleased]: https://github.com/pyforgedev/pyarcade/commits/main
