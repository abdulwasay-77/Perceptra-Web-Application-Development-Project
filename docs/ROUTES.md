# Routes

Phase 1 file → Phase 2 URL (Spec 12.10) → view → permission. In code, `frontend/static/js/core/urls.js` is the only place that builds paths; each key becomes a `{% url %}` name.

| Area | Page | Phase 1 file (under `frontend/`) | Phase 2 URL | View | Permission |
|---|---|---|---|---|---|
| Public | Landing | `templates/public/landing.html` | `/` | core.LandingView | Public |
| Public | Pricing | `templates/public/pricing.html` | `/pricing/` | billing.PricingView | Public |
| Accounts | Sign up | `templates/accounts/signup.html` | `/accounts/signup/` | accounts.SignupView | Public |
| Accounts | Email verification | `templates/accounts/verify_email.html` | `/accounts/verify/<token>/` | accounts.VerifyEmailView | Public (token) |
| Accounts | Log in (+ two-factor step) | `templates/accounts/login.html` | `/accounts/login/` | Django auth + axes + otp | Public |
| Accounts | Lockout | `templates/accounts/lockout.html` | `(axes lockout response)` | axes | Public |
| Accounts | Password reset · request | `templates/accounts/password_reset_request.html` | `/accounts/password-reset/` | PasswordResetView | Public |
| Accounts | Password reset · sent | `templates/accounts/password_reset_sent.html` | `/accounts/password-reset/done/` | PasswordResetDoneView | Public |
| Accounts | Password reset · new password | `templates/accounts/password_reset_confirm.html` | `/accounts/reset/<uidb64>/<token>/` | PasswordResetConfirmView | Public (token) |
| Accounts | Password reset · done | `templates/accounts/password_reset_done.html` | `/accounts/reset/done/` | PasswordResetCompleteView | Public |
| Accounts | Accept invitation | `templates/accounts/accept_invite.html` | `/accounts/invite/<token>/` | accounts.AcceptInviteView | Public (token) |
| App | Dashboard | `templates/monitoring/dashboard.html` | `/app/` | monitoring.DashboardView | dashboard.view |
| App | Camera wall | `templates/monitoring/camera_wall.html` | `/app/cameras/` | monitoring.WallView | dashboard.view |
| App | Live view | `templates/monitoring/live_view.html?id=` | `/app/cameras/<id>/live/` | monitoring.LiveView | live.view |
| App | Live grid | `templates/monitoring/live_grid.html` | `/app/cameras/grid/` | monitoring.GridView | live.view |
| App | Incidents | `templates/incidents/incident_list.html` | `/app/incidents/` | incidents.IncidentListView | incident.view |
| App | Incident detail | `templates/incidents/incident_detail.html?id=` | `/app/incidents/<number>/` | incidents.IncidentDetailView | incident.view |
| App | Incident report (PDF) | `templates/incidents/report.html?id=` | `/app/incidents/<number>/report/` | incidents.ReportView | ai.summary |
| App | Sites | `templates/sites/site_list.html` | `/app/sites/` | sites.SiteListView | dashboard.view |
| App | New site | `templates/sites/site_new.html` | `/app/sites/new/` | sites.SiteCreateView | site.manage |
| App | Site detail | `templates/sites/site_detail.html?id=` | `/app/sites/<id>/` | sites.SiteDetailView | dashboard.view (edit: site.manage) |
| App | Find cameras | `templates/sites/discovery.html?site=` | `/app/sites/<id>/discover/` | sites.DiscoveryView | site.manage |
| App | Add camera | `templates/sites/camera_new.html?site=` | `/app/sites/<id>/cameras/new/` | sites.CameraCreateView | site.manage |
| App | Camera detail | `templates/sites/camera_detail.html?id=` | `/app/cameras/<id>/` | sites.CameraDetailView | site.manage |
| App | Webcam page | `templates/webcam/broadcast.html?id=` | `/app/cameras/<id>/webcam/` | webcam.BroadcastView | site.manage |
| App | Analytics | `templates/analytics/analytics.html` | `/app/analytics/` | analytics.AnalyticsView | analytics.view |
| Settings | Profile | `templates/settings/profile.html` | `/app/settings/profile/` | accounts.ProfileView | logged in |
| Settings | Alert settings | `templates/settings/notifications.html` | `/app/settings/notifications/` | alerts.PreferencesView | logged in |
| Settings | Organisation | `templates/settings/organisation.html` | `/app/settings/organisation/` | accounts.OrganisationView | org.settings |
| Settings | Team | `templates/settings/team.html` | `/app/settings/team/` | accounts.TeamView | team.manage |
| Settings | Billing | `templates/settings/billing.html` | `/app/settings/billing/` | billing.BillingView | billing.manage |
| Settings | Audit log | `templates/settings/audit.html` | `/app/settings/audit/` | audit.AuditLogView | audit.view |
| Public links | Evidence share portal | `templates/public/share_portal.html?t=` | `/e/<token>/` | incidents.SharePortalView | valid link (+ PIN) |
| Public links | Verify | `templates/public/verify.html` | `/verify/` | incidents.VerifyView | Public |
| Public links | Email acknowledge | `templates/public/email_ack.html?incident=` | `/a/<token>/` | alerts.EmailAckView | signed link (24 h, once) |
| Platform | Platform dashboard | `templates/ops/platform.html` | `/ops/` | audit.PlatformView | staff |
| Platform | AI usage | `templates/ops/ai_usage.html` | `/ops/usage/` | audit.UsageView | staff |
| Platform | Model Lab | `templates/ops/model_lab.html` | `/ops/models/` | modellab.ModelLabView | staff |
| Platform | Labelling | `templates/ops/labelling.html` | `/ops/labelling/` | modellab.LabellingView | staff |
| Platform | Django admin | `templates/ops/django_admin.html` | `/admin/` | django.contrib.admin | staff |
| Other | 404 / 500 | `templates/errors/404.html, 500.html` | `handler404 / handler500` | core views | — |

Partials in `templates/partials/` become `{% include %}`. Emails in `templates/emails/` become `EmailMultiAlternatives` templates (HTML + text).
