#!/usr/bin/env python3
"""Fail on classes used in HTML or JavaScript that no stylesheet defines,
and on Bootstrap Icons names that don't exist.
Defined = our six stylesheets + Bootstrap + Bootstrap Icons."""
import os
import re
from _common import CSS_DIR, STATIC, css_files, html_files, js_files, rel, line_of, report

def defined_classes():
    names = set()
    sources = list(css_files()) + [os.path.join(STATIC, 'vendor/bootstrap/bootstrap.min.css'), os.path.join(STATIC, 'vendor/bootstrap-icons/bootstrap-icons.min.css')]
    for path in sources:
        text = open(path, encoding='utf-8').read()
        text = re.sub(r'/\*.*?\*/', '', text, flags=re.S)
        text = re.sub(r'url\([^)]*\)', '', text)
        for m in re.finditer(r'\.(-?[_a-zA-Z]+[_a-zA-Z0-9-]*)', text):
            names.add(m.group(1))
    return names

# Hook classes used only by JavaScript or tests (none are styled on purpose).
ALLOW = set()

DEFINED = defined_classes()
problems = []

def check(cls_list, path, text, index):
    for cls in cls_list.split():
        if '${' in cls or '}' in cls or not re.match(r'^[a-zA-Z_-][\w-]*$', cls):
            continue
        if cls not in DEFINED and cls not in ALLOW:
            problems.append(f'{rel(path)}:{line_of(text, index)} undefined class "{cls}"')

for path in html_files():
    text = open(path, encoding='utf-8').read()
    for m in re.finditer(r'\sclass\s*=\s*"([^"]*)"', text):
        check(m.group(1), path, text, m.start())

STR = r"""'([^'\\\n]*)'|"([^"\\\n]*)"|`([^`\\]*)`"""
for path in js_files():
    text = open(path, encoding='utf-8').read()
    for m in re.finditer(r'\bclass:\s*(?:' + STR + r')', text):
        check(next(g for g in m.groups() if g is not None), path, text, m.start())
    for m in re.finditer(r'\bclass:\s*\[([^\]]*)\]', text):
        inner = m.group(1)
        for s in re.finditer(STR, inner):
            if re.search(r'[=!]==?\s*$', inner[:s.start()]):
                continue  # a comparison operand, not a class name
            check(next(g for g in s.groups() if g is not None), path, text, m.start())
    for m in re.finditer(r'\bclass:\s*[^,}\n]*\?\s*(?:' + STR + r')\s*:\s*(?:' + STR + r')', text):
        for g in m.groups():
            if g is not None:
                check(g, path, text, m.start())
    for m in re.finditer(r'classList\.(?:add|remove|toggle|contains)\(\s*(?:' + STR + r')', text):
        check(next(g for g in m.groups() if g is not None), path, text, m.start())
    for m in re.finditer(r'\bclassName\s*=\s*(?:' + STR + r')', text):
        check(next(g for g in m.groups() if g is not None), path, text, m.start())
    for m in re.finditer(r"\bicon\(\s*'([a-z0-9-]+)'", text):
        if f'bi-{m.group(1)}' not in DEFINED:
            problems.append(f'{rel(path)}:{line_of(text, m.start())} unknown icon "bi-{m.group(1)}"')
    for m in re.finditer(r"\bicon:\s*'([a-z0-9-]+)'", text):
        if f'bi-{m.group(1)}' not in DEFINED:
            problems.append(f'{rel(path)}:{line_of(text, m.start())} unknown icon "bi-{m.group(1)}"')

report('no undefined classes', problems)
