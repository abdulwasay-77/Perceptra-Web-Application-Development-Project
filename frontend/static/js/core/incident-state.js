/**
 * Incident state machine (Spec 6.6, Table 59; BR-17).
 * Only these transitions exist; the UI shows only valid buttons.
 */

export const TRANSITIONS = {
  new: [
    { to: 'acknowledged', label: 'Acknowledge', icon: 'check2-circle', tone: 'btn-pc' },
    { to: 'false_alarm', label: 'False alarm', icon: 'bell-slash', tone: 'btn-pc-tint', needs: 'reason' }
  ],
  acknowledged: [
    { to: 'investigating', label: 'Investigate', icon: 'search', tone: 'btn-pc' },
    { to: 'confirmed', label: 'Confirm', icon: 'shield-check', tone: 'btn-pc-confirm' },
    { to: 'false_alarm', label: 'False alarm', icon: 'bell-slash', tone: 'btn-pc-tint', needs: 'reason' }
  ],
  investigating: [
    { to: 'confirmed', label: 'Confirm', icon: 'shield-check', tone: 'btn-pc-confirm' },
    { to: 'false_alarm', label: 'False alarm', icon: 'bell-slash', tone: 'btn-pc-tint', needs: 'reason' }
  ],
  confirmed: [
    { to: 'resolved', label: 'Resolve', icon: 'check2-all', tone: 'btn-pc-confirm', needs: 'note' }
  ],
  false_alarm: [
    { to: 'resolved', label: 'Resolve', icon: 'check2-all', tone: 'btn-pc-tint' }
  ],
  resolved: [
    { to: 'investigating', label: 'Reopen', icon: 'arrow-counterclockwise', tone: 'btn-pc-tint', perm: 'incident.assign' }
  ]
};

export function allowed(from, to) {
  return (TRANSITIONS[from] || []).some((t) => t.to === to);
}

export function actionsFor(incident, can) {
  return (TRANSITIONS[incident.status] || []).filter((t) => can(t.perm || 'incident.handle'));
}

export const OPEN_STATUSES = ['new', 'acknowledged', 'investigating'];
