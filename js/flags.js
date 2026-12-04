/* Resume Rebuilder: Items Requiring Attention and proofreading (bank, resume, cover letter) */
const dismissed = () => new Set(S.P.dismissed || []);
const dismiss = id => { if (!S.P.dismissed.includes(id)) S.P.dismissed.push(id); delete S.hl[id]; };
const monthIdx = (d, isEnd) => { d = String(d || '').trim(); if (/present|current/i.test(d)) { const n = new Date(); return { v: n.getFullYear() * 12 + n.getMonth(), fuzzy: false }; }
  let m = d.match(/^(\d{1,2})\/(\d{4})$/); if (m) return { v: +m[2] * 12 + (+m[1] - 1), fuzzy: false };
  m = d.match(/(\d{4})/); return m ? { v: +m[1] * 12 + (isEnd ? 11 : 0), fuzzy: true } : null; };
function overlapFlags() {
  const out = [], J = S.P.jobs.filter(j => !j.volunteer).map(j => ({ j, s: monthIdx(j.start), e: monthIdx(j.end, true) })).filter(x => x.s && x.e);
  for (let a = 0; a < J.length; a++) for (let b = a + 1; b < J.length; b++) {
    const A = J[a], B = J[b], ov = Math.min(A.e.v, B.e.v) - Math.max(A.s.v, B.s.v), need = (A.s.fuzzy || A.e.fuzzy || B.s.fuzzy || B.e.fuzzy) ? 12 : 0;
    if (ov > need && !(A.j.schedule && B.j.schedule)) out.push({ id: `ov:${A.j.id}:${B.j.id}`, group: 'Overlapping jobs', target: B.j.title, text: `These jobs overlap: ${A.j.title || 'Job'} (${[A.j.start, A.j.end].join(' – ')}) and ${B.j.title || 'Job'} (${[B.j.start, B.j.end].join(' – ')}). Please confirm the dates. If both are correct, set the Schedule on each job (full-time, part-time, intermittent or project-based) so it shows in the job's subtitle.` });
  }
  return out;
}
const STATES = { Alabama: 'AL', Alaska: 'AK', Arizona: 'AZ', Arkansas: 'AR', California: 'CA', Colorado: 'CO', Connecticut: 'CT', Delaware: 'DE', Florida: 'FL', Georgia: 'GA', Hawaii: 'HI', Idaho: 'ID', Illinois: 'IL', Indiana: 'IN', Iowa: 'IA', Kansas: 'KS', Kentucky: 'KY', Louisiana: 'LA', Maine: 'ME', Maryland: 'MD', Massachusetts: 'MA', Michigan: 'MI', Minnesota: 'MN', Mississippi: 'MS', Missouri: 'MO', Montana: 'MT', Nebraska: 'NE', Nevada: 'NV', 'New Hampshire': 'NH', 'New Jersey': 'NJ', 'New Mexico': 'NM', 'New York': 'NY', 'North Carolina': 'NC', 'North Dakota': 'ND', Ohio: 'OH', Oklahoma: 'OK', Oregon: 'OR', Pennsylvania: 'PA', 'Rhode Island': 'RI', 'South Carolina': 'SC', 'South Dakota': 'SD', Tennessee: 'TN', Texas: 'TX', Utah: 'UT', Vermont: 'VT', Virginia: 'VA', Washington: 'WA', 'West Virginia': 'WV', Wisconsin: 'WI', Wyoming: 'WY', Calif: 'CA', 'Calif.': 'CA' };
/* Local checks of bank text (no AI use) */
function localProof() {
  const P = S.P, out = [], v = V();
  const locs = [P.personal.location, ...P.jobs.map(j => j.location), ...P.education.map(e => e.location), ...P.certs.map(c => c.location)].filter(Boolean);
  locs.forEach(l => { const m = l.match(/,\s*([A-Za-z. ]{3,})$/); if (m && STATES[m[1].trim()]) out.push({ id: 'st:' + l, find: l, replace: l.replace(m[1], STATES[m[1].trim()]), kind: 'consistency', note: 'Use the two-letter state abbreviation, like the other locations.' }); });
  [...P.jobs.flatMap(j => [j.start, j.end]), ...P.education.flatMap(e => [e.start, e.end])].filter(Boolean)
    .forEach(d => { if (/^0\d\/\d{4}$/.test(d)) out.push({ id: 'dz:' + d, find: d, replace: d.replace(/^0/, ''), kind: 'consistency', note: 'Dates use M/YYYY with no leading zero.' }); });
  const all = P.jobs.flatMap(confirmedDuties).map(d => d.text);
  all.forEach(d => {
    if (/^[a-z]/.test(d)) out.push({ id: 'lc:' + d, find: d, replace: d[0].toUpperCase() + d.slice(1), kind: 'capitalization', note: 'Start each duty with a capital letter.' });
    if (/ {2,}/.test(d)) out.push({ id: 'sp:' + d, find: d, replace: d.replace(/ {2,}/g, ' '), kind: 'punctuation', note: 'Extra spaces.' });
  });
  const dots = all.filter(d => /\.$/.test(d));
  if (dots.length && dots.length < all.length) out.push({ id: 'periods', find: '', replace: '', kind: 'consistency', note: `${dots.length} of ${all.length} duties end with a period. Pick one style; most resumes leave periods off.`, action: 'periods' });
  // "&" vs "and" in duties and summaries (headings, titles and skills always use "&", so they aren't checked)
  const prose = [...all, ...P.summaries.map(s => s.text), v ? v.summary : ''].filter(Boolean);
  const nAmp = prose.filter(t => / & /.test(t)).length, nAnd = prose.filter(t => / and /i.test(t)).length;
  if (nAmp && nAnd) out.push({ id: 'amp:' + nAmp + ':' + nAnd, find: '', replace: '', kind: 'consistency', note: `${nAmp} duty or summary line${nAmp > 1 ? 's use' : ' uses'} "&" and ${nAnd} use${nAnd > 1 ? '' : 's'} "and". In sentences, "and" reads best. (Headings, job titles and skills always use "&".)`, action: 'amp' });
  // About me and "why" answers
  const notes = [P.about.fun, P.about.projects, P.about.passions, v && v.target.whyJob, v && v.target.whyEmployer].filter(Boolean);
  notes.forEach(t => {
    (t.match(/(^|[\s(])i(?=[\s',.!?;:]|$)/g) || []).length && out.push({ id: 'i:' + t.slice(0, 40), find: ' i ', replace: ' I ', kind: 'capitalization', note: 'Capitalize "I".', where: t });
    if (/^[a-z]/.test(t.trim()) && !/^i\b/.test(t.trim())) out.push({ id: 'cap:' + t.slice(0, 40), find: t.trim().split(/\s+/)[0], replace: t.trim().split(/\s+/)[0].replace(/^./, c => c.toUpperCase()), kind: 'capitalization', note: 'Start with a capital letter.', where: t, first: true });
  });
  const seen = new Set(), D = dismissed(); return out.filter(x => !D.has(x.id) && !seen.has(x.id) && seen.add(x.id));
}
function govFlags() {
  const v = V(); if (!v || !v.target.gov.federal) return [];
  const out = [], R = buildR(v);
  R.jobs.forEach(j => {
    if (!j.hours) out.push({ id: 'fh:' + j.id, group: 'Hours per week missing', target: j.title, text: `Add hours worked per week for ${j.title || 'this job'} (in the Resume Bank). Federal resumes require it.`, bank: true });
    if (!/^\d{1,2}\/\d{4}$/.test(j.start || '') || !(/^\d{1,2}\/\d{4}$/.test(j.end || '') || /present/i.test(j.end || ''))) out.push({ id: 'fd:' + j.id, group: 'Month missing from dates', target: j.title, text: `Add the month to the start and end dates for ${j.title || 'this job'} (in the Resume Bank). Federal resumes need month and year.`, bank: true });
  });
  if (S.pages > 2) out.push({ id: 'fp', target: '', text: `The resume runs about ${S.pages} pages. Federal resumes must be two pages or fewer; see 1 Page Resume: Suggestions under Resume settings.` });
  return out;
}
const textOf = o => JSON.stringify(o);
const holds = (o, f) => textOf(o).includes(JSON.stringify(String(f)).slice(1, -1));
/* Where an AI proofreading item belongs: the letter, the resume (this version's own text) or the bank */
function proofLoc(x) {
  const v = V(), R = buildR(v);
  const inBank = holds([S.P.personal, S.P.jobs.map(j => [j.title, j.employer, j.location, j.start, j.end, j.context, confirmedDuties(j).map(d => d.text)]), S.P.education, S.P.certs, S.P.references, S.P.skills.filter(s => s.state === 'bank'), S.P.summaries, S.P.about, v.target.whyJob, v.target.whyEmployer], x.find);
  if (inBank) return 'bank';
  if (v.letter.show && holds(R.letter.paragraphs, x.find)) return 'letter';
  if (holds([v.summary, v.custom, v.themes, v.skillGroups], x.find)) return 'resume';
  return null; // no longer present anywhere
}
function proofItems(loc) {
  const D = dismissed();
  const ai = (S.P.proofAI || []).filter(x => !D.has(x.id) && proofLoc(x) === loc);
  return loc === 'bank' ? [...ai, ...localProof()] : ai;
}
function flagItems(loc) {
  const D = dismissed(), v = V();
  if (loc === 'bank') return [...(S.P.flags || []), ...overlapFlags()].filter(f => !D.has(f.id));
  if (loc === 'resume') {
    const R = buildR(v), out = govFlags();
    const br = [R.summary, ...R.jobs.flatMap(j => j.duties), ...R.additional.jobs.flatMap(j => j.duties)].filter(t => /\[[^\]]*\]/.test(t || ''));
    if (br.length) out.push({ id: 'br:' + br.length + ':' + br[0].slice(0, 20), group: 'Fill in the [brackets]', target: (br[0].match(/\[[^\]]*\]/) || [''])[0], text: `${br.length} line${br.length > 1 ? 's still have' : ' still has'} [bracket] placeholders, like "${br[0].slice(0, 70)}${br[0].length > 70 ? '…' : ''}". Fill in a number or wording, or remove the bracketed part.` });
    if (v.layout.show.references && v.layout.refsMode !== 'page' && !R.references.length) out.push({ id: 'norefs', text: 'References are turned on, but there are none in the Resume Bank yet.' });
    return out.filter(f => !D.has(f.id));
  }
  if (loc === 'letter') {
    if (!v.letter.show) return [];
    const R = buildR(v), L = v.letter, out = [];
    const left = [...new Set(R.letter.paragraphs.join(' ').match(/\[[^\]]+\]/g) || [])];
    if (left.length) out.push({ id: 'lb:' + left.join('|').slice(0, 60), target: left[0], text: `Fill in ${left.length} placeholder${left.length > 1 ? 's' : ''}: ${left.slice(0, 6).join(', ')}${left.length > 6 ? '…' : ''}. Type over them in Cover letter, or use Tailor to the job.` });
    if (!L.employer.trim()) out.push({ id: 'le', text: 'Add the employer\'s name in Cover letter.' });
    if (!L.position.trim()) out.push({ id: 'lp', text: 'Add the position title in Cover letter.' });
    if (L.greetingType === 'custom' && !L.custom.trim()) out.push({ id: 'lg', text: 'Type a custom greeting, or pick one of the standard greetings.' });
    return out.filter(f => !D.has(f.id));
  }
  return [];
}
function fixProof(x) {
  if (x.action === 'periods') S.P.jobs.forEach(j => confirmedDuties(j).forEach(d => d.text = d.text.replace(/\.\s*$/, '')));
  else if (x.action === 'amp') { S.P.jobs.forEach(j => j.duties.forEach(d => d.text = d.text.replace(/ & /g, ' and '))); S.P.summaries.forEach(s => s.text = s.text.replace(/ & /g, ' and ')); S.P.versions.forEach(v => v.summary = v.summary.replace(/ & /g, ' and ')); }
  else if (x.where) { const fix = t => t === x.where ? (x.first ? t.replace(x.find, x.replace) : (' ' + t + ' ').replace(/(^|[\s(])i(?=[\s',.!?;:]|$)/g, '$1I').trim()) : t;
    Object.keys(S.P.about).forEach(k => S.P.about[k] = fix(S.P.about[k])); S.P.versions.forEach(v => { v.target.whyJob = fix(v.target.whyJob); v.target.whyEmployer = fix(v.target.whyEmployer); }); }
  else if (x.find) replaceAllIn(x.find, x.replace);
  dismiss(x.id);
}
/* ---------- rendering a flag box ---------- */
const grp = (items, keyOf, titleOf) => { const m = new Map(); items.forEach(x => { const k = keyOf(x); if (!m.has(k)) m.set(k, []); m.get(k).push(x); }); return [...m.entries()].map(([k, list]) => ({ k, list, title: titleOf(list[0]) })); };
function flagsHTML(loc) {
  const F = flagItems(loc), P = proofItems(loc), onBank = loc === 'bank';
  const showLbl = f => onBank || f.bank ? 'Show me' : (S.hl[f.id] === true ? 'Remove highlight' : 'Highlight on page');
  const fRow = f => `<li><span>${esc(f.text)}${S.hl[f.id] === 'nf' ? ' <span class="nf">(couldn\'t find it)</span>' : ''}</span><span class="fa">${f.target || /"/.test(f.text) ? `<button type="button" class="sm" data-hlf="${esc(f.id)}" data-loc="${loc}">${showLbl(f)}</button>` : ''}<button type="button" class="sm" data-dis="${esc(f.id)}">Dismiss</button></span></li>`;
  const pRow = x => `<li><span><span class="kind">${esc(x.kind)}</span>${x.find && !x.action ? `<b>${esc(x.find)}</b> → <b>${esc(x.replace)}</b>` : ''} ${x.note ? `<span class="sub">${esc(x.note)}</span>` : ''}</span><span class="fa">${onBank && x.find ? `<button type="button" class="sm" data-hlp="${esc(x.id)}">Show me</button>` : ''}<button type="button" class="sm" data-fix="${esc(x.id)}" data-loc="${loc}">${x.action === 'periods' ? 'Remove periods' : x.action === 'amp' ? 'Use "and"' : 'Fix'}</button><button type="button" class="sm" data-dis="${esc(x.id)}">Dismiss</button></span></li>`;
  const key = f => loc + (f.group ? ':g:' + f.group.toLowerCase() : ':s:' + f.id);
  let h = '';
  if (F.length) h += grp(F, key, f => f.group).map(g => g.list.length === 1 ? `<ul>${fRow(g.list[0])}</ul>` : `<details class="fgrp" data-fg="${esc(g.k)}"${S.fgOpen[g.k] ? ' open' : ''}><summary><span>${esc(g.title)} <span class="n">(${g.list.length})</span></span><span class="fa">${onBank ? '' : `<button type="button" class="sm" data-hlall="${esc(g.k)}" data-loc="${loc}">Highlight all</button>`}<button type="button" class="sm" data-disall="${esc(g.k)}" data-loc="${loc}">Dismiss all</button></span></summary><ul>${g.list.map(fRow).join('')}</ul></details>`).join('');
  const pk = x => loc + ':p:' + (x.kind || 'other').toLowerCase() + (x.action ? ':' + x.action : '');
  if (P.length || onBank) {
    h += `<h3><span>Proofreading ${P.length ? `<span class="n">(${P.length})</span>` : ''}${onBank ? tip('Spelling, grammar, capitalization and consistency across the bank, About me, and the why-this-job answers. Fix replaces the text everywhere it appears; always read the suggestion first.') : ''}</span>${onBank ? `<span class="fa"><button type="button" class="sm" data-reproof="1"${S.proofBusy ? ' disabled' : ''}>${S.proofBusy ? 'Checking…' : 'Re-check spelling & grammar'}</button></span>` : ''}</h3>`;
    if (onBank && S.proofErr) h += `<p class="sub" style="color:var(--acc)">${esc(S.proofErr)}</p>`;
    h += P.length ? grp(P, pk, x => (x.kind || 'other').replace(/^./, c => c.toUpperCase())).map(g => g.list.length === 1 ? `<ul>${pRow(g.list[0])}</ul>` : `<details class="fgrp" data-fg="${esc(g.k)}"${S.fgOpen[g.k] ? ' open' : ''}><summary><span>${esc(g.title)} <span class="n">(${g.list.length})</span></span><span class="fa"><button type="button" class="sm" data-fixall="${esc(g.k)}" data-loc="${loc}">Fix all</button><button type="button" class="sm" data-disall="${esc(g.k)}" data-loc="${loc}">Dismiss all</button></span></summary><ul>${g.list.map(pRow).join('')}</ul></details>`).join('') : `<p class="sub" style="margin:4px 0 0">${S.proofBusy ? 'Checking spelling, grammar and consistency…' : 'No problems found.'}</p>`;
  }
  return { html: h, n: F.length + P.length };
}
function groupItems(k, loc) {
  if (/:p:/.test(k)) return proofItems(loc).filter(x => loc + ':p:' + (x.kind || 'other').toLowerCase() + (x.action ? ':' + x.action : '') === k);
  return flagItems(loc).filter(f => (loc + (f.group ? ':g:' + f.group.toLowerCase() : ':s:' + f.id)) === k);
}
function renderFlagsAll() {
  if (!S.P) return;
  const b = flagsHTML('bank'), el = $('#bankFlags');
  if (el) { el.querySelector('.fbody').innerHTML = b.html || '<p class="sub">Nothing needs attention right now.</p>'; el.querySelector('.fcount').textContent = b.n ? `(${b.n})` : ''; el.classList.toggle('none', !b.n); }
  ['resume', 'letter'].forEach(loc => { const box = document.querySelector(`.pflags[data-loc="${loc}"]`); if (!box) return; const r = flagsHTML(loc);
    box.classList.toggle('hide', !r.n); box.innerHTML = r.n ? `<details class="fbox"${S.fgOpen['box:' + loc] ? ' open' : ''} data-fg="box:${loc}"><summary><span>Items requiring attention <span class="n">(${r.n})</span></span></summary>${r.html}</details>` : ''; });
  const tb = $('#tabBank .cnt'); if (tb) tb.textContent = b.n ? b.n : '';
}
/* Highlight a field in the bank: open its sections, scroll to it and flash it */
function showInBank(keys) {
  keys = keys.filter(k => k && String(k).trim().length > 1).map(k => String(k).trim().toLowerCase());
  if (!keys.length) return false;
  if (S.tab !== 'bank') setTab('bank');
  const els = [...document.querySelectorAll('#bankPane input[type=text], #bankPane textarea')];
  for (const k of keys) {
    const hit = els.find(e => (e.value || '').toLowerCase().includes(k)); if (!hit) continue;
    let p = hit.parentElement; while (p && p.id !== 'bankPane') { if (p.tagName === 'DETAILS' && !p.open) { p.open = true; } p = p.parentElement; }
    $$('#bankPane .hlf').forEach(x => x.classList.remove('hlf'));
    hit.classList.add('hlf'); hit.scrollIntoView({ block: 'center', behavior: 'smooth' }); setTimeout(() => hit.focus({ preventScroll: true }), 350);
    setTimeout(() => hit.classList.remove('hlf'), 4000); return true;
  }
  return false;
}
function flagKeys(f) { const quoted = (f.text.match(/["“]([^"”]{3,})["”]/g) || []).map(q => q.slice(1, -1)); return [f.target, ...quoted]; }
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !S.P) return; const d = b.dataset; const loc = d.loc || 'bank';
  if (!(d.hlf || d.hlp || d.dis || d.disall || d.fixall || d.hlall || d.reproof || (d.fix && d.loc))) return;
  if (b.closest('summary')) e.preventDefault();
  if (d.reproof) { proofread(); return; }
  if (d.dis) { dismiss(d.dis); renderFlagsAll(); renderPreview(); return; }
  if (d.disall) { groupItems(d.disall, loc).forEach(x => dismiss(x.id)); renderFlagsAll(); renderPreview(); return; }
  if (d.fixall) { groupItems(d.fixall, loc).forEach(fixProof); renderAll(); return; }
  if (d.fix) { const x = proofItems(loc).find(y => y.id === d.fix); if (x) { fixProof(x); renderAll(); } return; }
  if (d.hlp) { const x = proofItems('bank').find(y => y.id === d.hlp); if (x && !showInBank([x.where ? x.where.slice(0, 30) : x.find])) { b.textContent = 'Not found'; } return; }
  if (d.hlf) {
    const f = flagItems(loc).find(y => y.id === d.hlf); if (!f) return;
    if (loc === 'bank' || f.bank) { if (!showInBank(flagKeys(f))) b.textContent = 'Not found'; return; }
    if (S.hl[f.id] === true) delete S.hl[f.id]; else S.hl[f.id] = true; renderPreview(); renderFlagsAll();
    const el = document.querySelector('.page .hl'); if (S.hl[f.id] === true && el) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); return;
  }
  if (d.hlall) { const L = groupItems(d.hlall, loc), on = L.every(f => S.hl[f.id]); L.forEach(f => { if (on) delete S.hl[f.id]; else S.hl[f.id] = true; }); renderPreview(); renderFlagsAll(); }
});
document.addEventListener('toggle', e => { const d = e.target; if (d.dataset && d.dataset.fg) S.fgOpen[d.dataset.fg] = d.open; }, true);
/* Highlights and proofreading marks on a preview page (screen only) */
function applyHighlights(pg, loc) {
  let changed = false;
  flagItems(loc).forEach(f => {
    if (!S.hl[f.id]) return;
    const keys = flagKeys(f).filter(k => k && k.trim().length > 2).map(k => k.trim().toLowerCase());
    const ps = [...pg.querySelectorAll('.pc > p')]; let hit = false;
    keys.some(k => { const m = ps.filter(p => p.textContent.toLowerCase().includes(k)); m.forEach(p => p.classList.add('hl')); hit = m.length > 0; return hit; });
    const st = hit ? true : 'nf'; if (S.hl[f.id] !== st) { S.hl[f.id] = st; changed = true; }
  });
  const items = [...proofItems(loc), ...(loc === 'resume' ? proofItems('bank') : [])].filter(x => x.find && x.find.length > 1 && !x.where);
  items.forEach(x => {
    const w = document.createTreeWalker(pg.querySelector('.pc'), NodeFilter.SHOW_TEXT), nodes = []; let n;
    while ((n = w.nextNode())) if (n.nodeValue.includes(x.find) && !(n.parentNode.classList && n.parentNode.classList.contains('pf'))) nodes.push(n);
    nodes.forEach(t => {
      const parts = t.nodeValue.split(x.find), frag = document.createDocumentFragment();
      parts.forEach((pt, k) => { if (pt) frag.appendChild(document.createTextNode(pt)); if (k < parts.length - 1) { const m = document.createElement('mark'); m.className = 'pf'; m.title = `${x.kind}: ${x.note || ''} Suggested: ${x.replace}`; m.textContent = x.find; frag.appendChild(m); } });
      t.parentNode.replaceChild(frag, t);
    });
  });
  if (changed) setTimeout(renderFlagsAll, 0);
}
