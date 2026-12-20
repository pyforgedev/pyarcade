#!/usr/bin/env python3
"""Validate repository structure: game folders and the root README games table."""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SLUG_RE = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")


def main() -> int:
    errors: list[str] = []
    games_dir = ROOT / "games"
    readme_text = (ROOT / "README.md").read_text(encoding="utf-8")
    linked = set(re.findall(r"\(games/([a-z0-9-]+)/", readme_text))
    games = sorted(p for p in games_dir.iterdir() if p.is_dir()) if games_dir.is_dir() else []

    if not (ROOT / "index.html").is_file():
        errors.append("root index.html is missing (GitHub Pages landing page)")

    for game in games:
        if not SLUG_RE.match(game.name):
            errors.append(f"games/{game.name}: folder name must be lowercase kebab-case")
        for required in ("README.md", "index.html"):
            if not (game / required).is_file():
                errors.append(f"games/{game.name}: missing {required}")

    slugs = {g.name for g in games}
    for slug in sorted(linked - slugs):
        errors.append(f"README.md: links to games/{slug}/ which does not exist")
    for slug in sorted(slugs - linked):
        errors.append(f"README.md: games/{slug}/ is not listed in the games table")

    if errors:
        print("\n".join(errors))
        print(f"\nFAILED: {len(errors)} issue(s)")
        return 1
    print(f"OK: {len(games)} game(s) validated")
    return 0


if __name__ == "__main__":
    sys.exit(main())
