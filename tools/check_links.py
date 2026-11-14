#!/usr/bin/env python3
"""
Perceptra — HTML Link & Named Route Checker (tools/check_links.py)
Section 8.2:
- Parses every HTML file under `frontend/templates` (and `frontend/index.html`).
- Checks that relative `href` / `src` / `data-include` / `data-href` targets exist.
- When `frontend/static/js/core/urls.js` exists, verifies every `data-url` name exists
  in the route table of `core/urls.js`, and fails if any `<a href="#">` lacks `data-url`
  or a documented interactive handler attribute.
"""

import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
FRONTEND_DIR = ROOT / "frontend"
TPL_DIR = FRONTEND_DIR / "templates"
URLS_JS = FRONTEND_DIR / "static" / "js" / "core" / "urls.js"


def load_named_routes() -> set[str] | None:
    if not URLS_JS.exists():
        return None
    txt = URLS_JS.read_text(encoding="utf-8")
    routes = set(re.findall(r"['\"]([a-z0-9_]+:[a-z0-9_]+)['\"]\s*:", txt))
    return routes


def check_target_exists(base_dir: pathlib.Path, target: str) -> bool:
    clean = target.split("#", 1)[0].split("?", 1)[0].strip()
    if not clean:
        return True
    resolved = (base_dir / clean).resolve()
    return resolved.exists()


def main() -> int:
    routes = load_named_routes()
    errors: list[str] = []

    html_files = [FRONTEND_DIR / "index.html"] + sorted(TPL_DIR.rglob("*.html"))
    for html_file in html_files:
        if not html_file.exists():
            continue
        rel = html_file.relative_to(ROOT).as_posix()
        txt = html_file.read_text(encoding="utf-8")
        no_comments = re.sub(r"<!--[\s\S]*?-->", lambda m: "\n" * m.group(0).count("\n"), txt)

        # Determine data-root if present on <body>
        body_root_m = re.search(r'<body[^>]*\bdata-root\s*=\s*["\']([^"\']+)["\']', no_comments, re.I)
        data_root_dir = (html_file.parent / body_root_m.group(1)).resolve() if body_root_m else FRONTEND_DIR

        # 1. Check data-include="partials/..."
        for m in re.finditer(r'\bdata-include\s*=\s*["\']([^"\']+)["\']', no_comments):
            line_no = no_comments.count("\n", 0, m.start()) + 1
            inc = m.group(1).strip()
            target_path = (FRONTEND_DIR / "templates" / inc).resolve()
            if not target_path.exists():
                errors.append(f"{rel}:{line_no}: missing data-include target '{inc}'")

        # 2. Check data-href="..."
        for m in re.finditer(r'\bdata-href\s*=\s*["\']([^"\']+)["\']', no_comments):
            line_no = no_comments.count("\n", 0, m.start()) + 1
            dh = m.group(1).strip()
            if not check_target_exists(data_root_dir, dh):
                errors.append(f"{rel}:{line_no}: missing data-href target '{dh}'")

        # 3. Check href="..." and src="..."
        for m in re.finditer(r'\b(href|src)\s*=\s*["\']([^"\']+)["\']', no_comments):
            attr, val = m.group(1), m.group(2).strip()
            line_no = no_comments.count("\n", 0, m.start()) + 1
            if not val or val.startswith(("#", "http://", "https://", "mailto:", "tel:", "data:", "javascript:")):
                continue
            # Skip partials that use relative paths resolved from parent pages
            if "templates/partials/" in rel:
                continue
            if not check_target_exists(html_file.parent, val):
                errors.append(f"{rel}:{line_no}: broken {attr}=\"{val}\"")

        # 4. If core/urls.js exists, validate data-url="..." and bare href="#"
        if routes is not None:
            for m in re.finditer(r'\bdata-url\s*=\s*["\']([^"\']+)["\']', no_comments):
                line_no = no_comments.count("\n", 0, m.start()) + 1
                rname = m.group(1).strip()
                if rname not in routes:
                    errors.append(f"{rel}:{line_no}: unknown data-url route '{rname}'")

            for m in re.finditer(r"<a\b([^>]*\bhref\s*=\s*[\"']#[\"'][^>]*)>", no_comments, re.I | re.S):
                attrs = m.group(1)
                line_no = no_comments.count("\n", 0, m.start()) + 1
                if not any(k in attrs for k in ("data-url", "data-bs-", "data-action", "id=", "role=")):
                    errors.append(f"{rel}:{line_no}: <a href=\"#\"> without data-url or handler attribute")

    if errors:
        print(f"FAIL: Found {len(errors)} link/route issue(s):")
        for e in errors:
            print(f"  {e}")
        return 1

    print(f"OK: Checked {len(html_files)} HTML files — all relative targets exist.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
