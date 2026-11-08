---
name: Page Implementation
about: Build a static mockup page and all of its screen states for Phase 1
title: "[F-XX] Page: "
labels: ["phase-1", "page"]
---

## Page Metadata
- **Task ID:** `F-XX`
- **Template Path:** `templates/...`
- **Future Django URL:** `/.../`
- **Required Permission (`data-perm`):** 
- **Layout (`data-layout`):** `app` | `ops` | `public` | `bare`

## Required Screen States
- [ ] Default populated state (using `static/js/mock/data.js` and `<template>` bindings)
- [ ] Loading skeleton state (`?state=loading`)
- [ ] Empty state (`?state=empty`)
- [ ] Error / limit / expired states
- [ ] Role-restricted views (Owner, Manager, Operator, Viewer, Platform Admin)

## Quality Gates
- [ ] Tested at `360 px`, `768 px`, and `1280 px`
- [ ] Desktop and phone screenshots saved to `docs/screenshots/`
- [ ] Route added to `docs/ROUTES.md` and linked from `index.html`
