// Fills the update window from the address. Everything is set as plain text, never as HTML.
const q = new URLSearchParams(location.search);
document.getElementById('t').textContent = `PLAyForge ${q.get('v') || ''} is available`;
document.getElementById('s').textContent = `You have ${q.get('c') || ''}. Your presets are backed up and kept.`;
const n = document.getElementById('notes'), text = q.get('n') || '';
if (text) n.textContent = text; else { n.textContent = 'No description was written for this update.'; n.className = 'none'; }
document.getElementById('go').onclick = () => document.title = 'answer:yes';
document.getElementById('later').onclick = () => document.title = 'answer:no';
addEventListener('keydown', e => { if (e.key === 'Escape') document.title = 'answer:no'; });
document.getElementById('go').focus();
