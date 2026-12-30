// Talks to the "Send to app" helper in the local server (tools/sendToApp.js).
// When the app is hosted as a plain website, the helper isn't there and
// detectBridge() returns null; the UI then offers normal downloads only.

const HEADERS = { 'X-SVG3D': '1' };
const API = './api/send-to/';

export async function detectBridge() {
  try {
    const res = await fetch(API + 'status', { headers: HEADERS });
    if (!res.ok) return null;
    const data = await res.json();
    return data.ok ? data : null;
  } catch {
    return null;
  }
}

/** Save the file locally and open it in the chosen program. */
export async function sendModel(appId, format, blob, name) {
  const q = new URLSearchParams({ app: appId, format, name });
  const res = await fetch(`${API}send?${q}`, { method: 'POST', headers: HEADERS, body: blob });
  const data = await res.json().catch(() => ({ error: `Server error ${res.status}` }));
  if (!res.ok) throw Object.assign(new Error(data.error || 'Send failed'), { file: data.file });
  if (data.link) window.location.href = data.link; // e.g. fusion360:// — the browser hands it to Fusion
  return data;
}

export async function openExportFolder() {
  await fetch(API + 'open-folder', { method: 'POST', headers: HEADERS });
}

export async function setProgramPath(appId, programPath) {
  const res = await fetch(API + 'set-path', {
    method: 'POST',
    headers: { ...HEADERS, 'Content-Type': 'application/json' },
    body: JSON.stringify({ app: appId, path: programPath }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Could not save');
  return data.apps;
}
