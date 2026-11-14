/**
 * Perceptra Phase 1 — Incident Lifecycle State Machine (F-05, Spec 6.6 & Section 7.2)
 * States: new -> acknowledged -> investigating -> confirmed / false_alarm -> resolved
 */

import { can } from './permissions.js';
import { getCurrentMember, updateIncident, addAuditLogEntry } from './store.js';
import { formatTime24 } from './format.js';

export const INCIDENT_TRANSITIONS = {
  new: [
    {
      to: 'acknowledged',
      action: 'acknowledge',
      label: 'Acknowledge',
      btnClass: 'btn-pc',
      icon: 'bi-check2-circle',
      perm: 'incident.act'
    },
    {
      to: 'false_alarm',
      action: 'false_alarm',
      label: 'Mark false alarm',
      btnClass: 'btn-pc-tint',
      icon: 'bi-bell-slash',
      requiresReason: true,
      perm: 'incident.act'
    }
  ],
  acknowledged: [
    {
      to: 'investigating',
      action: 'investigate',
      label: 'Investigate',
      btnClass: 'btn-pc-tint',
      icon: 'bi-search',
      perm: 'incident.act'
    },
    {
      to: 'confirmed',
      action: 'confirm',
      label: 'Confirm threat',
      btnClass: 'btn-pc-confirm',
      icon: 'bi-shield-check',
      perm: 'incident.act'
    },
    {
      to: 'false_alarm',
      action: 'false_alarm',
      label: 'Mark false alarm',
      btnClass: 'btn-pc-tint',
      icon: 'bi-bell-slash',
      requiresReason: true,
      perm: 'incident.act'
    }
  ],
  investigating: [
    {
      to: 'confirmed',
      action: 'confirm',
      label: 'Confirm threat',
      btnClass: 'btn-pc-confirm',
      icon: 'bi-shield-check',
      perm: 'incident.act'
    },
    {
      to: 'false_alarm',
      action: 'false_alarm',
      label: 'Mark false alarm',
      btnClass: 'btn-pc-tint',
      icon: 'bi-bell-slash',
      requiresReason: true,
      perm: 'incident.act'
    }
  ],
  confirmed: [
    {
      to: 'resolved',
      action: 'resolve',
      label: 'Resolve incident',
      btnClass: 'btn-pc-confirm',
      icon: 'bi-check2-all',
      requiresNote: true,
      perm: 'incident.act'
    }
  ],
  false_alarm: [
    {
      to: 'resolved',
      action: 'resolve_false_alarm',
      label: 'Close & Resolve',
      btnClass: 'btn-pc-tint',
      icon: 'bi-check2-all',
      perm: 'incident.act'
    }
  ],
  resolved: [
    {
      to: 'investigating',
      action: 'reopen',
      label: 'Reopen incident',
      btnClass: 'btn-pc-tint',
      icon: 'bi-arrow-counterclockwise',
      perm: 'incident.assign' // Managers & Owners only (within 7 days)
    }
  ]
};

/**
 * Return the list of valid transition descriptors for the given incident and role.
 * @param {object} incident
 * @param {string} role
 * @returns {Array<object>}
 */
export function getAllowedIncidentActions(incident, role) {
  if (!incident) return [];
  const transitions = INCIDENT_TRANSITIONS[incident.status] || [];
  return transitions.filter((t) => can(role, t.perm));
}

/**
 * Execute an incident status transition, updating the store and appending a timeline entry.
 * @param {string} incidentId
 * @param {string} targetStatus
 * @param {{ reason?: string, note?: string, nowTime?: string }} [options]
 * @returns {object|null}
 */
export function transitionIncident(incidentId, targetStatus, options = {}) {
  const actor = getCurrentMember();
  const timeStr = options.nowTime || formatTime24(new Date());

  const updated = updateIncident(incidentId, (inc) => {
    const next = { ...inc };
    const prevStatus = inc.status;
    next.status = targetStatus;

    if (prevStatus === 'new' && (targetStatus === 'acknowledged' || targetStatus === 'false_alarm')) {
      next.acknowledgedBy = actor.name;
    }

    if (targetStatus === 'acknowledged') {
      next.statusLabel = `Acknowledged · ${actor.name.split(' ')[0]}`;
    } else if (targetStatus === 'investigating') {
      next.statusLabel = `Investigating · ${actor.name.split(' ')[0]}`;
    } else if (targetStatus === 'confirmed') {
      next.statusLabel = 'Confirmed';
    } else if (targetStatus === 'false_alarm') {
      next.statusLabel = 'False alarm';
      next.falseAlarmReason = options.reason || 'other';
    } else if (targetStatus === 'resolved') {
      next.statusLabel = 'Resolved';
      if (options.note) {
        next.resolutionNote = options.note;
      }
    }

    const timeline = Array.isArray(next.timeline) ? [...next.timeline] : [];
    let entryText = `Status changed to ${next.statusLabel} by ${actor.name}`;
    if (targetStatus === 'acknowledged') {
      entryText = `Acknowledged by ${actor.name}. Escalation stopped.`;
    } else if (targetStatus === 'false_alarm') {
      entryText = `Marked as false alarm (${options.reason || 'other'}) by ${actor.name}${options.note ? `: ${options.note}` : ''}`;
    } else if (targetStatus === 'resolved' && options.note) {
      entryText = `Resolved by ${actor.name}: ${options.note}`;
    }

    timeline.push({
      time: timeStr,
      text: entryText,
      actor: actor.name
    });
    next.timeline = timeline;

    return next;
  });

  if (updated) {
    addAuditLogEntry({
      action: `incident.${targetStatus}`,
      target: `${incidentId} (${updated.event} · ${updated.camera})`
    });
  }

  return updated;
}
