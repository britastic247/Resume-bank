/* Resume Rebuilder: start page, building the bank, AI-driven actions */
function setMode() {
  const claudeMode = !!sample;
  $('#modeNote').innerHTML = !modeKnown ? 'Checking for Claude…' : claudeMode ? 'AI: Claude, built into this page.' : 'AI: copy-and-paste mode. You\'ll copy each prompt into ChatGPT, Claude, Gemini or Copilot and paste the answer back. Works with free accounts.';
  if (modeKnown && claudeMode) $('#tagline').textContent = 'Staff tool';
  renderSaves(); if (modeKnown && !claudeMode && !S.hashChecked) { S.hashChecked = true; openFromHash(); }
  $('#aiPick').classList.toggle('hide', !modeKnown || claudeMode); $('#aiUsage').innerHTML = usageNote();
  if (modeKnown && !claudeMode) { $('#tagline').textContent = 'Free resume helper'; $('#privacy').classList.remove('hide'); }
  estimate(); if (S.P) renderAll();
}
function setStatus(t, err, busy, note) { const el = $('#status'); el.className = 'status' + (err ? ' err' : '') + (busy ? ' busy' : ''); el.innerHTML = busy ? `<span class="bigspin" aria-hidden="true"></span><span><b>${esc(t)}</b>${note ? `<br><span class="sub">${esc(note)}</span>` : ''}</span>` : esc(t); }
function exStatus(t, err, busy, link) { const el = $('#exStatus'); if (!el) return; el.className = 'status' + (err ? ' err' : ''); el.innerHTML = (busy ? '<span class="spin"></span>' : '') + esc(t) + (link ? ` <a href="${esc(link)}" target="_blank" rel="noopener">Open it</a>` : ''); }
const tip = t => `<span class="tip" tabindex="0" aria-label="More info">i<span class="tipbox">${esc(t)}</span></span>`;

/* ---------- start page ---------- */
const itab = f => { $('#tabFile').setAttribute('aria-selected', f); $('#tabPaste').setAttribute('aria-selected', !f); $('#paneFile').classList.toggle('hide', !f); $('#panePaste').classList.toggle('hide', f); ready(); };
$('#tabFile').onclick = () => itab(true); $('#tabPaste').onclick = () => itab(false);
const pasteMode = () => $('#tabPaste').getAttribute('aria-selected') === 'true';
function ready() { const has = pasteMode() ? $('#paste').value.trim().length > 30 : !!srcText; $('#go').disabled = !(has && $('#consent').checked); estimate(); }
const PLANS = [
  ['ChatGPT Free', 27000, 'Unlimited everyday text chats'],
  ['ChatGPT Plus ($20/mo)', 54000, 'Higher limits on advanced features'],
  ['Claude Free', 0, 'Session limit that resets every 5 hours; varies with demand'],
  ['Claude Pro ($20/mo)', 200000, 'At least 5× Free per 5-hour session, plus a weekly limit'],
  ['Gemini (no plan)', 32000, 'Standard limits']
];
const fmtTok = n => (Math.max(500, Math.round(n / 500) * 500)).toLocaleString();
function planTable(biggest) {
  const k = n => n >= 1e6 ? (n / 1e6) + 'M' : Math.round(n / 1000) + 'K';
  return `<table><thead><tr><th>Plan</th><th>Chat length limit ${tip('How much text one chat can hold, counting your prompt and the AI\'s answer. The largest single step here needs about ' + fmtTok(biggest) + ' tokens.')}</th><th>Usage limit</th><th>Fits?</th></tr></thead><tbody>${PLANS.map(([n, w, u]) => `<tr><td>${n}</td><td>${w ? k(w) + ' tokens' : 'Varies'}</td><td>${u}</td>${!w ? '<td class="ok">Likely</td>' : biggest < w * 0.8 ? '<td class="ok">Yes</td>' : '<td class="no">Too long</td>'}</tr>`).join('')}</tbody></table>
  <p class="sub" style="margin:6px 0 0">One resume uses a small part of any plan's usage limit. Checked November 2026; plans change often. Sources: <a href="https://help.openai.com/en/articles/9275245-chatgpt-free-tier-faq" target="_blank" rel="noopener">ChatGPT</a> · <a href="https://openai.com/chatgpt/pricing/" target="_blank" rel="noopener">ChatGPT plans</a> · <a href="https://support.claude.com/en/articles/11647753-understanding-usage-and-length-limits" target="_blank" rel="noopener">Claude</a> · <a href="https://support.google.com/gemini/answer/16275805" target="_blank" rel="noopener">Gemini</a></p>`;
}
function estimate() {
  const el = $('#estimate'); if (!el) return;
  const text = (pasteMode() ? $('#paste').value : srcText) || '', typical = text.trim().length < 30;
  const years = (text.match(/\b(19|20)\d{2}\b/g) || []).length, jobs = typical ? 3 : Math.max(1, Math.min(12, Math.round(years / 2) || 1));
  const rt = typical ? 900 : text.length / 4, claudeMode = !!sample;
  const build = claudeMode ? (rt + 1700 + 400 + jobs * 250) + jobs * 1200 + (rt + 1000) : (rt + 2900 + 500 + jobs * 800);
  const tgt = (rt * 0.7 + 1400) + jobs * 300 + 900;
  el.innerHTML = `<b>Estimated AI use ${tip('Estimates in tokens, the unit AI services use to count and bill usage (about ¾ of a word each). Actual use depends on resume length and the AI. ' + (claudeMode ? 'These count toward your Claude plan\'s usage.' : 'Free AI accounts handle this; very long resumes may need the AI to continue its answer.'))}</b>
    ${typical ? '<span class="sub">For a typical 3-job resume. Add a resume above to see an estimate for it.</span><br>' : ''}Initial build (about ${jobs} job${jobs > 1 ? 's' : ''}): ${claudeMode ? `${2 + jobs} requests to Claude` : '1 prompt to paste'}, ≈ ${fmtTok(build)} tokens.<br>
    Tailoring a resume and cover letter to a job (optional, later): 1 ${claudeMode ? 'request' : 'prompt'}, ≈ ${fmtTok(tgt)} tokens plus the posting's length. Doing the resume and letter together costs less than doing them separately.<br>
    Proofreading re-checks: ≈ ${fmtTok(rt + 1000)} tokens each.${planTable(claudeMode ? rt + 1700 + 400 + jobs * 250 : build)}`;
}
$('#paste').oninput = ready; $('#consent').onchange = ready;
$('#aiSel').onchange = e => { S.ai = e.target.value; $('#aiUsage').innerHTML = usageNote(); };
const drop = $('#drop');
['dragover', 'dragenter'].forEach(e => drop.addEventListener(e, ev => { ev.preventDefault(); drop.classList.add('on'); }));
['dragleave', 'drop'].forEach(e => drop.addEventListener(e, () => drop.classList.remove('on')));
drop.addEventListener('drop', ev => { ev.preventDefault(); if (ev.dataTransfer.files[0]) readFile(ev.dataTransfer.files[0]); });
$('#file').onchange = e => { if (e.target.files[0]) readFile(e.target.files[0]); };
function loadScript(src) { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('Could not load ' + src)); document.head.appendChild(s); }); }
async function pdfText(buf) {
  if (!window.pdfjsLib) { await loadScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js'); await loadScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'); }
  const doc = await pdfjsLib.getDocument({ data: buf, isEvalSupported: false }).promise; const out = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const tc = await (await doc.getPage(p)).getTextContent(); const lines = [];
    tc.items.forEach(it => { const y = Math.round(it.transform[5]); let l = lines.find(x => Math.abs(x.y - y) < 3); if (!l) { l = { y, parts: [] }; lines.push(l); } l.parts.push({ x: it.transform[4], s: it.str }); });
    lines.sort((a, b) => b.y - a.y).forEach(l => out.push(l.parts.sort((a, b) => a.x - b.x).map(q => q.s).join(' ').replace(/\s+/g, ' ').trim()));
  }
  return out.filter(Boolean).join('\n');
}
async function docxText(buf) {
  const z = await JSZip.loadAsync(buf); const xml = await z.file('word/document.xml').async('string');
  const d = new DOMParser().parseFromString(xml, 'application/xml'); const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  return [...d.getElementsByTagNameNS(W, 'p')].map(p => {
    let t = ''; p.querySelectorAll('*').forEach(n => { if (n.localName === 't') t += n.textContent; else if (n.localName === 'tab') t += '\t'; else if (n.localName === 'br') t += '\n'; });
    const isList = p.getElementsByTagNameNS(W, 'numPr').length; return t.trim() ? (isList ? '- ' : '') + t.trim() : '';
  }).filter(Boolean).join('\n');
}
async function readFile(f) {
  srcText = ''; $('#fileName').textContent = 'Reading ' + f.name + '…'; ready();
  try {
    const buf = await f.arrayBuffer(); const n = f.name.toLowerCase();
    if (n.endsWith('.pdf')) srcText = await pdfText(buf);
    else if (n.endsWith('.docx')) srcText = await docxText(buf);
    else if (n.endsWith('.doc')) throw new Error('Old .doc files can\'t be read. Save it as .docx or PDF, or paste the text.');
    else if (/\.(html?|json)$/.test(n)) { const t = new TextDecoder().decode(buf); if (/resume-rebuilder/.test(t)) { $('#fileName').textContent = ''; await importFrom(async () => parseFileText(t)); return; } srcText = t.replace(/<[^>]+>/g, ' '); }
    else srcText = new TextDecoder().decode(buf);
    if (srcText.trim().length < 40) { srcText = ''; throw new Error('No text found. If this is a scanned PDF, paste the text instead.'); }
    $('#fileName').textContent = f.name + ' · ' + srcText.split('\n').length + ' lines read';
  } catch (e) { $('#fileName').textContent = e.message || String(e); }
  ready();
}

/* ---------- build the bank from the AI's reading of the resume ---------- */
const sugObj = x => typeof x === 'string' ? { text: x, cats: [] } : (x || {});
const sugTags = x => x.cats || x.cat || '';
function addSuggestions(j, sug, quant) {
  j.duties = j.duties.filter(d => !(d.state === 'sug'));
  const have = new Set(j.duties.map(d => d.text.trim().toLowerCase()));
  (sug || []).map(sugObj).filter(x => x.text && !have.has(x.text.trim().toLowerCase())).forEach(x => j.duties.push(newDuty(x.text, 'sug', 'sug', sugTags(x))));
  (quant || []).map(sugObj).filter(x => x.text).slice(0, 3).forEach(x => j.duties.push(newDuty(x.text, 'quant', 'sug', sugTags(x) || 'Job Context')));
}
/* A duty line that only describes the job's timing (seasonal, intermittent, between jobs, supplemental…) goes to Schedule and the subheading instead. */
const TIME_WORDS = [['Seasonal', /\bseasonal\b/i], ['Intermittent', /\bintermittent|between (other )?jobs|as[- ]needed|on and off\b/i], ['Supplemental', /\bsupplement(al|ary)?\b|side (job|income|gig)|second job/i], ['On-call', /\bon[- ]call\b/i], ['Temporary', /\btemp(orary)?\b|\btemp[- ]to[- ]hire\b|through (an? )?(staffing|temp) agency/i], ['Part-time', /\bpart[- ]time\b/i], ['Contract', /\bcontract (position|role|work|basis)\b/i]];
function timeNote(j, t) {
  t = String(t).trim(); if (t.length > 90 || t.split(/\s+/).length > 12) return false;
  const hit = TIME_WORDS.find(([, re]) => re.test(t)); if (!hit) return false;
  // must read like a note, not a task ("Stocked shelves during seasonal rush" is a task)
  if (!/^(this (was|is) (a|an) |a |an |worked |work(ed)? (as|on)? ?|position|job|role|employed |hired |held |\(|seasonal|intermittent|supplement|temp|part[- ]time|on[- ]call|contract|between|as[- ]needed|side)/i.test(t)) return false;
  if (!j.schedule) j.schedule = hit[0];
  const note = t.replace(/^[(\s]+|[).\s]+$/g, '').replace(/^(this (was|is) (a|an) |a |an )/i, '').replace(new RegExp('^' + hit[0].replace('-', '[- ]') + '\\s*(position|job|role|work)?\\s*[,;:-]?\\s*', 'i'), '').trim();
  if (note && !(j.context || '').toLowerCase().includes(note.toLowerCase())) j.context = [j.context, note.charAt(0).toLowerCase() + note.slice(1)].filter(Boolean).join('; ');
  return true;
}
/* AI tag ideas for a job: [{tag, duties:[index into confirmed duties]}] -> stored with duty ids */
function setAiTags(j, list) {
  const ds = confirmedDuties(j);
  j.aiTags = (list || []).filter(s => s && s.tag).map(s => ({ tag: tidyTag(s.tag), ids: (s.duties || []).map(i => (ds[+i] || {}).id).filter(Boolean) })).filter(s => s.ids.length);
}
function personFromParse(X) {
  const P = newPerson(), c = X.contact || {}; S.P = P;
  P.personal = { name: X.name || '', occupation: X.occupation || '', location: c.location || '', phone: c.phone || '', email: c.email || '', linkedin: c.linkedin || '', website: c.website || '' };
  (X.jobs || []).forEach(o => {
    const j = newJob({ title: o.title || '', employer: o.employer || '', location: o.location || '', start: o.start || '', end: o.end || '', context: o.context || '', schedule: SCHEDULES.includes(o.schedule) ? o.schedule : '', volunteer: !!o.volunteer });
    (o.duties || []).forEach((t, k) => { if (!String(t).trim()) return; if (timeNote(j, t)) return; j.duties.push(newDuty(t, 'orig', 'bank', (o.dutyCats || [])[k] || 'Miscellaneous')); });
    if (Array.isArray(o.suggestTags)) setAiTags(j, o.suggestTags);
    if (o.suggested || o.quant) addSuggestions(j, o.suggested, o.quant);
    j.busy = !!sample; P.jobs.push(j);
  });
  (X.education || []).forEach(e => P.education.push(newEdu({ program: e.program || '', institution: e.institution || '', location: e.location || '', start: e.start || '', end: e.end || '', details: e.details || [] })));
  (X.certs || []).forEach(x => P.certs.push(newCert({ name: x.name || '', issuer: x.issuer || '', location: x.location || '', status: x.status || '' })));
  const sk = (X.skills && X.skills.length ? X.skills : (X.suggestedSkills || []).slice(0, 12)).map(C.amp);
  sk.forEach(t => P.skills.push(newSkill(t)));
  (X.suggestedSkills || []).map(C.amp).filter(t => !sk.includes(t)).forEach(t => P.skills.push(newSkill(t, 'sug')));
  const summ = X.summary || X.summaryDraft || ''; if (summ) P.summaries.push({ id: nid('m'), name: X.summary ? 'From original resume' : 'AI draft', text: summ });
  const ids = C.TEMPLATES.map(t => t.id);
  P.rec = X.recommendation && ids.includes(X.recommendation.template) ? X.recommendation : { template: 'chrono-basic', reason: 'No clear recommendation came back; Chronological – Basic is the safe default.' };
  P.flags = (X.flags || []).map((f, i) => typeof f === 'string' ? { id: 'ai' + i, text: f, target: '' } : { id: 'ai' + i, text: f.text || '', target: f.target || '', group: f.group || '' }).filter(f => f.text);
  P.proofAI = sample ? [] : normProof(X.proof);
  S.P = P; sortBank();
  const v = fillVersionAll(newVersion('General', { tid: P.rec.template, app: S.startApp || 'word' }));
  v.summaryDraft = !X.summary && !!X.summaryDraft;
  v.skillGroups = (X.skillGroups || []).map(g => ({ label: g.label, skills: (g.skills || []).map(C.amp) }));
  if (P.jobs.some(j => j.volunteer)) v.layout.show.volunteer = true;
  P.versions.push(v); P.cur = v.id;
  if (!sample) autoPresets();
  return P;
}
$('#go').onclick = async () => {
  const text = (pasteMode() ? $('#paste').value : srcText).trim().slice(0, 30000);
  $('#go').disabled = true; setStatus('Reading and rearranging the resume…', false, true, 'This could take a couple of minutes.');
  try {
    const X = sample ? await ask(PARSE + text, { modelTier: 'complex' }) : await ask(buildPrompt(text), { title: 'Build the resume' });
    personFromParse(X); S.hl = {}; S.undo = null; S.saveId = null; S.saveName = ''; lastSaved = '';
    setStatus(''); showWork('bank'); renderSaveBar(); window.scrollTo(0, 0);
    if (sample) loadDuties();
  } catch (e) { setStatus(e.message, true); $('#go').disabled = false; }
};
async function loadDuties() {
  const jobs = S.P.jobs.slice(); let i = 0;
  const worker = async () => { while (i < jobs.length) await dutiesFor(jobs[i++]); };
  await Promise.all([worker(), worker(), worker()]);
  autoPresets(); renderAll();
  const v = V(); if (v.tid === 'hybrid-basic') makeThemes();
  proofread();
}
async function dutiesFor(j) {
  j.busy = true; j.err = ''; renderAll();
  try {
    const r = await ask(dutyPrompt(j), { title: 'Suggest duties: ' + (j.title || 'job') });
    const ex = confirmedDuties(j); (r.existingCats || []).forEach((c, k) => { if (ex[k] && c && (c.length || typeof c === 'string')) { const keep = (ex[k].cats || []).filter(t => S.P.customTags.includes(t)); setDutyTags(ex[k], normTags([].concat(c, keep))); } });
    if (Array.isArray(r.suggestTags)) setAiTags(j, r.suggestTags);
    addSuggestions(j, r.suggested || r.duties, r.quant);
  } catch (e) { j.err = e.message; }
  j.busy = false; renderAll();
}
let pid = 0;
function normProof(a) { return (Array.isArray(a) ? a : []).filter(x => x && x.find && x.replace != null && x.find !== x.replace).map(x => ({ id: 'p' + Date.now().toString(36) + (++pid), find: String(x.find), replace: String(x.replace), kind: x.kind || 'spelling', note: x.note || '' })); }
async function proofread() {
  if (!S.P || S.proofBusy) return; S.proofBusy = true; S.proofErr = ''; renderFlagsAll();
  try { const r = await ask(proofPrompt(), { title: 'Proofread' }); S.P.proofAI = normProof(r.proof); }
  catch (e) { S.proofErr = e.message; }
  S.proofBusy = false; renderAll();
}
async function makeThemes() {
  const v = V(); if (S.themesBusy || !v) return; S.themesBusy = true; renderEditor();
  try { const r = await ask(themePrompt(buildR(v)), { title: 'Group duties into skill themes' }); v.themes = (r.themes || []).filter(t => t.theme && (t.bullets || []).length).map(t => ({ theme: C.amp(t.theme), bullets: t.bullets, show: true })); S.themeErr = ''; }
  catch (e) { S.themeErr = e.message; }
  S.themesBusy = false; renderAll();
}
async function writeSummary(toBank) {
  const v = V(); if (S.sumBusy) return; S.sumBusy = true; renderAll();
  try { const r = await ask(summaryPrompt(), { title: 'Write a summary' }); if (r.summary) {
    if (toBank) S.P.summaries.push({ id: nid('m'), name: 'AI draft ' + new Date().toLocaleDateString(), text: String(r.summary) });
    else { S.undo = { v: clone(v), label: 'summary' }; v.summary = String(r.summary); v.summaryDraft = /\[/.test(v.summary); } } S.sumErr = ''; }
  catch (e) { S.sumErr = e.message; }
  S.sumBusy = false; renderAll();
}
async function suggestSkills() {
  if (S.skBusy) return; S.skBusy = true; renderAll();
  try { const r = await ask(skillPrompt(), { title: 'Suggest skills' }); const have = new Set(S.P.skills.map(s => s.text.toLowerCase())); S.P.skills = S.P.skills.filter(s => s.state !== 'sug'); (r.skills || []).map(C.amp).filter(t => t && !have.has(t.toLowerCase())).forEach(t => S.P.skills.push(newSkill(t.slice(0, 20), 'sug'))); }
  catch (e) { S.skErr = e.message; }
  S.skBusy = false; renderAll();
}
/* Tailor the current version: what = 'resume' | 'letter' | 'both' */
async function tailor(what) {
  const v = V(), P = S.P; if (S.tailorBusy) return; S.tailorBusy = what; S.tgtMsg = ''; renderEditor();
  try {
    const r = await ask(tailorPrompt(what), { title: what === 'both' ? 'Tailor the resume & cover letter' : what === 'letter' ? 'Tailor the cover letter' : 'Tailor the resume', modelTier: 'complex' });
    S.undo = { v: clone(v), label: 'tailoring' };
    const done = [];
    if (what !== 'letter') {
      if (r.summary) { v.summary = String(r.summary); v.summaryDraft = /\[/.test(v.summary); done.push('summary'); }
      (r.pick || []).forEach(p => { const j = P.jobs[+p.job]; if (!j) return; const ids = (p.duties || []).map(s => { const m = String(s).match(/(\d+)\.(\d+)/); return m && +m[1] === +p.job ? (confirmedDuties(j)[+m[2]] || {}).id : null; }).filter(Boolean);
        if (ids.length) { const e = vjob(v, j.id); e.duties = ids; e.hidden = []; e.show = true; } });
      if ((r.pick || []).length) done.push('duties picked for each job');
      const sk = (r.skills || []).map(t => (P.skills.find(s => s.state === 'bank' && s.text.toLowerCase() === String(t).toLowerCase()) || {}).id).filter(Boolean);
      if (sk.length) { v.skills = sk; done.push('skills'); }
      const have = new Set(P.skills.map(s => s.text.toLowerCase()));
      (r.newSkills || []).map(C.amp).filter(t => t && !have.has(t.toLowerCase())).forEach(t => P.skills.push(newSkill(t.slice(0, 20), 'sug')));
      (r.suggest || []).forEach(s => { const j = P.jobs[+s.job]; if (!j) return; const have2 = new Set(j.duties.map(d => d.text.toLowerCase()));
        (s.duties || []).map(sugObj).filter(x => x.text && !have2.has(x.text.toLowerCase())).reverse().forEach(x => j.duties.unshift(newDuty(x.text, 'sug', 'sug', sugTags(x)))); });
    }
    if (what !== 'resume' && r.letter) {
      const L = v.letter; if (Array.isArray(r.letter.paragraphs) && r.letter.paragraphs.filter(Boolean).length) { L.paragraphs = r.letter.paragraphs.filter(Boolean).map(String); L.source = 'ai'; }
      if (r.letter.position && !L.position) L.position = autoCap(r.letter.position); if (r.letter.employer && !L.employer) L.employer = r.letter.employer;
      L.show = true; done.push('cover letter');
    }
    S.tgtMsg = done.length ? 'Updated: ' + done.join(', ') + '. New duty and skill ideas are under Suggestions. You can undo this.' : 'Nothing came back to change.';
  } catch (e) { S.tgtMsg = e.message; }
  S.tailorBusy = false; renderAll();
}
/* ---------- chat ---------- */
function chatHTML() { return (V().chat || []).map(m => `<div class="msg ${m.role}">${esc(m.text)}${m.applied && m.applied.length ? `<span class="chg">Changed: ${esc(m.applied.join('; '))}</span>` : ''}</div>`).join(''); }
function replaceAllIn(find, rep) {
  const P = S.P, v = V(), fix = x => typeof x === 'string' ? x.split(find).join(rep) : x;
  Object.keys(P.personal).forEach(k => P.personal[k] = fix(P.personal[k])); Object.keys(P.about).forEach(k => P.about[k] = fix(P.about[k]));
  P.jobs.forEach(j => { ['title', 'employer', 'location', 'start', 'end', 'context'].forEach(k => j[k] = fix(j[k])); j.duties.forEach(d => d.text = fix(d.text)); });
  P.education.forEach(e => { ['program', 'institution', 'location', 'start', 'end'].forEach(k => e[k] = fix(e[k])); e.details = (e.details || []).map(fix); });
  P.certs.forEach(c => ['name', 'issuer', 'location', 'status'].forEach(k => c[k] = fix(c[k])));
  P.references.forEach(r => ['name', 'title', 'employer'].forEach(k => r[k] = fix(r[k])));
  P.skills.forEach(s => s.text = fix(s.text)); P.summaries.forEach(s => s.text = fix(s.text));
  P.versions.forEach(x => { x.summary = fix(x.summary); x.letter.paragraphs = x.letter.paragraphs.map(fix); x.target.whyJob = fix(x.target.whyJob); x.target.whyEmployer = fix(x.target.whyEmployer); (x.themes || []).forEach(t => { t.theme = fix(t.theme); t.bullets = t.bullets.map(fix); }); (x.skillGroups || []).forEach(g => g.skills = g.skills.map(fix)); (x.custom || []).forEach(c => { c.title = fix(c.title); c.items.forEach(i => i.text = fix(i.text)); }); });
}
function applyChanges(list) {
  const P = S.P, v = V(), done = [];
  (Array.isArray(list) ? list : []).forEach(c => {
    if (!c || !c.type) return;
    if (c.type === 'set_summary' && c.text) { v.summary = String(c.text); done.push('summary'); }
    else if (c.type === 'replace_text' && c.find && c.replace != null && JSON.stringify([P, v]).includes(JSON.stringify(String(c.find)).slice(1, -1))) { replaceAllIn(String(c.find), String(c.replace)); done.push(`"${c.find}" → "${c.replace}"`); }
    else if (c.type === 'add_duty' && P.jobs[+c.job] && c.text) { const j = P.jobs[+c.job], d = newDuty(c.text, 'custom', 'bank', 'Miscellaneous'); j.duties.push(d); const e = vjob(v, j.id); e.show = true; e.duties.push(d.id); done.push(`added a duty to ${j.title}`); }
    else if (c.type === 'remove_duty' && P.jobs[+c.job] && c.text) { const j = P.jobs[+c.job], d = j.duties.find(y => y.text.trim() === String(c.text).trim()); if (d) { const e = vjob(v, j.id); e.duties = e.duties.filter(x => x !== d.id); done.push(`took a duty off ${j.title} (still in the bank)`); } }
    else if (c.type === 'set_letter' && Array.isArray(c.paragraphs) && c.paragraphs.length) { v.letter.paragraphs = c.paragraphs.map(String); v.letter.show = true; done.push('cover letter'); }
    else if (c.type === 'add_job' && c.title) {
      const j = newJob({ title: String(c.title), employer: String(c.employer || ''), location: String(c.location || ''), start: String(c.start || ''), end: String(c.end || ''), context: String(c.context || ''), schedule: SCHEDULES.includes(c.schedule) ? c.schedule : '', volunteer: !!c.volunteer });
      (Array.isArray(c.duties) ? c.duties : []).filter(Boolean).forEach(t => j.duties.push(newDuty(String(t), 'custom', 'bank', 'Miscellaneous')));
      P.jobs.push(j); P.versions.forEach(x => x.jobs[j.id] = { show: x === v, duties: x === v ? j.duties.map(d => d.id) : [], hidden: [] }); sortBank();
      done.push(`added the job ${j.title}${j.employer ? ' at ' + j.employer : ''}`);
    }
    else if (c.type === 'add_skill' && c.text) { const t = C.amp(String(c.text)).slice(0, 20); let s = P.skills.find(x => x.text.toLowerCase() === t.toLowerCase()); if (!s) { s = newSkill(t); P.skills.push(s); } s.state = 'bank'; if (!v.skills.includes(s.id)) v.skills.push(s.id); done.push(`added skill ${t}`); }
    else if (c.type === 'remove_skill' && c.text) { const s = P.skills.find(x => x.text.toLowerCase() === String(c.text).toLowerCase()); if (s && v.skills.includes(s.id)) { v.skills = v.skills.filter(x => x !== s.id); done.push(`took skill ${s.text} off this resume`); } }
  });
  return done;
}
async function chatSend() {
  const v = V(), msg = (S.chatDraft || '').trim(); if (!msg || S.chatBusy) return;
  v.chat.push({ role: 'u', text: msg }); S.chatDraft = ''; S.chatBusy = true; renderEditor();
  try {
    const r = await ask(chatPrompt(msg), { title: 'Chat: ' + msg.slice(0, 60) });
    const snap = { P: clone(S.P), label: 'chat' }; const applied = applyChanges(r.changes);
    if (applied.length) S.undo = snap;
    V().chat.push({ role: 'a', text: String(r.reply || (applied.length ? 'Done.' : 'No changes made.')), applied });
  } catch (e) { V().chat.push({ role: 'a', text: e.message === 'Cancelled.' ? 'Cancelled. Nothing was changed.' : e.message }); }
  S.chatBusy = false; renderAll();
  const log = $('#chatLog'); if (log) log.scrollTop = log.scrollHeight;
}
function undo() {
  const u = S.undo; if (!u) return; S.undo = null;
  if (u.P) { const chat = V().chat; S.P = u.P; V().chat = chat; V().chat.push({ role: 'a', text: 'Undid the last change.' }); }
  else if (u.v) { const i = S.P.versions.findIndex(x => x.id === u.v.id); if (i >= 0) S.P.versions[i] = u.v; }
  renderAll();
}
/* Title Case for employer and position fields ("auto fix") */
function autoCap(s) {
  const small = /^(and|of|the|for|in|on|at|to|a|an|or|with|&)$/i;
  return String(s || '').trim().split(/\s+/).map((w, i) => /^[A-Z&.]{2,4}$/.test(w) || /\d/.test(w) ? w : (i > 0 && small.test(w)) ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
}
