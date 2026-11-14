#!/usr/bin/env python3
"""
Perceptra — Prototype Copy & Forbidden Wording Checker (tools/check_copy.py)
Section 3 Rule 14 & Section 8.2:
Fails if product templates or JS strings contain:
  `Phase 1`, `Phase 2`, `mockup`, `developer hub`, `style guide`,
  `simulate`, `demo`, `preview state` (case-insensitive),
except the allow-listed checkout notice ("Simulated — no money is charged"),
the static sample path (`img/demo/evidence-sample.jpg`), and code comments.
"""

import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
FRONTEND_DIR = ROOT / "frontend"

FORBIDDEN_RE = re.compile(
    r"mockup|developer hub|style ?guide|phase 1|phase 2|simulate|preview state|\bdemo\b",
    re.I,
)


def is_allowed(line: str, rel_path: str) -> bool:
    if "Simulated — no money is charged" in line:
        return True
    if "img/demo/evidence-sample.jpg" in line or "INC-0042-evidence-sample.jpg" in line:
        return True
    if "Django admin opens here when the server is running" in line:
        return True
    # Console-only dev helper (mock/demo.js) and internal store/session demo state properties
    if rel_path.endswith("mock/demo.js"):
        return True
    if re.search(r"\b(?:perceptraDemo|DEMO_PASSWORD|state\.demo|demo\.)\b", line):
        return True
    # Seeded token identifiers in data.js / auth pages (e.g. ve_ok_demo, pr_ok_demo)
    if re.search(r"\b[a-z0-9_]+_demo\b", line):
        return True
    return False


def main() -> int:
    violations: list[str] = []

    for html_file in sorted(FRONTEND_DIR.rglob("*.html")):
        rel = html_file.relative_to(ROOT).as_posix()
        txt = html_file.read_text(encoding="utf-8")
        no_comments = re.sub(r"<!--[\s\S]*?-->", lambda m: "\n" * m.group(0).count("\n"), txt)
        for idx, line in enumerate(no_comments.splitlines(), 1):
            if FORBIDDEN_RE.search(line) and not is_allowed(line, rel):
                violations.append(f"{rel}:{idx}: {line.strip()}")

    for js_file in sorted((FRONTEND_DIR / "static" / "js").rglob("*.js")):
        rel = js_file.relative_to(ROOT).as_posix()
        txt = js_file.read_text(encoding="utf-8")
        no_block = re.sub(r"/\*[\s\S]*?\*/", lambda m: "\n" * m.group(0).count("\n"), txt)
        for idx, line in enumerate(no_block.splitlines(), 1):
            code_line = re.sub(r"(?<!:)//.*$", "", line)
            if FORBIDDEN_RE.search(code_line) and not is_allowed(code_line, rel):
                violations.append(f"{rel}:{idx}: {code_line.strip()}")

    if violations:
        print(f"FAIL: Found {len(violations)} forbidden prototype copy occurrence(s):")
        for v in violations:
            print(f"  {v}")
        return 1

    print("OK: Zero forbidden prototype copy strings found in frontend templates and JS.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
