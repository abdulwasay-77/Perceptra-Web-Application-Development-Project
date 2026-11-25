/**
 * Route table (Phase 1 file paths). In Phase 2 every entry becomes a Django
 * {% url %} name from Spec 12.10; nothing else in the code builds paths.
 */

const ROUTES = {
  hub: 'index.html',
  styleguide: 'templates/styleguide.html',

  landing: 'templates/public/landing.html',
  pricing: 'templates/public/pricing.html',
  share_portal: 'templates/public/share_portal.html',
  verify: 'templates/public/verify.html',
  email_ack: 'templates/public/email_ack.html',

  signup: 'templates/accounts/signup.html',
  verify_email: 'templates/accounts/verify_email.html',
  login: 'templates/accounts/login.html',
  lockout: 'templates/accounts/lockout.html',
  password_reset: 'templates/accounts/password_reset_request.html',
  password_reset_sent: 'templates/accounts/password_reset_sent.html',
  password_reset_confirm: 'templates/accounts/password_reset_confirm.html',
  password_reset_done: 'templates/accounts/password_reset_done.html',
  accept_invite: 'templates/accounts/accept_invite.html',

  dashboard: 'templates/monitoring/dashboard.html',
  camera_wall: 'templates/monitoring/camera_wall.html',
  live_view: 'templates/monitoring/live_view.html',
  live_grid: 'templates/monitoring/live_grid.html',
  incident_list: 'templates/incidents/incident_list.html',
  incident: 'templates/incidents/incident_detail.html',
  incident_report: 'templates/incidents/report.html',
  site_list: 'templates/sites/site_list.html',
  site_new: 'templates/sites/site_new.html',
  site: 'templates/sites/site_detail.html',
  discovery: 'templates/sites/discovery.html',
  camera_new: 'templates/sites/camera_new.html',
  camera: 'templates/sites/camera_detail.html',
  webcam: 'templates/webcam/broadcast.html',
  analytics: 'templates/analytics/analytics.html',

  profile: 'templates/settings/profile.html',
  notifications: 'templates/settings/notifications.html',
  organisation: 'templates/settings/organisation.html',
  team: 'templates/settings/team.html',
  billing: 'templates/settings/billing.html',
  audit: 'templates/settings/audit.html',

  ops: 'templates/ops/platform.html',
  ops_usage: 'templates/ops/ai_usage.html',
  ops_models: 'templates/ops/model_lab.html',
  ops_labelling: 'templates/ops/labelling.html',
  ops_admin: 'templates/ops/django_admin.html',

  error_404: 'templates/errors/404.html',
  error_500: 'templates/errors/500.html'
};

/** Root of the frontend relative to the current page (body[data-root]). */
export function root() {
  const r = document.body?.dataset.root ?? '.';
  return r.replace(/\/+$/, '') || '.';
}

/** Resolve a frontend-relative path (e.g. "static/img/logo.svg"). */
export function asset(path) {
  return `${root()}/${String(path).replace(/^\/+/, '')}`;
}

/**
 * Build a URL for a named route.
 * @param {string} name   key of ROUTES
 * @param {Record<string, string|number|boolean>} [params] query parameters
 */
export function url(name, params) {
  const path = ROUTES[name];
  if (!path) {
    console.warn(`[urls] unknown route "${name}"`);
    return '#';
  }
  const qs = params ? new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== null)).toString() : '';
  return asset(path) + (qs ? `?${qs}` : '');
}

/** Read a query-string parameter of the current page. */
export function param(name, fallback = null) {
  return new URLSearchParams(location.search).get(name) ?? fallback;
}

export function hasRoute(name) {
  return Object.prototype.hasOwnProperty.call(ROUTES, name);
}

export { ROUTES };
