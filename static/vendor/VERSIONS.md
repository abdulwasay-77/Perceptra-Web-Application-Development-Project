# Self-Hosted Third-Party Libraries & Fonts (`VERSIONS.md`)

All third-party libraries and typography assets required by **Perceptra** are self-hosted in `static/vendor/` and `static/fonts/` (Course Rule C-01 & Master Prompt Section 3 Rules 2–3). Zero external CDN requests are made at runtime.

---

## 1. Vendor Libraries (`static/vendor/`)

| Library | Pinned Version | Files | Licence | Source |
|---|---|---|---|---|
| **Bootstrap** | `5.3.3` | `bootstrap/bootstrap.min.css`<br>`bootstrap/bootstrap.bundle.min.js`<br>`bootstrap/LICENSE` | MIT | `npm/bootstrap@5.3.3` |
| **Bootstrap Icons** | `1.11.3` | `bootstrap-icons/bootstrap-icons.min.css`<br>`bootstrap-icons/fonts/bootstrap-icons.woff2`<br>`bootstrap-icons/fonts/bootstrap-icons.woff`<br>`bootstrap-icons/LICENSE` | MIT | `npm/bootstrap-icons@1.11.3` |
| **Chart.js** | `4.4.8` (UMD) | `chartjs/chart.umd.min.js`<br>`chartjs/LICENSE.md` | MIT | `npm/chart.js@4.4.8` |

---

## 2. Self-Hosted Fonts (`static/fonts/`)

| Font Family | Weights Hosted | Files | Licence | Source |
|---|---|---|---|---|
| **Inter** | `400`, `500`, `600`, `700` | `inter/inter-latin-400-normal.woff2`<br>`inter/inter-latin-500-normal.woff2`<br>`inter/inter-latin-600-normal.woff2`<br>`inter/inter-latin-700-normal.woff2`<br>`inter/OFL.txt` | SIL Open Font License 1.1 | `@fontsource/inter@5.1.1` |
| **Space Grotesk** | `500`, `700` | `space-grotesk/space-grotesk-latin-500-normal.woff2`<br>`space-grotesk/space-grotesk-latin-700-normal.woff2`<br>`space-grotesk/OFL.txt` | SIL Open Font License 1.1 | `@fontsource/space-grotesk@5.1.1` |
