// PLAyForge desktop shell: runs the same page from a small local server inside a window.
// Presets live in the window's own storage (inside the user's app-data folder, never in the program folder),
// so installing an update does not touch them. They are also mirrored to presets-backup.json,
// and copied into backups/ before every update.
const {app, BrowserWindow, Menu, dialog, shell} = require('electron');
const {autoUpdater} = require('electron-updater');
const fs = require('node:fs');
const path = require('node:path');

const PORT = 47821; // fixed, so the page keeps the same address (and so the same saved presets) every time
const data = () => app.getPath('userData');
const mirror = () => path.join(data(), 'presets-backup.json');
let splash, win, port, server, updating = false, quitting = false;

if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

const MIME = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff', '.png': 'image/png', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.json': 'application/json'};
function listen(p) {
  const root = path.join(__dirname, '..');
  const s = require('node:http').createServer((q, r) => {
    try {
      // only this window talks to the server: refuse a request that arrives under any other host name
      if (!new RegExp('^(127\\.0\\.0\\.1|localhost):' + s.address().port + '$').test(q.headers.host || '')) throw 0;
      const u = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = path.normalize(path.join(root, u === '/' ? 'index.html' : u));
      if (!f.startsWith(root + path.sep) || /[\\/](desktop|node_modules)[\\/]/.test(f)) throw 0;
      fs.readFile(f, (err, buf) => err ? r.writeHead(404).end('Not found') : r.writeHead(200, {'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache'}).end(buf));
    } catch { r.writeHead(404).end('Not found'); }
  });
  return new Promise((ok, no) => s.once('error', no).listen(p, '127.0.0.1', () => ok(s)));
}
async function startServer() {
  for (let p = PORT; p < PORT + 20; p++) { try { server = await listen(p); return p; } catch (e) { if (e.code !== 'EADDRINUSE') throw e; } }
  throw new Error('No free port');
}
const SPLASH = `<body style="margin:0;height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;background:#14162a;color:#e8eaf6;font:600 22px system-ui,sans-serif;-webkit-app-region:drag;border:1px solid #2a2e45;box-sizing:border-box">
<div>PLAyForge</div><div style="font:14px system-ui;opacity:.7">Loading, one moment…</div>
<div style="width:260px;height:6px;border-radius:3px;background:#2a2e45;overflow:hidden"><div style="width:40%;height:100%;border-radius:3px;background:#ffc457;animation:m 1.2s ease-in-out infinite alternate"></div></div>
<style>@keyframes m{from{margin-left:0}to{margin-left:60%}}</style></body>`;
const log = m => { try { fs.appendFileSync(path.join(data(), 'playforge.log'), new Date().toISOString() + ' ' + m + '\n'); } catch {} };
const fail = e => { if (splash) try { splash.destroy(); } catch {} log('FATAL ' + (e && e.stack || e)); try { dialog.showErrorBox('PLAyForge could not start', String(e && e.stack || e).slice(0, 800) + '\n\nDetails: ' + path.join(data(), 'playforge.log')); } catch {} app.exit(1); };
process.on('uncaughtException', fail); process.on('unhandledRejection', fail);

const dump = async () => { try { return JSON.parse(await win.webContents.executeJavaScript('JSON.stringify(localStorage)')); } catch { return null; } };
async function saveMirror() {
  const d = await dump();
  if (d && Object.keys(d).length) fs.writeFileSync(mirror(), JSON.stringify({app: app.getVersion(), at: new Date().toISOString(), keys: d}));
}
async function snapshot(tag) { // a dated copy that is kept
  await saveMirror();
  if (!fs.existsSync(mirror())) return;
  const dir = path.join(data(), 'backups'); fs.mkdirSync(dir, {recursive: true});
  fs.copyFileSync(mirror(), path.join(dir, `presets-${new Date().toISOString().replace(/[:.]/g, '-')}-${tag}.json`));
  const all = fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort();
  for (const f of all.slice(0, Math.max(0, all.length - 15))) fs.unlinkSync(path.join(dir, f));
}
async function putKeys(keys) {
  await win.webContents.executeJavaScript(`(()=>{const k=${JSON.stringify(keys)};for(const n in k)localStorage.setItem(n,k[n])})()`);
  win.webContents.reload();
}
async function restoreIfEmpty() { // e.g. the window's storage was cleared, or the port had to change
  const d = await dump();
  if (d && !Object.keys(d).length && fs.existsSync(mirror())) {
    try { await putKeys(JSON.parse(fs.readFileSync(mirror(), 'utf8')).keys); } catch {}
  }
}

async function exportPresets() {
  const r = await dialog.showSaveDialog(win, {title: 'Save my presets', defaultPath: 'playforge-presets.json', filters: [{name: 'PLAyForge presets', extensions: ['json']}]});
  if (r.canceled) return;
  fs.writeFileSync(r.filePath, JSON.stringify({playforge: 1, keys: await dump()}, null, 1));
}
async function importPresets() {
  const r = await dialog.showOpenDialog(win, {title: 'Load presets', properties: ['openFile'], filters: [{name: 'PLAyForge presets', extensions: ['json']}]});
  if (r.canceled) return;
  try {
    if (fs.statSync(r.filePaths[0]).size > 5e6) throw 0;
    const j = JSON.parse(fs.readFileSync(r.filePaths[0], 'utf8')), k = j.keys;
    if (!k || typeof k !== 'object') throw 0;
    const ok = await dialog.showMessageBox(win, {type: 'question', buttons: ['Load', 'Cancel'], defaultId: 1, message: 'Load these presets?', detail: 'Presets with the same name in this app are replaced. A backup of the current ones is saved first.'});
    if (ok.response) return;
    await snapshot('before-import');
    await putKeys(Object.fromEntries(Object.entries(k).map(([a, b]) => [a, String(b)])));
  } catch { dialog.showErrorBox('PLAyForge', 'That file is not a PLAyForge presets file.'); }
}

// ---- updates: only stable GitHub releases (pre-releases and drafts are ignored)
autoUpdater.autoDownload = false;
autoUpdater.fullChangelog = true; // someone who skipped versions sees the notes of every version they missed
autoUpdater.allowPrerelease = false;
autoUpdater.autoInstallOnAppQuit = false;
let manual = false;
// The text Idar wrote for the release, shown as plain text. Nothing is generated: with no text, the prompt says so.
const clean = n => String(n || '').replace(/<\s*(br|\/p|\/li|\/h\d|\/div)[^>]*>/gi, '\n').replace(/<li[^>]*>/gi, '- ').replace(/<[^>]*>/g, '')
  .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&amp;/g, '&')
  .replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
const plain = n => {
  if (Array.isArray(n)) { // one entry per version, newest first; name the version when there is more than one
    const list = n.map(x => ({v: x && x.version, t: clean(x && x.note)})).filter(x => x.t);
    n = list.length > 1 ? list.map(x => `${x.v}:\n${x.t}`).join('\n\n') : list.map(x => x.t).join('');
    return String(n).slice(0, 3000);
  }
  return clean(n).slice(0, 3000);
};
// The update window is a small page of our own, so "What is in this update:" can be bold. It answers through its title.
const askUpdate = info => new Promise(done => {
  const w = new BrowserWindow({parent: win, modal: true, width: 480, height: 420, minWidth: 380, minHeight: 320, show: false, autoHideMenuBar: true, minimizable: false, maximizable: false, backgroundColor: '#14162a', title: 'PLAyForge update', icon: path.join(__dirname, 'icon.png'), webPreferences: {contextIsolation: true, sandbox: true}});
  w.removeMenu(); let out = false;
  const fin = v => { if (out) return; out = true; done(v); if (!w.isDestroyed()) w.destroy(); };
  w.webContents.on('page-title-updated', (e, t) => { if (/^answer:/.test(t)) { e.preventDefault(); fin(t === 'answer:yes'); } });
  w.on('closed', () => fin(false));
  w.webContents.setWindowOpenHandler(() => ({action: 'deny'})); w.webContents.on('will-navigate', e => e.preventDefault());
  w.once('ready-to-show', () => w.show());
  w.loadFile(path.join(__dirname, 'update-prompt.html'), {query: {v: String(info.version).slice(0, 40), c: app.getVersion(), n: plain(info.releaseNotes)}}).catch(() => fin(false));
});
autoUpdater.on('update-available', async info => {
  if (await askUpdate(info)) { updating = true; autoUpdater.downloadUpdate().catch(e => { updating = false; dialog.showErrorBox('PLAyForge', 'The update could not be downloaded.\n' + e.message); }); }
});
autoUpdater.on('update-not-available', () => { if (manual) dialog.showMessageBox(win, {type: 'info', message: 'You have the latest version.', detail: 'PLAyForge ' + app.getVersion()}); manual = false; });
autoUpdater.on('error', e => { updating = false; if (manual) dialog.showErrorBox('PLAyForge', 'Could not check for updates.\n' + (e.message || e).toString().slice(0, 300)); manual = false; });
autoUpdater.on('update-downloaded', async info => {
  const notes = plain(info.releaseNotes).slice(0, 800);
  const r = await dialog.showMessageBox(win, {type: 'info', buttons: ['Restart and update', 'Later'], defaultId: 0, message: `PLAyForge ${info.version} is ready`, detail: `You have ${app.getVersion()}. PLAyForge restarts to finish and your presets stay.\n\nWhat is in this update:\n${notes || 'No description was written for this update.'}`});
  if (!r.response) { await snapshot('before-update-' + app.getVersion()); quitting = true; autoUpdater.quitAndInstall(); }
  else autoUpdater.autoInstallOnAppQuit = true;
});
const checkNow = () => { if (!app.isPackaged) return dialog.showMessageBox(win, {message: 'Updates only work in the installed app.'}); manual = true; autoUpdater.checkForUpdates().catch(() => {}); };

function menu() {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    {label: 'File', submenu: [
      {label: 'Save my presets to a file…', click: exportPresets}, {label: 'Load presets from a file…', click: importPresets},
      {label: 'Open the backups folder', click: () => { fs.mkdirSync(path.join(data(), 'backups'), {recursive: true}); shell.openPath(path.join(data(), 'backups')); }},
      {type: 'separator'}, {role: 'quit'}]},
    {label: 'View', submenu: [{role: 'reload'}, {role: 'togglefullscreen'}, {role: 'zoomIn'}, {role: 'zoomOut'}, {role: 'resetZoom'}, ...(app.isPackaged ? [] : [{role: 'toggleDevTools'}])]},
    {label: 'Help', submenu: [{label: 'Check for updates…', click: checkNow}, {label: 'About PLAyForge ' + app.getVersion(), click: () => dialog.showMessageBox(win, {message: 'PLAyForge ' + app.getVersion(), detail: 'https://github.com/IdarLokkebo/PLAyForge'})}]},
  ]));
}

app.whenReady().then(async () => {
  log('starting ' + app.getVersion());
  port = await startServer();
  splash = new BrowserWindow({width: 420, height: 240, frame: false, resizable: false, movable: true, show: false, backgroundColor: '#14162a', alwaysOnTop: true, skipTaskbar: true, icon: path.join(__dirname, 'icon.png')});
  splash.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(SPLASH));
  splash.once('ready-to-show', () => splash && splash.show());
  win = new BrowserWindow({show: false, width: 1400, height: 900, minWidth: 900, minHeight: 600, backgroundColor: '#14162a', title: 'PLAyForge', icon: path.join(__dirname, 'icon.png'), webPreferences: {contextIsolation: true, sandbox: true}});
  menu();
  win.webContents.setWindowOpenHandler(({url}) => { if (/^https:/.test(url)) shell.openExternal(url); return {action: 'deny'}; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith(`http://127.0.0.1:${port}/`)) { e.preventDefault(); if (/^https:/.test(url)) shell.openExternal(url); } });
  win.webContents.session.setPermissionRequestHandler((_w, _p, done) => done(false)); // the page needs no camera, location or similar
  win.webContents.on('will-attach-webview', e => e.preventDefault());
  win.webContents.session.on('will-download', (_e, item) => { /* exports save through the normal save dialog */ });
  win.webContents.once('did-finish-load', () => { restoreIfEmpty(); });
  win.on('close', async e => { if (quitting) return; e.preventDefault(); quitting = true; try { await saveMirror(); } catch {} win.destroy(); });
  setInterval(() => { if (!updating) saveMirror(); }, 60000);
  await win.loadURL(`http://127.0.0.1:${port}/`);
  log('window loaded');
  win.show(); if (splash) { splash.destroy(); splash = null; }
  if (process.env.PLAYFORGE_SMOKE) { // CI check: the page really rendered, then quit
    await new Promise(r => setTimeout(r, 4000));
    const t = await win.webContents.executeJavaScript('document.title+"|"+document.querySelectorAll(".tools a").length+"|"+!!window.THREE');
    fs.writeFileSync(process.env.PLAYFORGE_SMOKE, t); quitting = true; app.exit(0);
  }
  if (app.isPackaged) setTimeout(() => autoUpdater.checkForUpdates().catch(() => {}), 5000);
}).catch(fail);
app.on('window-all-closed', () => { if (server) server.close(); app.quit(); });
