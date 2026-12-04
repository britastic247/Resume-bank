/* Resume Rebuilder: page previews, template strip, spacing controls, fit suggestions */
const SETS = () => V().app === 'gdocs' ? C.GFONT_SETS : C.FONT_SETS;
const defaultSet = tid => V().app === 'gdocs' ? C.GDEFAULT[tid] : C.TEMPLATES.find(t => t.id === tid).fontSet;
const curFontKey = (tid, fs) => { fs = fs || V().fontSet; return (fs === 'default' || !SETS()[fs]) ? defaultSet(tid) : fs; };
function fontVars(tid, fs) { const f = SETS()[curFontKey(tid, fs)].css; return `--fn:${f.name};--fnw:${f.nameW};--fh:${f.head};--fhw:${f.headW};--fb:${f.body};--fl:${f.light};--flw:${f.lightW || 400}`; }
const MDEF = { 'chrono-labor': { t: .75, b: .5, lr: .75 }, 'chrono-it': { t: .75, b: .5, lr: .75 }, 'chrono-pro': { t: .75, b: .5, lr: .75 }, 'chrono-basic': { t: .75, b: .75, lr: .75 }, 'hybrid-basic': { t: .75, b: .75, lr: .75 }, 'hybrid-project': { t: .75, b: .75, lr: .75 } };
const margins = (tid, m) => { m = m === undefined ? V().margin : m; return m == null ? MDEF[tid] : { t: m, b: m, lr: m }; };
const HB = { 'chrono-labor': { before: 12, after: 6 }, 'chrono-it': { before: 12, after: 6 }, 'chrono-pro': { before: 12, after: 6 }, 'chrono-basic': { before: 12, after: 6 }, 'hybrid-basic': { before: 16, after: 8 }, 'hybrid-project': { before: 8, after: 4 } };
const BDEF = { 'chrono-labor': .19, 'chrono-it': .19, 'chrono-pro': .25, 'chrono-basic': .25, 'hybrid-basic': .25, 'hybrid-project': .19 };
const bposOf = (tid, o) => (o && o.bpos != null) ? o.bpos : (V().adj.bpos != null ? V().adj.bpos : BDEF[tid || 'chrono-basic']);
function pageHTML(tid, kind, o) {
  o = o || {}; const v = V(), m = margins(tid, o.margin);
  return `<div class="page t-${tid} ${v.accent}" style="${fontVars(tid, o.fontSet)};--bpos:${bposOf(tid, o)}in;padding:${m.t * 96}px ${m.lr * 96}px ${m.b * 96}px"><div class="pc">${C.html(tid, o.R || buildR(v), kind || 'resume')}</div></div>`;
}
const maxPages = () => V().target.gov.federal ? 2 : 1, PW = () => maxPages() === 1 ? 'one page' : 'two pages';
function measure(tid, o) { const box = $('#measure'); box.innerHTML = pageHTML(tid, 'resume', o); applyAdj(box); const m = margins(tid, (o || {}).margin); const h = box.querySelector('.pc').offsetHeight, avail = (1056 - (m.t + m.b) * 96) * maxPages(); return { h, avail, fits: h <= avail }; }
function renderStrip() {
  const el = $('#strip'); if (!el) return; const v = V(), R = buildR(v), rec = (S.P.rec || {}).template;
  el.innerHTML = C.TEMPLATES.map(t => `<button type="button" class="thumb" data-tid="${t.id}" aria-pressed="${t.id === v.tid}">${t.id === rec ? '<span class="badge">Recommended</span>' : ''}<div class="mini">${pageHTML(t.id, 'resume', { R })}</div><b>${esc(t.name)}</b></button>`).join('');
  applyAdj(el);
}
function renderRec() {
  const el = $('#rec'); if (!el) return; const v = V(), rec = S.P.rec || { template: 'chrono-basic', reason: '' };
  const t = C.TEMPLATES.find(x => x.id === rec.template), cur = C.TEMPLATES.find(x => x.id === v.tid);
  el.innerHTML = `<h2>Recommended: ${esc(t.name)}</h2><p style="margin:6px 0 0">${esc(rec.reason || '')}</p>${cur.id !== t.id ? `<p class="sub" style="margin-top:6px">Now showing ${esc(cur.name)}: ${esc(cur.best)}</p>` : `<p class="sub" style="margin-top:6px">${esc(t.best)}</p>`}`;
}
/* Pages: resume, then cover letter and references page when this version uses them */
function pageList(v) {
  const R = buildR(v), out = [{ k: 'resume', title: 'Resume' }];
  if (v.letter.show) out.push({ k: 'letter', title: 'Cover letter' });
  if (v.layout.show.references && v.layout.refsMode === 'page') out.push({ k: 'refs', title: 'References page' + (R.references.length ? '' : ' (no references yet)') });
  return out;
}
function renderPreview() {
  if (!S.P || !$('#pages')) return;
  const v = V(), R = buildR(v), pages = $('#pages');
  const scroll = document.scrollingElement.scrollTop;
  pages.innerHTML = pageList(v).map(p => `<details class="pgd" data-pg="${p.k}"${v.pages[p.k] ? ' open' : ''}><summary><span><b>${p.title}</b> <span class="sub" data-pinfo="${p.k}"></span></span></summary>${p.k !== 'refs' ? `<div class="pflags" data-loc="${p.k}"></div>` : ''}<div class="proof"><div class="proofwrap"><div class="pgbox"></div></div></div></details>`).join('');
  pageList(v).forEach(p => {
    const d = pages.querySelector(`[data-pg="${p.k}"]`), box = d.querySelector('.pgbox'), wrap = d.querySelector('.proofwrap');
    box.innerHTML = pageHTML(v.tid, p.k, { R }); applyAdj(box);
    const pg = box.querySelector('.page'), pc = pg.querySelector('.pc'), m = margins(v.tid);
    if (p.k !== 'refs') applyHighlights(pg, p.k);
    const top = m.t * 96, avail = 1056 - (m.t + m.b) * 96, h = pc.offsetHeight, n = Math.max(1, Math.ceil(h / avail - 0.001));
    for (let k = 1; k < n; k++) { const b = document.createElement('div'); b.className = 'pbreak'; b.style.top = (top + avail * k) + 'px'; b.innerHTML = `<span>Page ${k} ends · page ${k + 1} starts</span>`; pg.appendChild(b); }
    pg.style.minHeight = (n * 1056) + 'px';
    d.querySelector(`[data-pinfo="${p.k}"]`).textContent = `· ${n} page${n > 1 ? 's' : ''}`;
    if (p.k === 'resume') { if (S.pages !== n) { S.pages = n; setTimeout(renderFlagsAll, 0); } S.resumeH = h; S.resumeAvail = avail; S.resumePg = pg; }
    const availW = (pages.clientWidth || 848) - 32, sc = Math.max(.3, Math.min(1, availW / 816));
    pg.style.transform = `scale(${sc})`; wrap.style.width = 816 * sc + 'px'; wrap.style.height = pg.offsetHeight * sc + 'px';
  });
  document.scrollingElement.scrollTop = scroll;
  const mv = $('#mgVal'); if (mv) { mv.textContent = v.margin == null ? 'Default' : v.margin.toFixed(2) + '"'; $('#mgDown').disabled = v.margin != null && v.margin <= 0.5; $('#mgUp').disabled = v.margin != null && v.margin >= 1; }
  if (S.resumePg) renderFit(S.resumePg, S.resumeH, S.resumeAvail * maxPages());
  renderStrip(); renderFlagsAll(); renderVerBar();
}
$('#pages').addEventListener('toggle', e => { const d = e.target; if (S.P && d.dataset && d.dataset.pg) { if (!!V().pages[d.dataset.pg] === d.open) return; V().pages[d.dataset.pg] = d.open; if (d.open) setTimeout(renderPreview, 0); } }, true);
const curHint = () => { const v = V(), t = C.TEMPLATES.find(x => x.id === v.tid); return t.name + (t.id === (S.P.rec || {}).template ? ' (recommended)' : ''); };
function renderFit(pg, h, avail) {
  const el = $('#fit'); if (!el) return; const v = V(), over = h - avail;
  if (over <= 0) { el.className = 'fit ok'; $('#fmtHint').textContent = curHint() + ' · fits on ' + PW(); $('#fitHint').textContent = '· fits'; el.innerHTML = `<h2>Fits on ${PW()}</h2><p class="sub" style="margin:4px 0 0">About ${Math.max(0, Math.floor(-over / 17))} lines of room left. Page breaks in Word may land a line or two differently.</p>`; return; }
  const lines = Math.ceil(over / 17), tips = [], R = buildR(v), fixes = [];
  if (v.margin == null || v.margin > 0.5) { const r = measure(v.tid, { margin: 0.5 }); fixes.push({ t: `Set margins to 0.5"${r.fits ? ' (fits on ' + PW() + ')' : ` (saves about ${Math.max(1, Math.round((h - r.h + (r.avail - avail)) / 17))} lines)`}`, a: 'margin:0.5' }); }
  if (bposOf(v.tid) > 0.12) { const r = measure(v.tid, { bpos: 0.12 }); const saved = Math.round((h - r.h) / 17); fixes.push({ t: `Decrease bullet indent to 0.12"${r.fits ? ' (fits on ' + PW() + ')' : saved > 0 ? ` (saves about ${saved} line${saved > 1 ? 's' : ''})` : ' (gives long duties a little more room per line)'}`, a: 'bpos:0.12' }); }
  Object.keys(SETS()).forEach(k => { if (k === curFontKey(v.tid)) return; const r = measure(v.tid, { fontSet: k }); if (r.fits) fixes.push({ t: `Switch font to ${SETS()[k].label} (fits on ${PW()})`, a: 'font:' + k }); });
  C.TEMPLATES.forEach(t => { if (t.id === v.tid) return; const r = measure(t.id); if (r.fits) fixes.push({ t: `Switch to ${t.name} (fits on ${PW()})`, a: 'tpl:' + t.id }); });
  const yr = new Date().getFullYear();
  const old = R.jobs.filter(j => { const m = String(j.end || '').match(/(\d{4})/); return m && !/present/i.test(j.end) && +m[1] < yr - 10; });
  if (old.length) tips.push(`Cut or shorten jobs that ended over 10 years ago: ${old.map(j => `${j.title} (${String(j.end).match(/\d{4}/)[0]})`).join(', ')}. Move them to Additional Related Experiences (one line each) or take them off this version.`);
  R.jobs.forEach(j => { const n = (j.duties || []).length; if (n > 6) tips.push(`Trim ${j.title || 'a job'} from ${n} duties to 4–6. Keep the ones that match the job they're applying for.`); });
  const wraps = [...pg.querySelectorAll('.r-bullet,.r-duty,.r-hist')].filter(p => p.offsetHeight > 24).length;
  if (wraps) tips.push(`${wraps} duty line${wraps > 1 ? 's wrap' : ' wraps'} onto a second line. Shorten ${wraps > 1 ? 'them' : 'it'} to one line each to save up to ${wraps} line${wraps > 1 ? 's' : ''}.`);
  const sm = pg.querySelector('.r-summary'); if (sm && sm.offsetHeight > 17 * 3.4) tips.push('Shorten the summary to 2–3 lines.');
  const rows = pg.querySelectorAll('.r-skillrow').length; if (rows > 4) tips.push(`Cut skills to the strongest 9–12 (now ${rows} rows).`);
  if (v.tid === 'chrono-basic' && R.jobs.some(j => j.context)) tips.push('Drop the subheading text after each city to save a line per job.');
  if (R.education.some(e => (e.details || []).length)) tips.push('Uncheck class or topic details under Education unless they match the job.');
  if (R.certs.length > 3) tips.push('List only certifications that are current and related to the target job.');
  if (!v.layout.combineEduCerts && R.certs.length) tips.push('Combine Education & Certifications into one section (Sections, above) to save a heading.');
  const yrs = R.jobs.reduce((a, j) => { const s1 = String(j.start || '').match(/\d{4}/), e1 = /present/i.test(j.end || '') ? [yr] : String(j.end || '').match(/\d{4}/); return a + (s1 && e1 ? Math.max(0, +e1[0] - +s1[0]) : 0); }, 0);
  if (yrs >= 10) tips.push('A 2-page resume is acceptable with 10+ years of related experience, if every line earns its spot.');
  el.className = 'fit'; $('#fmtHint').textContent = curHint() + ` · about ${lines} line${lines > 1 ? 's' : ''} over ${PW()}`; $('#fitHint').textContent = `· ${lines} line${lines > 1 ? 's' : ''} over`;
  el.innerHTML = `<h2>About ${lines} line${lines > 1 ? 's' : ''} over ${PW()}</h2>
    ${fixes.length ? `<div class="sub" style="margin-top:6px">Quick fixes</div><ul>${fixes.map(f => `<li><span>${esc(f.t)}</span><button type="button" class="sm" data-fixfit="${esc(f.a)}">Apply</button></li>`).join('')}</ul>` : ''}
    ${tips.length ? `<div class="sub" style="margin-top:8px">Content to trim</div><ul>${tips.map(t => `<li><span>${esc(t)}</span></li>`).join('')}</ul>` : ''}`;
}
const JOBCLS = { 'chrono-labor': '.r-jobTitle,.r-eduTitle,.r-skillcat', 'chrono-it': '.r-jobTitle,.r-eduTitle,.r-skillcat', 'chrono-pro': '.r-jobTitle,.r-eduTitle', 'chrono-basic': '.r-job', 'hybrid-basic': '.r-theme,.r-eduTitle', 'hybrid-project': '.r-role,.r-eduTitle,.r-h2' };
const pt = x => (x > 0 ? '+' : '') + x + ' pt';
const tidNow = () => (V() || {}).tid || 'chrono-basic';
const ADJ = [
  { k: 'title', label: 'Name size', step: 1, min: -8, max: 12, fmt: x => x ? pt(x) : 'Template', tip: 'Makes the name at the top larger or smaller, 1 pt at a time.' },
  { k: 'h1', label: 'Section headings', step: 1, min: -6, max: 8, fmt: x => x ? pt(x) : 'Template', tip: 'Text size of section headings like SKILLS and EXPERIENCE, 1 pt at a time.' },
  { k: 'before', label: 'Before heading space', step: 1, min: 6, max: 12, base: () => HB[tidNow()].before, fmt: x => x == null ? HB[tidNow()].before + ' pt (template)' : x + ' pt', tip: 'Space above each section heading, 6 to 12 pt. Less space pulls sections closer together.' },
  { k: 'after', label: 'After heading space', step: 1, min: 2, max: 6, base: () => HB[tidNow()].after, fmt: x => x == null ? HB[tidNow()].after + ' pt (template)' : x + ' pt', tip: 'Space below each section heading, 2 to 6 pt. The space above each job title is set to match, so the spacing stays even.' },
  { k: 'bpos', label: 'Bullet indent', step: .01, min: .12, max: .25, base: () => BDEF[tidNow()], fmt: x => (x == null ? BDEF[tidNow()] : x).toFixed(2) + '"' + (x == null ? ' (template)' : ''), tip: 'Where each bullet sits, measured from the left margin (0.12" to 0.25"). The text always starts 0.15" after the bullet, so wrapped lines stay lined up (hanging indent).' },
  { k: 'line', label: 'General line spacing', step: .05, min: 1, max: 1.15, base: () => 1, fmt: x => x == null ? 'Template' : x.toFixed(2), tip: 'Spacing between all lines, from single (1.00) to 1.15. Tighter than single looks crowded and is harder to read.' }
];
function renderAdj() { const el = $('#adjGrid'); if (!el) return; const A = V().adj; el.innerHTML = ADJ.map(o => { const x = A[o.k], cur = x == null ? (o.base ? o.base() : 0) : x; return `<div class="adjrow"><span>${o.label}${tip(o.tip)}</span><div class="mg"><button type="button" data-adj="${o.k}" data-d="-1" aria-label="Decrease ${o.label}"${x != null && cur <= o.min + 1e-9 ? ' disabled' : ''}>−</button><output>${o.fmt(x)}</output><button type="button" data-adj="${o.k}" data-d="1" aria-label="Increase ${o.label}"${x != null && cur >= o.max - 1e-9 ? ' disabled' : ''}>+</button></div></div>`; }).join(''); }
function applyAdj(root) {
  const a = V().adj; if (!a.title && !a.h1 && a.before == null && a.after == null && a.line == null) return;
  root.querySelectorAll('.page').forEach(pg => {
    const tid = (pg.className.match(/t-([\w-]+)/) || [])[1], ps = [...pg.querySelectorAll('.pc > p')], cs = ps.map(p => getComputedStyle(p));
    const jobs = new Set(pg.querySelectorAll(JOBCLS[tid] || '.none'));
    ps.forEach((p, i) => {
      const c = cs[i], fs = parseFloat(c.fontSize); let lh = c.lineHeight === 'normal' ? fs * 1.2 : parseFloat(c.lineHeight);
      const isName = p.classList.contains('r-name'), isH = p.classList.contains('r-h1') || p.classList.contains('r-section');
      let nfs = fs; if (isName || isH) { nfs = Math.max(8, fs + (isName ? a.title : a.h1) * 4 / 3); lh = lh * nfs / fs; p.style.fontSize = nfs + 'px'; }
      if (a.line != null) lh = nfs * 1.17 * a.line;
      p.style.lineHeight = lh + 'px';
      if (isH) { if (a.before != null) p.style.marginTop = a.before * 4 / 3 + 'px'; if (a.after != null) p.style.marginBottom = a.after * 4 / 3 + 'px'; }
      if (jobs.has(p) && a.after != null) p.style.marginTop = a.after * 4 / 3 + 'px';
    });
  });
}
let lastW = 0; const ro = new ResizeObserver(en => { const w = Math.round(en[0].contentRect.width); if (w && w !== lastW && S.P && S.tab === 'cur') { lastW = w; renderPreview(); } }); ro.observe($('#pages'));
function setApp(x) {
  const v = V(); v.app = x === 'gdocs' ? 'gdocs' : 'word'; if (!SETS()[v.fontSet]) v.fontSet = 'default'; renderAll();
}
let tmr; const later = () => { clearTimeout(tmr); tmr = setTimeout(() => { if (S.tab === 'cur') { renderPreview(); } else renderFlagsAll(); }, 300); };
function renderVerBar() {
  const el = $('#verSel'); if (!el) return; const P = S.P;
  el.innerHTML = P.versions.map(x => `<option value="${x.id}"${x.id === P.cur ? ' selected' : ''}>${esc(x.name)}</option>`).join('');
  const w = $('#exWhat'), v = V(), cur = w.value || 'resume';
  w.innerHTML = [['resume', 'Resume'], v.letter.show ? ['letter', 'Cover letter'] : null, v.layout.show.references && v.layout.refsMode === 'page' ? ['refs', 'References page'] : null, (v.letter.show || (v.layout.show.references && v.layout.refsMode === 'page')) ? ['all', 'All in one file'] : null].filter(Boolean).map(([k, t]) => `<option value="${k}"${k === cur ? ' selected' : ''}>${t}</option>`).join('');
  $('#dlWord').textContent = v.app === 'gdocs' && !(sample && mcp) ? 'Download for Google Docs' : 'Download Word file';
}
$('#verSel').onchange = e => { S.P.cur = e.target.value; S.flyJob = null; S.undo = null; renderAll(); };
$('#verManage').onclick = () => { S.bankOpen.versions = true; setTab('bank'); const s = document.querySelector('[data-bs="versions"]'); s && s.scrollIntoView({ block: 'start' }); };
function setTab(t) {
  S.tab = t; $('#tabBank').setAttribute('aria-selected', t === 'bank'); $('#tabCur').setAttribute('aria-selected', t === 'cur');
  $('#bankPane').classList.toggle('hide', t !== 'bank'); $('#curPane').classList.toggle('hide', t !== 'cur');
  if (t === 'bank') renderBank(); else { renderEditor(); renderPreview(); }
  renderFly();
}
$('#tabBank').onclick = () => setTab('bank'); $('#tabCur').onclick = () => setTab('cur');
function showWork(tab) { $('#intakeBand').classList.add('hide'); $('#workBand').classList.remove('hide'); $('#restart').classList.remove('hide'); setTab(tab || 'bank'); }
function renderAll() { if (!S.P) return; if (S.tab === 'bank') renderBank(); else { renderEditor(); renderPreview(); } renderFly(); renderFlagsAll(); }

/* ---------- resizable panes ---------- */
{
  const work = $('#curPane'), sp = $('#split'); let raf = 0;
  const setW = w => { const r = work.getBoundingClientRect(); w = Math.max(300, Math.min(w, r.width - 380)); work.style.setProperty('--lw', Math.round(w) + 'px'); try { localStorage.setItem('rr-lw', Math.round(w)); } catch (e) { } };
  try { const x = +localStorage.getItem('rr-lw'); if (x) work.style.setProperty('--lw', x + 'px'); } catch (e) { }
  sp.addEventListener('pointerdown', e => { e.preventDefault(); sp.setPointerCapture(e.pointerId); sp.classList.add('drag'); document.body.classList.add('dragging'); });
  sp.addEventListener('pointermove', e => { if (!sp.classList.contains('drag')) return; cancelAnimationFrame(raf); const x = e.clientX; raf = requestAnimationFrame(() => setW(x - work.getBoundingClientRect().left - 4)); });
  const end = () => { sp.classList.remove('drag'); document.body.classList.remove('dragging'); };
  sp.addEventListener('pointerup', end); sp.addEventListener('pointercancel', end);
  sp.addEventListener('dblclick', () => { work.style.removeProperty('--lw'); try { localStorage.removeItem('rr-lw'); } catch (e) { } });
  sp.addEventListener('keydown', e => { const cur = $('#editor').getBoundingClientRect().width; if (e.key === 'ArrowLeft') { setW(cur - 32); e.preventDefault(); } if (e.key === 'ArrowRight') { setW(cur + 32); e.preventDefault(); } });
}
