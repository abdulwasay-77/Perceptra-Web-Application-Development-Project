#!/usr/bin/env python3
"""
Perceptra — CSS Class & Design-System Compliance Checker (tools/check_css_classes.py)
Section 8.2:
- `--undefined-only`: collects classes from HTML `class` attributes and from JS
  (`className`, `classList.*`, `class="..."` in template strings) and compares them
  with selectors in `frontend/static/css/*.css` (ignoring Bootstrap and Bootstrap Icons
  names by prefix/allow list).
- Full mode (no flag): also fails on stock `btn btn-*` buttons, static `style="`
  attributes in HTML templates, `<style>` blocks in HTML templates, and hex colours
  outside `tokens.css` (and `tokens.js`).
"""

import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
FRONTEND_DIR = ROOT / "frontend"
CSS_DIR = FRONTEND_DIR / "static" / "css"
JS_DIR = FRONTEND_DIR / "static" / "js"
TPL_DIR = FRONTEND_DIR / "templates"

# Standard Bootstrap 5.3 & Bootstrap Icons prefixes/exact classes
BOOTSTRAP_EXACT = {
    "active", "disabled", "fade", "show", "collapse", "collapsing",
    "clearfix", "vr", "hr", "lead", "small", "mark", "initialism",
    "blockquote", "blockquote-footer", "list-unstyled", "list-inline",
    "list-inline-item", "img-fluid", "img-thumbnail", "figure", "figure-img",
    "figure-caption", "table", "caption-top", " row", "row", "col", "container",
    "container-fluid", "visually-hidden", "visually-hidden-focusable",
    "stretched-link", "text-truncate", "user-select-all", "user-select-auto",
    "user-select-none", "pe-none", "pe-auto", "shadow", "shadow-sm",
    "shadow-lg", "shadow-none", "border", "border-0", "rounded", "rounded-0",
    "rounded-1", "rounded-2", "rounded-3", "rounded-4", "rounded-5",
    "rounded-circle", "rounded-pill", "visible", "invisible", "badge",
    "alert", "card", "breadcrumb", "breadcrumb-item", "dropdown", "dropup",
    "dropend", "dropstart", "dropdown-toggle", "dropdown-menu",
    "dropdown-item", "dropdown-divider", "dropdown-header", "dropdown-item-text",
    "nav", "nav-link", "nav-item", "nav-tabs", "nav-pills", "tab-content",
    "tab-pane", "navbar", "navbar-brand", "navbar-nav", "navbar-toggler",
    "navbar-toggler-icon", "navbar-collapse", "btn", "btn-close", "btn-close-white",
    "btn-group", "btn-group-sm", "btn-group-lg", "btn-toolbar", "progress",
    "progress-bar", "spinner-border", "spinner-border-sm", "spinner-grow",
    "spinner-grow-sm", "offcanvas", "offcanvas-header", "offcanvas-body",
    "offcanvas-title", "modal", "modal-dialog", "modal-content", "modal-header",
    "modal-body", "modal-footer", "modal-title", "accordion", "accordion-item",
    "accordion-header", "accordion-button", "accordion-body", "accordion-collapse",
    "list-group", "list-group-item", "list-group-item-action", "list-group-flush",
    "toast", "toast-header", "toast-body", " toast-container", "ratio",
    "hstack", "vstack", "sticky-top", "fixed-top", "fixed-bottom",
    "form-label", "form-control", "form-control-sm", "form-control-lg",
    "form-control-plaintext", "form-control-color", "form-select",
    "form-select-sm", "form-select-lg", "form-check", "form-check-input",
    "form-check-label", "form-check-inline", "form-switch", "form-range",
    "form-floating", "form-text", "input-group", "input-group-text",
    "input-group-sm", "input-group-lg", "valid-feedback", "invalid-feedback",
    "is-valid", "is-invalid", "cursor-pointer",
    "h1", "h2", "h3", "h4", "h5", "h6",
    "align-baseline", "align-top", "align-middle", "align-bottom", "align-text-bottom", "align-text-top",
}

BOOTSTRAP_PREFIXES = (
    "bi-", "bi",
    "col-", "row-cols-", "offset-", "g-", "gx-", "gy-",
    "d-", "flex-", "justify-content-", "align-items-", "align-self-", "align-content-",
    "order-", "m-", "mt-", "mb-", "ms-", "me-", "mx-", "my-",
    "p-", "pt-", "pb-", "ps-", "pe-", "px-", "py-",
    "gap-", "row-gap-", "column-gap-",
    "w-", "h-", "mw-", "mh-", "vw-", "vh-", "min-vw-", "min-vh-",
    "position-", "top-", "bottom-", "start-", "end-", "translate-middle",
    "border-", "rounded-",
    "text-", "link-", "fs-", "fw-", "fst-", "lh-", "font-", "display-",
    "bg-", "gradient",
    "table-", "alert-", "badge-", "btn-", "list-group-", "dropdown-menu-",
    "navbar-expand-", "modal-", "offcanvas-", "ratio-", "progress-bar-",
    "float-", "overflow-", "object-fit-", "z-", "opacity-",
)


def is_ignored_class(cls_name: str) -> bool:
    if not cls_name or "${" in cls_name or any(c in cls_name for c in "{}()?:;'\""):
        return True
    if cls_name in BOOTSTRAP_EXACT:
        return True
    if cls_name.startswith(BOOTSTRAP_PREFIXES):
        # Do not ignore Perceptra's own btn-pc* classes!
        if cls_name.startswith("btn-pc"):
            return False
        return True
    return False


def collect_defined_css_classes() -> set[str]:
    defined = set()
    for css_file in sorted(CSS_DIR.rglob("*.css")):
        txt = css_file.read_text(encoding="utf-8")
        # Strip comments
        txt = re.sub(r"/\*[\s\S]*?\*/", "", txt)
        # Strip string literals so `.onnx` inside attribute selectors isn't parsed as a class
        txt = re.sub(r'"[^"]*"|\'[^\']*\'', '""', txt)
        for match in re.finditer(r"\.([a-zA-Z_-][a-zA-Z0-9_-]*)", txt):
            defined.add(match.group(1))
    return defined


def extract_tokens_from_class_str(raw: str) -> list[str]:
    # Remove ${...} expressions before splitting
    cleaned = re.sub(r"\$\{[^}]*\}", " ", raw)
    tokens = []
    for tok in cleaned.split():
        tok = tok.strip()
        if re.match(r"^[a-zA-Z_-][a-zA-Z0-9_-]*$", tok):
            tokens.append(tok)
    return tokens


def collect_used_classes() -> dict[str, list[str]]:
    used: dict[str, list[str]] = {}

    def record(cls_name: str, loc: str):
        if is_ignored_class(cls_name):
            return
        used.setdefault(cls_name, []).append(loc)

    # 1. HTML files
    for html_file in sorted(FRONTEND_DIR.rglob("*.html")):
        rel = html_file.relative_to(ROOT).as_posix()
        txt = html_file.read_text(encoding="utf-8")
        no_comments = re.sub(r"<!--[\s\S]*?-->", lambda m: "\n" * m.group(0).count("\n"), txt)
        for m in re.finditer(r'\bclass\s*=\s*(["\'])(.*?)\1', no_comments, re.S):
            line_no = no_comments.count("\n", 0, m.start()) + 1
            for tok in extract_tokens_from_class_str(m.group(2)):
                record(tok, f"{rel}:{line_no}")

    # 2. JS files
    for js_file in sorted(JS_DIR.rglob("*.js")):
        rel = js_file.relative_to(ROOT).as_posix()
        txt = js_file.read_text(encoding="utf-8")
        no_comments = re.sub(r"/\*[\s\S]*?\*/", lambda m: "\n" * m.group(0).count("\n"), txt)
        no_comments = re.sub(r"(?<!:)//.*$", "", no_comments, flags=re.M)

        # class="..." inside template literals
        for m in re.finditer(r'\bclass\s*=\s*(["\'])(.*?)\1', no_comments, re.S):
            line_no = no_comments.count("\n", 0, m.start()) + 1
            for tok in extract_tokens_from_class_str(m.group(2)):
                record(tok, f"{rel}:{line_no}")

        # .className = '...' or `...`
        for m in re.finditer(r'\.className\s*=\s*([`"\'])(.*?)\1', no_comments, re.S):
            line_no = no_comments.count("\n", 0, m.start()) + 1
            for tok in extract_tokens_from_class_str(m.group(2)):
                record(tok, f"{rel}:{line_no}")
            # Also extract string literals inside ${...} in className template strings
            for inner in re.finditer(r"\$\{([^}]*)\}", m.group(2)):
                for lit in re.finditer(r'(["\'])([a-zA-Z0-9_\s-]+)\1', inner.group(1)):
                    for tok in extract_tokens_from_class_str(lit.group(2)):
                        record(tok, f"{rel}:{line_no}")

        # .classList.add/remove(...)
        for m in re.finditer(r"\.classList\.(?:add|remove)\(([^)]+)\)", no_comments):
            line_no = no_comments.count("\n", 0, m.start()) + 1
            for lit in re.finditer(r'(["\'])([a-zA-Z_-][a-zA-Z0-9_-]*)\1', m.group(1)):
                record(lit.group(2), f"{rel}:{line_no}")

        # .classList.toggle/contains(firstArg, ...)
        for m in re.finditer(r"\.classList\.(?:toggle|contains)\(\s*([\"'])([a-zA-Z_-][a-zA-Z0-9_-]*)\1", no_comments):
            line_no = no_comments.count("\n", 0, m.start()) + 1
            record(m.group(2), f"{rel}:{line_no}")

    return used


def main() -> int:
    undefined_only = "--undefined-only" in sys.argv[1:]
    defined = collect_defined_css_classes()
    used = collect_used_classes()

    undefined = {cls: locs for cls, locs in sorted(used.items()) if cls not in defined}
    failures = 0

    if undefined:
        print(f"FAIL: Found {len(undefined)} undefined CSS class(es) ({sum(len(v) for v in undefined.values())} references):")
        for cls, locs in undefined.items():
            sample = ", ".join(locs[:5])
            more = f" (+{len(locs) - 5} more)" if len(locs) > 5 else ""
            print(f"  .{cls} ({len(locs)}x): {sample}{more}")
        failures += len(undefined)
    else:
        print(f"OK: All {len(used)} custom CSS classes used in HTML/JS are defined in frontend/static/css/*.css.")

    if undefined_only:
        return 1 if failures > 0 else 0

    # Full mode checks (R8+):
    # 1. Stock Bootstrap buttons (`btn btn-*` in HTML/JS)
    stock_btn_re = re.compile(r"\bbtn-(?:primary|secondary|success|danger|warning|info|light|dark|link|outline-[a-z]+)\b")
    stock_hits = []
    for p in sorted(list(TPL_DIR.rglob("*.html")) + list(JS_DIR.rglob("*.js"))):
        if "emails/" in p.as_posix():
            continue
        rel = p.relative_to(ROOT).as_posix()
        for idx, line in enumerate(p.read_text(encoding="utf-8").splitlines(), 1):
            if stock_btn_re.search(line):
                stock_hits.append(f"{rel}:{idx}: {line.strip()}")

    if stock_hits:
        print(f"FAIL: Found {len(stock_hits)} stock Bootstrap button reference(s):")
        for h in stock_hits[:15]:
            print(f"  {h}")
        failures += len(stock_hits)

    # 2. Inline `style="` attributes and `<style>` blocks in templates (excluding emails/)
    style_attr_hits = []
    style_tag_hits = []
    for p in sorted(TPL_DIR.rglob("*.html")):
        if "emails/" in p.as_posix():
            continue
        rel = p.relative_to(ROOT).as_posix()
        txt = p.read_text(encoding="utf-8")
        no_comments = re.sub(r"<!--[\s\S]*?-->", lambda m: "\n" * m.group(0).count("\n"), txt)
        for idx, line in enumerate(no_comments.splitlines(), 1):
            if re.search(r'\bstyle\s*=\s*["\']', line, re.I):
                style_attr_hits.append(f"{rel}:{idx}: {line.strip()}")
            if re.search(r"<style\b", line, re.I):
                style_tag_hits.append(f"{rel}:{idx}: {line.strip()}")

    if style_attr_hits:
        print(f"FAIL: Found {len(style_attr_hits)} inline style=\"\" attribute(s) in templates:")
        for h in style_attr_hits[:15]:
            print(f"  {h}")
        failures += len(style_attr_hits)

    if style_tag_hits:
        print(f"FAIL: Found {len(style_tag_hits)} <style> block(s) in templates:")
        for h in style_tag_hits[:15]:
            print(f"  {h}")
        failures += len(style_tag_hits)

    # 3. Hex colours outside tokens.css and tokens.js
    hex_re = re.compile(r"#[0-9a-fA-F]{3,8}\b")
    hex_hits = []
    for p in sorted(list(CSS_DIR.rglob("*.css")) + list(JS_DIR.rglob("*.js"))):
        if p.name in ("tokens.css", "tokens.js"):
            continue
        rel = p.relative_to(ROOT).as_posix()
        txt = p.read_text(encoding="utf-8")
        no_comments = re.sub(r"/\*[\s\S]*?\*/", lambda m: "\n" * m.group(0).count("\n"), txt)
        if p.suffix == ".js":
            no_comments = re.sub(r"(?<!:)//.*$", "", no_comments, flags=re.M)
        for idx, line in enumerate(no_comments.splitlines(), 1):
            for m in hex_re.finditer(line):
                # Ignore URL hash fragments like `#main-content` or `#0042` if not valid hex colour length (3, 4, 6, 8)
                val = m.group(0)[1:]
                if len(val) in (3, 4, 6, 8):
                    hex_hits.append(f"{rel}:{idx}: {m.group(0)} in {line.strip()}")

    if hex_hits:
        print(f"FAIL: Found {len(hex_hits)} hardcoded hex colour(s) outside tokens.css / tokens.js:")
        for h in hex_hits[:15]:
            print(f"  {h}")
        failures += len(hex_hits)

    return 1 if failures > 0 else 0


if __name__ == "__main__":
    sys.exit(main())
