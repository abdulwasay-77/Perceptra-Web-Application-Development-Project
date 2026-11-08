/**
 * Perceptra — Living Style Guide Interactive Controller (static/js/pages/styleguide.js)
 * Powers interactive tabs, native <dialog> modal, alert bar acknowledgement toggle,
 * toast emitter, and blur/submit form validation without inline event handlers.
 */

function initAlertBarDemo() {
  const bar = document.getElementById("sg-alert-bar");
  const pill = document.getElementById("sg-alert-pill");
  const text = document.getElementById("sg-alert-text");
  const meta = document.getElementById("sg-alert-meta");
  const ackBtn = document.getElementById("sg-ack-btn");
  if (!bar || !ackBtn) return;

  let acked = false;
  ackBtn.addEventListener("click", () => {
    acked = !acked;
    if (acked) {
      bar.classList.add("is-acknowledged");
      bar.setAttribute("aria-live", "polite");
      pill.textContent = "✓ ACKNOWLEDGED";
      text.textContent = "Acknowledged. Escalation stopped. Open the clip to decide if it's real.";
      meta.textContent = "INC-0042 · Acknowledged by Hina Khan · 21:44:12";
      ackBtn.textContent = "Reset alert bar";
      ackBtn.classList.remove("btn-pc-on-danger");
    } else {
      bar.classList.remove("is-acknowledged");
      bar.setAttribute("aria-live", "assertive");
      pill.textContent = "⬣ CRITICAL";
      text.textContent = "Possible robbery · Cash counter · 21:42:07";
      meta.textContent = "INC-0042 · Saddar branch · escalates in 2:41";
      ackBtn.textContent = "Acknowledge";
      ackBtn.classList.add("btn-pc-on-danger");
    }
  });
}

function initTabsDemo() {
  const tablist = document.querySelector('[role="tablist"]');
  if (!tablist) return;
  const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));

  function activateTab(selectedTab, focus = false) {
    tabs.forEach((tab) => {
      const isSelected = tab === selectedTab;
      tab.classList.toggle("active", isSelected);
      tab.setAttribute("aria-selected", isSelected ? "true" : "false");
      tab.setAttribute("tabindex", isSelected ? "0" : "-1");
      const panelId = tab.getAttribute("aria-controls");
      const panel = panelId ? document.getElementById(panelId) : null;
      if (panel) {
        panel.hidden = !isSelected;
      }
    });
    if (focus) selectedTab.focus();
  }

  tabs.forEach((tab, idx) => {
    tab.addEventListener("click", () => activateTab(tab, false));
    tab.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        activateTab(tabs[(idx + 1) % tabs.length], true);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        activateTab(tabs[(idx - 1 + tabs.length) % tabs.length], true);
      }
    });
  });
}

function showSampleToast(title, body, variant = "is-critical") {
  const stack = document.getElementById("sg-toast-stack");
  if (!stack) return;

  const toast = document.createElement("div");
  toast.className = `pc-toast ${variant}`;
  toast.setAttribute("role", "status");

  const content = document.createElement("div");
  const heading = document.createElement("div");
  heading.className = "fw-bold small mb-1";
  heading.textContent = title;

  const desc = document.createElement("div");
  desc.className = "pc-small pc-text-secondary";
  desc.textContent = body;

  content.append(heading, desc);

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "btn-close";
  closeBtn.setAttribute("aria-label", "Dismiss notification");
  closeBtn.addEventListener("click", () => toast.remove());

  toast.append(content, closeBtn);
  stack.appendChild(toast);

  setTimeout(() => {
    if (toast.isConnected) toast.remove();
  }, 5000);
}

function initDialogAndToastDemo() {
  const dialog = document.getElementById("sg-sample-dialog");
  const openBtn = document.getElementById("hero-open-dialog-btn");
  const closeTop = document.getElementById("sg-dialog-close-top");
  const closeBtn = document.getElementById("sg-dialog-close-btn");
  const copyBtn = document.getElementById("sg-dialog-copy-btn");
  const toastBtn = document.getElementById("hero-trigger-toast-btn");

  if (openBtn && dialog) {
    openBtn.addEventListener("click", () => dialog.showModal());
  }
  if (closeTop && dialog) {
    closeTop.addEventListener("click", () => dialog.close());
  }
  if (closeBtn && dialog) {
    closeBtn.addEventListener("click", () => dialog.close());
  }
  if (copyBtn && dialog) {
    copyBtn.addEventListener("click", () => {
      if (navigator.clipboard) {
        navigator.clipboard.writeText("K7Q4-M2XD").catch(() => {});
      }
      dialog.close();
      showSampleToast("Pairing code copied", "K7Q4-M2XD copied to clipboard (valid for 15 minutes).", "is-success");
    });
  }
  if (toastBtn) {
    toastBtn.addEventListener("click", () => {
      showSampleToast(
        "⬣ CRITICAL · Possible robbery",
        "Cash counter · 21:42:07 · Saddar branch (R-ROB-2, 81%)",
        "is-critical"
      );
    });
  }
}

function initFormDemo() {
  const form = document.getElementById("sg-demo-form");
  const siteInput = document.getElementById("sg-site-name");
  const siteError = document.getElementById("sg-site-error");
  const ipInput = document.getElementById("sg-camera-ip");
  const ipError = document.getElementById("sg-ip-error");
  const sensSlider = document.getElementById("sg-sensitivity");
  const sensVal = document.getElementById("sg-sensitivity-val");

  if (sensSlider && sensVal) {
    sensSlider.addEventListener("input", () => {
      const v = Number(sensSlider.value).toFixed(2);
      sensVal.textContent = v === "0.55" ? "0.55 (Default)" : v;
    });
  }

  function validateSite() {
    if (!siteInput || !siteError) return true;
    const valid = siteInput.value.trim().length > 0;
    siteInput.classList.toggle("is-invalid", !valid);
    siteInput.setAttribute("aria-invalid", valid ? "false" : "true");
    siteError.hidden = valid;
    return valid;
  }

  function validateIp() {
    if (!ipInput || !ipError) return true;
    const val = ipInput.value.trim();
    const valid = /^(\d{1,3}\.){3}\d{1,3}$/.test(val) && val !== "192.168.1.64";
    ipInput.classList.toggle("is-invalid", !valid);
    ipInput.setAttribute("aria-invalid", valid ? "false" : "true");
    ipError.hidden = valid;
    return valid;
  }

  if (siteInput) {
    siteInput.addEventListener("blur", validateSite);
    siteInput.addEventListener("input", () => {
      if (siteInput.classList.contains("is-invalid")) validateSite();
    });
  }

  if (ipInput) {
    ipInput.addEventListener("blur", validateIp);
    ipInput.addEventListener("input", () => {
      ipInput.classList.remove("is-invalid");
      ipInput.setAttribute("aria-invalid", "false");
      if (ipError) ipError.hidden = true;
    });
  }

  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const sOk = validateSite();
      const ipOk = validateIp();
      if (!sOk && siteInput) {
        siteInput.focus();
        return;
      }
      if (!ipOk && ipInput) {
        ipInput.focus();
        return;
      }
      showSampleToast("Configuration saved", "Camera settings validated and stored.", "is-success");
    });
  }
}

document.addEventListener("DOMContentLoaded", () => {
  initAlertBarDemo();
  initTabsDemo();
  initDialogAndToastDemo();
  initFormDemo();
});
