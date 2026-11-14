/**
 * Perceptra Phase 1 — Notification Preferences Controller (F-19)
 * File: static/js/pages/settings-notifications.js
 */

import { boot } from '../../app.js';
import { syncSettingsSubnav } from './_common.js';

boot(({ store, notify, toast }) => {
  const mainEl = document.getElementById('main-content');
  const form = document.getElementById('notifications-prefs-form');
  const memberEmailEl = document.getElementById('notif-member-email');
  const chEmail = document.getElementById('notif-ch-email');
  const chBrowser = document.getElementById('notif-ch-browser');
  const chSound = document.getElementById('notif-ch-sound');
  const quietEnabled = document.getElementById('notif-quiet-enabled');
  const quietFrom = document.getElementById('notif-quiet-from');
  const quietTo = document.getElementById('notif-quiet-to');
  const dailyDigest = document.getElementById('notif-daily-digest');
  const browserStatusEl = document.getElementById('notif-browser-perm-status');

  const btnVerifyEmail = document.getElementById('btn-verify-alert-email');
  const btnRequestBrowser = document.getElementById('btn-request-browser-perm');
  const btnSendTestEmail = document.getElementById('btn-send-test-email');
  const btnTestBrowserAlert = document.getElementById('btn-test-browser-alert');

  function updateBrowserPermBadge() {
    if (!browserStatusEl) return;
    if (typeof Notification === 'undefined') {
      browserStatusEl.textContent = 'Browser Notifications API unavailable in this environment.';
      return;
    }
    browserStatusEl.textContent = `Browser permission status: ${Notification.permission}`;
  }

  function renderPrefs() {
    syncSettingsSubnav('notifications');
    if (mainEl?.dataset?.showing403 === 'true') return;

    const state = store.getState();
    const member = store.getCurrentMember();
    const prefs = state.notificationPrefs || {};

    if (memberEmailEl) memberEmailEl.textContent = member.email;

    const levelVal = member.alertMinLevel || 'high';
    const radio = document.querySelector(`input[name="alertMinLevel"][value="${levelVal}"]`);
    if (radio) radio.checked = true;

    if (chEmail) chEmail.checked = prefs.channelEmail !== false;
    if (chBrowser) chBrowser.checked = Boolean(member.browserNotifications);
    if (chSound) chSound.checked = Boolean(state.soundEnabled);
    if (quietEnabled) quietEnabled.checked = Boolean(prefs.quietHoursEnabled);
    if (quietFrom && document.activeElement !== quietFrom) quietFrom.value = prefs.quietFrom || '11:00';
    if (quietTo && document.activeElement !== quietTo) quietTo.value = prefs.quietTo || '21:00';
    if (dailyDigest) dailyDigest.checked = Boolean(member.dailyDigest);

    updateBrowserPermBadge();
  }

  if (btnVerifyEmail) {
    btnVerifyEmail.addEventListener('click', () => {
      const member = store.getCurrentMember();
      toast.showToast({
        level: 'info',
        title: 'Verification email sent',
        body: `Delivered signed verification link to ${member.email}.`
      });
    });
  }

  if (btnSendTestEmail) {
    btnSendTestEmail.addEventListener('click', () => {
      const member = store.getCurrentMember();
      toast.showToast({
        level: 'success',
        title: 'Test alert email queued',
        body: `Sample alert preview queued for ${member.email}.`
      });
    });
  }

  if (btnRequestBrowser) {
    btnRequestBrowser.addEventListener('click', async () => {
      const perm = await notify.requestBrowserNotificationPermission();
      updateBrowserPermBadge();
      if (perm === 'granted' && chBrowser) {
        chBrowser.checked = true;
      }
      toast.showToast({
        level: perm === 'granted' ? 'success' : 'info',
        title: `Browser notification permission: ${perm}`
      });
    });
  }

  if (btnTestBrowserAlert) {
    btnTestBrowserAlert.addEventListener('click', () => {
      notify.playAlertSound('high');
      notify.sendBrowserAlertNotification({
        id: 'INC-TEST',
        level: 'high',
        event: 'Test Alert Check',
        camera: 'Cash counter',
        time: '21:44:00',
        url: '../../templates/incidents/incident_detail.html?id=INC-0042'
      });
      toast.showToast({
        level: 'info',
        title: 'Test notification triggered',
        body: 'Checked desktop push & Web Audio alert chime.'
      });
    });
  }

  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const selectedRadio = document.querySelector('input[name="alertMinLevel"]:checked');
      const alertMinLevel = selectedRadio ? selectedRadio.value : 'high';
      const labelMap = {
        critical: 'Critical only',
        high: 'From High',
        medium: 'From Medium',
        none: '—'
      };

      store.updateNotificationPrefs(
        {
          alertMinLevel,
          alertEmails: labelMap[alertMinLevel] || 'From High',
          browserNotifications: Boolean(chBrowser?.checked),
          soundEnabled: Boolean(chSound?.checked),
          dailyDigest: Boolean(dailyDigest?.checked)
        },
        {
          channelEmail: Boolean(chEmail?.checked),
          channelBrowser: Boolean(chBrowser?.checked),
          quietHoursEnabled: Boolean(quietEnabled?.checked),
          quietFrom: quietFrom?.value || '11:00',
          quietTo: quietTo?.value || '21:00'
        }
      );

      toast.showToast({
        level: 'success',
        title: 'Notification preferences saved'
      });
    });
  }

  renderPrefs();
  store.subscribe(renderPrefs);
});
