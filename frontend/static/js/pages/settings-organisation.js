/**
 * Organisation (owner only): details, training-data opt-in (BR-24), delete.
 */
import { boot } from '../layouts/app-shell.js';
import * as store from '../core/store.js';
import * as actions from '../core/actions.js';
import * as dialog from '../core/dialog.js';
import { url } from '../core/urls.js';
import { $, wait } from '../core/dom.js';
import { attach, busy } from '../core/validate.js';
import { toast } from '../core/toast.js';

boot(() => {
  const org = store.get('org');
  const form = $('[data-org-form]');
  ['name', 'businessType', 'phone', 'address', 'timezone'].forEach((k) => { form[k].value = org[k] || ''; });
  attach(form, {
    onSubmit: async () => {
      await busy(form.querySelector('[type="submit"]'), () => wait(500));
      const fd = Object.fromEntries(new FormData(form));
      store.update('org', (o) => ({ ...o, ...fd }));
      actions.audit('org.updated', fd.name);
      toast({ level: 'success', title: 'Organisation saved' });
    }
  });
  const optin = $('[data-optin]');
  optin.checked = Boolean(org.trainingOptIn);
  optin.addEventListener('change', () => {
    store.update('org', (o) => ({ ...o, trainingOptIn: optin.checked }));
    actions.audit(optin.checked ? 'org.training_opt_in' : 'org.training_opt_out', org.name);
    toast({ level: 'success', title: optin.checked ? 'Thanks for helping' : 'Opted out', body: optin.checked ? 'Only labelled clips are shared.' : 'Unexported clips were removed.' });
  });
  $('[data-delete-org]').addEventListener('click', async () => {
    const ok = await dialog.confirm({ title: 'Delete organisation?', text: 'Everything is deleted after 30 days. Owners are warned twice first.', confirmLabel: 'Delete organisation', tone: 'btn-pc-danger', typeToConfirm: store.get('org').name });
    if (!ok) return;
    toast({ level: 'success', title: 'Deletion scheduled', body: 'Demo only: nothing was deleted.' });
    setTimeout(() => { location.href = url('landing'); }, 1200);
  });
});
