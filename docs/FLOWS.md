# Perceptra — User Journeys (Phase 1 frontend)

Twelve journeys that every change must keep working, at **1280 px** and **360 px**, with motion on and with **Reduce motion** on.
`tools/journeys.mjs` runs all of them automatically in headless Chrome (see `tools/README.md`).

Each journey starts from a reset demo (`?reset=1`). Times use the demo clock: **Friday 4 December 2026, 21:44 PKT**.

| # | Journey | Who | Steps | Passes when |
|---|---|---|---|---|
| J1 | Sign up and start the trial | Visitor | Landing → **Start free trial** → fill name, new email, password (rules turn green), business, accept terms → **Create account** | Dashboard shows **Get set up** with 4 steps and a "trial has started" toast |
| J2 | Log in with two-factor | Owner (Hina) | Log in → email + password → two-factor step → wrong code (error, field shakes) → `246810` | Dashboard greets "Hina" |
| J3 | Critical alert and acknowledge from the bar | Owner | Dashboard → `perceptraDemo.trigger('critical_robbery')` → alert bar, toast, feed item → **Acknowledge** in the bar | Bar turns green ("Acknowledged. Escalation stopped…"); the incident is Acknowledged |
| J4 | Investigate and resolve | Owner | INC-0042 → **Acknowledge** → **Investigate** → add a note → **Confirm** → **Resolve** with a note | Status **Resolved**; the timeline lists each step |
| J5 | Find incidents and bulk-close | Owner | Incidents → AI search "weapon at cash counter after 21:00" → chips → remove a chip → select two open incidents → **Close as false alarm** | Chips update the table; two incidents become False alarm |
| J6 | Share evidence with the police | Owner | INC-0041 → **Share** → recipient + PIN → **Create link** → open the link → wrong PIN → right PIN | The portal shows the facts, clip and fingerprints |
| J7 | Verify a file | Anyone | Verify → choose `evidence-sample.jpg` | Result card says **Match** for INC-0042 |
| J8 | Add a site, pair, find and add a camera | Owner | Sites → **Add site** → create → pairing code dialog → **Find cameras** → **Add** a found camera → **Save camera** | Camera page opens on the Zones tab |
| J9 | Draw a zone, set detectors and a schedule | Owner (desktop) | Camera → Zones → **New zone** → four clicks → **Finish** → **Save zones** → Detectors → save → Site → schedule **Apply** → **Save** | Three success toasts; phones see "Use a larger screen to edit zones" |
| J10 | Watch cameras live | Operator | Camera wall → Cash counter → live view → turn **Skeletons** off → **Live grid** | Live view and grid tiles render; viewers get "no access" |
| J11 | Manage team, alerts, billing and audit | Owner | Team → invite → Alerts → digest off → Save → Billing → **Switch** to Starter (refused: too many cameras) → Audit → **Verify chain** | Pending invite listed; toasts confirm; chain verified badge |
| J12 | One-tap email acknowledge and platform admin | Owner, staff | Email acknowledge → **Acknowledge** → done. Model Lab → **Activate** shadow → confirm. Labelling → key `1` | Done panel; 2.0.0-rc1 is Active; progress advances |

## Rules every journey checks

- No console errors and no failed requests.
- No horizontal scrolling at 360 px.
- Focus is never lost: dialogs return focus to their opener.
- With **Reduce motion** on, every journey still passes and every state still shows its text, icon and colour.
