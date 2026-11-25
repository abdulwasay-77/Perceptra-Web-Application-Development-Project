#!/usr/bin/env python3
"""Fail if any page or partial uses style="" attributes or <style> blocks.
Email templates are excluded (email clients need inline styles).
JavaScript may set CSS custom properties with element.style.setProperty()."""
import re
from _common import html_files, rel, line_of, report

problems = []
for path in html_files():
    text = open(path, encoding='utf-8').read()
    for m in re.finditer(r'\sstyle\s*=\s*["\']', text):
        problems.append(f'{rel(path)}:{line_of(text, m.start())} inline style attribute')
    for m in re.finditer(r'<style[\s>]', text, re.I):
        problems.append(f'{rel(path)}:{line_of(text, m.start())} <style> block')
report('no inline styles', problems)
