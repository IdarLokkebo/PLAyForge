// PLAyForge feedback relay: a Cloudflare Worker that turns a message from the app into an issue
// in a PRIVATE GitHub repository. The GitHub token lives here as a secret, never inside the app.
// Settings (Cloudflare dashboard > the Worker > Settings > Variables and secrets):
//   GITHUB_TOKEN  secret   fine-grained token, only the feedback repository, permission "Issues: Read and write"
//   REPO          text     for example IdarLokkebo/PLAyForge-feedback
//   RL            KV       a KV namespace, used to count messages per sender and per day
const PER_SENDER_PER_HOUR = 5, PER_DAY = 60, MAX_BODY = 12000;
const KINDS = {bug: ['Bug: ', 'bug'], idea: ['Idea: ', 'enhancement'], note: ['Comment: ', 'comment']};
const cors = {'access-control-allow-origin': '*', 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400'};
const reply = (status, msg) => new Response(JSON.stringify({ok: status < 300, message: msg}), {status, headers: {...cors, 'content-type': 'application/json'}});
const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, n);
const defang = s => s.replace(/@(?=[\w-])/g, '@\u200b'); // so a message cannot ping people
async function hash(s) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].slice(0, 8).map(x => x.toString(16).padStart(2, '0')).join('') }
async function count(env, key, ttl) { const n = +(await env.RL.get(key)) || 0; await env.RL.put(key, String(n + 1), {expirationTtl: ttl}); return n + 1 }

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, {status: 204, headers: cors});
    if (req.method !== 'POST') return reply(405, 'Post a message here.');
    if (!/application\/json/.test(req.headers.get('content-type') || '')) return reply(415, 'Not understood.');
    const len = +req.headers.get('content-length') || 0; if (len > MAX_BODY * 2) return reply(413, 'That message is too long.');
    let m; try { m = JSON.parse((await req.text()).slice(0, MAX_BODY * 2)) } catch { return reply(400, 'Not understood.') }
    if (m.website) return reply(200, 'Thank you.'); // hidden field: only robots fill it in, so pretend it worked
    const k = KINDS[m.kind]; if (!k) return reply(400, 'Not understood.');
    const title = clean(m.title, 120), text = clean(m.text, 6000), name = clean(m.name, 60), info = clean(m.details, 1500), app = clean(m.app, 40);
    if (!title || !text) return reply(400, 'Write a title and some details first.');
    const who = await hash(req.headers.get('cf-connecting-ip') || 'unknown'), hour = Math.floor(Date.now() / 36e5), day = new Date().toISOString().slice(0, 10);
    if (await count(env, `s:${who}:${hour}`, 3700) > PER_SENDER_PER_HOUR) return reply(429, 'Too many messages just now. Try again in an hour.');
    if (await count(env, `d:${day}`, 90000) > PER_DAY) return reply(429, 'The inbox is full for today. Try again tomorrow.');
    const body = defang(text) + `\n\n---\n${name ? 'From: ' + defang(name) + '\n' : 'From: (no name)\n'}${app ? 'PLAyForge ' + app + '\n' : ''}${info ? '\n' + defang(info) : ''}`;
    const r = await fetch(`https://api.github.com/repos/${env.REPO}/issues`, {method: 'POST', headers: {authorization: `Bearer ${env.GITHUB_TOKEN}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28', 'user-agent': 'playforge-feedback-relay', 'content-type': 'application/json'},
      body: JSON.stringify({title: k[0] + defang(title), body, labels: [k[1]]})});
    if (!r.ok) { console.log('GitHub said', r.status, (await r.text()).slice(0, 300)); return reply(502, 'It did not go through. Try again later.') }
    return reply(200, 'Thank you. It reached Idar.');
  }
};
