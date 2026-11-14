# Perceptra — Screen States & Reviewer Guide (`docs/STATES.md`)

All in-page mockup controls, dev toolbars, and reviewer hubs have been removed so every screen renders as a clean product interface. Use this guide to reach every non-default UI state through real user flows, URL `?view=` / `?token=` parameters, or the optional console helper (`window.perceptraDemo`).

---

## 1. Enabling the Console Helper (`window.perceptraDemo`)

In the browser DevTools console:

```js
localStorage.setItem('perceptra.dev', '1');
location.reload();
```

Once enabled, `window.perceptraDemo` exposes:

- `perceptraDemo.loginAs(email)` — Sign in as any seeded user (`hina@alnoor.pk`, `ali@alnoor.pk`, `bilal@alnoor.pk`, `sana@alnoor.pk`, `usman@perceptra.pk`).
- `perceptraDemo.switchOrg(orgId)` — Switch active organisation (`org-alnoor`, `org-warehouse`).
- `perceptraDemo.emitAlert(level)` — Inject a live alert (`'critical'`, `'high'`, `'medium'`, `'low'`).
- `perceptraDemo.agentOffline(siteId)` — Toggle edge agent offline state (`'site-saddar'`).
- `perceptraDemo.cameraOffline(camId)` — Toggle camera offline state (`'cam-3'`).
- `perceptraDemo.subscription(state)` — Set subscription scenario (`'active'`, `'trial_ending'`, `'expired'`, `'limit_reached'`, `'new_org'`).
- `perceptraDemo.fastTimers(true | false)` — Accelerate escalation and live-stream timers.
- `perceptraDemo.reset()` — Clear `localStorage` and `sessionStorage` back to seeded defaults.

---

## 2. Screen State Reference

| Page | State | How to reach it |
|---|---|---|
| **Dashboard** (`templates/monitoring/dashboard.html`) | New organisation (0 sites, 3-step onboarding card) | Complete Sign up (`templates/accounts/signup.html`), switch Hina to **Al-Noor Warehouse**, or run `perceptraDemo.subscription('new_org')` |
| **Dashboard** (`templates/monitoring/dashboard.html`) | Trial ending / Subscription expired | `perceptraDemo.subscription('trial_ending')` or `perceptraDemo.subscription('expired')` |
| **Dashboard** (`templates/monitoring/dashboard.html`) | Plan limit reached | Change plan to **Starter** in `templates/settings/billing.html` or run `perceptraDemo.subscription('limit_reached')` |
| **Incident list** (`templates/incidents/incident_list.html`) | Loading skeleton | Open `templates/incidents/incident_list.html?view=loading` |
| **Incident detail** (`templates/incidents/incident_detail.html`) | Specific incident (`INC-0042`, `INC-0041`, etc.) | Open `templates/incidents/incident_detail.html?id=INC-0042` |
| **Incident detail / Camera detail / Site detail** | In-shell not-found state (`.pc-not-found`) | Open `templates/incidents/incident_detail.html?id=INC-9999` (or unknown camera/site `id`) |
| **Live view** (`templates/monitoring/live_view.html`) | Stream limit reached / Still watching prompt | Open one more stream than the plan allows (or `?view=limit`), or wait for timer / open `?view=still_watching` |
| **Camera detail** (`templates/sites/camera_detail.html`) | Test success / Auth failure / Unreachable | Click **Test Connection** with default credentials (success), password `wrong` (auth failure), or IP `192.168.1.64` (unreachable); or open `?view=test_success`, `?view=test_auth`, `?view=test_unreachable` |
| **Webcam page** (`templates/webcam/broadcast.html`) | HTTPS required / Permission denied / Webcam limit | Open over plain HTTP from another host (`?view=https`), deny camera permission (`?view=denied`), or add a second webcam on Starter (`?view=limit`) |
| **Verify email** (`templates/accounts/verify_email.html`) | Pending / Verified / Expired | Default pending view; `?token=ve_ok_demo` (`?view=verified`) for verified; `?token=ve_expired_demo` (`?view=expired`) for expired |
| **Password reset confirm** (`templates/accounts/password_reset_confirm.html`) | Valid token / Expired or used token | `?token=pr_ok_demo` for valid form; `?token=pr_used_demo` (`?view=expired`) for expired/used card |
| **Accept invitation** (`templates/accounts/accept_invite.html`) | Valid / Expired / Used | `?token=inv_zain_demo` (valid), `?token=inv_expired_demo` (`?view=expired`), `?token=inv_used_demo` (`?view=used`) |
| **Share portal** (`templates/public/share_portal.html`) | PIN gate / Unlocked / Expired / Revoked / Locked | Default PIN gate (`?token=sh_42_active`, PIN `4826`); enter 5 wrong PINs for locked (`?view=locked`); `?token=sh_expired_demo` (`?view=expired`); `?token=sh_revoked_demo` (`?view=revoked`) |
| **Email acknowledge** (`templates/public/email_ack.html`) | Confirm / Done / Used / Expired | `?token=ack_42_valid` (confirm button → POSTs to done); `?token=ack_used_demo` (`?view=used`); `?token=ack_expired_demo` (`?view=expired`) |
| **Evidence verifier** (`templates/public/verify.html`) | Idle / Verified match / Tamper mismatch | Drop `frontend/static/img/demo/evidence-sample.jpg` (or open `?view=match` / `?view=tamper`) |
| **Log in** (`templates/accounts/login.html`) | 2FA step / Account lockout | Sign in as `hina@alnoor.pk` or `ali@alnoor.pk` (password `Perceptra#2026`, 2FA code `482910`); submit 5 wrong passwords for lockout (`templates/accounts/lockout.html`) |
| **Errors** (`templates/errors/404.html`, `500.html`) | HTTP 404 / HTTP 500 | Open `templates/errors/404.html` or `templates/errors/500.html` |
