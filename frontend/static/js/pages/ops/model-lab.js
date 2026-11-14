/**
 * Perceptra Phase 1 — Model Lab Controller (F-25, Spec 12.5 Fig. 25, FR-ML-01..06)
 * Manages Pose / Weapon / Action focusgroup tabs, model versions tables,
 * Web Crypto SHA-256 ONNX upload verification, Model Card inspection,
 * Activate / Rollback confirmations, and 2.0.0-rc1 vs 1.0.0 shadow comparison.
 */

import { boot } from '../../app.js';
import { computeSha256Hex } from '../../components/sha256-verify.js';
import {
  escapeHtml,
  bindLightDialog,
  setupFocusgroupTabs
} from './_common.js';

const MODEL_DIGESTS = {
  '2.0.0-rc1': '7e41b9c20f84d1e29a6c3045b1887fa92241d7d0e9c2135a4b882011f4e81239',
  '1.0.0': 'a14b8d09f33122c074a1d5e89904321bf78842aa90e1b5c341d7e289a0c31542',
  '0.9.0': '5c09e1237ab84122d9018432fe11a0847bb2c39d10e489123aa4f771c0284910',
  '1.2.0': '9204df8e317a4522bb901342cd1198430ae2f18b9921c4a0d387b122f90e8411',
  '1.4.1': 'd4e89021fa773201bc84a092ef1139840cc1a239f8471d0e5b238192fa04c712'
};

const SHADOW_CONFUSION_LABELS = ['Robbery', 'Weapon', 'Fighting', 'Intrusion', 'Normal'];
const SHADOW_CONFUSION_MATRIX = [
  [312, 3, 2, 1, 4],
  [2, 246, 1, 0, 5],
  [3, 1, 274, 2, 4],
  [1, 0, 2, 198, 5],
  [2, 4, 3, 2, 381]
];

const PER_CLASS_F1 = [
  { label: 'Robbery', candidateF1: 0.92, baselineF1: 0.88 },
  { label: 'Weapon Draw', candidateF1: 0.90, baselineF1: 0.87 },
  { label: 'Fighting', candidateF1: 0.91, baselineF1: 0.89 },
  { label: 'Night Intrusion', candidateF1: 0.88, baselineF1: 0.84 },
  { label: 'Normal / Background', candidateF1: 0.95, baselineF1: 0.92 }
];

const SHADOW_DISAGREEMENTS = [
  {
    clipId: 'lbl-301',
    incidentId: 'INC-0042',
    camera: 'Cash counter · Khyber Pharmacy',
    baselinePred: 'Normal (49%)',
    candidatePred: 'Robbery (84%)',
    deltaType: '+1 early threat capture',
    resolved: false
  },
  {
    clipId: 'lbl-302',
    incidentId: 'INC-0036',
    camera: 'Aisle 2 · Mehran Supermart',
    baselinePred: 'Weapon (71%)',
    candidatePred: 'Normal · Scanner (18%)',
    deltaType: '−1 false positive avoided',
    resolved: false
  },
  {
    clipId: 'lbl-303',
    incidentId: 'INC-0031',
    camera: 'Front entrance · Khyber Pharmacy',
    baselinePred: 'Robbery (58%)',
    candidatePred: 'Fighting (89%)',
    deltaType: 'Class refined',
    resolved: true
  }
];

boot(({ data, urls, toast }) => {
  const models = {
    pose: (data.MODEL_VERSIONS?.pose || []).map((m) => ({
      ...m,
      sha256: MODEL_DIGESTS[m.version] || '0'.repeat(64)
    })),
    weapon: (data.MODEL_VERSIONS?.weapon || []).map((m) => ({
      ...m,
      sha256: MODEL_DIGESTS[m.version] || '0'.repeat(64)
    })),
    action: (data.MODEL_VERSIONS?.action || []).map((m) => ({
      ...m,
      sha256: MODEL_DIGESTS[m.version] || '0'.repeat(64)
    }))
  };

  const cameras = data.CAMERAS || [];
  const shadowCameraIds = new Set(['cam-2', 'cam-3']);

  const tablist = document.getElementById('ml-pipeline-tablist');
  const tabController = setupFocusgroupTabs(tablist, (targetKey) => {
    if (targetKey) {
      urls.syncUrlState({ kind: targetKey });
    }
  });

  const initialKind = urls.currentParams().kind;
  if (initialKind && ['pose', 'weapon', 'action'].includes(initialKind)) {
    tabController.activate(initialKind, false);
  }

  const openUploadBtn = document.getElementById('ml-open-upload-btn');
  const uploadDialog = document.getElementById('ml-upload-dialog');
  const uploadForm = document.getElementById('ml-upload-form');
  const uploadPipeline = document.getElementById('ml-upload-pipeline');
  const uploadVersion = document.getElementById('ml-upload-version');
  const uploadArch = document.getElementById('ml-upload-arch');
  const uploadNotes = document.getElementById('ml-upload-notes');
  const uploadFile = document.getElementById('ml-upload-file');
  const uploadSampleHashBtn = document.getElementById('ml-hash-sample-btn');
  const uploadHashBox = document.getElementById('ml-upload-sha256');
  const uploadDropzone = document.getElementById('ml-upload-dropzone');
  const uploadFileMeta = document.getElementById('ml-upload-file-meta');

  const cardDialog = document.getElementById('ml-card-dialog');
  const cardTitle = document.getElementById('ml-card-dialog-title');
  const cardBody = document.getElementById('ml-card-dialog-body');

  const confirmDialog = document.getElementById('ml-confirm-dialog');
  const confirmTitle = document.getElementById('ml-confirm-dialog-title');
  const confirmBody = document.getElementById('ml-confirm-dialog-body');
  const confirmActionBtn = document.getElementById('ml-confirm-proceed-btn');

  let computedUploadSha256 = '';
  let pendingTransition = null;

  bindLightDialog(uploadDialog);
  bindLightDialog(cardDialog);
  bindLightDialog(confirmDialog, (result) => {
    if (result !== 'confirm' || !pendingTransition) {
      pendingTransition = null;
      return;
    }
    const { pipeline, version, actionType } = pendingTransition;
    pendingTransition = null;

    const list = models[pipeline] || [];
    list.forEach((m) => {
      if (m.version === version) {
        m.status = 'active';
        m.statusLabel = 'Active (Production)';
      } else if (m.status === 'active') {
        m.status = 'retired';
        m.statusLabel = 'Standby (Previous Active)';
      }
    });
    renderPipelineTable(pipeline);
    toast.showToast({
      level: 'success',
      title:
        actionType === 'rollback'
          ? `Rolled back ${pipeline} pipeline to ${version} across edge agents.`
          : `Activated ${pipeline} ${version} in production.`
    });
  });

  function statusPillHtml(item) {
    if (item.status === 'active') {
      return `<span class="pc-pill pc-pill--success">${escapeHtml(item.statusLabel)}</span>`;
    }
    if (item.status === 'shadow') {
      return `<span class="pc-pill pc-pill--info">${escapeHtml(item.statusLabel)}</span>`;
    }
    return `<span class="pc-pill pc-pill--neutral">${escapeHtml(item.statusLabel)}</span>`;
  }

  function openModelCard(pipeline, version) {
    const item = (models[pipeline] || []).find((m) => m.version === version);
    if (!item || !cardDialog) return;
    if (cardTitle) cardTitle.textContent = `Model Card · ${pipeline.toUpperCase()} ${item.version}`;
    if (cardBody) {
      cardBody.innerHTML = `
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <div>
            <div class="fw-bold fs-6 text-dark">${escapeHtml(item.architecture)}</div>
            <div class="small text-secondary">Uploaded ${escapeHtml(item.uploadedAt)} · ${escapeHtml(item.paramsM)} parameters</div>
          </div>
          ${statusPillHtml(item)}
        </div>
        <div class="row g-2 mb-3 text-center">
          <div class="col-4">
            <div class="p-2 rounded border bg-light">
              <div class="small text-secondary">Macro F1</div>
              <div class="fw-bold fs-5">${(item.macroF1 * 100).toFixed(1)}%</div>
            </div>
          </div>
          <div class="col-4">
            <div class="p-2 rounded border bg-light">
              <div class="small text-secondary">FP / Cam / Day</div>
              <div class="fw-bold fs-5">${item.falsePositivePerCamDay}</div>
            </div>
          </div>
          <div class="col-4">
            <div class="p-2 rounded border bg-light">
              <div class="small text-secondary">CPU Latency</div>
              <div class="fw-bold fs-5">${item.latencyCpuMs} ms</div>
            </div>
          </div>
        </div>
        <div class="mb-3">
          <div class="small fw-semibold text-dark mb-1">Training Provenance &amp; Notes</div>
          <p class="small text-secondary mb-0">${escapeHtml(item.notes)}</p>
        </div>
        <div>
          <div class="small fw-semibold text-dark mb-1">ONNX SHA-256 Digest</div>
          <div class="pc-hash-box">${escapeHtml(item.sha256)}</div>
        </div>
      `;
    }
    cardDialog.showModal();
  }

  function openTransitionConfirm(pipeline, version, actionType) {
    const target = (models[pipeline] || []).find((m) => m.version === version);
    const currentActive = (models[pipeline] || []).find((m) => m.status === 'active');
    if (!target || !confirmDialog) return;

    pendingTransition = { pipeline, version, actionType };
    const isRollback = actionType === 'rollback';

    if (confirmTitle) {
      confirmTitle.textContent = isRollback
        ? `Confirm Rollback to ${version}`
        : `Activate ${pipeline.toUpperCase()} ${version}`;
    }
    if (confirmBody) {
      confirmBody.innerHTML = `
        <p class="mb-3">
          You are about to set <strong>${escapeHtml(target.architecture)} (${escapeHtml(version)})</strong> as the production
          <strong>${escapeHtml(pipeline)}</strong> ONNX runtime model across all edge agents.
        </p>
        <div class="p-3 rounded-3 border bg-light small mb-0">
          <div><strong>Current Production:</strong> ${currentActive ? `${escapeHtml(currentActive.version)} (${currentActive.latencyCpuMs} ms · F1 ${(currentActive.macroF1 * 100).toFixed(0)}%)` : 'None'}</div>
          <div><strong>Target Model:</strong> ${escapeHtml(target.version)} (${target.latencyCpuMs} ms · F1 ${(target.macroF1 * 100).toFixed(0)}%)</div>
          <div class="text-secondary mt-2">This changes alert thresholds and pushes the signed ONNX manifest during next heartbeat.</div>
        </div>
      `;
    }
    if (confirmActionBtn) {
      confirmActionBtn.className = isRollback ? 'btn btn-warning fw-semibold' : 'btn btn-primary fw-semibold';
      confirmActionBtn.textContent = isRollback ? `Rollback to ${version}` : `Activate ${version}`;
    }
    confirmDialog.showModal();
  }

  function renderPipelineTable(pipeline) {
    const tbody = document.getElementById(`ml-tbody-${pipeline}`);
    if (!tbody) return;
    const rows = models[pipeline] || [];

    tbody.innerHTML = rows
      .map((item) => {
        const isActive = item.status === 'active';
        const isRetired = item.status === 'retired';
        const actionButton = isActive
          ? '<button type="button" class="btn btn-sm btn-outline-secondary" disabled>Running</button>'
          : isRetired
            ? `<button type="button" class="btn btn-sm btn-outline-warning" data-ml-transition="rollback" data-pipeline="${pipeline}" data-version="${escapeHtml(item.version)}">Rollback</button>`
            : `<button type="button" class="btn btn-sm btn-primary" data-ml-transition="activate" data-pipeline="${pipeline}" data-version="${escapeHtml(item.version)}">Activate</button>`;

        return `
          <tr>
            <td>
              <div class="fw-bold font-monospace text-dark">${escapeHtml(item.version)}</div>
              <div class="small text-secondary">${escapeHtml(item.uploadedAt)}</div>
            </td>
            <td>
              <div class="fw-semibold text-dark">${escapeHtml(item.architecture)}</div>
              <div class="small text-secondary">${escapeHtml(item.paramsM)} params</div>
            </td>
            <td><strong>${(item.macroF1 * 100).toFixed(1)}%</strong> <span class="small text-secondary">(${(item.precision * 100).toFixed(0)}/${(item.recall * 100).toFixed(0)})</span></td>
            <td>${item.falsePositivePerCamDay} / day</td>
            <td>${item.latencyCpuMs} ms</td>
            <td>${statusPillHtml(item)}</td>
            <td class="text-end">
              <div class="d-inline-flex flex-wrap justify-content-end gap-2">
                <button
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  data-ml-card="${pipeline}"
                  data-version="${escapeHtml(item.version)}"
                >
                  Model Card
                </button>
                ${actionButton}
              </div>
            </td>
          </tr>
        `;
      })
      .join('');

    tbody.querySelectorAll('[data-ml-card]').forEach((btn) => {
      btn.addEventListener('click', () => openModelCard(btn.dataset.mlCard, btn.dataset.version));
    });

    tbody.querySelectorAll('[data-ml-transition]').forEach((btn) => {
      btn.addEventListener('click', () => {
        openTransitionConfirm(btn.dataset.pipeline, btn.dataset.version, btn.dataset.mlTransition);
      });
    });
  }

  function renderConfusionMatrix() {
    const matrixEl = document.getElementById('ml-confusion-matrix');
    if (!matrixEl) return;

    const headCells = SHADOW_CONFUSION_LABELS.map((l) => `<th scope="col">${escapeHtml(l)}</th>`).join('');
    const bodyRows = SHADOW_CONFUSION_MATRIX.map((row, rIdx) => {
      const cells = row
        .map((val, cIdx) => {
          let cls = 'is-off-low';
          if (rIdx === cIdx) cls = 'is-diag';
          else if (val >= 4) cls = 'is-off-warn';
          return `<td class="pc-confusion-cell ${cls}">${val}</td>`;
        })
        .join('');
      return `<tr><th scope="row" class="pc-cm-rowhead">${escapeHtml(SHADOW_CONFUSION_LABELS[rIdx])}</th>${cells}</tr>`;
    }).join('');

    matrixEl.innerHTML = `
      <thead>
        <tr>
          <th scope="col" class="pc-cm-rowhead">Actual \\ Shadow Pred</th>
          ${headCells}
        </tr>
      </thead>
      <tbody>${bodyRows}</tbody>
    `;
  }

  function renderPerClassF1Bars() {
    const container = document.getElementById('ml-f1-bars');
    if (!container) return;
    container.innerHTML = PER_CLASS_F1.map((item) => {
      const candPct = Math.round(item.candidateF1 * 100);
      const basePct = Math.round(item.baselineF1 * 100);
      return `
        <div>
          <div class="d-flex justify-content-between small mb-1">
            <span class="fw-semibold text-dark">${escapeHtml(item.label)}</span>
            <span class="font-monospace text-secondary">
              <strong class="text-primary">${candPct}%</strong> vs ${basePct}%
            </span>
          </div>
          <div class="d-grid gap-1">
            <div class="pc-f1-track" title="2.0.0-rc1 candidate: ${candPct}%">
              <div class="pc-f1-fill" style="width: ${candPct}%;"></div>
            </div>
            <div class="pc-f1-track" title="1.0.0 production baseline: ${basePct}%">
              <div class="pc-f1-fill is-baseline" style="width: ${basePct}%;"></div>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderDisagreements() {
    const listEl = document.getElementById('ml-disagreements-list');
    if (!listEl) return;
    listEl.innerHTML = SHADOW_DISAGREEMENTS.map((item) => {
      const pill = item.resolved
        ? '<span class="pc-pill pc-pill--success">Labelled</span>'
        : '<span class="pc-pill pc-pill--warning">Needs review</span>';
      return `
        <div class="list-group-item px-0 py-3">
          <div class="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-2">
            <div>
              <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
                <span class="font-monospace fw-bold small">${escapeHtml(item.incidentId)}</span>
                ${pill}
                <span class="small text-secondary">${escapeHtml(item.deltaType)}</span>
              </div>
              <div class="small fw-semibold text-dark">${escapeHtml(item.camera)}</div>
              <div class="small text-secondary">
                1.0.0: <span>${escapeHtml(item.baselinePred)}</span> → <strong>2.0.0-rc1: ${escapeHtml(item.candidatePred)}</strong>
              </div>
            </div>
            <a href="labelling.html?clip=${encodeURIComponent(item.clipId)}" class="btn btn-sm btn-outline-primary flex-shrink-0">
              <i class="bi bi-tag me-1"></i> Label Clip
            </a>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderShadowCameraPicker() {
    const listEl = document.getElementById('ml-shadow-cameras');
    const countEl = document.getElementById('ml-shadow-camera-count');
    if (!listEl) return;

    function syncCount() {
      const count = shadowCameraIds.size;
      if (countEl) countEl.textContent = `${count} camera${count === 1 ? '' : 's'} enrolled`;
      const rcModel = (models.action || []).find((m) => m.version === '2.0.0-rc1');
      if (rcModel && rcModel.status === 'shadow') {
        rcModel.statusLabel = `Shadow on ${count} camera${count === 1 ? '' : 's'}`;
        renderPipelineTable('action');
      }
    }

    listEl.innerHTML = cameras
      .map((cam) => {
        const checked = shadowCameraIds.has(cam.id);
        return `
          <label class="d-flex align-items-center justify-content-between gap-3 p-2 rounded border bg-white" style="min-height: 48px; cursor: pointer;">
            <span>
              <span class="d-block small fw-semibold text-dark">${escapeHtml(cam.name)}</span>
              <span class="d-block small text-secondary">${escapeHtml(cam.siteName)} · ${escapeHtml(cam.resolution)}</span>
            </span>
            <input
              type="checkbox"
              class="form-check-input m-0"
              data-shadow-cam="${escapeHtml(cam.id)}"
              ${checked ? 'checked' : ''}
            />
          </label>
        `;
      })
      .join('');

    listEl.querySelectorAll('[data-shadow-cam]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const camId = cb.dataset.shadowCam;
        if (cb.checked) shadowCameraIds.add(camId);
        else shadowCameraIds.delete(camId);
        syncCount();
        toast.showToast({
          level: 'info',
          title: `Updated 2.0.0-rc1 shadow cohort (${shadowCameraIds.size} cameras).`
        });
      });
    });

    if (countEl) {
      countEl.textContent = `${shadowCameraIds.size} cameras enrolled`;
    }
  }

  async function hashBufferForUpload(buffer, label) {
    if (uploadHashBox) uploadHashBox.textContent = 'Computing SHA-256 via Web Crypto SubtleCrypto…';
    try {
      const hex = await computeSha256Hex(buffer);
      computedUploadSha256 = hex;
      if (uploadHashBox) uploadHashBox.textContent = hex;
      if (uploadFileMeta) uploadFileMeta.textContent = label;
    } catch (err) {
      computedUploadSha256 = '';
      if (uploadHashBox) uploadHashBox.textContent = err.message || 'Unable to compute SHA-256 in this context.';
    }
  }

  openUploadBtn?.addEventListener('click', () => {
    computedUploadSha256 = '';
    if (uploadForm) uploadForm.reset();
    if (uploadHashBox) uploadHashBox.textContent = 'Select or drop an ONNX artifact to compute SHA-256…';
    if (uploadFileMeta) uploadFileMeta.textContent = 'No model file loaded yet.';
    uploadDialog?.showModal();
  });

  uploadFile?.addEventListener('change', async () => {
    const file = uploadFile.files?.[0];
    if (!file) return;
    const buf = await file.arrayBuffer();
    const kb = Math.max(1, Math.round(file.size / 1024));
    await hashBufferForUpload(buf, `${file.name} (${kb.toLocaleString('en-PK')} KB)`);
  });

  uploadDropzone?.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadDropzone.classList.add('is-dragover');
  });

  uploadDropzone?.addEventListener('dragleave', () => {
    uploadDropzone.classList.remove('is-dragover');
  });

  uploadDropzone?.addEventListener('drop', async (e) => {
    e.preventDefault();
    uploadDropzone.classList.remove('is-dragover');
    const file = e.dataTransfer?.files?.[0];
    if (!file) return;
    const buf = await file.arrayBuffer();
    const kb = Math.max(1, Math.round(file.size / 1024));
    await hashBufferForUpload(buf, `${file.name} (${kb.toLocaleString('en-PK')} KB)`);
  });

  uploadSampleHashBtn?.addEventListener('click', async () => {
    const pipeline = uploadPipeline?.value || 'action';
    const version = (uploadVersion?.value || '2.1.0-rc1').trim();
    const sampleBytes = new TextEncoder().encode(`PERCEPTRA_ONNX_V1|${pipeline}|${version}|quant=int8`);
    await hashBufferForUpload(sampleBytes.buffer, `sample-${pipeline}-${version}.onnx (46 B synthetic weights)`);
  });

  uploadForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!computedUploadSha256) {
      toast.showToast({
        level: 'warning',
        title: 'Compute or upload a model artifact SHA-256 digest before registering.'
      });
      return;
    }

    const pipeline = uploadPipeline?.value || 'action';
    const version = (uploadVersion?.value || '2.1.0-rc1').trim();
    const architecture = (uploadArch?.value || 'ST-GCN-lite INT8').trim();
    const notes = (uploadNotes?.value || 'Uploaded candidate model verified by SHA-256.').trim();

    models[pipeline].unshift({
      version,
      architecture,
      paramsM: '0.28 M',
      status: 'shadow',
      statusLabel: 'Shadow (Uploaded ONNX)',
      macroF1: 0.91,
      precision: 0.92,
      recall: 0.90,
      falsePositivePerCamDay: 0.39,
      latencyCpuMs: 18,
      uploadedAt: 'Just now',
      notes,
      sha256: computedUploadSha256
    });

    renderPipelineTable(pipeline);
    uploadDialog?.close('submitted');
    toast.showToast({
      level: 'success',
      title: `Registered ${pipeline} ${version} with verified SHA-256.`
    });
  });

  ['pose', 'weapon', 'action'].forEach(renderPipelineTable);
  renderConfusionMatrix();
  renderPerClassF1Bars();
  renderDisagreements();
  renderShadowCameraPicker();
});
