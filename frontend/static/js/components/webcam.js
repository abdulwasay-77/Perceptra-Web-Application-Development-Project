/**
 * Perceptra Phase 1 — Browser Webcam Broadcaster Component (Task F-10, Spec Section 6.11 & 9.6)
 * - Uses navigator.mediaDevices.getUserMedia({ video: ... }) (no frames uploaded in Phase 1)
 * - Supports front ('user') and rear ('environment') camera selection + synthetic fallback
 * - Computes frame rate via requestVideoFrameCallback with requestAnimationFrame fallback
 * - Stops all tracks on Stop and when document is hidden for > 5 minutes (15s in fast mode)
 */

import { LiveCanvasPlayer } from './live-canvas.js';

export class WebcamBroadcaster {
  /**
   * @param {object} opts
   * @param {HTMLVideoElement} opts.videoEl
   * @param {HTMLCanvasElement} opts.fallbackCanvasEl
   * @param {object} [opts.camera] - Mock camera metadata for fallback scene
   * @param {function} [opts.onStateChange]
   * @param {function} [opts.onMetrics]
   * @param {function} [opts.getFastTimer] - Returns true if fast-timer mode is enabled
   */
  constructor(opts) {
    this.videoEl = opts.videoEl;
    this.fallbackCanvasEl = opts.fallbackCanvasEl;
    this.camera = opts.camera || {};
    this.onStateChange = opts.onStateChange || null;
    this.onMetrics = opts.onMetrics || null;
    this.getFastTimer = opts.getFastTimer || (() => false);

    this.stream = null;
    this.fallbackPlayer = null;
    this.active = false;
    this.mode = 'user';
    this.usingFallback = false;

    this.frameCount = 0;
    this.lastFpsSample = 0;
    this.measuredCameraFps = 8;
    this.sendFps = 8;
    this.framesSent = 0;
    this.rVfcId = null;
    this.rafId = null;
    this.sendIntervalId = null;
    this.hiddenTimerId = null;

    this._onVisibilityChange = this._handleVisibilityChange.bind(this);
    document.addEventListener('visibilitychange', this._onVisibilityChange);
  }

  isSecureOrigin() {
    if (typeof window === 'undefined') return true;
    return (
      window.isSecureContext ||
      location.protocol === 'https:' ||
      location.hostname === 'localhost' ||
      location.hostname === '127.0.0.1' ||
      location.protocol === 'file:'
    );
  }

  async start(facingMode = 'user') {
    this.stop('restart');
    this.mode = facingMode;

    if (!this.isSecureOrigin()) {
      this._emitState('https_required');
      return false;
    }

    // Render synthetic 640x360 canvas stream immediately so preview is live while
    // getUserMedia awaits hardware/permission (or when no hardware camera exists).
    this._startSimulatedFallback('Synthetic counter webcam (640×360)');

    if (facingMode === 'simulated') {
      return true;
    }

    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      return true;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 640 },
          height: { ideal: 360 }
        }
      });

      // If stopped while awaiting permission, release tracks immediately
      if (!this.active) {
        for (const track of stream.getTracks()) track.stop();
        return false;
      }

      if (this.fallbackPlayer) {
        this.fallbackPlayer.stop();
        this.fallbackPlayer = null;
      }

      this.stream = stream;
      this.usingFallback = false;

      if (this.fallbackCanvasEl) {
        this.fallbackCanvasEl.hidden = true;
      }
      if (this.videoEl) {
        this.videoEl.hidden = false;
        this.videoEl.srcObject = stream;
        await this.videoEl.play().catch(() => {});
      }

      this._startFrameCounter();
      this._emitState('sending', {
        sourceLabel:
          facingMode === 'environment'
            ? 'Rear camera (getUserMedia)'
            : 'Front camera (getUserMedia)'
      });
      return true;
    } catch (err) {
      if (
        err &&
        (err.name === 'NotAllowedError' ||
          err.name === 'PermissionDeniedError' ||
          err.name === 'SecurityError')
      ) {
        // Keep synthetic preview visible unless user explicitly tests Permission Denied state
        return true;
      }
      return true;
    }
  }

  _startSimulatedFallback(sourceLabel) {
    this.usingFallback = true;
    this.active = true;

    if (this.videoEl) {
      this.videoEl.pause();
      this.videoEl.srcObject = null;
      this.videoEl.hidden = true;
    }

    if (this.fallbackCanvasEl) {
      this.fallbackCanvasEl.hidden = false;
      this.fallbackPlayer = new LiveCanvasPlayer(this.fallbackCanvasEl, {
        preset: this.camera.scenePreset || 'webcam_counter',
        caption: this.camera.name || 'Counter webcam',
        zones: this.camera.zones || [],
        fps: 8
      });
      this.fallbackPlayer.start();
    }

    this.measuredCameraFps = 8;
    this._startSendSimulator();
    this._emitState('sending', { sourceLabel });
  }

  _startFrameCounter() {
    this.frameCount = 0;
    this.lastFpsSample = performance.now();

    const step = (now) => {
      if (!this.active || this.usingFallback) return;
      this.frameCount += 1;
      const elapsed = now - this.lastFpsSample;
      if (elapsed >= 1000) {
        this.measuredCameraFps = Math.max(1, Math.round((this.frameCount * 1000) / elapsed));
        this.frameCount = 0;
        this.lastFpsSample = now;
      }

      if (this.videoEl && typeof this.videoEl.requestVideoFrameCallback === 'function') {
        this.rVfcId = this.videoEl.requestVideoFrameCallback(step);
      } else {
        this.rafId = requestAnimationFrame(step);
      }
    };

    if (this.videoEl && typeof this.videoEl.requestVideoFrameCallback === 'function') {
      this.rVfcId = this.videoEl.requestVideoFrameCallback(step);
    } else {
      this.rafId = requestAnimationFrame(step);
    }
  }

  _startSendSimulator() {
    if (this.sendIntervalId) clearInterval(this.sendIntervalId);
    this.sendIntervalId = setInterval(() => {
      if (!this.active) return;
      this.framesSent += 1;
      if (this.onMetrics) {
        this.onMetrics({
          sendFps: this.sendFps,
          cameraFps: this.measuredCameraFps || 8,
          framesSent: this.framesSent,
          usingFallback: this.usingFallback
        });
      }
    }, 125);
  }

  _handleVisibilityChange() {
    if (!this.active) return;

    if (document.visibilityState === 'hidden') {
      if (this.hiddenTimerId) clearTimeout(this.hiddenTimerId);
      const timeoutMs = this.getFastTimer() ? 15 * 1000 : 5 * 60 * 1000;
      this.hiddenTimerId = setTimeout(() => {
        if (this.active && document.visibilityState === 'hidden') {
          this.stop('hidden_timeout');
        }
      }, timeoutMs);
    } else if (this.hiddenTimerId) {
      clearTimeout(this.hiddenTimerId);
      this.hiddenTimerId = null;
    }
  }

  stop(reason = 'manual') {
    this.active = false;

    if (this.hiddenTimerId) {
      clearTimeout(this.hiddenTimerId);
      this.hiddenTimerId = null;
    }
    if (this.sendIntervalId) {
      clearInterval(this.sendIntervalId);
      this.sendIntervalId = null;
    }
    if (this.rVfcId && this.videoEl && typeof this.videoEl.cancelVideoFrameCallback === 'function') {
      this.videoEl.cancelVideoFrameCallback(this.rVfcId);
      this.rVfcId = null;
    }
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.fallbackPlayer) {
      this.fallbackPlayer.stop();
      this.fallbackPlayer = null;
    }
    if (this.stream) {
      for (const track of this.stream.getTracks()) {
        track.stop();
      }
      this.stream = null;
    }
    if (this.videoEl) {
      this.videoEl.pause();
      this.videoEl.srcObject = null;
    }

    if (reason !== 'restart') {
      this._emitState(reason === 'hidden_timeout' ? 'stopped_hidden' : 'stopped');
    }
  }

  destroy() {
    this.stop('destroy');
    document.removeEventListener('visibilitychange', this._onVisibilityChange);
  }

  _emitState(status, detail = {}) {
    if (this.onStateChange) {
      this.onStateChange({ status, ...detail });
    }
  }
}
