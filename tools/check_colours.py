#!/usr/bin/env python3
"""Fail on colour literals outside static/css/tokens.css.
Checks CSS, HTML (not emails) and quoted colour strings in JavaScript."""
import re
from _common import css_files, html_files, js_files, rel, line_of, report

COLOUR = re.compile(r'#[0-9a-fA-F]{3,8}\b|\b(?:rgb|rgba|hsl|hsla)\(\s*\d')
JS_COLOUR = re.compile(r'''(['"`])\s*(?:#[0-9a-fA-F]{3}|#[0-9a-fA-F]{6}|#[0-9a-fA-F]{8}|(?:rgb|rgba|hsl|hsla)\(\s*\d[^'"`]*)\s*\1''')
NAMED = re.compile(r':\s*(?:red|blue|green|white|black|orange|yellow|purple|gray|grey)\s*[;!}]', re.I)

problems = []
for path in css_files():
    if path.endswith('tokens.css'):
        continue
    text = open(path, encoding='utf-8').read()
    clean = re.sub(r'/\*.*?\*/', lambda m: ' ' * len(m.group(0)), text, flags=re.S)
    for m in COLOUR.finditer(clean):
        problems.append(f'{rel(path)}:{line_of(text, m.start())} colour literal {m.group(0)}')
    for m in NAMED.finditer(clean):
        problems.append(f'{rel(path)}:{line_of(text, m.start())} named colour {m.group(0).strip()}')
for path in html_files():
    text = open(path, encoding='utf-8').read()
    for m in re.finditer(r'(?:fill|stroke|color|bgcolor)\s*=\s*["\'](#[0-9a-fA-F]{3,8})', text):
        problems.append(f'{rel(path)}:{line_of(text, m.start())} colour attribute {m.group(1)}')
for path in js_files():
    text = open(path, encoding='utf-8').read()
    for m in JS_COLOUR.finditer(text):
        problems.append(f'{rel(path)}:{line_of(text, m.start())} colour string {m.group(0)}')
report('no off-token colours', problems)
