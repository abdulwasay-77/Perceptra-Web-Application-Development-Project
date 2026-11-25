/**
 * Stream addresses from brand presets (FR-ST-08).
 */

/** Build a stream address from a brand preset (password masked). */
export function streamUrl({ type, brand, host, port, channel, stream, user }, mask = true) {
  const h = host || '<camera-ip>';
  const auth = user ? `${user}:${mask ? '••••••' : '****'}@` : '';
  if (type === 'mjpeg') return `http://${auth}${h}:${port || 80}/video.mjpg`;
  if (type === 'file') return 'file://C:/Perceptra/samples/test-clip.mp4';
  const p = port || 554;
  const ch = Number(channel) || 1;
  switch (brand) {
    case 'hikvision': return `rtsp://${auth}${h}:${p}/Streaming/Channels/${ch}0${stream === 'main' ? 1 : 2}`;
    case 'dahua': return `rtsp://${auth}${h}:${p}/cam/realmonitor?channel=${ch}&subtype=${stream === 'main' ? 0 : 1}`;
    case 'tapo': return `rtsp://${auth}${h}:${p}/stream${stream === 'main' ? 1 : 2}`;
    default: return `rtsp://${auth}${h}:${p}/onvif${stream === 'main' ? 1 : 2}`;
  }
}
