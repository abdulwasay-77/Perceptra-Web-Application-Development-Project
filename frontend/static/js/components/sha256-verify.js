/**
 * Perceptra Phase 1 — Web Crypto SHA-256 Verifier Component (F-23, FR-IN-13)
 * Computes genuine SHA-256 digests using SubtleCrypto over ArrayBuffers
 * and matches digests against known Perceptra evidence records.
 */

export const SAMPLE_EVIDENCE_SHA256 = '363960608f082693c70633ebb9e1ec9b0d30a46b621c80de911e862bdc1c43bc';

const KNOWN_KEYFRAMES = [
  {
    sha256: SAMPLE_EVIDENCE_SHA256,
    label: 'evidence-sample.jpg (Keyframe kf-01)',
    incidentId: 'INC-0042',
    event: 'Possible robbery',
    camera: 'Cash counter',
    site: 'Saddar branch',
    capturedAt: '2026-12-04 21:42:07 PKT',
    ruleLabel: 'R-ROB-2 · 81% (Confirmed match)'
  }
];

/**
 * Compute lowercase hexadecimal SHA-256 digest of an ArrayBuffer.
 * @param {ArrayBuffer} buffer
 * @returns {Promise<string>}
 */
export async function computeSha256Hex(buffer) {
  if (!window.crypto || !window.crypto.subtle) {
    throw new Error('Web Crypto SubtleCrypto requires HTTPS or http://localhost.');
  }
  const digestBuf = await window.crypto.subtle.digest('SHA-256', buffer);
  const bytes = new Uint8Array(digestBuf);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Match a lowercase SHA-256 hex string against demo keyframe and incident hashes.
 * @param {string} hexDigest
 * @param {Array<object>} [incidents=[]]
 * @returns {{ matched: boolean, record: object|null }}
 */
export function matchEvidenceDigest(hexDigest, incidents = []) {
  const normalized = String(hexDigest || '').trim().toLowerCase();
  if (!normalized) return { matched: false, record: null };

  const keyframeMatch = KNOWN_KEYFRAMES.find((k) => k.sha256 === normalized);
  if (keyframeMatch) {
    return { matched: true, record: keyframeMatch };
  }

  const incidentMatch = (incidents || []).find(
    (inc) => String(inc.sha256 || '').trim().toLowerCase() === normalized
  );
  if (incidentMatch) {
    return {
      matched: true,
      record: {
        sha256: incidentMatch.sha256,
        label: `${incidentMatch.id} primary 10-second evidence clip`,
        incidentId: incidentMatch.id,
        event: incidentMatch.event,
        camera: incidentMatch.camera,
        site: incidentMatch.site,
        capturedAt: `${incidentMatch.date} ${incidentMatch.time} PKT`,
        ruleLabel: `${incidentMatch.ruleId} · ${incidentMatch.confidencePct}%`
      }
    };
  }

  return { matched: false, record: null };
}
