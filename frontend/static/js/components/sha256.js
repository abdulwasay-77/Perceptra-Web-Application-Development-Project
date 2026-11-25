/**
 * SHA-256 in the browser (Web Crypto). The file never leaves the device.
 */
export async function sha256Hex(buffer) {
  if (!window.crypto?.subtle) throw new Error('Hashing needs HTTPS or localhost.');
  const digest = await window.crypto.subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Read a File with progress (0..1) and hash it. */
export function hashFile(file, onProgress) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onprogress = (e) => { if (e.lengthComputable) onProgress?.(e.loaded / e.total); };
    reader.onerror = () => reject(reader.error);
    reader.onload = async () => {
      onProgress?.(1);
      try { resolve(await sha256Hex(reader.result)); } catch (err) { reject(err); }
    };
    reader.readAsArrayBuffer(file);
  });
}
