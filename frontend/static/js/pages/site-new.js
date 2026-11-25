/**
 * New site (FR-ST-01, BR-07): unique name, plan site limit.
 */
import { boot } from '../layouts/app-shell.js';
import * as store from '../core/store.js';
import * as actions from '../core/actions.js';
import { url } from '../core/urls.js';
import { $, wait } from '../core/dom.js';
import { attach, busy } from '../core/validate.js';
import { toast } from '../core/toast.js';

boot(() => {
  const form = $('[data-site-form]');
  const lim = actions.limits();
  if (actions.atLimit('sites')) {
    $('[data-limit]').hidden = false;
    $('[data-limit-text]').textContent = `Your ${lim.plan.name} plan allows ${lim.sites.max} site${lim.sites.max === 1 ? '' : 's'}. Upgrade to add more.`;
    form.querySelectorAll('input, select, button[type="submit"]').forEach((el) => { el.disabled = true; });
  }
  attach(form, {
    rules: { name: (f, v) => (store.get('sites').some((s) => s.name.toLowerCase() === v.toLowerCase()) ? 'You already have a site with this name.' : '') },
    onSubmit: async () => {
      const fd = new FormData(form);
      await busy(form.querySelector('[type="submit"]'), () => wait(600));
      const id = `site-${Date.now()}`;
      store.update('sites', (list) => [...list, {
        id, name: fd.get('name').trim(), address: fd.get('address').trim(), timezone: fd.get('timezone'), armed: false, armedUntil: null,
        scheduleText: 'Every day 22:00–09:00', schedule: { days: [0, 1, 2, 3, 4, 5, 6], from: '22:00', to: '09:00' }, escalationMinutes: 3,
        agent: { status: 'pending', version: '—', host: '—', cpu: 0, ram: 0, lastHeartbeat: null, configVersion: 1 }
      }]);
      store.update('session', (s) => ({ ...s, siteId: s.siteId || id }));
      actions.audit('site.created', fd.get('name'));
      toast({ level: 'success', title: 'Site created', body: 'Next: pair the agent.' });
      store.flush();
      location.href = url('site', { id, pair: 1 });
    }
  });
});
