/**
 * Perceptra Phase 1 — Web Audio API Alert Tones & Browser Notifications (F-06, Section 9.1)
 * Rules from Section 9.1:
 * - Critical: repeats every 10 s until acknowledged
 * - High: plays once
 * - Medium and low: never make a sound ("Calm by default")
 * - Browser Notification for high & critical alerts if permission granted
 */

import { getState } from './store.js';

let audioCtx = null;
let criticalLoopTimer = null;

function getAudioContext() {
  if (audioCtx) return audioCtx;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  try {
    audioCtx = new Ctx();
    return audioCtx;
  } catch {
    return null;
  }
}

function playToneSequence(notes) {
  if (!getState().soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;
    notes.forEach(({ freq, startOffset, duration, gainVal }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(gainVal || 0.14, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration);
    });
  } catch {
    // Ignore autoplay restrictions before user gesture
  }
}

/**
 * Stop any repeating critical alert sound loop.
 */
export function stopCriticalAlertSound() {
  if (criticalLoopTimer) {
    window.clearInterval(criticalLoopTimer);
    criticalLoopTimer = null;
  }
}

/**
 * Play alert sound according to threat level (Section 9.1).
 * @param {'critical'|'high'|'medium'|'low'} level
 */
export function playAlertSound(level) {
  const key = String(level || 'low').toLowerCase();
  if (!getState().soundEnabled) return;

  // Medium and low alerts NEVER make a sound (Section 6.1 & 9.1)
  if (key === 'low' || key === 'medium') return;

  if (key === 'high') {
    playToneSequence([
      { freq: 587.33, startOffset: 0, duration: 0.18, gainVal: 0.14 },
      { freq: 783.99, startOffset: 0.2, duration: 0.24, gainVal: 0.14 }
    ]);
    return;
  }

  if (key === 'critical') {
    const playCriticalPulse = () => {
      if (!getState().soundEnabled) {
        stopCriticalAlertSound();
        return;
      }
      playToneSequence([
        { freq: 880, startOffset: 0, duration: 0.16, gainVal: 0.18 },
        { freq: 659.25, startOffset: 0.18, duration: 0.18, gainVal: 0.18 },
        { freq: 880, startOffset: 0.38, duration: 0.22, gainVal: 0.18 }
      ]);
    };

    playCriticalPulse();
    stopCriticalAlertSound();
    criticalLoopTimer = window.setInterval(playCriticalPulse, 10000);
  }
}

/**
 * Request Browser Notification permission from the user.
 * @returns {Promise<string>}
 */
export async function requestBrowserNotificationPermission() {
  if (!('Notification' in window)) return 'unsupported';
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission || 'default';
  }
}

/**
 * Dispatch a native Browser Notification for high and critical alerts (Section 9.1).
 * @param {{ level: string, event: string, camera: string, time: string, url?: string }} alertObj
 */
export function sendBrowserAlertNotification(alertObj) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const level = String(alertObj.level || '').toLowerCase();
  if (level !== 'critical' && level !== 'high') return;

  try {
    const label = level === 'critical' ? 'Critical' : 'High';
    const notif = new Notification(`${alertObj.event} · ${alertObj.camera}`, {
      body: `${label} · ${alertObj.time} · Click to open`,
      tag: alertObj.id || 'perceptra-alert'
    });
    if (alertObj.url) {
      notif.addEventListener('click', () => {
        window.focus();
        window.location.href = alertObj.url;
      });
    }
  } catch {
    // Ignore notification errors in restricted contexts
  }
}
