/**
 * Browser webcam (FR-ST-19/20, Spec 6.11). Opens the camera after permission,
 * shows a preview and counts frames that would be sent (5–10 fps).
 * Phase 2 sends JPEG frames over wss://…/ws/webcam/<id>/.
 */
export class Webcam {
  constructor(video, { fps = 8, onStatus } = {}) {
    this.video = video;
    this.fps = fps;
    this.onStatus = onStatus;
    this.stream = null;
    this.sent = 0;
    this.timer = null;
    this.facing = 'user';
  }

  static supported() {
    return Boolean(navigator.mediaDevices?.getUserMedia);
  }

  static secure() {
    return window.isSecureContext;
  }

  async start(facing = this.facing) {
    this.facing = facing;
    this.stop(false);
    this.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
    this.video.srcObject = this.stream;
    await this.video.play().catch(() => {});
    this.sent = 0;
    const started = performance.now();
    this.timer = setInterval(() => {
      this.sent += 1;
      const secs = (performance.now() - started) / 1000;
      this.onStatus?.({ state: 'sending', fps: Math.min(this.fps, this.sent / Math.max(1, secs)), sent: this.sent });
    }, 1000 / this.fps);
    this.onStatus?.({ state: 'sending', fps: 0, sent: 0 });
  }

  stop(notify = true) {
    clearInterval(this.timer);
    this.timer = null;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    if (this.video) this.video.srcObject = null;
    if (notify) this.onStatus?.({ state: 'stopped', fps: 0, sent: this.sent });
  }
}
