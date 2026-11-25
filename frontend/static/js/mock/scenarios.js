/**
 * Organisation states for reviewers (demo toolbar and ?state=...).
 * normal · new_org · trial_ending · expired · limit_reached
 */
import * as store from '../core/store.js';
import * as clock from '../core/clock.js';

export const SCENARIOS = {
  normal: 'Normal (Al-Noor)',
  new_org: 'New organisation (empty)',
  trial_ending: 'Trial ending',
  expired: 'Subscription expired',
  limit_reached: 'Plan limit reached'
};

export function applyScenario(name) {
  if (!SCENARIOS[name]) return;
  store.reseed(['session', 'prefs']);
  store.update('session', (s) => ({ ...s, scenario: name, siteId: 'site-saddar' }));

  if (name === 'new_org') {
    const owner = store.get('members').find((m) => m.role === 'owner');
    store.set('org', { ...store.get('org'), planId: 'trial', status: 'trial', trialEnds: clock.iso(clock.nowMs() + 14 * 86400000), aiUsed: 0 });
    ['sites', 'cameras', 'incidents', 'shareLinks', 'payments', 'notifications', 'invites'].forEach((s) => store.set(s, []));
    store.set('members', [owner]);
    store.set('audit', []);
    store.update('session', (s) => ({ ...s, role: 'owner', memberId: owner.id, siteId: null }));
    store.update('prefs', (p) => ({ ...p, onboarded: false }));
  }
  if (name === 'trial_ending') {
    store.set('org', { ...store.get('org'), status: 'trial', trialEnds: clock.iso(clock.nowMs() + 2 * 86400000) });
  }
  if (name === 'expired') {
    store.set('org', { ...store.get('org'), status: 'expired' });
    store.update('sites', (list) => list.map((s) => ({ ...s, armed: false, armedUntil: null })));
  }
  if (name === 'limit_reached') {
    store.set('org', { ...store.get('org'), planId: 'starter' });
    store.update('sites', (list) => list.filter((s) => s.id === 'site-saddar'));
    store.update('cameras', (list) => list.filter((c) => ['cam-1', 'cam-2', 'cam-3', 'cam-4'].includes(c.id)));
    store.update('incidents', (list) => list.filter((i) => i.siteId === 'site-saddar' && i.cameraId !== 'cam-5'));
  }
  if (name === 'normal') store.update('prefs', (p) => ({ ...p, onboarded: true }));
}
