/* Resume Rebuilder: saving, files, links, export (Word, Google Docs, PDF, text) */
// Set this to the public site's address once it is online (e.g. 'https://resume.example.org/') so staff can copy links that open there.
const PUBLIC_URL = '';
const isPublic = () => modeKnown && !sample;
const LS = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, x) { try { localStorage.setItem(k, x); return true; } catch (e) { return false; } }, del(k) { try { localStorage.removeItem(k); } catch (e) { } } };
const LS_OK = LS.set('rr-test', '1') && (LS.del('rr-test'), true);
const strip = P => { const o = clone(P); o.jobs.forEach(j => { delete j.busy; delete j.err; }); return o; };
function snapshot() { return { app: 'resume-rebuilder', v: FORMAT_VERSION, name: S.saveName || '', savedAt: new Date().toISOString(), person: strip(S.P) }; }
function openSnap(snap, meta) {
  snap = migrate(snap);
  S.P = normalize(snap.person); sortBank(); S.hl = {}; S.undo = null; S.flyJob = null; S.tgtMsg = ''; S.open = {}; S.bankOpen = {};
  S.saveId = meta && meta.id || null; S.saveName = (meta && meta.name) || snap.name || '';
  lastSaved = JSON.stringify(snapshot().person);
  showWork(S.P.migratedFrom ? 'cur' : 'bank'); renderSaveBar(); window.scrollTo(0, 0);
  if (S.P.migratedFrom) { exStatus('This resume was saved by an earlier version of Resume Rebuilder and has been updated. Everything carried over: jobs, duties (including hidden and discarded ones), skills, settings and the AI chat. Duty tags start as Miscellaneous; add tags in the Resume Bank, or use Suggest duties to tag them.'); delete S.P.migratedFrom; }
  if (snap.newer) exStatus('This file came from a newer version of Resume Rebuilder. It opened, but some newer settings may not show here.');
}
async function packLink(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  const cs = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  const buf = new Uint8Array(await new Response(cs).arrayBuffer()); let bin = ''; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
async function unpackLink(str) {
  const b = atob(str.replace(/-/g, '+').replace(/_/g, '/')); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  const ds = new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return JSON.parse(await new Response(ds).text());
}
function parseFileText(t) { const m = t.match(/<script[^>]*id="resume-rebuilder-data"[^>]*>([\s\S]*?)<\/script>/i); return JSON.parse(m ? m[1] : t); }
const plainText = (kind, v) => { v = v || V(); return C.blocks(v.tid, buildR(v), kind).map(([r, x]) => {
  if (r === 'end') return ''; const s = x.filter(y => y !== undefined && y !== '').join(r === 'skillcat' ? '' : '\t');
  if (/bullet|duty|hist|cert$|bul2/.test(r)) return '• ' + s; if (/^(h1|section|theme|h2)$/.test(r)) return '\n' + s; return s; }).join('\n').trim(); };
function exportHTML() {
  const snap = snapshot(), name = S.P.personal.name || 'Resume', v = V();
  const json = JSON.stringify(snap).replace(/</g, '\\u003c');
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(name)} – Resume Rebuilder file</title>
<style>body{font:16px/1.5 system-ui,sans-serif;max-width:760px;margin:30px auto;padding:0 16px;color:#14201F}pre{white-space:pre-wrap;font:15px/1.45 Georgia,serif;background:#F7FAF9;border:1px solid #D9E1DF;border-radius:8px;padding:18px}.n{background:#EEF6F4;border-radius:8px;padding:12px 14px}</style></head>
<body><h1>${esc(name)}</h1><div class="n"><b>Resume Rebuilder file (format ${FORMAT_VERSION}).</b> To keep editing, open Resume Rebuilder and choose <i>Open a resume file</i>. It brings back the whole Resume Bank and every resume version: hidden and discarded duties, cover letters, references, settings and AI chats. Newer versions of Resume Rebuilder can always open this file. You can also upload it to ChatGPT, Claude or Gemini and ask for help with the resume below.</div>
<p>Saved ${esc(new Date().toLocaleString())} · ${S.P.versions.length} resume version${S.P.versions.length > 1 ? 's' : ''}. Shown: ${esc(v.name)} (${esc(C.TEMPLATES.find(t => t.id === v.tid).name)})</p>
<pre>${esc(plainText('resume', v))}</pre>${v.letter.show ? `<h2>Cover letter</h2><pre>${esc(plainText('letter', v))}</pre>` : ''}
<script type="application/json" id="resume-rebuilder-data">${json}<\/script></body></html>`;
}
async function saveBlob(name, data, type) {
  if (downloads) return downloads.save({ filename: name, data: new Blob([data], { type }) });
  const u = URL.createObjectURL(new Blob([data], { type })); const a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
}
const safeName = s => (String(s || '').replace(/[^\w\s-]/g, '').trim() || 'Resume');
$('#dlFile').onclick = async () => {
  try { await saveBlob(safeName(S.saveName || S.P.personal.name) + ' - Resume Rebuilder.html', exportHTML(), 'text/html'); exStatus('Resume file saved. Open it later with "Open a resume file" on the start page, or upload it to your own AI.'); }
  catch (e) { exStatus(e && e.code === 'declined' ? 'Save cancelled.' : 'Could not save the file: ' + ((e && e.message) || e), e && e.code !== 'declined'); }
};
const linkBase = () => isPublic() ? location.origin + location.pathname : PUBLIC_URL;
$('#copyLink').onclick = async () => {
  try { const url = linkBase() + '#r=' + await packLink(snapshot()); await navigator.clipboard.writeText(url);
    exStatus(`Link copied (${Math.round(url.length / 1000)}K characters). It opens this Resume Bank in the public Resume Rebuilder. Everything is inside the link itself and isn't stored on any server, so share it only with people you trust.`); }
  catch (e) { exStatus('Copy was blocked. Use Save resume file instead.', true); }
};
async function importFrom(getSnap) {
  const st = $('#importStatus'); st.className = 'status'; st.textContent = 'Opening…';
  try { const snap = await getSnap(); openSnap(snap, null); if (isPublic()) { S.saveId = null; writeSave(true); } st.textContent = ''; }
  catch (e) { console.error(e); st.className = 'status err'; st.textContent = (e && e.message && /Resume Rebuilder/.test(e.message)) ? e.message : 'That file or link couldn\'t be opened. Make sure it came from Resume Rebuilder and was copied completely.'; }
}
$('#importFile').onchange = e => { const f = e.target.files[0]; if (f) importFrom(async () => parseFileText(await f.text())); e.target.value = ''; };
$('#importLinkBtn').onclick = () => { const x = $('#importLink').value.trim(); const i = x.indexOf('#r='); if (i < 0) { $('#importStatus').className = 'status err'; $('#importStatus').textContent = 'That doesn\'t look like a Resume Rebuilder link (it should contain #r=).'; return; } importFrom(() => unpackLink(x.slice(i + 3))); };
async function openFromHash() { if (!/^#r=/.test(location.hash)) return; const data = location.hash.slice(3); try { history.replaceState(null, '', location.pathname); } catch (e) { } await importFrom(() => unpackLink(data)); }

/* ---------- saving in this browser (public version) ---------- */
let lastSaved = '';
const saveOn = () => isPublic() && LS_OK && LS.get('rr-saveon') !== '0';
const idx = () => { try { return JSON.parse(LS.get('rr-index') || '[]'); } catch (e) { return []; } };
const setIdx = a => LS.set('rr-index', JSON.stringify(a));
const tstr = iso => new Date(iso).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
function writeSave(force) {
  if (!saveOn() || !S.P) return;
  const snap = snapshot(), js = JSON.stringify(snap.person);
  if (!force && js === lastSaved) return;
  const list = idx();
  if (!S.saveId) { S.saveId = 'r' + Date.now().toString(36); S.saveName = S.saveName || `${S.P.personal.name || 'Resume'} – ${new Date().toLocaleDateString()}`; snap.name = S.saveName; }
  if (!LS.set('rr-doc-' + S.saveId, JSON.stringify(snap))) { S.saveErr = true; renderSaveBar(); return; }
  S.saveErr = false; lastSaved = js; S.savedAt = snap.savedAt;
  const e = list.find(x => x.id === S.saveId); if (e) { e.name = S.saveName; e.savedAt = snap.savedAt; } else list.unshift({ id: S.saveId, name: S.saveName, savedAt: snap.savedAt, archived: false });
  setIdx(list); renderSaveBar();
}
setInterval(() => writeSave(false), 2000);
function renderSaveBar() {
  const el = $('#saveBar'); el.classList.toggle('hide', !isPublic()); if (!isPublic()) return;
  if (!saveOn()) { el.innerHTML = 'Not saving in this browser. Use Save resume file to keep your work.'; return; }
  if (S.renaming) { el.innerHTML = `<input type="text" id="renameIn" value="${esc(S.saveName || '')}" aria-label="Name"><button type="button" class="sm" id="renameOk">Save name</button><button type="button" class="sm" id="renameCancel">Cancel</button>`; setTimeout(() => { const i = $('#renameIn'); i && i.focus(); }, 0); return; }
  el.innerHTML = S.saveErr ? '<span style="color:var(--acc)">Couldn\'t save in this browser (storage may be full). Use Save resume file instead.</span>' :
    `Saved in this browser as <b>${esc(S.saveName || 'Untitled')}</b>${S.savedAt ? ' · ' + esc(tstr(S.savedAt)) : ''}<button type="button" class="sm" id="renameBtn">Rename</button><button type="button" class="sm" id="dupBtn">Save as a copy</button>`;
}
$('#saveBar').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'renameBtn') { S.renaming = true; renderSaveBar(); }
  else if (b.id === 'renameCancel') { S.renaming = false; renderSaveBar(); }
  else if (b.id === 'renameOk') { S.saveName = $('#renameIn').value.trim() || S.saveName; S.renaming = false; writeSave(true); }
  else if (b.id === 'dupBtn') { S.saveId = null; S.saveName = (S.saveName || 'Resume') + ' (copy)'; writeSave(true); exStatus('Saved a copy. You\'re now editing the copy; the original is unchanged.'); }
});
$('#saveBar').addEventListener('keydown', e => { if (e.target.id === 'renameIn' && e.key === 'Enter') $('#renameOk').click(); });
function renderSaves() {
  const pub = isPublic(); $('#saveOnWrap').classList.toggle('hide', !pub || !LS_OK); $('#saveNote').classList.toggle('hide', !pub);
  $('#saveOn').checked = saveOn();
  const all = pub ? idx() : [], showArch = !!S.showArch, list = all.filter(x => showArch || !x.archived), nArch = all.filter(x => x.archived).length;
  $('#saveList').innerHTML = !pub ? '<p class="sub" style="margin:4px 0 0">Open a resume file or link that someone saved from Resume Rebuilder (old or new versions), or start a new one below.</p>' :
    (list.length ? `<ul class="savelist">${list.map(x => `<li class="${x.archived ? 'arch' : ''}">${S.renameSave === x.id ? `<span class="nm" style="flex:1"><input type="text" id="saveRenameIn" value="${esc(x.name)}" aria-label="Name"></span><span class="ac"><button type="button" class="sm" data-sv="rnok" data-id="${x.id}">Save name</button></span>` : `<span class="nm"><b>${esc(x.name)}${x.archived ? ' <span class="badge2">Archived</span>' : ''}</b><span class="sub">Saved ${esc(tstr(x.savedAt))}</span></span>
      <span class="ac"><button type="button" class="pri sm" data-sv="open" data-id="${x.id}">Open</button><button type="button" class="sm" data-sv="rename" data-id="${x.id}">Rename</button><button type="button" class="sm" data-sv="dup" data-id="${x.id}">Duplicate</button><button type="button" class="sm" data-sv="arch" data-id="${x.id}">${x.archived ? 'Restore' : 'Archive'}</button><button type="button" class="sm" data-sv="${S.confirmDel === x.id ? 'delok' : 'del'}" data-id="${x.id}">${S.confirmDel === x.id ? 'Confirm delete' : 'Delete'}</button></span>`}</li>`).join('')}</ul>` : `<p class="sub" style="margin:6px 0 0">${all.length ? 'No resumes here.' : 'No saved resumes yet. Start a new one below; it saves automatically as you work.'}</p>`) +
    (pub && nArch ? `<button type="button" class="sm" data-sv="toggleArch" style="margin-top:6px">${showArch ? 'Hide archived' : `Show archived (${nArch})`}</button>` : '') +
    (pub && all.length ? ` <button type="button" class="sm" data-sv="wipe" style="margin-top:6px">${S.confirmWipe ? 'Confirm: delete all saved resumes on this device' : 'Delete all saved resumes on this device'}</button>` : '');
}
$('#savesCard').addEventListener('click', e => {
  const b = e.target.closest('[data-sv]'); if (!b) return; const a = b.dataset.sv, id = b.dataset.id, list = idx(), x = list.find(y => y.id === id);
  if (a === 'open' && x) { try { openSnap(JSON.parse(LS.get('rr-doc-' + id)), x); } catch (er) { console.error(er); $('#importStatus').className = 'status err'; $('#importStatus').textContent = 'That saved resume couldn\'t be opened.'; } return; }
  if (a === 'rename') S.renameSave = id;
  else if (a === 'rnok' && x) { x.name = $('#saveRenameIn').value.trim() || x.name; const d = LS.get('rr-doc-' + id); if (d) { const o = JSON.parse(d); o.name = x.name; LS.set('rr-doc-' + id, JSON.stringify(o)); } setIdx(list); S.renameSave = null; }
  else if (a === 'dup' && x) { const n = 'r' + Date.now().toString(36); const o = JSON.parse(LS.get('rr-doc-' + id) || '{}'); o.name = x.name + ' (copy)'; if (LS.set('rr-doc-' + n, JSON.stringify(o))) { list.unshift({ id: n, name: o.name, savedAt: new Date().toISOString(), archived: false }); setIdx(list); } }
  else if (a === 'arch' && x) { x.archived = !x.archived; setIdx(list); }
  else if (a === 'del') S.confirmDel = id;
  else if (a === 'delok' && x) { LS.del('rr-doc-' + id); setIdx(list.filter(y => y.id !== id)); S.confirmDel = null; }
  else if (a === 'toggleArch') S.showArch = !S.showArch;
  else if (a === 'wipe') { if (!S.confirmWipe) { S.confirmWipe = true; renderSaves(); setTimeout(() => { S.confirmWipe = false; renderSaves(); }, 6000); return; } list.forEach(y => LS.del('rr-doc-' + y.id)); LS.del('rr-index'); S.confirmWipe = false; }
  renderSaves();
});
$('#savesCard').addEventListener('keydown', e => { if (e.target.id === 'saveRenameIn' && e.key === 'Enter') { const b = $('[data-sv="rnok"]'); b && b.click(); } });
$('#saveOn').onchange = e => { LS.set('rr-saveon', e.target.checked ? '1' : '0'); renderSaves(); };
$('#restart').onclick = () => { writeSave(false); S.P = null; S.saveId = null; S.saveName = ''; S.undo = null; S.flyJob = null; setTimeout(renderSaves, 0); srcText = ''; $('#paste').value = ''; $('#fileName').textContent = ''; $('#file').value = ''; $('#consent').checked = false; ready(); setStatus(''); exStatus(''); $('#workBand').classList.add('hide'); $('#intakeBand').classList.remove('hide'); $('#restart').classList.add('hide'); $('#flyout').classList.add('hide'); $('#pages').innerHTML = ''; $('#editor').innerHTML = ''; $('#bankPane').innerHTML = ''; };

/* ---------- export ---------- */
const KIND_NAME = { resume: 'Resume', letter: 'Cover Letter', refs: 'References', all: 'Resume & Cover Letter' };
const fileBase = kind => `${safeName(S.P.personal.name)} ${KIND_NAME[kind] || 'Resume'}${kind === 'resume' || kind === 'all' ? ' - ' + C.TEMPLATES.find(t => t.id === V().tid).name.replace(/[–]/g, '-') : ''}`;
const exKind = () => $('#exWhat').value || 'resume';
async function makeDocx(kind, gd) {
  const v = V(); if (!kits) kits = await (await fetch('protos.json')).json();
  const base = await (await fetch('tpl/' + v.tid + '.b64.txt')).text();
  return C.buildDocx(JSZip, base, kits[v.tid], v.tid, buildR(v), { kind, fontSet: v.fontSet === 'default' ? null : v.fontSet, accent: v.accent, margin: v.margin, adj: v.adj, bpos: bposOf(v.tid), stripFonts: gd, gdocs: gd, type: 'uint8array' });
}
$('#dlWord').onclick = async () => {
  const v = V(), kind = exKind(); exStatus('Building the Word file…', false, true);
  try { const data = await makeDocx(kind, v.app === 'gdocs');
    await saveBlob(fileBase(kind) + '.docx', data, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    exStatus(v.app === 'gdocs' ? 'Saved. In Google Drive, choose New > File upload, then open the file with Google Docs (or turn on Settings > Convert uploads).' : 'Word file saved.'); }
  catch (e) { exStatus(e && e.code === 'declined' ? 'Download cancelled.' : 'Could not save the Word file: ' + ((e && e.message) || e), e && e.code !== 'declined'); }
};
$('#dlGoogle').onclick = async () => {
  const kind = exKind(); exStatus('Uploading to your Google Drive…', false, true);
  try {
    const data = await makeDocx(kind, true); let bin = ''; for (let i = 0; i < data.length; i += 0x8000) bin += String.fromCharCode.apply(null, data.subarray(i, i + 0x8000));
    const res = await mcp.callTool('Google Drive', 'create_file', { title: fileBase(kind), base64Content: btoa(bin), contentMimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
    const p = res.payload || {}; const f = p.file || p; const id = f.id || f.fileId;
    const link = (typeof f.webViewLink === 'string' && f.webViewLink.startsWith('https://')) ? f.webViewLink : (id ? 'https://docs.google.com/document/d/' + encodeURIComponent(id) + '/edit' : '');
    exStatus('Saved to Google Drive as a Google Doc. Google may shift some spacing; check it once.', false, false, link);
  } catch (e) {
    const c = e && e.code; const msg = {
      server_not_connected: 'Google Drive isn\'t connected. Add it in claude.ai Settings → Connectors, then try again.',
      needs_reauth: 'Google Drive needs to be reconnected in claude.ai Settings → Connectors.',
      approval_required: 'Saving to Google Drive needs your approval. Click the button again and choose Allow.',
      not_in_manifest: 'Google Drive access is turned off for this page.',
      blocked_by_policy: 'Your organization blocks this Google Drive action.',
      selection_required: 'Choose which Google Drive account to use when Claude asks, then try again.'
    }[c] || ((c === 'server_unavailable' || c === 'upstream_error') ? 'Google Drive didn\'t answer. Check your Drive before trying again; the file may already be there.' : 'Could not save to Google Drive: ' + ((e && e.message) || e));
    exStatus(msg, true);
  }
};
$('#dlPdf').onclick = () => {
  if (CL) { exStatus('The Claude viewer blocks printing, so this page can\'t make a PDF directly. Two easy ways: download the Word file and use File > Save As > PDF in Word, or use Save to Google Docs and then File > Download > PDF in Google Docs.'); return; }
  const v = V(), kind = exKind(), m = margins(v.tid), R = buildR(v);
  const kinds = kind === 'all' ? pageList(v).map(p => p.k) : [kind];
  $('#printPage').textContent = `@page{size:8.5in 11in;margin:${m.t}in ${m.lr}in ${m.b}in}`;
  $('#printArea').innerHTML = kinds.map((k, i) => `<div class="${i ? 'pbrk' : ''}">${pageHTML(v.tid, k, { R })}</div>`).join(''); applyAdj($('#printArea'));
  exStatus('In the print window, choose "Save as PDF" (or "Microsoft Print to PDF") as the printer. Set margins to Default and turn off headers and footers.');
  setTimeout(() => window.print(), 50);
};
$('#copyText').onclick = async () => {
  const kind = exKind(), kinds = kind === 'all' ? pageList(V()).map(p => p.k) : [kind];
  try { await navigator.clipboard.writeText(kinds.map(k => plainText(k)).join('\n\n\n')); exStatus('Plain text copied.'); } catch (e) { exStatus('Copy was blocked by the browser.', true); }
};
