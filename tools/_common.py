"""Shared helpers for the frontend checks (run from the repository root)."""
import os
import re
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
FRONTEND = os.path.join(ROOT, 'frontend')
STATIC = os.path.join(FRONTEND, 'static')
TEMPLATES = os.path.join(FRONTEND, 'templates')
CSS_DIR = os.path.join(STATIC, 'css')
JS_DIR = os.path.join(STATIC, 'js')


def rel(path):
    return os.path.relpath(path, ROOT)


def walk(base, exts, skip=()):
    for dirpath, _, files in os.walk(base):
        if any(s in dirpath.replace('\\', '/') for s in skip):
            continue
        for f in sorted(files):
            if f.endswith(exts):
                yield os.path.join(dirpath, f)


def html_files():
    """Every HTML page and partial except email templates (emails need inline styles)."""
    yield from walk(FRONTEND, ('.html',), skip=('/templates/emails', '/static/vendor'))


def js_files():
    yield from walk(JS_DIR, ('.js',))


def css_files():
    yield from walk(CSS_DIR, ('.css',))


def line_of(text, index):
    return text.count('\n', 0, index) + 1


def report(name, problems):
    if problems:
        print(f'✗ {name}: {len(problems)} problem(s)')
        for p in problems:
            print(f'  {p}')
        sys.exit(1)
    print(f'✓ {name}: OK')
