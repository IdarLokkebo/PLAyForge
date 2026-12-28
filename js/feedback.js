/* Send feedback: a comment, a bug report or an idea goes to Idar, with no account and no email.
   The form posts to a small relay (feedback-relay/, a Cloudflare Worker) that files it as an issue in a private
   GitHub repository. The GitHub token lives in the relay, never in this program.
   Until RELAY is filled in, the form falls back to opening a prefilled "new issue" page on the public repository
   (needs a GitHub account, and the form then warns that it is public). */
globalThis.Feedback = (() => {
  let RELAY = 'https://playforge-feedback.dundelta.workers.dev/';
  const REPO = 'IdarLokkebo/PLAyForge', MAXURL = 7000, $ = id => document.getElementById(id);
  const KINDS = {
    bug: ['Something is wrong', 'bug', 'Bug: ', 'What happened? What did you click or change, and what did you expect to see?'],
    idea: ['I have an idea', 'enhancement', 'Idea: ', 'What would you like PLAyForge to do? What would you use it for?'],
    note: ['A comment', '', 'Comment: ', 'Anything you want to say about how it looks, feels or prints.']};
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]);
  const version = () => (navigator.userAgent.match(/playforge\/([\d.]+)/i) || [])[1];
  /* what gets added when the box is ticked: only about the program, never designs, names or files */
  function details() {
    const v = version(), d = document.documentElement.dataset.look;
    return [['PLAyForge', v ? v + ' (installed program)' : 'in a browser'], ['Tool open', document.body.dataset.tool || '?'], ['Computer', navigator.userAgent.replace(/\s*Electron\/[\d.]+/, '').replace(/\s*playforge\/[\d.]+/i, '')],
      ['Window', `${innerWidth} × ${innerHeight}`], ['Theme', d || '?']].map(([k, x]) => `- ${k}: ${x}`).join('\n') }
  const dlg = document.createElement('dialog'); dlg.id = 'feedback'; dlg.setAttribute('aria-labelledby', 'fb-t'); let kind = 'bug', text = '', title = '', who = '', inc = true, note = '', busy = false;
  try { who = localStorage.getItem('playforge-feedback-name') || '' } catch (e) {}
  const message = () => ({kind, title: title.trim(), text: text.trim(), name: who.trim(), app: version() || 'browser', details: inc ? details() : ''});
  const preview = () => { const m = message(); return `${KINDS[kind][2]}${m.title || '…'}\n\n${m.text || '(no text yet)'}\n\n---\nFrom: ${m.name || '(no name)'}${m.details ? '\n\n' + m.details : ''}` };
  const link = () => { const m = message(), k = KINDS[kind], body = m.text + '\n\n---\nSent from PLAyForge' + (m.details ? '\n' + m.details : ''); return `https://github.com/${REPO}/issues/new?title=${encodeURIComponent(k[2] + m.title)}&body=${encodeURIComponent(body)}${k[1] ? '&labels=' + k[1] : ''}` };
  const ready = () => title.trim() && text.trim() && !busy;
  function draw() {
    const k = KINDS[kind];
    dlg.innerHTML = `<div class="dh"><h2 id="fb-t">${Icon('chat')}Send feedback</h2><button class="ib" data-x aria-label="Close">${Icon('close')}</button></div>`
      + (RELAY ? `<p class="fb-warn" role="note">Your message goes straight to Idar. No account is needed, and it is not shown to anyone else.</p>`
        : `<p class="fb-warn" role="note"><b>This is public.</b> It becomes an issue on GitHub, in <a href="https://github.com/${REPO}/issues" target="_blank" rel="noopener">${REPO}</a>, which anyone can read, and you need a free GitHub account. Nothing is posted until you press the green button there.</p>`)
      + `<div class="seg"><span>What is it?</span><div>${Object.entries(KINDS).map(([a, v]) => `<button data-kind="${a}" aria-pressed="${a === kind}">${v[0]}</button>`).join('')}</div></div>`
      + `<label class="fb-l" for="fb-title">Short title</label><input class="txt" id="fb-title" maxlength="120" value="${esc(title)}" placeholder="A few words">`
      + `<label class="fb-l" for="fb-text">Details</label><textarea id="fb-text" rows="6" maxlength="6000" placeholder="${esc(k[3])}">${esc(text)}</textarea>`
      + (RELAY ? `<label class="fb-l" for="fb-name">Your name (optional, so Idar knows who to ask)</label><input class="txt" id="fb-name" maxlength="60" value="${esc(who)}">` : '')
      + `<label class="chk fb-c">Add details about my computer and PLAyForge<input type="checkbox" id="fb-inc" ${inc ? 'checked' : ''}></label>`
      + `<details class="fb-d"><summary>See exactly what will be sent</summary><pre id="fb-pre">${esc(preview())}</pre><p>No designs, file names or saved settings are included.</p></details>`
      + `<input class="fb-hp" id="fb-hp" tabindex="-1" autocomplete="off" aria-hidden="true">`
      + `<p role="status" class="fb-n">${esc(note)}</p><div class="add"><button class="go" data-act="send" ${ready() ? '' : 'disabled'}>${RELAY ? 'Send' : 'Open on GitHub'}</button><button data-act="copy" ${title.trim() && text.trim() ? '' : 'disabled'}>Copy the text</button></div>`; }
  /* typing must not rebuild the form, so only the preview and the buttons are refreshed */
  function sync() { $('fb-pre').textContent = preview(); dlg.querySelector('[data-act=send]').disabled = !ready(); dlg.querySelector('[data-act=copy]').disabled = !(title.trim() && text.trim()) }
  const say = s => { note = s; const n = dlg.querySelector('.fb-n'); if (n) n.textContent = s };
  const copy = async s => { try { await navigator.clipboard.writeText(s); return true } catch (e) { const t = document.createElement('textarea'); t.value = s; document.body.append(t); t.select(); let r = false; try { r = document.execCommand('copy') } catch (x) {} t.remove(); return r } };
  dlg.addEventListener('input', e => { if (e.target.id === 'fb-title') title = e.target.value; if (e.target.id === 'fb-text') text = e.target.value; if (e.target.id === 'fb-name') { who = e.target.value; try { localStorage.setItem('playforge-feedback-name', who) } catch (x) {} } sync() });
  dlg.addEventListener('change', e => { if (e.target.id === 'fb-inc') { inc = e.target.checked; sync() } });
  async function send() {
    if (!RELAY) { const u = link(); if (u.length > MAXURL) { const c = await copy(message().text); window.open(u.split('&body=')[0], '_blank', 'noopener'); return say('The text is long, so GitHub gets only the title. ' + (c ? 'The details are copied: paste them into the big box.' : 'Copy the details with "Copy the text".')) }
      window.open(u, '_blank', 'noopener'); return say('GitHub is opening. Read it through and press "Submit new issue". You can close this window.') }
    busy = true; sync(); say('Sending…');
    try { const r = await fetch(RELAY, {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({...message(), website: $('fb-hp').value})}), j = await r.json().catch(() => ({}));
      if (r.ok) { title = text = ''; busy = false; draw(); say(j.message || 'Thank you. It reached Idar.'); return }
      say((j.message || 'It did not go through.') + ' You can use "Copy the text" and send it another way.') }
    catch (e) { say('Could not reach the feedback address. Check the internet connection, or use "Copy the text" and send it another way.') }
    busy = false; sync() }
  dlg.addEventListener('click', async e => {
    if (e.target === dlg) return dlg.close(); const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if ('x' in d) return dlg.close(); if (d.kind) { kind = d.kind; note = ''; return draw() }
    if (d.act === 'copy') return say(await copy(preview()) ? 'Copied.' : 'Copying did not work. Select the text under "See exactly what will be sent".');
    if (d.act === 'send') send() });
  document.body.append(dlg);
  return {open: k => { if (KINDS[k]) kind = k; note = ''; draw(); if (!dlg.open) dlg.showModal(); $('fb-title').focus() }, message, preview, link, details, useRelay: u => { RELAY = u } } })();
