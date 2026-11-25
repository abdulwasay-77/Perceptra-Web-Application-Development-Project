/**
 * Fictional seed data: Al-Noor Mobile & Electronics, Saddar, Karachi
 * (Spec Appendix B and C). Demo clock starts Friday 4 December 2026, 21:44 PKT.
 * Shapes follow the Django models in Spec 7.6 (camelCase in JS).
 */

const DAY = '2026-12-04';
/** ISO time on the demo day (or `days` earlier). */
export function at(hms, days = 0) {
  const d = new Date(Date.parse(`${DAY}T${hms}+05:00`) - days * 86400000);
  const local = new Date(d.getTime() + 5 * 3600 * 1000);
  return `${local.toISOString().slice(0, 19)}+05:00`;
}

export const UX_COPY = {
  emptyDashboard: 'Four steps to your first alert: create a site, connect a camera, draw zones, check your alert email.',
  pairingCode: 'Enter this code in the Perceptra Agent on the shop PC within 15 minutes. It works once.',
  cameraAuthFailed: "The camera refused the username or password. Check the recorder's login, or try the admin account.",
  cameraUnreachable: "The agent can't reach 192.168.1.64. Is the camera on the same network as the agent PC?",
  zoneSelfIntersection: "Zone edges cross. Move a point so the shape doesn't overlap itself.",
  acknowledgeDone: "Acknowledged. Escalation stopped. Open the clip to decide if it's real.",
  falseAlarmPrompt: 'What caused this? Your answer helps Perceptra make fewer mistakes.',
  aiSummaryLabel: 'AI-generated from the detections. Check it against the clip before sharing.',
  shareLinkCreated: "Copy this link now. For security, it won't be shown again. Send the PIN separately, for example by phone.",
  planLimitReached: 'Your Starter plan allows 4 cameras. Upgrade to add more, or disable a camera first.',
  webcamLimitReached: 'Your plan allows 1 browser webcam. Upgrade to add more.',
  liveStreamLimit: 'Your plan allows 2 live streams at a time. Close another stream or upgrade.',
  stillWatching: 'Live view pauses after 15 minutes to save bandwidth.',
  expiredShareLink: 'This evidence link has expired. Please contact the organisation that shared it.',
  verificationFailed: "This file doesn't match any Perceptra evidence. It may have been edited, re-encoded or come from another system.",
  subscriptionExpired: 'Your subscription has ended, so detection is paused. Renew to switch your cameras back on. Your data is kept for 30 days.',
  webcamNeedsHttps: 'Camera access needs a secure page. Open Perceptra over HTTPS or on localhost.',
  webcamPermissionDenied: "Perceptra can't see your camera. Allow camera access in the address bar, then try again."
};

export const PLANS = [
  { id: 'trial', name: 'Trial', price: 0, period: '14 days', sites: 1, cameras: 2, streams: 1, webcams: 1, retention: 7, ai: 20 },
  { id: 'starter', name: 'Starter', price: 2500, period: 'month', sites: 1, cameras: 4, streams: 2, webcams: 1, retention: 14, ai: 100 },
  { id: 'business', name: 'Business', price: 7500, period: 'month', sites: 3, cameras: 12, streams: 4, webcams: 2, retention: 30, ai: 500, popular: true },
  { id: 'enterprise', name: 'Enterprise', price: null, period: '', sites: 'Unlimited', cameras: '50+', streams: '12+', webcams: 10, retention: 90, ai: 'Unlimited' }
];

export const ORG = {
  id: 'org-alnoor',
  name: 'Al-Noor Mobile & Electronics',
  businessType: 'Retail shop',
  phone: '+92 21 3562 8840',
  address: 'Shop 14, Abdullah Haroon Road, Saddar, Karachi',
  timezone: 'Asia/Karachi',
  planId: 'business',
  status: 'active',
  trialEnds: null,
  renewsOn: '1 Jan 2027',
  aiUsed: 142,
  trainingOptIn: false
};

export const MEMBERS = [
  { id: 'usr-hina', name: 'Hina Khan', email: 'hina@alnoor.example', role: 'owner', active: true, twoFactor: true, lastSeen: at('21:43:12') },
  { id: 'usr-ali', name: 'Ali Raza', email: 'ali@alnoor.example', role: 'manager', active: true, twoFactor: true, lastSeen: at('21:38:04') },
  { id: 'usr-bilal', name: 'Bilal Ahmed', email: 'bilal@alnoor.example', role: 'operator', active: true, twoFactor: false, lastSeen: at('21:44:00') },
  { id: 'usr-sana', name: 'Sana Iqbal', email: 'sana@alnoor.example', role: 'viewer', active: true, twoFactor: false, lastSeen: at('18:15:30') }
];

export const STAFF = { id: 'usr-usman', name: 'Usman Tariq', email: 'usman@perceptra.pk', role: 'platform_admin' };

export const INVITES = [
  { id: 'inv-201', email: 'farhan@alnoor.example', role: 'operator', by: 'Hina Khan', sentAt: at('18:10:00', 1), expiresAt: at('18:10:00', -6) }
];

export const NOTIFICATION_PREFS = {
  alertEmail: 'hina@alnoor.example',
  emailVerified: true,
  email: true,
  browser: true,
  sound: true,
  emailMin: 'high',
  browserMin: 'medium',
  quietHours: false,
  quietFrom: '23:00',
  quietTo: '07:00',
  digest: true
};

export const SITES = [
  {
    id: 'site-saddar',
    name: 'Saddar branch',
    address: 'Shop 14, Abdullah Haroon Road, Saddar, Karachi',
    timezone: 'Asia/Karachi',
    armed: true,
    armedUntil: '10:00',
    scheduleText: 'Every day 22:00–10:00',
    schedule: { days: [0, 1, 2, 3, 4, 5, 6], from: '22:00', to: '10:00' },
    escalationMinutes: 3,
    agent: { status: 'online', version: '1.0.0', host: 'ALNOOR-SADDAR-PC', cpu: 38, ram: 44, lastHeartbeat: at('21:43:54'), configVersion: 14 }
  },
  {
    id: 'site-tariq',
    name: 'Tariq Road kiosk',
    address: 'Kiosk 3, Dolmen Mall, Tariq Road, Karachi',
    timezone: 'Asia/Karachi',
    armed: false,
    armedUntil: null,
    scheduleText: 'Mon–Fri 21:00–09:00',
    schedule: { days: [0, 1, 2, 3, 4], from: '21:00', to: '09:00' },
    escalationMinutes: 3,
    agent: { status: 'offline', version: '1.0.0', host: 'ALNOOR-TARIQ-NUC', cpu: 0, ram: 0, lastHeartbeat: at('21:40:02'), configVersion: 6 }
  }
];

const DETECTORS = (overrides = {}) => ({
  weapon: { on: true, when: 'always', sensitivity: 0.55 },
  fight: { on: true, when: 'always', sensitivity: 0.55 },
  hands_up: { on: true, when: 'always', sensitivity: 0.6 },
  robbery: { on: true, when: 'always', sensitivity: 0.6 },
  intrusion: { on: true, when: 'armed', sensitivity: 0.6 },
  loitering: { on: true, when: 'armed', sensitivity: 0.5 },
  tamper: { on: true, when: 'always', sensitivity: 0.65 },
  person_down: { on: false, when: 'always', sensitivity: 0.6 },
  ...overrides
});

export const CAMERAS = [
  {
    id: 'cam-1', name: 'Entrance', siteId: 'site-saddar', source: 'rtsp', brand: 'hikvision', host: '192.168.1.61', port: 554, channel: 1, stream: 'sub',
    status: 'online', fps: 15, resolution: '1920×1080', scene: 'entrance', lastFrame: at('21:44:00'), uptime: 99.8,
    zones: [
      { id: 'zn-1', name: 'Entrance', kind: 'entrance', points: [[0.08, 0.18], [0.44, 0.18], [0.46, 0.86], [0.08, 0.86]] },
      { id: 'zn-2', name: 'Front aisle', kind: 'loitering', dwell: 120, points: [[0.48, 0.25], [0.9, 0.25], [0.92, 0.88], [0.48, 0.88]] }
    ],
    detectors: DETECTORS({ loitering: { on: true, when: 'always', sensitivity: 0.5 } })
  },
  {
    id: 'cam-2', name: 'Cash counter', siteId: 'site-saddar', source: 'rtsp', brand: 'hikvision', host: '192.168.1.62', port: 554, channel: 2, stream: 'sub',
    status: 'online', fps: 15, resolution: '1920×1080', scene: 'cash_counter_robbery', lastFrame: at('21:44:00'), uptime: 99.9,
    zones: [
      { id: 'zn-3', name: 'Counter', kind: 'cash_counter', points: [[0.14, 0.34], [0.74, 0.34], [0.78, 0.88], [0.1, 0.88]] },
      { id: 'zn-4', name: 'Wall TV', kind: 'ignore', points: [[0.76, 0.08], [0.95, 0.08], [0.95, 0.32], [0.76, 0.32]] }
    ],
    detectors: DETECTORS()
  },
  {
    id: 'cam-3', name: 'Storeroom', siteId: 'site-saddar', source: 'rtsp', brand: 'hikvision', host: '192.168.1.63', port: 554, channel: 3, stream: 'sub',
    status: 'online', fps: 12, resolution: '1280×720', scene: 'storeroom', lastFrame: at('21:44:00'), uptime: 98.4,
    zones: [{ id: 'zn-5', name: 'Storeroom', kind: 'restricted', points: [[0.12, 0.16], [0.88, 0.16], [0.9, 0.9], [0.1, 0.9]] }],
    detectors: DETECTORS({ robbery: { on: false, when: 'always', sensitivity: 0.6 }, intrusion: { on: true, when: 'always', sensitivity: 0.55 } })
  },
  {
    id: 'cam-4', name: 'Back door', siteId: 'site-saddar', source: 'rtsp', brand: 'hikvision', host: '192.168.1.64', port: 554, channel: 4, stream: 'sub',
    status: 'offline', fps: 0, resolution: '1920×1080', scene: 'offline', lastFrame: at('20:15:09'), offlineSince: at('20:15:09'), uptime: 91.2,
    zones: [{ id: 'zn-6', name: 'Back door', kind: 'restricted', points: [[0.2, 0.15], [0.8, 0.15], [0.8, 0.9], [0.2, 0.9]] }],
    detectors: DETECTORS()
  },
  {
    id: 'cam-5', name: 'Counter webcam', siteId: 'site-saddar', source: 'webcam', brand: 'webcam', host: '', port: null, channel: null, stream: null,
    status: 'online', fps: 8, resolution: '1280×720', scene: 'webcam', lastFrame: at('21:44:00'), uptime: 100,
    zones: [], detectors: DETECTORS({ loitering: { on: false, when: 'armed', sensitivity: 0.5 } })
  },
  {
    id: 'cam-6', name: 'Kiosk counter', siteId: 'site-tariq', source: 'rtsp', brand: 'dahua', host: '192.168.2.61', port: 554, channel: 1, stream: 'sub',
    status: 'offline', fps: 0, resolution: '1920×1080', scene: 'offline', lastFrame: at('21:40:02'), offlineSince: at('21:40:02'), uptime: 96.5,
    zones: [], detectors: DETECTORS()
  }
];

export const FALSE_ALARM_REASONS = [
  { id: 'shadow_reflection', label: 'Shadow or reflection' },
  { id: 'object_misread', label: 'Object misread' },
  { id: 'play_sport', label: 'Play or sport' },
  { id: 'staff_activity', label: 'Staff activity' },
  { id: 'test', label: 'Test' },
  { id: 'other', label: 'Other' }
];

const FEATURED = [
  {
    id: 'INC-0042', title: 'Possible robbery', eventType: 'robbery', level: 'critical', status: 'new',
    cameraId: 'cam-2', siteId: 'site-saddar', detectedAt: at('21:42:07'), rule: 'R-ROB-2', confidence: 81,
    secondary: { rule: 'R-HUP-1', confidence: 88, label: 'Hands-up pose' }, people: 2, zone: 'Counter',
    weapon: 'pistol', assignee: null, ackBy: null, legalHold: false, scene: 'cash_counter_robbery',
    clip: { ready: true, duration: 10, sha256: '9c0e8f4a2d7b1e6c5a3f0987d6e5c4b3a2f1e0d9c8b7a6f5e4d3c2b1a09841b2' },
    snapshots: [
      { at: at('21:42:05'), label: 'Before', sha256: '4a71d2e9c0b8a7f6e5d4c3b2a1f0e9d8c7b6a5f4e3d2c1b0a9f8e7d6c5b48f03' },
      { at: at('21:42:07'), label: 'Detection', sha256: '9c0ed1a2b3c4d5e6f708192a3b4c5d6e7f8091a2b3c4d5e6f7a8b9c0d1e241b2' },
      { at: at('21:42:09'), label: 'Hands up', sha256: 'd29b0a1b2c3d4e5f60718293a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f110e4' }
    ],
    aiSummary: null,
    escalation: { dueAt: at('21:45:07'), count: 0 },
    notes: [],
    timeline: [
      { at: at('21:42:07'), text: 'Opened by detection (critical, R-ROB-2, 81%)', by: 'System' },
      { at: at('21:42:08'), text: 'Email sent to Hina, Ali and Bilal', by: 'Notifier' },
      { at: at('21:42:09'), text: 'Hands-up pose added (R-HUP-1, 88%)', by: 'System' },
      { at: at('21:42:15'), text: 'Clip ready · SHA-256 9c0e…41b2', by: 'Agent 1.0.0' }
    ]
  },
  {
    id: 'INC-0041', title: 'Weapon detected (knife)', eventType: 'weapon', level: 'high', status: 'investigating',
    cameraId: 'cam-1', siteId: 'site-saddar', detectedAt: at('19:05:41'), rule: 'R-WPN-1', confidence: 86, people: 2, zone: 'Entrance',
    weapon: 'knife', assignee: 'Ali Raza', ackBy: 'Ali Raza', ackAt: at('19:06:12'), legalHold: true, scene: 'entrance_weapon',
    clip: { ready: true, duration: 12, sha256: '4b7a1e2f9081c3d5e6f7a8b9c0d1e2f3a4b5c6d7e8f90123456789abcdef1104' },
    snapshots: [{ at: at('19:05:41'), label: 'Detection', sha256: '4b7a91c2d3e4f5061728394a5b6c7d8e9f00112233445566778899aabbcc1104' }],
    aiSummary: 'At 19:05:41 Perceptra detected a person holding a knife in the Entrance zone, with 2 people in view (high, 86%). Ali Raza acknowledged it 31 seconds later.',
    escalation: { dueAt: null, count: 0 },
    notes: [{ by: 'Ali Raza', at: at('19:07:20'), text: 'Vendor unpacking display cartons near the door. Checking with staff.' }],
    timeline: [
      { at: at('19:05:41'), text: 'Opened by detection (high, R-WPN-1, 86%)', by: 'System' },
      { at: at('19:06:12'), text: 'Acknowledged (31 s)', by: 'Ali Raza' },
      { at: at('19:07:20'), text: 'Investigating · note added', by: 'Ali Raza' },
      { at: at('19:08:02'), text: 'Legal hold placed', by: 'Hina Khan' }
    ]
  },
  {
    id: 'INC-0040', title: 'Camera offline', eventType: 'camera_offline', level: 'medium', status: 'acknowledged',
    cameraId: 'cam-3', siteId: 'site-saddar', detectedAt: at('21:40:12'), rule: 'R-OFF-1', confidence: 100, people: 0, zone: '—',
    assignee: 'Bilal Ahmed', ackBy: 'Bilal Ahmed', ackAt: at('21:40:48'), legalHold: false, scene: 'storeroom',
    clip: { ready: false, duration: 0, sha256: null }, snapshots: [],
    aiSummary: null, escalation: { dueAt: null, count: 0 }, notes: [],
    timeline: [
      { at: at('21:40:12'), text: 'Stream lost for 18 s', by: 'System' },
      { at: at('21:40:48'), text: 'Acknowledged', by: 'Bilal Ahmed' },
      { at: at('21:41:00'), text: 'Camera back online', by: 'Agent 1.0.0' }
    ]
  },
  {
    id: 'INC-0039', title: 'Loitering in front aisle', eventType: 'loitering', level: 'low', status: 'acknowledged',
    cameraId: 'cam-1', siteId: 'site-saddar', detectedAt: at('17:20:13'), rule: 'R-LOI-1', confidence: 79, people: 1, zone: 'Front aisle',
    assignee: 'Ali Raza', ackBy: 'Ali Raza', ackAt: at('17:21:05'), legalHold: false, scene: 'entrance',
    clip: { ready: true, duration: 10, sha256: '3a91f002c8b7d6e5f4a3b2c1d0e9f8a7b6c5d4e3f2a1b0c9d8e7f6a5b4c32219' }, snapshots: [],
    aiSummary: null, escalation: { dueAt: null, count: 0 }, notes: [],
    timeline: [
      { at: at('17:20:13'), text: 'Person in Front aisle for 134 s (limit 120 s)', by: 'System' },
      { at: at('17:21:05'), text: 'Acknowledged', by: 'Ali Raza' }
    ]
  },
  {
    id: 'INC-0038', title: 'Camera view blocked', eventType: 'tamper', level: 'medium', status: 'resolved',
    cameraId: 'cam-3', siteId: 'site-saddar', detectedAt: at('15:02:55'), rule: 'R-TMP-1', confidence: 92, people: 1, zone: 'Storeroom',
    assignee: 'Bilal Ahmed', ackBy: 'Bilal Ahmed', ackAt: at('15:04:10'), falseAlarmReason: 'staff_activity',
    resolutionNote: 'Stock clerk carried a tall carton past the lens.', legalHold: false, scene: 'storeroom',
    clip: { ready: true, duration: 6, sha256: '8f00e1d2c3b4a5968778695a4b3c2d1e0f9e8d7c6b5a4938271605f4e3d21008' }, snapshots: [],
    aiSummary: null, escalation: { dueAt: null, count: 0 }, notes: [],
    timeline: [
      { at: at('15:02:55'), text: 'View blocked for 4 s', by: 'System' },
      { at: at('15:04:10'), text: 'Acknowledged', by: 'Bilal Ahmed' },
      { at: at('15:06:00'), text: 'Resolved: staff restocking', by: 'Bilal Ahmed' }
    ]
  }
];

const HISTORY_TEMPLATES = [
  ['Loitering in front aisle', 'loitering', 'cam-1', 'low', 'R-LOI-1', 'resolved', null],
  ['Object misread as pistol', 'weapon', 'cam-2', 'high', 'R-WPN-1', 'false_alarm', 'object_misread'],
  ['After-hours motion in storeroom', 'intrusion', 'cam-3', 'high', 'R-INT-1', 'confirmed', null],
  ['Glass door reflection', 'intrusion', 'cam-1', 'low', 'R-INT-1', 'false_alarm', 'shadow_reflection'],
  ['Shoving near counter', 'fight', 'cam-2', 'high', 'R-FGT-1', 'resolved', null],
  ['Camera view blocked', 'tamper', 'cam-3', 'medium', 'R-TMP-1', 'false_alarm', 'staff_activity'],
  ['Agent offline', 'agent_offline', 'cam-6', 'high', 'R-AGT-1', 'resolved', null],
  ['Hands-up drill', 'robbery', 'cam-2', 'critical', 'R-HUP-1', 'false_alarm', 'test'],
  ['Back door motion after 23:00', 'intrusion', 'cam-4', 'high', 'R-INT-1', 'resolved', null],
  ['Horseplay outside entrance', 'fight', 'cam-1', 'high', 'R-FGT-1', 'false_alarm', 'play_sport']
];

function history() {
  const list = [];
  for (let n = 37; n >= 8; n -= 1) {
    const [title, eventType, cameraId, level, rule, status, reason] = HISTORY_TEMPLATES[(37 - n) % HISTORY_TEMPLATES.length];
    const days = Math.floor((37 - n) * 0.95) + 1;
    const hms = `${String(10 + (n % 13)).padStart(2, '0')}:${String((n * 7) % 60).padStart(2, '0')}:${String((n * 13) % 60).padStart(2, '0')}`;
    const by = n % 2 ? 'Bilal Ahmed' : 'Ali Raza';
    const hex = (v) => v.toString(16).padStart(4, '0');
    list.push({
      id: `INC-${String(n).padStart(4, '0')}`, title, eventType, level, status,
      cameraId, siteId: cameraId === 'cam-6' ? 'site-tariq' : 'site-saddar',
      detectedAt: at(hms, days), rule, confidence: 64 + ((n * 5) % 31), people: (n % 3) + 1,
      zone: cameraId === 'cam-2' ? 'Counter' : 'Entrance',
      assignee: by, ackBy: by, ackAt: new Date(Date.parse(at(hms, days)) + (18 + ((n * 7) % 50)) * 1000).toISOString(), falseAlarmReason: reason,
      resolutionNote: status === 'resolved' ? 'Reviewed the clip; area clear.' : null, legalHold: false,
      scene: cameraId === 'cam-2' ? 'cash_counter_robbery' : cameraId === 'cam-3' ? 'storeroom' : 'entrance',
      clip: { ready: true, duration: 10, sha256: `${hex(n * 213)}a1b2c3d4e5f60718293a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b${hex(n * 97)}` },
      snapshots: [], aiSummary: null, escalation: { dueAt: null, count: 0 }, notes: [],
      timeline: [
        { at: at(hms, days), text: `Opened by detection (${level}, ${rule})`, by: 'System' },
        { at: at(hms, days), text: status === 'false_alarm' ? 'Marked false alarm' : `Marked ${status}`, by }
      ]
    });
  }
  return list;
}

export const INCIDENTS = [...FEATURED, ...history()];

export const SHARE_LINKS = [
  { id: 'sh-901', incidentId: 'INC-0041', recipient: 'Preedy Police Station', token: 'ev_4b7a1e2f9081', pin: '4826', createdBy: 'Hina Khan', createdAt: at('19:15:00'), expiresAt: at('19:15:00', -7), views: 1, status: 'active' },
  { id: 'sh-884', incidentId: 'INC-0041', recipient: 'Insurance assessor', token: 'ev_77c1d0aa21f4', pin: null, createdBy: 'Ali Raza', createdAt: at('12:00:00', 9), expiresAt: at('12:00:00', 2), views: 3, status: 'expired' }
];

export const PAYMENTS = [
  { id: 'INV-2026-12', date: at('09:00:00', 3), plan: 'Business', amount: 7500, method: 'Card •••• 4821', status: 'paid' },
  { id: 'INV-2026-11', date: at('09:00:00', 33), plan: 'Business', amount: 7500, method: 'Card •••• 4821', status: 'paid' },
  { id: 'INV-2026-10', date: at('09:00:00', 64), plan: 'Starter', amount: 2500, method: 'JazzCash', status: 'paid' }
];

export const AUDIT = [
  { id: 'aud-108', at: at('19:15:00'), actor: 'Hina Khan', action: 'share_link.created', target: 'INC-0041', ip: '119.160.98.42' },
  { id: 'aud-107', at: at('21:40:48'), actor: 'Bilal Ahmed', action: 'incident.acknowledged', target: 'INC-0040', ip: '119.160.98.45' },
  { id: 'aud-106', at: at('19:08:02'), actor: 'Hina Khan', action: 'incident.legal_hold', target: 'INC-0041', ip: '119.160.98.42' },
  { id: 'aud-105', at: at('19:06:12'), actor: 'Ali Raza', action: 'incident.acknowledged', target: 'INC-0041', ip: '119.160.98.43' },
  { id: 'aud-104', at: at('14:22:19'), actor: 'Ali Raza', action: 'camera.zones_updated', target: 'Cash counter', ip: '119.160.98.43' },
  { id: 'aud-103', at: at('22:30:00', 1), actor: 'Scheduler', action: 'site.armed', target: 'Saddar branch', ip: '—' },
  { id: 'aud-102', at: at('11:14:05', 2), actor: 'Hina Khan', action: 'member.invited', target: 'sana@alnoor.example', ip: '119.160.98.42' },
  { id: 'aud-101', at: at('10:02:44', 3), actor: 'Hina Khan', action: 'plan.changed', target: 'Starter → Business', ip: '119.160.98.42' }
];

export const SESSIONS = [
  { id: 'ses-1', device: 'Chrome · Windows', place: 'Karachi', current: true, lastSeen: at('21:44:00') },
  { id: 'ses-2', device: 'Chrome · Android', place: 'Karachi', current: false, lastSeen: at('21:30:00') },
  { id: 'ses-3', device: 'Firefox · Guard PC', place: 'Saddar', current: false, lastSeen: at('19:40:00') }
];

export const USER_ORGS = [
  { id: 'org-alnoor', name: 'Al-Noor Mobile & Electronics', role: 'owner' },
  { id: 'org-alnoor-wh', name: 'Al-Noor Warehouse', role: 'manager' }
];

export const DISCOVERED = [
  { id: 'dd-1', ip: '192.168.1.65', manufacturer: 'Hikvision', model: 'DS-2CD1043G0-I', brand: 'hikvision', added: false },
  { id: 'dd-2', ip: '192.168.1.66', manufacturer: 'Dahua', model: 'IPC-HFW1230S', brand: 'dahua', added: false },
  { id: 'dd-3', ip: '192.168.1.62', manufacturer: 'Hikvision', model: 'DS-2CD2143G2-I', brand: 'hikvision', added: true }
];

export const MODELS = {
  action: [
    { version: '2.0.0-rc1', arch: 'ST-GCN-lite', status: 'shadow', f1: 0.90, precision: 0.91, recall: 0.89, fpd: 0.42, latency: 19, sha256: 'b81f0c2e9d7a6b5c4d3e2f1a0b9c8d7e6f5a4b3c2d1e0f9a8b7c6d5e4f3a2b1c', uploaded: at('16:40:00', 2) },
    { version: '1.0.0', arch: 'BiGRU + attention', status: 'active', f1: 0.87, precision: 0.88, recall: 0.86, fpd: 0.68, latency: 26, sha256: '5e2d1c0b9a8f7e6d5c4b3a291807f6e5d4c3b2a19f8e7d6c5b4a39281706f5e4', uploaded: at('11:20:00', 50) },
    { version: '0.9.0', arch: '1D-CNN', status: 'retired', f1: 0.81, precision: 0.83, recall: 0.79, fpd: 1.15, latency: 22, sha256: '0a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f9', uploaded: at('09:00:00', 125) }
  ],
  pose: [
    { version: '1.2.0', arch: 'YOLOv8n-Pose INT8', status: 'active', f1: 0.92, precision: 0.93, recall: 0.91, fpd: 0.2, latency: 38, sha256: 'c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2', uploaded: at('14:00:00', 24) }
  ],
  weapon: [
    { version: '1.4.1', arch: 'YOLOv8s pistol/knife', status: 'active', f1: 0.89, precision: 0.91, recall: 0.87, fpd: 0.35, latency: 54, sha256: 'e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4', uploaded: at('18:15:00', 16) }
  ]
};

export const SHADOW = {
  version: '2.0.0-rc1',
  agreement: 97.9,
  windows: 18420,
  alertDelta: { fewer: 6, more: 2 },
  cameras: ['cam-2', 'cam-3'],
  classes: ['normal', 'fight', 'robbery', 'loitering'],
  matrix: [
    [17602, 38, 12, 61],
    [21, 214, 3, 2],
    [9, 4, 132, 1],
    [44, 1, 0, 276]
  ],
  f1: { active: [0.99, 0.84, 0.86, 0.79], shadow: [0.99, 0.88, 0.89, 0.84] },
  disagreements: [
    { id: 'dg-1', at: at('20:11:04'), camera: 'Cash counter', active: 'robbery', shadow: 'normal' },
    { id: 'dg-2', at: at('18:42:19'), camera: 'Storeroom', active: 'loitering', shadow: 'normal' },
    { id: 'dg-3', at: at('16:05:50'), camera: 'Cash counter', active: 'normal', shadow: 'fight' }
  ]
};

export const LABEL_QUEUE = [
  { id: 'lbl-301', org: 'Khyber Pharmacy', camera: 'Cash counter', predicted: 'robbery', confidence: 84, at: at('20:11:04'), scene: 'cash_counter_robbery', label: null },
  { id: 'lbl-302', org: 'Mehran Supermart', camera: 'Aisle 2', predicted: 'weapon', confidence: 71, at: at('18:42:19', 1), scene: 'entrance_weapon', label: null },
  { id: 'lbl-303', org: 'Khyber Pharmacy', camera: 'Front entrance', predicted: 'fight', confidence: 89, at: at('22:05:50', 2), scene: 'entrance', label: null },
  { id: 'lbl-304', org: 'Mehran Supermart', camera: 'Storeroom', predicted: 'loitering', confidence: 66, at: at('03:12:40', 2), scene: 'storeroom', label: null }
];
export const LABELS = ['normal', 'fight', 'robbery', 'weapon', 'loitering', 'false_alarm'];

export const PLATFORM_ORGS = [
  { id: 'org-alnoor', name: 'Al-Noor Mobile & Electronics', city: 'Karachi', plan: 'Business', camerasOnline: 4, cameras: 6, alerts7d: 23, aiCalls: 142, tokens: 61200, status: 'active' },
  { id: 'org-khyber', name: 'Khyber Pharmacy', city: 'Peshawar', plan: 'Business', camerasOnline: 11, cameras: 12, alerts7d: 31, aiCalls: 310, tokens: 133800, status: 'active' },
  { id: 'org-mehran', name: 'Mehran Supermart', city: 'Hyderabad', plan: 'Starter', camerasOnline: 4, cameras: 4, alerts7d: 12, aiCalls: 64, tokens: 27500, status: 'active' },
  { id: 'org-chenab', name: 'Chenab Jewellers', city: 'Faisalabad', plan: 'Trial', camerasOnline: 2, cameras: 2, alerts7d: 3, aiCalls: 14, tokens: 6100, status: 'trial' },
  { id: 'org-indus', name: 'Indus Mobile Hub', city: 'Lahore', plan: 'Starter', camerasOnline: 0, cameras: 3, alerts7d: 0, aiCalls: 0, tokens: 0, status: 'suspended' }
];

export const FAILED_JOBS = [
  { id: 'job-1', at: at('21:31:10'), task: 'alerts.dispatch_notifications', org: 'Khyber Pharmacy', error: 'SMTP timeout (retried 2×)' },
  { id: 'job-2', at: at('20:02:44'), task: 'incidents.build_report', org: 'Mehran Supermart', error: 'WeasyPrint font missing' }
];

/** Demo evidence used on the share portal and the verify page. */
export const SAMPLE_FILE = { name: 'evidence-sample.jpg', sha256: '363960608f082693c70633ebb9e1ec9b0d30a46b621c80de911e862bdc1c43bc', incidentId: 'INC-0042' };
