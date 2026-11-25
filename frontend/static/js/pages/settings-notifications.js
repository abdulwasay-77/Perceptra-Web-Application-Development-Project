/**
 * Alert settings (FR-AL-08/09): email, channels with minimum level, quiet hours, digest.
 */
import { boot } from '../layouts/app-shell.js';
import * as store from '../core/store.js';
import * as notify from '../core/notify.js';
import { $, fill, wait } from '../core/dom.js';
import { pill } from '../core/ui.js';
import { attach, busy } from '../core/validate.js';
import { toast } from '../core/toast.js';

boot(() => {
  const form = $('[data-notif-form]');
  const p = store.get('prefs');
  form.alertEmail.value = p.alertEmail;
  ['email', 'browser', 'sound', 'quietHours', 'digest'].forEach((k) => { form[k].checked = Boolean(p[k]); });
  form.emailMin.value = p.emailMin;
  form.browserMin.value = p.browserMin;
  form.quietFrom.value = p.quietFrom;
  form.quietTo.value = p.quietTo;
  const emailState = () => fill($('[data-email-state]'), p.emailVerified && form.alertEmail.value === p.alertEmail ? pill('active', 'Verified', 'check2') : pill('pending', 'We’ll send a verification link', 'envelope'));
  emailState();
  form.alertEmail.addEventListener('input', emailState);
  const quiet = () => { form.quietFrom.disabled = !form.quietHours.checked; form.quietTo.disabled = !form.quietHours.checked; };
  form.quietHours.addEventListener('change', quiet);
  quiet();
  const permBox = $('[data-browser-perm]');
  const perm = () => { permBox.hidden = !('Notification' in window) || Notification.permission === 'granted' || !form.browser.checked; };
  perm();
  form.browser.addEventListener('change', perm);
  $('[data-ask-perm]').addEventListener('click', async () => { await notify.requestPermission(); perm(); });

  $('[data-test-email]').addEventListener('click', async (e) => {
    await busy(e.currentTarget, () => wait(700));
    store.update('prefs', (x) => ({ ...x, testEmailSent: true }));
    toast({ level: 'success', title: 'Test email sent', body: `Check ${form.alertEmail.value}.` });
  });

  attach(form, {
    onSubmit: async () => {
      await busy(form.querySelector('[type="submit"]'), () => wait(500));
      const fd = new FormData(form);
      store.update('prefs', (x) => ({
        ...x,
        alertEmail: fd.get('alertEmail'), emailVerified: x.emailVerified && fd.get('alertEmail') === x.alertEmail,
        email: form.email.checked, browser: form.browser.checked, sound: form.sound.checked, quietHours: form.quietHours.checked, digest: form.digest.checked,
        emailMin: fd.get('emailMin'), browserMin: fd.get('browserMin'), quietFrom: form.quietFrom.value, quietTo: form.quietTo.value
      }));
      toast({ level: 'success', title: 'Alert settings saved' });
    }
  });
});
