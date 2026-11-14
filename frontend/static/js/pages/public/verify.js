/**
 * Perceptra Phase 1 — Public Evidence Integrity Verifier Controller (F-23, FR-IN-13)
 * Uses Web Crypto SubtleCrypto SHA-256 to hash user-selected files, the bundled
 * evidence-sample.jpg asset, or a single-byte-mutated tamper simulation.
 */

import { boot } from '../../app.js';
import { computeSha256Hex, matchEvidenceDigest } from '../../components/sha256-verify.js';

boot(({ store, data, toast, resolveRootPath }) => {
  const dropzone = document.getElementById('vf-dropzone');
  const fileInput = document.getElementById('vf-file-input');
  const pickBtn = document.getElementById('vf-pick-btn');
  const demoMatchBtn = document.getElementById('vf-demo-match-btn');
  const demoTamperBtn = document.getElementById('vf-demo-tamper-btn');
  const manualForm = document.getElementById('vf-manual-form');
  const manualHashInput = document.getElementById('vf-manual-hash');

  const resultPanel = document.getElementById('vf-result-panel');
  const matchCard = document.getElementById('vf-match-card');
  const failCard = document.getElementById('vf-fail-card');
  const fileNameEl = document.getElementById('vf-file-name');
  const fileSizeEl = document.getElementById('vf-file-size');
  const hashOutputEl = document.getElementById('vf-hash-output');
  const matchDetailsEl = document.getElementById('vf-match-details');
  const failReasonEl = document.getElementById('vf-fail-reason');

  const incidents = store.getState().incidents || data.INCIDENTS || [];

  function renderVerificationOutcome(fileName, byteSize, hexDigest) {
    if (resultPanel) resultPanel.hidden = false;
    if (fileNameEl) fileNameEl.textContent = fileName;
    if (fileSizeEl) {
      fileSizeEl.textContent = byteSize !== null ? `${byteSize.toLocaleString()} bytes` : 'Digest-only check';
    }
    if (hashOutputEl) hashOutputEl.textContent = hexDigest;

    const { matched, record } = matchEvidenceDigest(hexDigest, incidents);
    if (matched && record) {
      if (matchCard) matchCard.hidden = false;
      if (failCard) failCard.hidden = true;
      if (matchDetailsEl) {
        matchDetailsEl.innerHTML = `
          <div><strong>Record:</strong> ${record.label}</div>
          <div><strong>Incident:</strong> ${record.incidentId} &middot; ${record.event}</div>
          <div><strong>Origin:</strong> ${record.site} &middot; ${record.camera}</div>
          <div><strong>Captured:</strong> ${record.capturedAt} &middot; ${record.ruleLabel}</div>
        `;
      }
      toast.show('SHA-256 verified: Authentic Perceptra evidence.', 'success');
    } else {
      if (matchCard) matchCard.hidden = true;
      if (failCard) failCard.hidden = false;
      if (failReasonEl) {
        failReasonEl.textContent = data.UX_COPY?.verificationFailed || 'Verification failed: unknown or tampered file.';
      }
      toast.show('Verification failed: hash does not match sealed evidence.', 'danger');
    }
  }

  async function hashAndVerifyBuffer(name, arrayBuffer) {
    try {
      const hex = await computeSha256Hex(arrayBuffer);
      renderVerificationOutcome(name, arrayBuffer.byteLength, hex);
    } catch (err) {
      toast.show(err.message || 'Unable to compute SHA-256 hash.', 'danger');
    }
  }

  async function loadSampleBuffer(tamperByte = false) {
    const sampleUrl = resolveRootPath('static/img/demo/evidence-sample.jpg');
    const resp = await fetch(sampleUrl);
    if (!resp.ok) throw new Error('Unable to load demo evidence-sample.jpg');
    const buf = await resp.arrayBuffer();
    if (!tamperByte) {
      return hashAndVerifyBuffer('evidence-sample.jpg (Unmodified)', buf);
    }
    const mutated = new Uint8Array(buf.slice(0));
    mutated[Math.floor(mutated.length / 2)] ^= 0x01;
    return hashAndVerifyBuffer('evidence-sample-tampered.jpg (1 bit flipped)', mutated.buffer);
  }

  if (pickBtn && fileInput) {
    pickBtn.addEventListener('click', () => fileInput.click());
  }

  if (fileInput) {
    fileInput.addEventListener('change', async () => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      const buf = await file.arrayBuffer();
      await hashAndVerifyBuffer(file.name, buf);
    });
  }

  if (dropzone) {
    ['dragenter', 'dragover'].forEach((evt) => {
      dropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        dropzone.classList.add('is-dragover');
      });
    });

    ['dragleave', 'drop'].forEach((evt) => {
      dropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        dropzone.classList.remove('is-dragover');
      });
    });

    dropzone.addEventListener('drop', async (e) => {
      const file = e.dataTransfer?.files?.[0];
      if (!file) return;
      const buf = await file.arrayBuffer();
      await hashAndVerifyBuffer(file.name, buf);
    });
  }

  if (demoMatchBtn) {
    demoMatchBtn.addEventListener('click', () => {
      loadSampleBuffer(false).catch((err) => toast.show(err.message, 'danger'));
    });
  }

  if (demoTamperBtn) {
    demoTamperBtn.addEventListener('click', () => {
      loadSampleBuffer(true).catch((err) => toast.show(err.message, 'danger'));
    });
  }

  if (manualForm && manualHashInput) {
    manualForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const digest = String(manualHashInput.value || '').trim().toLowerCase();
      if (!/^[a-f0-9]{64}$/.test(digest)) {
        toast.show('Enter a valid 64-character hexadecimal SHA-256 digest.', 'warning');
        manualHashInput.focus();
        return;
      }
      renderVerificationOutcome('Manual SHA-256 lookup', null, digest);
    });
  }
});
