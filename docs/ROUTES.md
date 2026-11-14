# Perceptra — Route & Template Mapping (`ROUTES.md`)

This table maps every Phase 1 static mockup file in `templates/` to its Phase 2 Django URL route, view class/function, layout type, and required permission (Specification Section 12.10, Table 134 & Section 11.4, Table 122).

| # | Area | Page Title | Mockup File (`templates/...`) | Future Django URL | Future Django View | Layout (`data-layout`) | Access (`data-perm`) |
|---|---|---|---|---|---|---|---|
| 0 | Hub | Mockup Reviewer Hub | `../index.html` | *(Phase 1 only)* | — | `public` | Public |
| — | Design | Living Style Guide | `styleguide.html` | *(Phase 1 only)* | — | `public` | Public |
| 1 | Public | Landing | `public/landing.html` | `/` | `core.LandingView` | `public` | Public |
| 2 | Public | Pricing | `public/pricing.html` | `/pricing/` | `billing.PricingView` | `public` | Public |
| 3 | Accounts | Sign up | `accounts/signup.html` | `/accounts/signup/` | `accounts.SignupView` | `public` | Public |
| 4 | Accounts | Email verification | `accounts/verify_email.html` | `/accounts/verify/<token>/` | `accounts.VerifyEmailView` | `public` | Public |
| 5 | Accounts | Log in | `accounts/login.html` | `/accounts/login/` | `accounts.LoginView` | `public` | Public |
| 6a | Accounts | Password reset request | `accounts/password_reset_request.html` | `/accounts/password-reset/` | `PasswordResetView` | `public` | Public |
| 6b | Accounts | Password reset email sent | `accounts/password_reset_sent.html` | `/accounts/password-reset/done/` | `PasswordResetDoneView` | `public` | Public |
| 6c | Accounts | Set new password | `accounts/password_reset_confirm.html` | `/accounts/reset/<uidb64>/<token>/` | `PasswordResetConfirmView` | `public` | Public |
| 6d | Accounts | Password reset complete | `accounts/password_reset_done.html` | `/accounts/reset/done/` | `PasswordResetCompleteView` | `public` | Public |
| 7 | Accounts | Accept invitation | `accounts/accept_invite.html` | `/accounts/invite/<token>/` | `accounts.AcceptInviteView` | `public` | Public (token) |
| — | Accounts | Account locked | `accounts/lockout.html` | `/accounts/locked/` | `axes.lockout` | `public` | Public |
| 8 | Member App | Operations dashboard | `monitoring/dashboard.html` | `/app/` | `monitoring.DashboardView` | `app` | `dashboard.view` |
| 9 | Member App | Camera wall | `monitoring/camera_wall.html` | `/app/cameras/` | `monitoring.WallView` | `app` | `dashboard.view` |
| 10 | Member App | Live view | `monitoring/live_view.html` | `/app/cameras/<id>/live/` | `monitoring.LiveView` | `app` | `live.view` |
| 11 | Member App | Live grid | `monitoring/live_grid.html` | `/app/cameras/grid/` | `monitoring.GridView` | `app` | `live.view` |
| 12 | Member App | Incidents | `incidents/incident_list.html` | `/app/incidents/` | `incidents.IncidentListView` | `app` | `incident.view` |
| 13 | Member App | Incident detail | `incidents/incident_detail.html` | `/app/incidents/<number>/` | `incidents.IncidentDetailView` | `app` | `incident.view` |
| — | Member App | Incident print report | `incidents/report.html` | `/app/incidents/<number>/report/` | `incidents.ReportView` | `bare` | `ai.summary` |
| 14 | Member App | Sites | `sites/site_list.html` | `/app/sites/` | `sites.SiteListView` | `app` | `dashboard.view` |
| 15 | Member App | New site | `sites/site_new.html` | `/app/sites/new/` | `sites.SiteCreateView` | `app` | `site.manage` |
| 16 | Member App | Site detail | `sites/site_detail.html` | `/app/sites/<id>/` | `sites.SiteDetailView` | `app` | `dashboard.view` (edit: `site.manage`) |
| 17 | Member App | Camera discovery | `sites/discovery.html` | `/app/sites/<id>/discover/` | `sites.DiscoveryView` | `app` | `site.manage` |
| 18 | Member App | Add camera | `sites/camera_new.html` | `/app/sites/<id>/cameras/new/` | `sites.CameraCreateView` | `app` | `site.manage` |
| 19 | Member App | Camera detail | `sites/camera_detail.html` | `/app/cameras/<id>/` | `sites.CameraDetailView` | `app` | `dashboard.view` (edit: `site.manage`) |
| 20 | Member App | Webcam broadcast | `webcam/broadcast.html` | `/app/cameras/<id>/webcam/` | `webcam.BroadcastView` | `app` | `site.manage` |
| 21 | Member App | Analytics | `analytics/analytics.html` | `/app/analytics/` | `analytics.AnalyticsView` | `app` | `analytics.view` |
| 22 | Settings | Profile | `settings/profile.html` | `/app/settings/profile/` | `accounts.ProfileView` | `app` | `logged_in` |
| 23 | Settings | Notifications | `settings/notifications.html` | `/app/settings/notifications/` | `alerts.NotificationSettingsView` | `app` | `logged_in` |
| 24 | Settings | Organisation | `settings/organisation.html` | `/app/settings/organisation/` | `accounts.OrganisationView` | `app` | `org.manage` (owner) |
| 25 | Settings | Team | `settings/team.html` | `/app/settings/team/` | `accounts.TeamView` | `app` | `team.manage` (owner, manager) |
| 26 | Settings | Billing | `settings/billing.html` | `/app/settings/billing/` | `billing.BillingView` | `app` | `billing.manage` (owner) |
| 27 | Settings | Audit log | `settings/audit.html` | `/app/settings/audit/` | `audit.AuditLogView` | `app` | `audit.view` (owner) |
| 28 | Public Links | Evidence share portal | `public/share_portal.html` | `/e/<token>/` | `incidents.SharePortalView` | `bare` | Valid link (+ PIN) |
| 29 | Public Links | Verify evidence | `public/verify.html` | `/verify/` | `incidents.VerifyView` | `bare` | Public |
| 30 | Public Links | Email acknowledge | `public/email_ack.html` | `/a/<token>/` | `alerts.EmailAckView` | `bare` | Signed link (24h, single use) |
| 31 | Ops | Platform dashboard | `ops/platform.html` | `/ops/` | `audit.PlatformView` | `ops` | `ops.view` (Phase 1) / `ops.staff` (Platform admin) |
| 32 | Ops | AI usage | `ops/ai_usage.html` | `/ops/usage/` | `audit.UsageView` | `ops` | `ops.view` (Phase 1) / `ops.staff` (Platform admin) |
| 33 | Ops | Model Lab | `ops/model_lab.html` | `/ops/models/` | `modellab.ModelLabView` | `ops` | `ops.view` (Phase 1) / `ops.staff` (Platform admin) |
| 34 | Ops | Labelling queue | `ops/labelling.html` | `/ops/labelling/` | `modellab.LabellingView` | `ops` | `ops.view` (Phase 1) / `ops.staff` (Platform admin) |
| 35 | Ops | Django Admin Console (placeholder) | `ops/django_admin.html` | `/ops/admin/` | `django.contrib.admin` | `ops` | `ops.view` (Phase 1) / `is_staff` (Platform admin) |
| — | Emails | Alert email | `emails/alert.html` (`.txt`) | *(Email template)* | `alerts.emails.send_alert` | `bare` | — |
| — | Emails | Clip ready email | `emails/clip_ready.html` (`.txt`) | *(Email template)* | `alerts.emails.send_clip_ready` | `bare` | — |
| — | Emails | Verify email | `emails/verify_email.html` (`.txt`) | *(Email template)* | `accounts.emails.send_verify` | `bare` | — |
| — | Emails | Team invitation email | `emails/invite.html` (`.txt`) | *(Email template)* | `accounts.emails.send_invite` | `bare` | — |
| — | Emails | Daily digest email | `emails/daily_digest.html` (`.txt`) | *(Email template)* | `alerts.tasks.daily_digest` | `bare` | — |
| — | Errors | 404 Not Found | `errors/404.html` | *(HTTP 404)* | `handler404` | `bare` | Public |
| — | Errors | 500 Server Error | `errors/500.html` | *(HTTP 500)* | `handler500` | `bare` | Public |
