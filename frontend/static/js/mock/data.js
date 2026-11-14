/**
 * Perceptra Phase 1 — Fictional Sample Dataset (F-05, Spec Appendix B & C, Section 7)
 * Organisation: Al-Noor Mobile & Electronics, Saddar, Karachi.
 * Demo Clock Anchor: Friday 4 December 2026, 21:44:00 PKT (Asia/Karachi, UTC+05:00).
 */

export const DEMO_NOW_ISO = '2026-12-04T21:44:00+05:00';
export const DEMO_DATE_DISPLAY = 'Friday, 4 December 2026 · 21:44 PKT';
export const SEED_VERSION = '2026-11-14-v2.0';

export const UX_COPY = {
  emptyDashboard:
    'Welcome to Perceptra. Four steps to your first alert: create a site, connect a camera (webcam or agent), draw zones, check your alert email.',
  pairingCode:
    'Enter this code in the Perceptra Agent on the shop PC within 15 minutes: K7Q4-M2XD. It works once.',
  agentOffline:
    'The agent at Saddar branch has been offline since 21:40. Check that the shop PC is on and connected to the internet.',
  agentOfflineTariq:
    'The agent at Tariq Road kiosk has been offline since 21:40. Check that the shop PC is on and connected to the internet.',
  cameraAuthFailed:
    "The camera refused the username or password. Check the recorder's login, or try the admin account.",
  cameraUnreachable:
    "The agent can't reach 192.168.1.64. Is the camera on the same network as the agent PC?",
  zoneSelfIntersection:
    "Zone edges cross. Move a point so the shape doesn't overlap itself.",
  criticalAlertBar:
    '⬣ CRITICAL · Possible robbery · Cash counter · 21:42:07 · Acknowledge',
  acknowledgeDone:
    "Acknowledged. Escalation stopped. Open the clip to decide if it's real.",
  falseAlarmPrompt:
    'What caused this? Your answer helps Perceptra make fewer mistakes.',
  aiSummaryLabel:
    'AI-generated from the detections. Check it against the clip before sharing.',
  shareLinkCreated:
    "Copy this link now. For security, it won't be shown again. Send the PIN separately, for example by phone.",
  planLimitReached:
    'Your Starter plan allows 4 cameras. Upgrade to add more, or disable a camera first.',
  webcamLimitReached:
    'Your plan allows 1 browser webcam. Upgrade to add more.',
  liveStreamLimit:
    'Your plan allows 2 live streams at a time. Close another stream or upgrade.',
  stillWatching:
    'Still watching? Live view pauses after 15 minutes to save bandwidth.',
  expiredShareLink:
    'This evidence link has expired. Please contact the organisation that shared it.',
  verificationFailed:
    "This file doesn't match any Perceptra evidence. It may have been edited, re-encoded or come from another system.",
  subscriptionExpired:
    'Your subscription has ended, so detection is paused. Renew to switch your cameras back on. Your data is kept for 30 days.',
  webcamNeedsHttps:
    'Your browser only allows camera access on secure pages. Open Perceptra over HTTPS, or on this computer at localhost.',
  webcamPermissionDenied:
    "Perceptra can't see your camera. Allow camera access in the browser's address bar, then try again."
};

export const ORGANISATION = {
  id: 'org-alnoor',
  name: 'Al-Noor Mobile & Electronics',
  slug: 'alnoor-electronics',
  city: 'Karachi',
  location: 'Saddar, Karachi',
  address: 'Shop 14, Abdullah Haroon Road, Saddar, Karachi 74400',
  timezone: 'Asia/Karachi',
  planId: 'business',
  planName: 'Business',
  planPricePkr: 7500,
  status: 'active',
  trialDaysLeft: 0,
  retentionDays: 30,
  escalationWaitMinutes: 3,
  trainingDataOptIn: false,
  camerasUsed: 4,
  camerasLimit: 12,
  sitesUsed: 2,
  sitesLimit: 3,
  liveStreamsLimit: 4,
  webcamsUsed: 1,
  webcamsLimit: 2,
  aiSummariesUsed: 142,
  aiSummariesLimit: 500,
  subscription: {
    planId: 'business',
    status: 'active',
    trialEndsAt: null,
    currentPeriodEnd: '2026-12-31'
  }
};

export const ORGANISATIONS = [
  ORGANISATION,
  {
    id: 'org-alnoor-wh',
    name: 'Al-Noor Distribution Warehouse',
    slug: 'alnoor-warehouse',
    city: 'Korangi, Karachi',
    location: 'Korangi, Karachi',
    address: 'Plot 22, Sector 15, Korangi Industrial Area, Karachi',
    timezone: 'Asia/Karachi',
    planId: 'trial',
    planName: 'Trial',
    planPricePkr: 0,
    status: 'trialing',
    trialDaysLeft: 14,
    retentionDays: 7,
    escalationWaitMinutes: 3,
    trainingDataOptIn: false,
    camerasUsed: 0,
    camerasLimit: 2,
    sitesUsed: 0,
    sitesLimit: 1,
    liveStreamsLimit: 1,
    webcamsUsed: 0,
    webcamsLimit: 1,
    aiSummariesUsed: 0,
    aiSummariesLimit: 20,
    subscription: {
      planId: 'trial',
      status: 'trialing',
      trialEndsAt: '2026-12-18T21:44:00+05:00',
      currentPeriodEnd: '2026-12-18'
    }
  }
];

export const USERS = [
  {
    id: 'usr-hina',
    name: 'Hina Khan',
    initials: 'HK',
    title: 'Managing Director',
    email: 'hina@alnoor.example',
    phone: '+92 300 8214401',
    twoFactorEnabled: true,
    isStaff: false,
    browserNotifications: true,
    soundEnabled: true,
    dailyDigest: true
  },
  {
    id: 'usr-ali',
    name: 'Ali Raza',
    initials: 'AR',
    title: 'Branch Security Manager',
    email: 'ali@alnoor.example',
    phone: '+92 321 2491088',
    twoFactorEnabled: true,
    isStaff: false,
    browserNotifications: true,
    soundEnabled: true,
    dailyDigest: true
  },
  {
    id: 'usr-bilal',
    name: 'Bilal Ahmed',
    initials: 'BA',
    title: 'Night Guard (Control Room)',
    email: 'bilal@alnoor.example',
    phone: '+92 333 3901120',
    twoFactorEnabled: false,
    isStaff: false,
    browserNotifications: true,
    soundEnabled: true,
    dailyDigest: false
  },
  {
    id: 'usr-sana',
    name: 'Sana Iqbal',
    initials: 'SI',
    title: 'Senior Accountant',
    email: 'sana@alnoor.example',
    phone: '+92 345 8110294',
    twoFactorEnabled: false,
    isStaff: false,
    browserNotifications: false,
    soundEnabled: false,
    dailyDigest: true
  },
  {
    id: 'usr-usman',
    name: 'Usman Tariq',
    initials: 'UT',
    title: 'Perceptra ML & Ops Lead',
    email: 'usman@perceptra.example',
    phone: '+92 301 5550199',
    twoFactorEnabled: true,
    isStaff: true,
    browserNotifications: true,
    soundEnabled: true,
    dailyDigest: true
  }
];

export const MEMBERSHIPS = [
  {
    id: 'mem-hina-alnoor',
    userId: 'usr-hina',
    orgId: 'org-alnoor',
    role: 'owner',
    roleLabel: 'Owner',
    status: 'active',
    lastLogin: '21:43:12',
    alertEmails: 'From High',
    alertMinLevel: 'high'
  },
  {
    id: 'mem-hina-wh',
    userId: 'usr-hina',
    orgId: 'org-alnoor-wh',
    role: 'manager',
    roleLabel: 'Manager',
    status: 'active',
    lastLogin: 'Yesterday',
    alertEmails: 'From High',
    alertMinLevel: 'high'
  },
  {
    id: 'mem-ali-alnoor',
    userId: 'usr-ali',
    orgId: 'org-alnoor',
    role: 'manager',
    roleLabel: 'Manager',
    status: 'active',
    lastLogin: '21:38:04',
    alertEmails: 'From Medium',
    alertMinLevel: 'medium'
  },
  {
    id: 'mem-bilal-alnoor',
    userId: 'usr-bilal',
    orgId: 'org-alnoor',
    role: 'operator',
    roleLabel: 'Operator',
    status: 'active',
    lastLogin: '21:44:00',
    alertEmails: 'Dashboard plus email from High',
    alertMinLevel: 'high'
  },
  {
    id: 'mem-sana-alnoor',
    userId: 'usr-sana',
    orgId: 'org-alnoor',
    role: 'viewer',
    roleLabel: 'Viewer',
    status: 'active',
    lastLogin: '18:15:30',
    alertEmails: '—',
    alertMinLevel: 'none'
  }
];

export const MEMBERS = [
  {
    id: 'usr-hina',
    name: 'Hina Khan',
    initials: 'HK',
    role: 'owner',
    roleLabel: 'Owner',
    title: 'Managing Director',
    email: 'hina@alnoor.example',
    phone: '+92 300 8214401',
    alertEmails: 'From High',
    alertMinLevel: 'high',
    browserNotifications: true,
    soundEnabled: true,
    dailyDigest: true,
    twoFactorEnabled: true,
    status: 'active',
    lastActive: '21:43:12'
  },
  {
    id: 'usr-ali',
    name: 'Ali Raza',
    initials: 'AR',
    role: 'manager',
    roleLabel: 'Manager',
    title: 'Branch Security Manager',
    email: 'ali@alnoor.example',
    phone: '+92 321 2491088',
    alertEmails: 'From Medium',
    alertMinLevel: 'medium',
    browserNotifications: true,
    soundEnabled: true,
    dailyDigest: true,
    twoFactorEnabled: true,
    status: 'active',
    lastActive: '21:38:04'
  },
  {
    id: 'usr-bilal',
    name: 'Bilal Ahmed',
    initials: 'BA',
    role: 'operator',
    roleLabel: 'Operator',
    title: 'Night Guard (Control Room)',
    email: 'bilal@alnoor.example',
    phone: '+92 333 3901120',
    alertEmails: 'Dashboard plus email from High',
    alertMinLevel: 'high',
    browserNotifications: true,
    soundEnabled: true,
    dailyDigest: false,
    twoFactorEnabled: false,
    status: 'active',
    lastActive: '21:44:00'
  },
  {
    id: 'usr-sana',
    name: 'Sana Iqbal',
    initials: 'SI',
    role: 'viewer',
    roleLabel: 'Viewer',
    title: 'Senior Accountant',
    email: 'sana@alnoor.example',
    phone: '+92 345 8110294',
    alertEmails: '—',
    alertMinLevel: 'none',
    browserNotifications: false,
    soundEnabled: false,
    dailyDigest: true,
    twoFactorEnabled: false,
    status: 'active',
    lastActive: '18:15:30'
  },
  {
    id: 'usr-usman',
    name: 'Usman Tariq',
    initials: 'UT',
    role: 'platform_admin',
    roleLabel: 'Platform admin',
    title: 'Perceptra ML & Ops Lead',
    email: 'usman@perceptra.example',
    phone: '+92 301 5550199',
    alertEmails: 'Platform Ops',
    alertMinLevel: 'critical',
    browserNotifications: true,
    soundEnabled: true,
    dailyDigest: true,
    twoFactorEnabled: true,
    status: 'active',
    lastActive: '21:44:00'
  }
];

export const SITES = [
  {
    id: 'site-saddar',
    name: 'Saddar branch',
    city: 'Karachi',
    address: 'Shop 14, Abdullah Haroon Road, Saddar, Karachi',
    timezone: 'Asia/Karachi',
    agentStatus: 'online',
    agentStatusLabel: 'Agent online · v1.0.0 · CPU 38%',
    agentVersion: 'v1.0.0',
    agentCpuPct: 38,
    agentRamPct: 44,
    agentDiskFreeGb: 18.4,
    agentIp: '192.168.1.10',
    agentHostname: 'ALNOOR-SADDAR-PC',
    lastHeartbeat: '21:43:54',
    camerasOnline: 3,
    camerasTotal: 3,
    armed: true,
    armedUntil: '10:30',
    scheduleSummary: 'Every day 22:30 to 10:30; escalation 3 min',
    escalationMinutes: 3
  },
  {
    id: 'site-tariq',
    name: 'Tariq Road kiosk',
    city: 'Karachi',
    address: 'Kiosk 3, Dolmen Mall Arcade, Tariq Road, Karachi',
    timezone: 'Asia/Karachi',
    agentStatus: 'offline',
    agentStatusLabel: 'Agent offline since 21:40',
    agentVersion: 'v1.0.0',
    agentCpuPct: 0,
    agentRamPct: 0,
    agentDiskFreeGb: 11.2,
    agentIp: '192.168.2.10',
    agentHostname: 'ALNOOR-TARIQ-NUC',
    lastHeartbeat: '21:40:02',
    camerasOnline: 0,
    camerasTotal: 1,
    armed: false,
    armedUntil: '—',
    scheduleSummary: 'Disarmed',
    escalationMinutes: 3
  }
];

export const CAMERAS = [
  {
    id: 'cam-1',
    number: 1,
    name: 'Entrance',
    siteId: 'site-saddar',
    siteName: 'Saddar branch',
    sourceType: 'rtsp',
    brand: 'Hikvision',
    channel: 1,
    ip: '192.168.1.61',
    port: 554,
    rtspUrl: 'rtsp://admin:••••••@192.168.1.61:554/Streaming/Channels/102',
    resolution: '1920×1080',
    fps: 15,
    latencyMs: 138,
    uptime24hPct: 99.8,
    status: 'online',
    statusText: 'Online · 15 fps',
    alerting: false,
    scenePreset: 'entrance',
    lastFrameTime: '21:44:00',
    zonesSummary: 'Entrance (entrance); Front aisle (loiter, 120 s)',
    zones: [
      {
        id: 'zn-ent-1',
        name: 'Entrance',
        type: 'entrance',
        dwellSeconds: 0,
        color: '#38BDF8',
        points: [
          [0.08, 0.18],
          [0.44, 0.18],
          [0.46, 0.86],
          [0.08, 0.86]
        ]
      },
      {
        id: 'zn-ent-2',
        name: 'Front aisle',
        type: 'loiter',
        dwellSeconds: 120,
        color: '#F79009',
        points: [
          [0.48, 0.25],
          [0.90, 0.25],
          [0.92, 0.88],
          [0.48, 0.88]
        ]
      }
    ],
    detectors: {
      weapon: { mode: 'always', sensitivity: 0.55 },
      robbery: { mode: 'always', sensitivity: 0.60 },
      fighting: { mode: 'always', sensitivity: 0.55 },
      intrusion: { mode: 'when_armed', sensitivity: 0.60 },
      loitering: { mode: 'always', sensitivity: 0.50 },
      tamper: { mode: 'always', sensitivity: 0.65 }
    }
  },
  {
    id: 'cam-2',
    number: 2,
    name: 'Cash counter',
    siteId: 'site-saddar',
    siteName: 'Saddar branch',
    sourceType: 'rtsp',
    brand: 'Hikvision',
    channel: 2,
    ip: '192.168.1.62',
    port: 554,
    rtspUrl: 'rtsp://admin:••••••@192.168.1.62:554/Streaming/Channels/202',
    resolution: '1920×1080',
    fps: 15,
    latencyMs: 118,
    uptime24hPct: 99.9,
    status: 'online',
    statusText: 'Online · 15 fps',
    alerting: true,
    activeIncidentId: 'INC-0042',
    scenePreset: 'cash_counter_robbery',
    lastFrameTime: '21:42:07',
    zonesSummary: 'Counter (cash_counter); Wall TV (ignore)',
    zones: [
      {
        id: 'zn-cc-1',
        name: 'Counter',
        type: 'cash_counter',
        dwellSeconds: 0,
        color: '#F79009',
        points: [
          [0.14, 0.34],
          [0.74, 0.34],
          [0.78, 0.88],
          [0.10, 0.88]
        ]
      },
      {
        id: 'zn-cc-2',
        name: 'Wall TV',
        type: 'ignore',
        dwellSeconds: 0,
        color: '#94A3B8',
        points: [
          [0.76, 0.08],
          [0.95, 0.08],
          [0.95, 0.32],
          [0.76, 0.32]
        ]
      }
    ],
    detectors: {
      weapon: { mode: 'always', sensitivity: 0.55 },
      robbery: { mode: 'always', sensitivity: 0.55 },
      fighting: { mode: 'always', sensitivity: 0.55 },
      intrusion: { mode: 'when_armed', sensitivity: 0.60 },
      loitering: { mode: 'when_armed', sensitivity: 0.50 },
      tamper: { mode: 'always', sensitivity: 0.65 }
    }
  },
  {
    id: 'cam-3',
    number: 3,
    name: 'Storeroom',
    siteId: 'site-saddar',
    siteName: 'Saddar branch',
    sourceType: 'rtsp',
    brand: 'Hikvision',
    channel: 3,
    ip: '192.168.1.63',
    port: 554,
    rtspUrl: 'rtsp://admin:••••••@192.168.1.63:554/Streaming/Channels/302',
    resolution: '1280×720',
    fps: 12,
    latencyMs: 164,
    uptime24hPct: 98.4,
    status: 'online',
    statusText: 'Online · 12 fps',
    alerting: false,
    scenePreset: 'storeroom',
    lastFrameTime: '21:44:00',
    zonesSummary: 'Storeroom (restricted)',
    zones: [
      {
        id: 'zn-st-1',
        name: 'Storeroom',
        type: 'restricted',
        dwellSeconds: 0,
        color: '#F04438',
        points: [
          [0.12, 0.16],
          [0.88, 0.16],
          [0.90, 0.90],
          [0.10, 0.90]
        ]
      }
    ],
    detectors: {
      weapon: { mode: 'always', sensitivity: 0.55 },
      robbery: { mode: 'off', sensitivity: 0.55 },
      fighting: { mode: 'always', sensitivity: 0.55 },
      intrusion: { mode: 'always', sensitivity: 0.55 },
      loitering: { mode: 'always', sensitivity: 0.45 },
      tamper: { mode: 'always', sensitivity: 0.65 }
    }
  },
  {
    id: 'cam-4',
    number: 4,
    name: 'Back door',
    siteId: 'site-saddar',
    siteName: 'Saddar branch',
    sourceType: 'rtsp',
    brand: 'Hikvision',
    channel: 4,
    ip: '192.168.1.64',
    port: 554,
    rtspUrl: 'rtsp://admin:••••••@192.168.1.64:554/Streaming/Channels/402',
    resolution: '1920×1080',
    fps: 0,
    latencyMs: 0,
    uptime24hPct: 91.2,
    status: 'offline',
    statusText: 'Offline since 20:15',
    alerting: false,
    scenePreset: 'offline',
    lastFrameTime: '20:15:09',
    zonesSummary: 'Offline since 20:15',
    zones: [
      {
        id: 'zn-bd-1',
        name: 'Back alley door',
        type: 'intrusion',
        dwellSeconds: 0,
        color: '#F04438',
        points: [
          [0.20, 0.15],
          [0.80, 0.15],
          [0.80, 0.90],
          [0.20, 0.90]
        ]
      }
    ],
    detectors: {
      weapon: { mode: 'always', sensitivity: 0.55 },
      robbery: { mode: 'off', sensitivity: 0.55 },
      fighting: { mode: 'when_armed', sensitivity: 0.55 },
      intrusion: { mode: 'always', sensitivity: 0.60 },
      loitering: { mode: 'when_armed', sensitivity: 0.50 },
      tamper: { mode: 'always', sensitivity: 0.65 }
    }
  },
  {
    id: 'cam-5',
    number: 5,
    name: 'Counter webcam',
    siteId: 'site-saddar',
    siteName: 'Saddar branch',
    sourceType: 'webcam',
    brand: 'Browser webcam',
    channel: 'webcam',
    ip: 'localhost',
    port: 443,
    rtspUrl: 'wss://app.perceptra.pk/ws/webcam/cam-5/',
    resolution: '1280×720',
    fps: 8,
    latencyMs: 95,
    uptime24hPct: 100.0,
    status: 'online',
    statusText: 'Webcam · 8 fps',
    alerting: false,
    scenePreset: 'webcam',
    lastFrameTime: '21:44:00',
    zonesSummary: 'Browser webcam (webcam mode)',
    zones: [],
    detectors: {
      weapon: { mode: 'always', sensitivity: 0.55 },
      robbery: { mode: 'always', sensitivity: 0.55 },
      fighting: { mode: 'always', sensitivity: 0.55 },
      intrusion: { mode: 'when_armed', sensitivity: 0.55 },
      loitering: { mode: 'off', sensitivity: 0.50 },
      tamper: { mode: 'always', sensitivity: 0.60 }
    }
  },
  {
    id: 'cam-6',
    number: 6,
    name: 'Kiosk counter',
    siteId: 'site-tariq',
    siteName: 'Tariq Road kiosk',
    sourceType: 'rtsp',
    brand: 'Dahua',
    channel: 1,
    ip: '192.168.2.61',
    port: 554,
    rtspUrl: 'rtsp://admin:••••••@192.168.2.61:554/cam/realmonitor?channel=1&subtype=1',
    resolution: '1920×1080',
    fps: 0,
    latencyMs: 0,
    uptime24hPct: 96.5,
    status: 'offline',
    statusText: 'Agent offline since 21:40',
    alerting: false,
    scenePreset: 'offline',
    lastFrameTime: '21:40:02',
    zonesSummary: 'Kiosk front (cash_counter)',
    zones: [],
    detectors: {
      weapon: { mode: 'always', sensitivity: 0.55 },
      robbery: { mode: 'always', sensitivity: 0.55 },
      fighting: { mode: 'always', sensitivity: 0.55 },
      intrusion: { mode: 'when_armed', sensitivity: 0.60 },
      loitering: { mode: 'when_armed', sensitivity: 0.50 },
      tamper: { mode: 'always', sensitivity: 0.65 }
    }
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

export const EVENT_TYPES = [
  'weapon',
  'fight',
  'robbery',
  'intrusion',
  'loitering',
  'tamper',
  'camera offline',
  'agent offline'
];

export const RULE_IDS = [
  'R-ROB-1',
  'R-ROB-2',
  'R-ROB-3',
  'R-HUP-1',
  'R-FGT-1',
  'R-WPN-1',
  'R-INT-1',
  'R-LOI-1',
  'R-TMP-1'
];

const FEATURED_INCIDENTS = [
  {
    id: 'INC-0042',
    event: 'Possible robbery',
    eventType: 'robbery',
    cameraId: 'cam-2',
    camera: 'Cash counter',
    siteId: 'site-saddar',
    site: 'Saddar branch',
    date: '2026-12-04',
    time: '21:42:07',
    isoTime: '2026-12-04T21:42:07+05:00',
    escalationDueTime: '21:45:07',
    escalationRemainingSec: 67,
    level: 'critical',
    status: 'new',
    statusLabel: 'New',
    ruleId: 'R-ROB-2',
    confidencePct: 81,
    secondaryRuleId: 'R-HUP-1',
    secondaryConfidencePct: 88,
    peopleCount: 2,
    zoneName: 'Counter (cash_counter)',
    assignee: 'Unassigned',
    acknowledgedBy: null,
    falseAlarmReason: null,
    resolutionNote: null,
    legalHold: false,
    clipDurationSec: 10,
    sha256: '9c0e8f4a2d7b1e6c5a3f0987d6e5c4b3a2f1e0d9c8b7a6f5e4d3c2b1a09841b2',
    sha256Short: '9c0e…41b2',
    scenePreset: 'cash_counter_robbery',
    aiSummary:
      'At 21:42:07 Perceptra detected a person holding a pistol in the Cash counter zone, with 2 people in view (critical, 81%). At 21:42:09 it also detected a person raising both hands. A 10-second clip is available.',
    notes: [],
    timeline: [
      { time: '21:42:07', text: 'Opened by detection (critical, R-ROB-2, 81%)', actor: 'System' },
      { time: '21:42:08', text: 'Email sent to Hina Khan, Ali Raza, Bilal Ahmed', actor: 'Notifier' },
      { time: '21:42:09', text: 'Alert added: hands-up pose (R-HUP-1, 88%)', actor: 'System' },
      { time: '21:42:15', text: 'Evidence ready: 10-second clip, SHA-256 9c0e…41b2', actor: 'Agent v1.0.0' },
      { time: '21:42:17', text: '"Clip ready" email sent', actor: 'Notifier' },
      { time: '21:45:07', text: 'Escalation due if not acknowledged', actor: 'Scheduler' }
    ]
  },
  {
    id: 'INC-0041',
    event: 'Weapon detected (knife)',
    eventType: 'weapon',
    cameraId: 'cam-1',
    camera: 'Entrance',
    siteId: 'site-saddar',
    site: 'Saddar branch',
    date: '2026-12-04',
    time: '19:05:41',
    isoTime: '2026-12-04T19:05:41+05:00',
    level: 'high',
    status: 'investigating',
    statusLabel: 'Investigating · Ali',
    ruleId: 'R-WPN-1',
    confidencePct: 86,
    peopleCount: 2,
    zoneName: 'Entrance (entrance)',
    assignee: 'Ali Raza',
    acknowledgedBy: 'Ali Raza',
    falseAlarmReason: null,
    resolutionNote: null,
    legalHold: true,
    clipDurationSec: 12,
    sha256: '4b7a1e2f9081c3d5e6f7a8b9c0d1e2f3a4b5c6d7e8f90123456789abcdef1104',
    sha256Short: '4b7a…1104',
    scenePreset: 'entrance_weapon',
    aiSummary:
      'At 19:05:41 Perceptra detected a bladed object near the Entrance zone (high, 86%). Ali Raza acknowledged the alert at 19:06:12 and opened investigation.',
    notes: [
      {
        id: 'nt-1',
        author: 'Ali Raza',
        role: 'Manager',
        time: '19:07:20',
        text: 'Checking with counter staff — vendor was unpacking display cartons near the glass door.'
      }
    ],
    timeline: [
      { time: '19:05:41', text: 'Opened by detection (high, R-WPN-1, 86%)', actor: 'System' },
      { time: '19:05:43', text: 'Email sent to Hina Khan, Ali Raza, Bilal Ahmed', actor: 'Notifier' },
      { time: '19:06:12', text: 'Acknowledged by Ali Raza (response time 31 s)', actor: 'Ali Raza' },
      { time: '19:07:20', text: 'Status changed to Investigating · Note added by Ali Raza', actor: 'Ali Raza' }
    ]
  },
  {
    id: 'INC-0040',
    event: 'Camera offline',
    eventType: 'camera offline',
    cameraId: 'cam-3',
    camera: 'Storeroom',
    siteId: 'site-saddar',
    site: 'Saddar branch',
    date: '2026-12-04',
    time: '21:40:12',
    isoTime: '2026-12-04T21:40:12+05:00',
    level: 'medium',
    status: 'acknowledged',
    statusLabel: 'Acknowledged · Bilal',
    ruleId: 'R-TMP-1',
    confidencePct: 100,
    peopleCount: 0,
    zoneName: 'Storeroom (restricted)',
    assignee: 'Bilal Ahmed',
    acknowledgedBy: 'Bilal Ahmed',
    falseAlarmReason: null,
    resolutionNote: null,
    legalHold: false,
    clipDurationSec: 8,
    sha256: '7d12c4e89a01b2c3d4e5f60718293a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e20',
    sha256Short: '7d12…9e20',
    scenePreset: 'storeroom',
    aiSummary:
      'At 21:40:12 the RTSP stream from Storeroom dropped for 18 seconds before reconnecting. Bilal Ahmed acknowledged the alert.',
    notes: [],
    timeline: [
      { time: '21:40:12', text: 'Opened by stream monitor (medium, R-TMP-1)', actor: 'System' },
      { time: '21:40:48', text: 'Acknowledged by Bilal Ahmed', actor: 'Bilal Ahmed' }
    ]
  },
  {
    id: 'INC-0039',
    event: 'Loitering in front aisle',
    eventType: 'loitering',
    cameraId: 'cam-1',
    camera: 'Entrance',
    siteId: 'site-saddar',
    site: 'Saddar branch',
    date: '2026-12-04',
    time: '17:20:13',
    isoTime: '2026-12-04T17:20:13+05:00',
    level: 'medium',
    status: 'acknowledged',
    statusLabel: 'Acknowledged · Ali',
    ruleId: 'R-LOI-1',
    confidencePct: 79,
    peopleCount: 1,
    zoneName: 'Front aisle (loiter, 120 s)',
    assignee: 'Ali Raza',
    acknowledgedBy: 'Ali Raza',
    falseAlarmReason: null,
    resolutionNote: null,
    legalHold: false,
    clipDurationSec: 10,
    sha256: '3a91f002c8b7d6e5f4a3b2c1d0e9f8a7b6c5d4e3f2a1b0c9d8e7f6a5b4c32219',
    sha256Short: '3a91…2219',
    scenePreset: 'entrance',
    aiSummary:
      'At 17:20:13 a person remained in the Front aisle zone for 134 seconds (threshold 120 s). Acknowledged by Ali Raza.',
    notes: [],
    timeline: [
      { time: '17:20:13', text: 'Opened by loitering detector (medium, R-LOI-1, 79%)', actor: 'System' },
      { time: '17:21:05', text: 'Acknowledged by Ali Raza', actor: 'Ali Raza' }
    ]
  },
  {
    id: 'INC-0038',
    event: 'Camera view blocked 4 s',
    eventType: 'tamper',
    cameraId: 'cam-3',
    camera: 'Storeroom',
    siteId: 'site-saddar',
    site: 'Saddar branch',
    date: '2026-12-04',
    time: '15:02:55',
    isoTime: '2026-12-04T15:02:55+05:00',
    level: 'low',
    status: 'resolved',
    statusLabel: 'Resolved',
    ruleId: 'R-TMP-1',
    confidencePct: 92,
    peopleCount: 1,
    zoneName: 'Storeroom (restricted)',
    assignee: 'Bilal Ahmed',
    acknowledgedBy: 'Bilal Ahmed',
    falseAlarmReason: 'staff_activity',
    resolutionNote: 'Stock clerk carried tall carton past lens while restocking shelves.',
    legalHold: false,
    clipDurationSec: 6,
    sha256: '8f00e1d2c3b4a5968778695a4b3c2d1e0f9e8d7c6b5a4938271605f4e3d21008',
    sha256Short: '8f00…1008',
    scenePreset: 'storeroom',
    aiSummary:
      'At 15:02:55 frame luminance dropped across 88% of the Storeroom camera for 4 seconds. Resolved as routine staff restocking.',
    notes: [],
    timeline: [
      { time: '15:02:55', text: 'Opened by tamper detector (low, R-TMP-1, 92%)', actor: 'System' },
      { time: '15:04:10', text: 'Acknowledged by Bilal Ahmed', actor: 'Bilal Ahmed' },
      { time: '15:06:00', text: 'Resolved by Bilal Ahmed: Stock clerk carried tall carton past lens.', actor: 'Bilal Ahmed' }
    ]
  }
];

function buildHistoricalIncidents() {
  const templates = [
    { event: 'Loitering in front aisle', eventType: 'loitering', cameraId: 'cam-1', camera: 'Entrance', siteId: 'site-saddar', site: 'Saddar branch', level: 'medium', ruleId: 'R-LOI-1', status: 'resolved', reason: null },
    { event: 'Object misread as pistol', eventType: 'weapon', cameraId: 'cam-2', camera: 'Cash counter', siteId: 'site-saddar', site: 'Saddar branch', level: 'high', ruleId: 'R-WPN-1', status: 'false_alarm', reason: 'object_misread' },
    { event: 'After-hours motion in storeroom', eventType: 'intrusion', cameraId: 'cam-3', camera: 'Storeroom', siteId: 'site-saddar', site: 'Saddar branch', level: 'high', ruleId: 'R-INT-1', status: 'confirmed', reason: null },
    { event: 'Glass door reflection trigger', eventType: 'intrusion', cameraId: 'cam-1', camera: 'Entrance', siteId: 'site-saddar', site: 'Saddar branch', level: 'low', ruleId: 'R-INT-1', status: 'false_alarm', reason: 'shadow_reflection' },
    { event: 'Aggressive shoving near counter', eventType: 'fight', cameraId: 'cam-2', camera: 'Cash counter', siteId: 'site-saddar', site: 'Saddar branch', level: 'high', ruleId: 'R-FGT-1', status: 'resolved', reason: null },
    { event: 'Camera view blocked 3 s', eventType: 'tamper', cameraId: 'cam-3', camera: 'Storeroom', siteId: 'site-saddar', site: 'Saddar branch', level: 'low', ruleId: 'R-TMP-1', status: 'false_alarm', reason: 'staff_activity' },
    { event: 'Agent heartbeat delayed', eventType: 'agent offline', cameraId: 'cam-6', camera: 'Kiosk counter', siteId: 'site-tariq', site: 'Tariq Road kiosk', level: 'medium', ruleId: 'R-TMP-1', status: 'resolved', reason: null },
    { event: 'Hands-up drill during guard shift', eventType: 'robbery', cameraId: 'cam-2', camera: 'Cash counter', siteId: 'site-saddar', site: 'Saddar branch', level: 'critical', ruleId: 'R-HUP-1', status: 'false_alarm', reason: 'test' },
    { event: 'Back door motion after 23:00', eventType: 'intrusion', cameraId: 'cam-4', camera: 'Back door', siteId: 'site-saddar', site: 'Saddar branch', level: 'medium', ruleId: 'R-INT-1', status: 'resolved', reason: null },
    { event: 'Friendly horseplay outside entrance', eventType: 'fight', cameraId: 'cam-1', camera: 'Entrance', siteId: 'site-saddar', site: 'Saddar branch', level: 'medium', ruleId: 'R-FGT-1', status: 'false_alarm', reason: 'play_sport' }
  ];

  const list = [];
  for (let num = 37; num >= 8; num -= 1) {
    const idx = (37 - num) % templates.length;
    const tpl = templates[idx];
    const dayOffset = Math.floor((37 - num) * 0.95) + 1;
    const dt = new Date(Date.UTC(2026, 11, 4 - dayOffset, 14 + (num % 8), (num * 7) % 60, (num * 13) % 60));
    const yyyy = dt.getUTCFullYear();
    const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(dt.getUTCDate()).padStart(2, '0');
    const hh = String(dt.getUTCHours()).padStart(2, '0');
    const mi = String(dt.getUTCMinutes()).padStart(2, '0');
    const ss = String(dt.getUTCSeconds()).padStart(2, '0');
    const idStr = `INC-${String(num).padStart(4, '0')}`;
    const conf = 64 + ((num * 5) % 31);
    const shortHex = `${(num * 213).toString(16).padStart(4, '0')}…${(num * 97).toString(16).padStart(4, '0')}`;

    list.push({
      id: idStr,
      event: tpl.event,
      eventType: tpl.eventType,
      cameraId: tpl.cameraId,
      camera: tpl.camera,
      siteId: tpl.siteId,
      site: tpl.site,
      date: `${yyyy}-${mm}-${dd}`,
      time: `${hh}:${mi}:${ss}`,
      isoTime: `${yyyy}-${mm}-${dd}T${hh}:${mi}:${ss}+05:00`,
      level: tpl.level,
      status: tpl.status,
      statusLabel:
        tpl.status === 'false_alarm'
          ? 'False alarm'
          : tpl.status === 'confirmed'
            ? 'Confirmed'
            : 'Resolved',
      ruleId: tpl.ruleId,
      confidencePct: conf,
      peopleCount: (num % 3) + 1,
      zoneName: tpl.camera === 'Cash counter' ? 'Counter (cash_counter)' : 'Entrance (entrance)',
      assignee: num % 2 === 0 ? 'Ali Raza' : 'Bilal Ahmed',
      acknowledgedBy: num % 2 === 0 ? 'Ali Raza' : 'Bilal Ahmed',
      falseAlarmReason: tpl.reason,
      resolutionNote: tpl.status === 'resolved' ? 'Reviewed clip and verified area clear.' : null,
      legalHold: false,
      clipDurationSec: 10,
      sha256: `${(num * 213).toString(16).padStart(4, '0')}a1b2c3d4e5f60718293a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a${(num * 97).toString(16).padStart(4, '0')}`,
      sha256Short: shortHex,
      scenePreset: tpl.camera === 'Cash counter' ? 'cash_counter_robbery' : 'entrance',
      aiSummary: `At ${hh}:${mi}:${ss} on ${yyyy}-${mm}-${dd}, Perceptra recorded "${tpl.event}" on ${tpl.camera} (${tpl.ruleId}, ${conf}%).`,
      notes: [],
      timeline: [
        { time: `${hh}:${mi}:${ss}`, text: `Opened by detection (${tpl.level}, ${tpl.ruleId}, ${conf}%)`, actor: 'System' },
        { time: `${hh}:${String((Number(mi) + 1) % 60).padStart(2, '0')}:12`, text: `Reviewed by ${num % 2 === 0 ? 'Ali Raza' : 'Bilal Ahmed'}`, actor: num % 2 === 0 ? 'Ali Raza' : 'Bilal Ahmed' }
      ]
    });
  }
  return list;
}

export const INCIDENTS = [...FEATURED_INCIDENTS, ...buildHistoricalIncidents()];

export const PLANS = [
  {
    id: 'trial',
    name: 'Trial',
    priceDisplay: 'Rs 0 (14 days)',
    pricePkr: 0,
    sites: 1,
    cameras: 2,
    liveStreams: 1,
    retentionDays: 7,
    aiSummariesPerMonth: 20,
    browserWebcams: 1,
    badge: '14-Day Free Trial'
  },
  {
    id: 'starter',
    name: 'Starter',
    priceDisplay: 'Rs 2,500 / month',
    pricePkr: 2500,
    sites: 1,
    cameras: 4,
    liveStreams: 2,
    retentionDays: 14,
    aiSummariesPerMonth: 100,
    browserWebcams: 1,
    badge: 'Single Shop'
  },
  {
    id: 'business',
    name: 'Business',
    priceDisplay: 'Rs 7,500 / month',
    pricePkr: 7500,
    sites: 3,
    cameras: 12,
    liveStreams: 4,
    retentionDays: 30,
    aiSummariesPerMonth: 500,
    browserWebcams: 2,
    recommended: true,
    badge: 'Most Popular'
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    priceDisplay: 'Custom',
    pricePkr: null,
    sites: 'Unlimited',
    cameras: '50+',
    liveStreams: '12+',
    retentionDays: 90,
    aiSummariesPerMonth: 'Unlimited',
    browserWebcams: 10,
    badge: 'Multi-City Chains'
  }
];

export const PAYMENTS = [
  {
    id: 'INV-2026-12',
    date: '2026-12-01',
    plan: 'Business Plan (Monthly)',
    amountPkr: 'Rs 7,500',
    method: 'PayFast Pakistan · Visa •••• 4821',
    status: 'paid'
  },
  {
    id: 'INV-2026-11',
    date: '2026-11-01',
    plan: 'Business Plan (Monthly)',
    amountPkr: 'Rs 7,500',
    method: 'PayFast Pakistan · Visa •••• 4821',
    status: 'paid'
  },
  {
    id: 'INV-2026-10',
    date: '2026-10-01',
    plan: 'Starter Plan (Monthly)',
    amountPkr: 'Rs 2,500',
    method: 'JazzCash Corporate',
    status: 'paid'
  }
];

export const SHARE_LINKS = [
  {
    id: 'sh-901',
    incidentId: 'INC-0042',
    recipientLabel: 'Preedy Police Station — SHO Duty Officer',
    url: 'https://app.perceptra.pk/share/ev_9c0e8f4a2d7b',
    pinCode: '482910',
    createdBy: 'Hina Khan',
    createdAt: '2026-12-04 21:43:10',
    expiresAt: '2026-12-07 21:43:10',
    viewsUsed: 1,
    viewsLimit: 5,
    allowDownload: true,
    status: 'active'
  },
  {
    id: 'sh-884',
    incidentId: 'INC-0041',
    recipientLabel: 'Saddar Traders Association Security Committee',
    url: 'https://app.perceptra.pk/share/ev_4b7a1e2f9081',
    pinCode: '731044',
    createdBy: 'Ali Raza',
    createdAt: '2026-12-04 19:15:00',
    expiresAt: '2026-12-05 19:15:00',
    viewsUsed: 3,
    viewsLimit: 3,
    allowDownload: false,
    status: 'expired'
  }
];

export const AUDIT_LOGS = [
  {
    id: 'aud-108',
    time: '2026-12-04 21:43:10',
    actor: 'Hina Khan',
    role: 'Owner',
    action: 'share_link.created',
    target: 'INC-0042 (Preedy Police Station)',
    ip: '119.160.98.42'
  },
  {
    id: 'aud-107',
    time: '2026-12-04 21:40:48',
    actor: 'Bilal Ahmed',
    role: 'Operator',
    action: 'incident.acknowledged',
    target: 'INC-0040 (Camera offline · Storeroom)',
    ip: '119.160.98.45'
  },
  {
    id: 'aud-106',
    time: '2026-12-04 19:08:02',
    actor: 'Hina Khan',
    role: 'Owner',
    action: 'incident.legal_hold_enabled',
    target: 'INC-0041 (Weapon detected · Entrance)',
    ip: '119.160.98.42'
  },
  {
    id: 'aud-105',
    time: '2026-12-04 19:06:12',
    actor: 'Ali Raza',
    role: 'Manager',
    action: 'incident.acknowledged',
    target: 'INC-0041 (Weapon detected · Entrance)',
    ip: '119.160.98.43'
  },
  {
    id: 'aud-104',
    time: '2026-12-04 14:22:19',
    actor: 'Ali Raza',
    role: 'Manager',
    action: 'camera.zones_updated',
    target: 'Cash counter (Counter polygon)',
    ip: '119.160.98.43'
  },
  {
    id: 'aud-103',
    time: '2026-12-03 22:30:00',
    actor: 'System Scheduler',
    role: 'System',
    action: 'site.armed_scheduled',
    target: 'Saddar branch (22:30 to 10:30)',
    ip: '127.0.0.1'
  },
  {
    id: 'aud-102',
    time: '2026-12-02 11:14:05',
    actor: 'Hina Khan',
    role: 'Owner',
    action: 'member.invited',
    target: 'sana@alnoor.example (Viewer)',
    ip: '119.160.98.42'
  }
];

export const MODEL_VERSIONS = {
  action: [
    {
      version: '2.0.0-rc1',
      architecture: 'ST-GCN-lite',
      paramsM: '0.26 M',
      status: 'shadow',
      statusLabel: 'Shadow on 2 cameras',
      macroF1: 0.90,
      precision: 0.91,
      recall: 0.89,
      falsePositivePerCamDay: 0.42,
      latencyCpuMs: 19,
      uploadedAt: '2026-12-02 16:40',
      notes: 'Graph convolution over 17-keypoint tracks; 28% fewer false alarms on glass reflections.'
    },
    {
      version: '1.0.0',
      architecture: 'BiGRU + attention',
      paramsM: '0.53 M',
      status: 'active',
      statusLabel: 'Active (Production)',
      macroF1: 0.87,
      precision: 0.88,
      recall: 0.86,
      falsePositivePerCamDay: 0.68,
      latencyCpuMs: 26,
      uploadedAt: '2026-10-15 11:20',
      notes: 'Baseline temporal sequence classifier trained on 14,200 annotated clips.'
    },
    {
      version: '0.9.0',
      architecture: '1D-CNN Temporal Pool',
      paramsM: '0.41 M',
      status: 'retired',
      statusLabel: 'Retired',
      macroF1: 0.81,
      precision: 0.83,
      recall: 0.79,
      falsePositivePerCamDay: 1.15,
      latencyCpuMs: 22,
      uploadedAt: '2026-08-01 09:00',
      notes: 'Initial beta model retired after BiGRU promotion.'
    }
  ],
  pose: [
    {
      version: '1.2.0',
      architecture: 'YOLOv8n-Pose INT8',
      paramsM: '3.4 M',
      status: 'active',
      statusLabel: 'Active (Production)',
      macroF1: 0.92,
      precision: 0.93,
      recall: 0.91,
      falsePositivePerCamDay: 0.20,
      latencyCpuMs: 38,
      uploadedAt: '2026-11-10 14:00',
      notes: '17-keypoint human skeleton extractor quantised for ONNX Runtime CPU.'
    }
  ],
  weapon: [
    {
      version: '1.4.1',
      architecture: 'YOLOv8s-Threat (Pistol/Knife)',
      paramsM: '11.1 M',
      status: 'active',
      statusLabel: 'Active (Production)',
      macroF1: 0.89,
      precision: 0.91,
      recall: 0.87,
      falsePositivePerCamDay: 0.35,
      latencyCpuMs: 54,
      uploadedAt: '2026-11-18 18:15',
      notes: 'Fine-tuned on handheld phones, barcode scanners, and tools to cut object-misread false alarms.'
    }
  ]
};

export const LABELLED_CLIPS = [
  {
    id: 'lbl-301',
    incidentId: 'INC-0042',
    orgName: 'Khyber Pharmacy (Opted-in)',
    camera: 'Cash counter',
    predictedClass: 'robbery',
    confidencePct: 84,
    humanLabel: 'unlabelled',
    recordedAt: '2026-12-04 20:11:04',
    durationSec: 10
  },
  {
    id: 'lbl-302',
    incidentId: 'INC-0036',
    orgName: 'Mehran Supermart (Opted-in)',
    camera: 'Aisle 2',
    predictedClass: 'weapon',
    confidencePct: 71,
    humanLabel: 'false_alarm (barcode scanner)',
    recordedAt: '2026-12-03 18:42:19',
    durationSec: 8
  },
  {
    id: 'lbl-303',
    incidentId: 'INC-0031',
    orgName: 'Khyber Pharmacy (Opted-in)',
    camera: 'Front entrance',
    predictedClass: 'fight',
    confidencePct: 89,
    humanLabel: 'confirmed (fight)',
    recordedAt: '2026-12-02 22:05:50',
    durationSec: 12
  }
];

export const PLATFORM_ORGS = [
  {
    id: 'org-alnoor',
    name: 'Al-Noor Mobile & Electronics',
    city: 'Karachi',
    plan: 'Business',
    sites: 2,
    camerasOnline: 4,
    camerasTotal: 5,
    incidents30d: 35,
    aiCalls30d: 142,
    trainingOptIn: false,
    status: 'active'
  },
  {
    id: 'org-khyber',
    name: 'Khyber Pharmacy Chain',
    city: 'Peshawar',
    plan: 'Business',
    sites: 3,
    camerasOnline: 11,
    camerasTotal: 12,
    incidents30d: 48,
    aiCalls30d: 310,
    trainingOptIn: true,
    status: 'active'
  },
  {
    id: 'org-mehran',
    name: 'Mehran Supermart',
    city: 'Hyderabad',
    plan: 'Starter',
    sites: 1,
    camerasOnline: 4,
    camerasTotal: 4,
    incidents30d: 19,
    aiCalls30d: 64,
    trainingOptIn: true,
    status: 'active'
  },
  {
    id: 'org-chenab',
    name: 'Chenab Jewellers',
    city: 'Faisalabad',
    plan: 'Trial',
    sites: 1,
    camerasOnline: 2,
    camerasTotal: 2,
    incidents30d: 6,
    aiCalls30d: 14,
    trainingOptIn: false,
    status: 'trial'
  }
];

export const PENDING_INVITES = [
  {
    id: 'inv-201',
    email: 'farhan@alnoor.example',
    role: 'operator',
    roleLabel: 'Operator',
    invitedBy: 'Hina Khan',
    sentAt: '2026-12-03 18:10',
    expiresAt: '2026-12-10 18:10',
    status: 'pending'
  },
  {
    id: 'inv-202',
    email: 'nadia@alnoor.example',
    role: 'viewer',
    roleLabel: 'Viewer',
    invitedBy: 'Ali Raza',
    sentAt: '2026-12-04 10:25',
    expiresAt: '2026-12-11 10:25',
    status: 'pending'
  }
];

export const ACTIVE_SESSIONS = [
  {
    id: 'ses-1',
    device: 'Chrome 131 · Windows 11 Desktop',
    location: 'Karachi, Pakistan',
    ip: '119.160.98.42',
    lastSeen: 'Active right now',
    isCurrent: true
  },
  {
    id: 'ses-2',
    device: 'Chrome Mobile · Android 14 (Galaxy A54)',
    location: 'Karachi, Pakistan',
    ip: '39.46.112.18',
    lastSeen: '14 minutes ago',
    isCurrent: false
  },
  {
    id: 'ses-3',
    device: 'Firefox 132 · Saddar Shop Guard Terminal',
    location: 'Saddar, Karachi',
    ip: '192.168.1.10',
    lastSeen: '2 hours ago',
    isCurrent: false
  }
];

export const USER_ORGANISATIONS = [
  {
    id: 'org-alnoor',
    name: 'Al-Noor Mobile & Electronics',
    city: 'Karachi',
    roleLabel: 'Owner',
    active: true
  },
  {
    id: 'org-alnoor-wh',
    name: 'Al-Noor Distribution Warehouse',
    city: 'Korangi, Karachi',
    roleLabel: 'Manager',
    active: false
  }
];

