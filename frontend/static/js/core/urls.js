/**
 * Perceptra — Named Routes & URL Parameter Resolver (Section 5.3)
 * Mirrors the Django URL names Phase 2 will use (`{% url 'incidents:detail' incident.number %}`).
 */

import { resolveRootPath } from './include.js';

export const ROUTES = {
  'public:landing': 'public/landing.html',
  'public:pricing': 'public/pricing.html',
  'public:share': 'public/share_portal.html',
  'public:verify': 'public/verify.html',
  'public:email_ack': 'public/email_ack.html',
  'accounts:signup': 'accounts/signup.html',
  'accounts:verify_email': 'accounts/verify_email.html',
  'accounts:login': 'accounts/login.html',
  'accounts:password_reset': 'accounts/password_reset_request.html',
  'accounts:password_reset_sent': 'accounts/password_reset_sent.html',
  'accounts:password_reset_confirm': 'accounts/password_reset_confirm.html',
  'accounts:password_reset_done': 'accounts/password_reset_done.html',
  'accounts:invite': 'accounts/accept_invite.html',
  'accounts:lockout': 'accounts/lockout.html',
  'monitoring:dashboard': 'monitoring/dashboard.html',
  'monitoring:wall': 'monitoring/camera_wall.html',
  'monitoring:live': 'monitoring/live_view.html',
  'monitoring:grid': 'monitoring/live_grid.html',
  'incidents:list': 'incidents/incident_list.html',
  'incidents:detail': 'incidents/incident_detail.html',
  'incidents:report': 'incidents/report.html',
  'sites:list': 'sites/site_list.html',
  'sites:new': 'sites/site_new.html',
  'sites:detail': 'sites/site_detail.html',
  'sites:discover': 'sites/discovery.html',
  'sites:camera_new': 'sites/camera_new.html',
  'sites:camera_detail': 'sites/camera_detail.html',
  'webcam:broadcast': 'webcam/broadcast.html',
  'analytics:index': 'analytics/analytics.html',
  'settings:profile': 'settings/profile.html',
  'settings:notifications': 'settings/notifications.html',
  'settings:organisation': 'settings/organisation.html',
  'settings:team': 'settings/team.html',
  'settings:billing': 'settings/billing.html',
  'settings:audit': 'settings/audit.html',
  'ops:platform': 'ops/platform.html',
  'ops:usage': 'ops/ai_usage.html',
  'ops:models': 'ops/model_lab.html',
  'ops:labelling': 'ops/labelling.html',
  'ops:admin': 'ops/django_admin.html',
  'errors:404': 'errors/404.html',
  'errors:500': 'errors/500.html'
};

export const ROUTE_BY_FILE = Object.fromEntries(
  Object.entries(ROUTES).map(([name, file]) => [file, name])
);

/**
 * Build a page-relative URL from a named route, query parameters, and optional hash.
 * @param {string} name
 * @param {Record<string, string|number|boolean|null|undefined>} [params={}]
 * @param {{ hash?: string }} [opts={}]
 * @returns {string}
 */
export function url(name, params = {}, opts = {}) {
  const file = ROUTES[name];
  if (!file) {
    console.warn(`[Perceptra urls.js] Unknown route name: ${name}`);
    return '#';
  }

  const base = resolveRootPath(`templates/${file}`);
  const sp = new URLSearchParams();
  let hashVal = opts?.hash || '';

  if (params && typeof params === 'object') {
    for (const [k, v] of Object.entries(params)) {
      if (k === 'hash' && !hashVal && v) {
        hashVal = String(v);
        continue;
      }
      if (v !== undefined && v !== null && v !== '') {
        sp.set(k, String(v));
      }
    }
  }

  const qs = sp.toString();
  const cleanHash = String(hashVal || '').replace(/^#/, '');
  return `${base}${qs ? `?${qs}` : ''}${cleanHash ? `#${cleanHash}` : ''}`;
}

/**
 * Navigate to a named route.
 * @param {string} name
 * @param {Record<string, any>} [params={}]
 * @param {{ hash?: string, replace?: boolean }} [opts={}]
 */
export function go(name, params = {}, opts = {}) {
  const target = url(name, params, opts);
  if (opts?.replace) {
    window.location.replace(target);
  } else {
    window.location.href = target;
  }
}

/**
 * Read the current URL query string as a plain key/value object (also exposes .get and .has).
 * @returns {Record<string, string> & { get: (k: string) => string|null, has: (k: string) => boolean }}
 */
export function currentParams() {
  const sp = new URLSearchParams(window.location.search);
  const obj = Object.fromEntries(sp.entries());
  Object.defineProperty(obj, 'get', {
    value: (k) => sp.get(k),
    enumerable: false
  });
  Object.defineProperty(obj, 'has', {
    value: (k) => sp.has(k),
    enumerable: false
  });
  return obj;
}

/**
 * Write list filters, tabs, or analytics period back to the query string / hash with replaceState.
 * @param {Record<string, string|number|null|undefined>} [updates={}]
 * @param {{ hash?: string, omitValues?: string[] }} [opts={}]
 */
export function syncUrlState(updates = {}, opts = {}) {
  const omit = new Set(opts.omitValues || ['all', '']);
  const sp = new URLSearchParams(window.location.search);

  for (const [k, v] of Object.entries(updates)) {
    if (v === undefined || v === null || omit.has(String(v))) {
      sp.delete(k);
    } else {
      sp.set(k, String(v));
    }
  }

  const qs = sp.toString();
  let hashPart = window.location.hash || '';
  if (opts.hash !== undefined) {
    const clean = String(opts.hash || '').replace(/^#/, '');
    hashPart = clean ? `#${clean}` : '';
  }

  const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}${hashPart}`;
  if (window.history && typeof window.history.replaceState === 'function') {
    window.history.replaceState(null, '', nextUrl);
  }
}

/**
 * Return the current page's route name and relative `?next=` representation.
 * @returns {{ routeName: string|null, file: string|null, nextParam: string }}
 */
export function currentRouteInfo() {
  const path = window.location.pathname.replace(/\\/g, '/');
  const match = path.match(/templates\/([^?#]+)$/);
  const file = match ? match[1] : null;
  const routeName = file ? ROUTE_BY_FILE[file] || null : null;
  const search = window.location.search || '';
  const hash = window.location.hash || '';
  const nextParam = file ? `${file}${search}${hash}` : `${routeName || 'monitoring:dashboard'}${search}${hash}`;
  return { routeName, file, nextParam };
}

/**
 * Resolve a `?next=` value if it corresponds to a known route the user may open.
 * @param {string|null|undefined} rawNext
 * @param {{ isStaff?: boolean }} [userCtx={}]
 * @returns {string|null}
 */
export function resolveNextUrl(rawNext, { isStaff = false } = {}) {
  if (!rawNext) return null;
  const trimmed = String(rawNext).trim();
  if (!trimmed || /^(https?:|\/\/|javascript:|data:)/i.test(trimmed)) return null;

  const [beforeHash, hashPart = ''] = trimmed.split('#', 2);
  const [pathOrRoute, queryPart = ''] = beforeHash.split('?', 2);

  let routeName = null;
  if (ROUTES[pathOrRoute]) {
    routeName = pathOrRoute;
  } else {
    const cleanFile = pathOrRoute
      .replace(/^(\.\.\/|\.\/|\/)+/, '')
      .replace(/^templates\//, '');
    if (ROUTE_BY_FILE[cleanFile]) {
      routeName = ROUTE_BY_FILE[cleanFile];
    }
  }

  if (!routeName) return null;

  // Staff may only land on ops routes; members may not land on ops routes
  const isOpsRoute = routeName.startsWith('ops:');
  const isAccountOrError = routeName.startsWith('accounts:') || routeName.startsWith('errors:');
  if (isAccountOrError) return null;
  if (isStaff && !isOpsRoute) return null;
  if (!isStaff && isOpsRoute) return null;

  const params = Object.fromEntries(new URLSearchParams(queryPart).entries());
  return url(routeName, params, { hash: hashPart });
}

/**
 * Resolve all `[data-url]` elements inside `rootEl` into `href` attributes.
 * Supports `data-url-<param>="..."` and `data-url-hash="..."`.
 * @param {ParentNode} [rootEl=document]
 */
export function resolveDataUrls(rootEl = document) {
  rootEl.querySelectorAll('[data-url]').forEach((el) => {
    const routeName = el.getAttribute('data-url');
    if (!routeName) return;

    const params = {};
    let hash = '';

    for (const attr of Array.from(el.attributes)) {
      if (attr.name === 'data-url') continue;
      if (attr.name === 'data-url-hash') {
        hash = attr.value;
      } else if (attr.name.startsWith('data-url-')) {
        const paramKey = attr.name.slice('data-url-'.length);
        if (paramKey) {
          params[paramKey] = attr.value;
        }
      }
    }

    el.setAttribute('href', url(routeName, params, { hash }));
  });
}
