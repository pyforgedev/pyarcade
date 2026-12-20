# Contributing

Thanks for wanting to add a game or fix one. Keep it small, static and playable.

## Adding a game

1. Create `games/<slug>/` — slug is lowercase kebab-case (`snake`, `neon-breakout`).
2. Make it self-contained: entry point is `index.html`. Either a single static file (no build) or a project with `package.json` whose `npm run build` outputs to `dist/` (CI builds it and publishes `dist/` in place of the folder; the Vite config should bundle to one file, e.g. `vite-plugin-singlefile`, so no absolute asset paths break under `games/<slug>/`).
3. Include a `README.md` (what it is, controls, how to run, live URL) and a `thumbnail.png` (or `.jpg`).
4. List it in the root `README.md` games table.
5. Add a line under `[Unreleased]` in `CHANGELOG.md`: `Added (<slug>): ...`.
6. Run `python3 scripts/check_structure.py` before opening a PR.

Game README template:

```
# <Name>

One-line description.

Play: https://pyforgedev.github.io/pyarcade/games/<slug>/

## Controls

- Arrow keys: move
- Space: action

## Run locally

    python3 -m http.server 8000
    # open http://localhost:8000/games/<slug>/

## Stack

Vanilla HTML/JS canvas (or whatever you used).
```

## Commits

[Conventional Commits](https://www.conventionalcommits.org/), scoped by area or game slug:

```
feat(snake): add high score
fix(breakout): paddle stuck on wall
docs: update games table
chore(ci): cache pages upload
```

## Pull requests

- One PR = one topic.
- Branch: `feat/<slug>-<topic>`, `fix/<slug>-<topic>`, `docs/<topic>`.
- Title follows the commit convention.
- Fill in the PR template checklist.
- CI (`ci` workflow: structure check) must pass.
- Merged with squash merge; the PR title becomes the commit message.
- Do not commit `node_modules/`, build output or secrets.

## Reporting a bug

Use the bug report issue template and include the game slug plus steps to reproduce.
