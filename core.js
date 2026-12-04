/* Resume core: template metadata, block layout, Word (.docx) assembly, HTML preview.
   Works in the browser (window.ResumeCore) and in Node (module.exports). */
(function (root) {
  const TEMPLATES = [
    { id: 'chrono-basic', name: 'Chronological – Basic', kind: 'Chronological', fontSet: 'aptos',
      best: 'Steady work history; general entry-level to mid-level roles.' },
    { id: 'chrono-pro', name: 'Chronological – General Experienced Professional', kind: 'Chronological', fontSet: 'roboto',
      best: 'Long, steady career in office, management or professional roles.' },
    { id: 'chrono-it', name: 'Chronological – IT Professional', kind: 'Chronological', fontSet: 'roboto',
      best: 'Steady history in tech, IT support, data or software roles.' },
    { id: 'chrono-labor', name: 'Chronological – Advanced Labor', kind: 'Chronological', fontSet: 'roboto',
      best: 'Steady history in trades, warehouse, equipment or skilled labor.' },
    { id: 'hybrid-basic', name: 'Hybrid – Basic', kind: 'Hybrid', fontSet: 'georgia',
      best: 'Gaps, short stints, or limited experience; groups duties by skill theme.' },
    { id: 'hybrid-project', name: 'Hybrid – Project', kind: 'Hybrid', fontSet: 'inter',
      best: 'Project-based, contract, self-employed or skilled-trade work.' }
  ];

  // Font sets found in the project templates. Roles: name, head, body, light.
  const FONT_SETS = {
    roboto: { label: 'Roboto', name: 'Roboto Mono Light', head: 'Roboto Medium', body: 'Roboto', light: 'Roboto Light',
      css: { name: "'Roboto Mono',monospace", nameW: 300, head: "'Roboto',sans-serif", headW: 500, body: "'Roboto',sans-serif", light: "'Roboto',sans-serif", lightW: 300 } },
    aptos: { label: 'Aptos', name: 'Aptos Serif', head: 'Aptos Serif', body: 'Aptos', light: 'Aptos Light',
      css: { name: "'Aptos Serif','Source Serif 4',Georgia,serif", nameW: 400, head: "'Aptos Serif','Source Serif 4',Georgia,serif", headW: 400, body: "Aptos,'Source Sans 3',sans-serif", light: "Aptos,'Source Sans 3',sans-serif", lightW: 300 } },
    georgia: { label: 'Georgia & Arial', name: 'Georgia', head: 'Georgia', body: 'Arial', light: 'Arial',
      css: { name: 'Georgia,serif', nameW: 400, head: 'Georgia,serif', headW: 400, body: 'Arial,Helvetica,sans-serif', light: 'Arial,Helvetica,sans-serif', lightW: 400 } },
    inter: { label: 'Inter', name: 'Inter', head: 'Inter', body: 'Inter', light: 'Inter',
      css: { name: "'Inter',sans-serif", nameW: 700, head: "'Inter',sans-serif", headW: 700, body: "'Inter',sans-serif", light: "'Inter',sans-serif", lightW: 400 } }
  };
  // Fonts that exist in both Google Docs and Word (used when finishing in Google Docs)
  const GFONT_SETS = {
    roboto: { label: 'Roboto', name: 'Roboto Mono Light', head: 'Roboto Medium', body: 'Roboto', light: 'Roboto Light',
      css: { name: "'Roboto Mono',monospace", nameW: 300, head: "'Roboto',sans-serif", headW: 500, body: "'Roboto',sans-serif", light: "'Roboto',sans-serif", lightW: 300 } },
    georgia: { label: 'Georgia & Arial', name: 'Georgia', head: 'Georgia', body: 'Arial', light: 'Arial',
      css: { name: 'Georgia,serif', nameW: 400, head: 'Georgia,serif', headW: 400, body: 'Arial,Helvetica,sans-serif', light: 'Arial,Helvetica,sans-serif', lightW: 400 } },
    inter: { label: 'Inter', name: 'Inter', head: 'Inter', body: 'Inter', light: 'Inter',
      css: { name: "'Inter',sans-serif", nameW: 700, head: "'Inter',sans-serif", headW: 700, body: "'Inter',sans-serif", light: "'Inter',sans-serif", lightW: 400 } }
  };
  const GDEFAULT = { 'chrono-basic': 'georgia', 'chrono-pro': 'roboto', 'chrono-it': 'roboto', 'chrono-labor': 'roboto', 'hybrid-basic': 'georgia', 'hybrid-project': 'inter' };
  // Original font name -> role, per template (used when swapping fonts in Word output).
  const FONT_ROLES = {
    'chrono-labor': { 'Roboto Mono Light': 'name', 'Roboto Medium': 'head', 'Roboto': 'body', 'Roboto Light': 'light', 'Cantarell': 'light' },
    'chrono-it': { 'Roboto Mono Light': 'name', 'Roboto Medium': 'head', 'Roboto': 'body', 'Roboto Light': 'light', 'Cantarell': 'light' },
    'chrono-pro': { 'Roboto Mono Light': 'name', 'Roboto Medium': 'head', 'Roboto': 'body', 'Roboto Light': 'light', 'Cantarell': 'light' },
    'chrono-basic': { 'Aptos Serif': 'head', 'Aptos': 'body', 'Aptos Light': 'light', 'Roboto Light': 'light', 'Roboto Medium': 'head', 'Roboto': 'body' },
    'hybrid-basic': { 'Georgia': 'head', 'Arial': 'body' },
    'hybrid-project': { 'Inter': 'body', 'Aptos': 'body' }
  };
  const ACCENTS = {
    gray: { label: 'Gray accents' },
    black: { label: 'Black' }
  };

  const join = (a, s) => a.filter(Boolean).join(s);
  const dates = (s, e) => join([s, e], ' – ');
  const year = d => { const m = String(d || '').match(/(\d{4})/); return m ? m[1] : (/present/i.test(d || '') ? 'Present' : ''); };
  const chunk = (a, n) => { const o = []; for (let i = 0; i < a.length; i += n) o.push(a.slice(i, i + n)); return o; };
  const certStatus = c => c.showDates === false ? '' : (c.status || '');
  const edDates = e => e.showDates ? dates(e.start, e.end) : '';

  // ---------- Layout: sections, order and per-template entry styles ----------
  const DEFAULT_ORDER = {
    'chrono-labor': ['summary', 'skills', 'experience', 'volunteer', 'education', 'certs', 'references'],
    'chrono-it': ['summary', 'skills', 'experience', 'volunteer', 'education', 'certs', 'references'],
    'chrono-pro': ['summary', 'experience', 'volunteer', 'education', 'certs', 'skills', 'references'],
    'chrono-basic': ['summary', 'skills', 'experience', 'volunteer', 'education', 'certs', 'references'],
    'hybrid-basic': ['summary', 'skills', 'experience', 'volunteer', 'education', 'certs', 'references'],
    'hybrid-project': ['summary', 'skills', 'experience', 'volunteer', 'education', 'certs', 'references']
  };
  // Per template: which paragraph styles to use for each kind of line.
  const ROLE = {
    'chrono-labor': { h: 'h1', up: true, eh: 'jobTitle', es: 'jobSub', et: 'certText', bul: 'bullet', sumHead: false },
    'chrono-it': { h: 'h1', up: true, eh: 'jobTitle', es: 'jobSub', et: 'certText', bul: 'bullet', sumHead: false },
    'chrono-pro': { h: 'h1', up: true, eh: 'eduTitle', es: 'eduSub', et: 'eduSub', bul: 'bullet', sumHead: false },
    'chrono-basic': { h: 'section', up: false, eh: 'job', es: 'loc', et: 'loc', bul: 'duty', sumHead: true },
    'hybrid-basic': { h: 'h1', up: true, eh: 'eduTitle', es: 'eduText', et: 'eduText', bul: 'bullet', sumHead: true },
    'hybrid-project': { h: 'h1', up: true, eh: 'eduTitle', es: 'eduText', et: 'eduText', bul: 'duty', sumHead: true }
  };
  const amp = s => String(s || '').replace(/\s+and\s+/gi, ' & ');
  const titleCase = s => String(s || '').replace(/\b([a-z])([a-z']*)/gi, (m, a, b, i) => /^(and|of|the|for|in|on|at|to|a|an|or|with)$/i.test(m) && i > 0 ? m.toLowerCase() : a.toUpperCase() + b.toLowerCase());

  function header(tid, R, add) {
    const c = R.contact || {}, up = s => String(s || '').toUpperCase();
    const contact = extra => join([c.location, c.email, c.phone].concat(extra || []), '   |   ');
    if (tid === 'chrono-labor' || tid === 'chrono-it') { add('name', up(R.name)); add('contact', contact(tid === 'chrono-it' ? [c.linkedin, c.website] : [])); }
    else if (tid === 'chrono-basic') { add('name', up(R.name)); add('contact', join([c.location, c.phone, c.email], ' | ')); }
    else if (tid === 'chrono-pro') { add('name', up(R.name)); if (R.occupation) add('occ', up(R.occupation)); add('contact', contact()); }
    else if (tid === 'hybrid-basic') { add('name', R.name); add('contact', join([c.location, c.phone, c.email], '  |  ')); }
    else { add('name', R.name); add('contact', join([c.location, c.phone, c.email], ' | ')); }
  }

  // Turn resume data into an ordered list of [role, values] blocks for a template.
  // kind: 'resume' (default), 'letter', 'refs' (references on their own page)
  function blocks(tid, R, kind) {
    const B = []; const add = (r, ...v) => B.push([r, v]);
    const X = ROLE[tid], fed = !!(R.gov && R.gov.federal);
    const L = Object.assign({ order: DEFAULT_ORDER[tid], show: {}, combineEduCerts: true, volunteerSeparate: false, refsMode: 'section' }, R.layout || {});
    const shown = k => L.show[k] !== false && (k !== 'references' || L.show.references === true) && (k !== 'volunteer' || L.volunteerSeparate) && (k !== 'certs' || !L.combineEduCerts);
    const hrs = j => j.hours ? `${String(j.hours).replace(/\s*(hours?|hrs?)\b.*$/i, '')} hours per week` : '';
    const status = j => join([j.schedule, hrs(j)], ', ');
    const ttl = j => amp(j.title) + (fed && j.grade ? ', ' + j.grade : '');
    const emp = j => amp(j.employer);
    const allJobs = (R.jobs || []);
    const jobs = allJobs.filter(j => !(L.volunteerSeparate && j.volunteer)), vols = L.volunteerSeparate ? allJobs.filter(j => j.volunteer) : [];
    const edu = R.education || [], certs = R.certs || [], refs = R.references || [];
    const skills = (R.skills || []).filter(Boolean).map(amp);
    const groups = (R.skillGroups || []).filter(g => g && g.skills && g.skills.length);
    const head = t => add(X.h, X.up ? String(t).toUpperCase() : t);

    header(tid, R, add);

    if (kind === 'letter') {
      const lt = R.letter || {};
      add('summary', ''); if (lt.date) { add('summary', lt.date); add('summary', ''); }
      if (lt.greeting) { add('summary', lt.greeting); add('summary', ''); }
      (lt.paragraphs || []).filter(p => String(p).trim()).forEach(p => { add('summary', p); add('summary', ''); });
      add('summary', lt.closing || 'Sincerely,'); add('summary', R.name || '');
      return B;
    }
    const refEntries = () => refs.forEach(r => {
      add(X.eh, r.name || '');
      const l1 = join([r.title, r.employer], ', '), l2 = join([r.phone, r.email], ' | ');
      const rel = { professional: 'Professional reference', personal: 'Personal reference', both: 'Professional & personal reference' }[r.type] || '';
      const l3 = join([rel, r.years ? `Known ${String(r.years).replace(/\s*years?.*$/i, '')} years` : ''], ' · ');
      [l1, l2, l3].filter(Boolean).forEach(t => add(X.et, t));
    });
    if (kind === 'refs') { head('References'); refEntries(); if (tid === 'chrono-labor' || tid === 'chrono-it') add('end'); return B; }

    // ----- section renderers -----
    const additional = () => {
      const A = R.additional; if (!A || !A.show || !(A.jobs || []).length) return;
      const t = A.title || 'Additional Related Experiences';
      if (tid === 'chrono-basic') add('job', t); else if (tid === 'hybrid-basic') add('theme', t); else if (tid === 'hybrid-project') add('h2', t); else add('jobTitle', t);
      A.jobs.forEach(j => add('bul2', join([ttl(j), emp(j), j.location], ' | '), dates(j.start, j.end)));
    };
    const jobEntries = (list, chrono) => {
      if (tid === 'chrono-basic') list.forEach(j => { add('job', join([ttl(j), emp(j)], ' | '), dates(j.start, j.end)); const l = join([j.location, join([status(j), j.context], ', ')], '; '); if (l) add('loc', l); (j.duties || []).forEach(d => add('duty', d)); });
      else if (tid === 'hybrid-basic' || tid === 'hybrid-project') list.forEach(j => { add(tid === 'hybrid-basic' ? 'theme' : 'role', join([ttl(j), emp(j)], ', '), tid === 'hybrid-project' ? dates(j.start, j.end) : undefined); if (tid === 'hybrid-basic') add('eduText', join([j.location, status(j), dates(j.start, j.end)], ' · ')); (j.duties || []).forEach(d => add(X.bul, d)); });
      else list.forEach(j => { add('jobTitle', ttl(j)); add(tid === 'chrono-pro' ? 'jobSub' : 'jobSub', join([emp(j), join([j.location, status(j)], '; ')], ' | '), dates(j.start, j.end)); (j.duties || []).forEach(d => add('bullet', d)); });
    };
    const S = {
      summary() { if (!R.summary) return; if (X.sumHead) head('Summary'); add('summary', R.summary); },
      skills() {
        if (tid === 'chrono-labor' || tid === 'chrono-it') {
          if (!skills.length && !groups.length) return; head('Skills');
          (groups.length ? groups : chunk(skills, 4).map((s, i) => ({ label: ['Knowledge', 'Equipment', 'Other'][i] || 'Skills', skills: s }))).forEach(g => add('skillcat', g.label + ':', ' ' + g.skills.map(amp).join(', ')));
        } else if (tid === 'chrono-pro') { const rest = skills.slice(5); if (rest.length) { head('Skills'); chunk(rest.slice(0, 12), 3).forEach(r => add('skillrow', ...r)); } }
        else { if (!skills.length) return; head('Skills'); chunk(skills.slice(0, tid === 'hybrid-basic' ? 18 : tid === 'hybrid-project' ? 15 : 12), 3).forEach(r => add('skillrow', ...r)); }
      },
      experience() {
        if (!jobs.length) return;
        head('Experience');
        if (tid === 'hybrid-basic') {
          const themes = (R.themes && R.themes.length) ? R.themes.filter(t => t.show !== false) : jobs.map(j => ({ theme: j.title, bullets: j.duties || [] }));
          themes.forEach(t => { add('theme', t.theme); (t.bullets || []).forEach(b => add('bullet', b)); });
          head('Work History');
          jobs.forEach(j => add('hist', `${emp(j)}: ${join([j.location, ttl(j) + (status(j) ? ' (' + status(j) + ')' : ''), dates(j.start, j.end)], ', ')}`));
          additional(); return;
        }
        if (tid === 'hybrid-project') {
          const roles = [];
          jobs.forEach(j => { const k = String(j.title || '').trim().toLowerCase(); let r = roles.find(x => x.k === k); if (!r) { r = { k, title: amp(j.title), starts: [], ends: [], duties: [] }; roles.push(r); } r.starts.push(year(j.start)); r.ends.push(year(j.end)); (j.duties || []).forEach(d => { if (!r.duties.includes(d)) r.duties.push(d); }); });
          roles.forEach(r => { const s = r.starts.filter(Boolean).sort()[0] || ''; const e = r.ends.includes('Present') ? 'Present' : (r.ends.filter(Boolean).sort().pop() || ''); add('role', r.title, dates(s, e)); r.duties.forEach(d => add('duty', d)); });
          head('Work History');
          jobs.forEach(j => add('hist', `${ttl(j)}${status(j) ? ' (' + status(j) + ')' : ''}, ${join([emp(j), j.location], ' | ')}`, dates(j.start, j.end)));
          additional(); return;
        }
        jobEntries(jobs); additional();
      },
      volunteer() { if (!vols.length) return; head('Volunteer Experience'); jobEntries(vols); },
      education() {
        const withCerts = L.combineEduCerts && certs.length;
        if (!edu.length && !withCerts) return;
        head(withCerts ? 'Education & Certifications' : (tid === 'hybrid-basic' ? 'Education & Training' : 'Education'));
        eduEntries(); if (withCerts) certEntries(true);
      },
      certs() { if (!certs.length) return; head('Certifications'); certEntries(false); },
      references() { if (L.refsMode === 'page' || !refs.length) return; head('References'); refEntries(); }
    };
    function eduEntries() {
      if (tid === 'chrono-labor' || tid === 'chrono-it') edu.forEach(e => { add('eduTitle', amp(e.program)); add('jobSub', join([amp(e.institution), e.location], ' | '), edDates(e)); if ((e.details || []).length) add('certText', e.details.join('; ')); });
      else if (tid === 'chrono-basic') edu.forEach(e => { add('job', join([amp(e.program), amp(e.institution)], ' | '), edDates(e)); const l = join([e.location, (e.details || []).join('; ')], '; '); if (l) add('loc', l); });
      else if (tid === 'chrono-pro') edu.forEach(e => { add('eduTitle', amp(e.program)); add('eduSub', join([amp(e.institution), e.location], ' | '), edDates(e)); if ((e.details || []).length) add('summary', e.details.join('; ')); });
      else if (tid === 'hybrid-basic') edu.forEach(e => { add('eduTitle', join([amp(e.institution), e.location], '; ')); add('eduText', amp(e.program) + ((e.details || []).length ? ': ' + e.details.join('; ') : '')); });
      else edu.forEach(e => { add('eduTitle', join([amp(e.program), join([amp(e.institution), e.location], '; ')], ' | ')); if ((e.details || []).length) add('eduText', e.details.join('; ')); });
    }
    function certEntries(inEdu) {
      if (tid === 'chrono-labor' || tid === 'chrono-it') { if (inEdu) add('eduTitle', 'Certifications'); add('certText', certs.map(x => amp(x.name) + (certStatus(x) ? ' (' + certStatus(x) + ')' : '')).join(', ')); }
      else if (tid === 'chrono-basic') certs.forEach(x => { add('job', join([amp(x.name), amp(x.issuer)], ' | '), certStatus(x)); if (x.location) add('loc', x.location); });
      else if (tid === 'chrono-pro') certs.forEach(x => { add('eduTitle', amp(x.name)); add('eduSub', join([amp(x.issuer), x.location], ' | '), certStatus(x)); });
      else if (tid === 'hybrid-basic') certs.forEach(x => { add('eduTitle', join([amp(x.issuer || x.name), x.location], '; ')); add('eduText', join([amp(x.name), certStatus(x)], ': ')); });
      else { if (inEdu) add('h2', 'Certifications'); certs.forEach(x => add('cert', join([amp(x.name), amp(x.issuer)], ', '), certStatus(x))); }
    }
    const custom = id => { const c = (R.custom || []).find(x => x.id === id); if (!c || !(c.items || []).some(i => i.text)) return; head(amp(c.title || 'Additional')); c.items.filter(i => i.text).forEach(i => i.date ? add('bul2', i.text, i.date) : add(X.bul, i.text)); };
    // skill line under the header for the Professional template
    if (tid === 'chrono-pro' && shown('skills') && skills.length) add('skillline', skills.slice(0, 5).join('   -   '));
    const order = (L.order || DEFAULT_ORDER[tid]).slice();
    (R.custom || []).forEach(c => { if (!order.includes(c.id)) order.push(c.id); });
    DEFAULT_ORDER[tid].forEach(k => { if (!order.includes(k)) order.push(k); });
    order.forEach(k => { if (S[k]) { if (shown(k)) S[k](); } else if (L.show[k] !== false) custom(k); });
    if (tid === 'chrono-labor' || tid === 'chrono-it') add('end');
    return B;
  }

  // ---------- HTML preview ----------
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  function html(tid, R, kind) {
    return blocks(tid, R, kind).map(([r, v]) => {
      if (r === 'end') return '';
      if (r === 'skillcat') return `<p class="r-${r}"><b>${esc(v[0])}</b>${esc(v[1])}</p>`;
      if (v.length >= 3 || /skillrow/.test(r)) return `<p class="r-${r} c3">${[0, 1, 2].map(i => `<span>${esc(v[i] || '')}</span>`).join('')}</p>`;
      if (v.length === 2 && v[1] !== undefined) return `<p class="r-${r} c2"><span>${esc(v[0])}</span><span>${esc(v[1])}</span></p>`;
      if (!v[0]) return `<p class="r-${r} blank">&nbsp;</p>`;
      return `<p class="r-${r}">${esc(v[0])}</p>`;
    }).join('');
  }

  // ---------- Word (.docx) ----------
  const xesc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
  function gTabs(pPr, n, W) {
    // Google Docs: replace inherited/cleared tab stops with explicit ones on the paragraph
    pPr = (pPr || '').replace(/<w:tabs>[\s\S]*?<\/w:tabs>/g, '').replace(/<w:tabs\/>/g, '');
    if (!n) return pPr;
    const tabs = '<w:tabs>' + (n >= 2 ? `<w:tab w:val="center" w:pos="${Math.round(W / 2)}"/>` : '') + `<w:tab w:val="right" w:pos="${W}"/></w:tabs>`;
    if (!pPr) return `<w:pPr>${tabs}</w:pPr>`;
    return pPr.replace(/(<w:suppressAutoHyphens\b|<w:spacing\b|<w:ind\b|<w:contextualSpacing\b|<w:jc\b|<w:outlineLvl\b|<w:rPr\b|<w:rPr>|<\/w:pPr>)/, tabs + '$1');
  }
  function para(kit, role, vals, gW) {
    const p = kit.protos[role]; if (!p) return '';
    let out = '<w:p>' + (gW ? gTabs(p.pPr, p.toks.filter(t => t[0] === 'tab').length, gW) : (p.pPr || '')); let vi = 0; const parts = [];
    p.toks.forEach(([kind, rPr]) => {
      if (kind === 'tab') parts.push({ tab: true, rPr });
      else parts.push({ text: vals[vi++] || '', rPr });
    });
    // drop tabs that lead to empty text
    for (let i = 0; i < parts.length; i++) {
      const q = parts[i];
      if (q.tab) { const nxt = parts.slice(i + 1).find(x => !x.tab); if (nxt && nxt.text) out += `<w:r>${q.rPr}<w:tab/></w:r>`; }
      else if (q.text) out += `<w:r>${q.rPr}<w:t xml:space="preserve">${xesc(q.text)}</w:t></w:r>`;
    }
    return out + '</w:p>';
  }
  function swapFonts(xml, tid, setKey, gdocs) {
    if (!gdocs && (!setKey || setKey === TEMPLATES.find(t => t.id === tid).fontSet)) return xml;
    const roles = FONT_ROLES[tid], set = gdocs ? GFONT_SETS[setKey && GFONT_SETS[setKey] ? setKey : GDEFAULT[tid]] : FONT_SETS[setKey];
    xml = xml.replace(/(w:(?:ascii|hAnsi|eastAsia|cs)=")([^"]+)(")/g, (m, a, f, b) => roles[f] ? a + set[roles[f]] + b : (gdocs && /Aptos|Calibri|Cambria|Cantarell|Roboto|Inter|Garamond|Arimo/.test(f) ? a + set.body + b : m));
    // theme-font references -> explicit body font
    xml = xml.replace(/<w:rFonts\b[^>]*w:asciiTheme="[^"]*"[^>]*\/>/g, `<w:rFonts w:ascii="${set.body}" w:hAnsi="${set.body}" w:eastAsia="${set.body}" w:cs="${set.body}"/>`);
    return xml;
  }
  function styleBlock(xml, id, fn) {
    return xml.replace(new RegExp(`(<w:style [^>]*w:styleId="${id}"[^>]*>)([\\s\\S]*?)(</w:style>)`), (m, o, body, cl) => o + fn(body) + cl);
  }
  function accentStyles(xml, key) {
    if (key === 'black') {
      xml = xml.replace(/w:fill="(EFEFEF|efefef|D9D9D9|d9d9d9)"/g, 'w:fill="auto"').replace(/\s+w:themeFill="[^"]*"/g, '').replace(/\s+w:themeFillShade="[^"]*"/g, '');
      xml = xml.replace(/<w:color w:val="[0-9A-Fa-f]{6}"[^>]*\/>/g, '<w:color w:val="000000"/>');
      xml = xml.replace(/w:color="(434343|262626|666666)"/g, 'w:color="000000"');
      return xml;
    }
    // gray: keep template shading, soften name/section headings and their rules
    ['Title', 'Heading1'].forEach(id => {
      xml = styleBlock(xml, id, body => {
        body = body.replace(/<w:color [^>]*\/>/g, '').replace(/(<w:(?:bottom|top) [^>]*w:val="single"[^>]*w:color=")[0-9A-Fa-f]{6}"/g, '$19A9A9A"');
        if (/<w:rPr>/.test(body)) return body.replace(/<w:rPr>/, '<w:rPr><w:color w:val="333333"/>');
        if (/<w:rPr\/>/.test(body)) return body.replace(/<w:rPr\/>/, '<w:rPr><w:color w:val="333333"/></w:rPr>');
        return body + '<w:rPr><w:color w:val="333333"/></w:rPr>';
      });
    });
    return xml;
  }
  // Text size & spacing adjustments: adj = {title, h1, before, after (pt deltas), line (multiplier)}
  const mulLine = (xml, f) => f === 1 ? xml : xml.replace(/(<w:spacing\b[^>]*\bw:line=")(\d+)(")/g, (m, a, v, b) => a + Math.round(+v * f) + b);
  const JOBSTYLE = { 'chrono-basic': 'JobEducation' };
  function setSpacing(b, vals) {
    // vals: {before, after} in pt (absolute); creates the spacing element if missing
    const set1 = (el, k, v) => { if (v == null) return el; const r = new RegExp(`w:${k}="\\d+"`); return r.test(el) ? el.replace(r, `w:${k}="${Math.round(v * 20)}"`) : el.replace('<w:spacing', `<w:spacing w:${k}="${Math.round(v * 20)}"`); };
    if (/<w:spacing\b[^>]*\/>/.test(b)) return b.replace(/<w:spacing\b[^>]*\/>/, el => set1(set1(el, 'before', vals.before), 'after', vals.after));
    const attrs = ['before', 'after'].filter(k => vals[k] != null).map(k => `w:${k}="${Math.round(vals[k] * 20)}"`).join(' ');
    if (!attrs) return b;
    if (/<w:pPr>/.test(b)) return b.replace(/(<w:ind\b|<w:contextualSpacing\b|<w:jc\b|<w:outlineLvl\b|<w:rPr\b|<\/w:pPr>)/, `<w:spacing ${attrs}/>$1`);
    return b.replace(/(<w:rPr\b|$)/, `<w:pPr><w:spacing ${attrs}/></w:pPr>$1`);
  }
  function setLine(xml, L) {
    const v = Math.round(240 * L);
    return xml.replace(/<w:spacing\b[^>]*\/>/g, el => /w:line="/.test(el) ? el.replace(/w:line="\d+"/, `w:line="${v}"`).replace(/w:lineRule="\w+"/, 'w:lineRule="auto"') : el);
  }
  // adj = {title, h1: pt deltas; before, after: pt absolute or null; line: multiple or null}
  function adjustStyles(st, adj, tid) {
    if (!adj) return st;
    const sz = (body, d) => !d ? body : body.replace(/<w:(sz|szCs) w:val="(\d+)"\/>/g, (m, k, v) => `<w:${k} w:val="${Math.max(12, +v + d * 2)}"/>`);
    st = styleBlock(st, 'Title', b => sz(b, adj.title));
    st = styleBlock(st, 'Heading1', b => setSpacing(sz(b, adj.h1), { before: adj.before, after: adj.after }));
    if (adj.after != null) st = styleBlock(st, JOBSTYLE[tid] || 'Heading2', b => setSpacing(b, { before: adj.after }));
    if (adj.line != null) {
      st = setLine(st, adj.line);
      const L = Math.round(240 * adj.line);
      st = st.replace(/<w:pPrDefault\/>/, `<w:pPrDefault><w:pPr><w:spacing w:line="${L}" w:lineRule="auto"/></w:pPr></w:pPrDefault>`)
        .replace(/<w:pPrDefault><w:pPr\/><\/w:pPrDefault>/, `<w:pPrDefault><w:pPr><w:spacing w:line="${L}" w:lineRule="auto"/></w:pPr></w:pPrDefault>`)
        .replace(/<w:pPrDefault><w:pPr>([\s\S]*?)<\/w:pPr><\/w:pPrDefault>/, (m, inner) => /w:line=/.test(inner) ? m : `<w:pPrDefault><w:pPr>${inner}<w:spacing w:line="${L}" w:lineRule="auto"/></w:pPr></w:pPrDefault>`);
    }
    return st;
  }
  // rPr children must keep schema order; move a leading <w:color> after rFonts/b/i/caps etc.
  function fixColorOrder(xml) {
    return xml.replace(/<w:rPr><w:color w:val="([0-9A-F]{6})"\/>([\s\S]*?)<\/w:rPr>/g, (m, col, rest) => {
      const order = ['rStyle', 'rFonts', 'b', 'bCs', 'i', 'iCs', 'caps', 'smallCaps', 'strike', 'dstrike', 'outline', 'shadow', 'emboss', 'imprint', 'noProof', 'snapToGrid', 'vanish', 'webHidden'];
      const els = rest.match(/<w:(\w+)\b[^>]*?(\/>|>[\s\S]*?<\/w:\1>)/g) || [];
      let i = 0; while (i < els.length && order.includes(els[i].match(/<w:(\w+)/)[1])) i++;
      els.splice(i, 0, `<w:color w:val="${col}"/>`);
      return '<w:rPr>' + els.join('') + '</w:rPr>';
    });
  }
  // Move right-aligned (and center) tab stops when the text width changes with the margins.
  function shiftTabs(xml, d) {
    return xml.replace(/<w:tab\b([^>]*)\/>/g, (m, a) => {
      const pv = a.match(/w:pos="(-?\d+)"/), vv = a.match(/w:val="(\w+)"/); if (!pv || !vv) return m;
      const p = +pv[1], v = vv[1]; let n = p;
      if (v === 'right' || (v === 'clear' && p > 7000)) n = p + d; else if (v === 'center' || (v === 'clear' && p <= 7000)) n = p + Math.round(d / 2); else return m;
      return m.replace(/w:pos="-?\d+"/, `w:pos="${n}"`);
    });
  }
  // Bullet indent: bullet sits at bpos inches from the margin, text 0.15" after it (hanging indent).
  const BULLET_ROLES = ['bullet', 'duty', 'hist', 'cert'];
  function setInd(pPr, bpos) {
    const ind = `<w:ind w:left="${Math.round((bpos + 0.15) * 1440)}" w:hanging="216"/>`;
    if (!pPr) return `<w:pPr>${ind}</w:pPr>`;
    pPr = pPr.replace(/<w:ind\b[^>]*\/>/g, '');
    return pPr.replace(/(<w:contextualSpacing\b|<w:jc\b|<w:outlineLvl\b|<w:rPr\b|<w:rPr>|<\/w:pPr>)/, ind + '$1');
  }
  async function buildDocx(JSZip, baseBuf, kit, tid, R, opts) {
    opts = opts || {};
    const zip = await JSZip.loadAsync(baseBuf, typeof baseBuf === 'string' ? { base64: true } : undefined);
    if (opts.bpos != null) { const pr = Object.assign({}, kit.protos); BULLET_ROLES.forEach(r => { if (pr[r] && !(tid === 'hybrid-basic' && r === 'cert')) pr[r] = Object.assign({}, pr[r], { pPr: setInd(pr[r].pPr, opts.bpos) }); }); kit = Object.assign({}, kit, { protos: pr }); }
    let tail = kit.tail, styleShift = 0;
    const pm0 = tail.match(/<w:pgMar\b[^>]*\/>/)[0];
    let lrNow = +(pm0.match(/w:left="(\d+)"/) || [0, 1080])[1] + +(pm0.match(/w:right="(\d+)"/) || [0, 1080])[1];
    if (opts.margin != null) lrNow = 2 * Math.round(opts.margin * 1440);
    const gW = opts.gdocs ? 12240 - lrNow : 0;
    const lr00 = +(pm0.match(/w:left="(\d+)"/) || [0, 1080])[1] + +(pm0.match(/w:right="(\d+)"/) || [0, 1080])[1];
    { // synthetic two-column bullet line (text left, date right) built from the template's bullet style
      const bp = kit.protos[ROLE[tid].bul] || kit.protos.bullet || kit.protos.duty, pr = Object.assign({}, kit.protos);
      const tR = (bp.toks.find(t => t[0] === 't') || ['t', ''])[1];
      let pPr = (bp.pPr || '<w:pPr></w:pPr>').replace(/<w:tabs>[\s\S]*?<\/w:tabs>/g, '');
      const tabs = `<w:tabs><w:tab w:val="clear" w:pos="4680"/><w:tab w:val="clear" w:pos="5040"/><w:tab w:val="clear" w:pos="5043"/><w:tab w:val="clear" w:pos="5400"/><w:tab w:val="right" w:pos="${12240 - lr00}"/></w:tabs>`;
      pPr = pPr.replace(/(<w:suppressAutoHyphens\b|<w:spacing\b|<w:ind\b|<w:contextualSpacing\b|<w:jc\b|<w:rPr\b|<w:rPr>|<\/w:pPr>)/, tabs + '$1');
      pr.bul2 = { pPr, toks: [['t', tR], ['tab', tR], ['t', tR]] };
      kit = Object.assign({}, kit, { protos: pr });
    }
    const PB = '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
    const kind = opts.kind || 'resume';
    const docs = kind === 'all' ? ['resume'].concat(R.letter && R.letter.show ? ['letter'] : [], R.layout && R.layout.refsMode === 'page' && R.layout.show && R.layout.show.references && (R.references || []).length ? ['refs'] : []) : [kind];
    let body = docs.map(k => blocks(tid, R, k).map(([r, v]) => para(kit, r, v, gW)).join('')).join(PB);
    if (opts.margin != null) {
      const tw = Math.round(opts.margin * 1440), pm = pm0;
      const lr0 = +(pm.match(/w:left="(\d+)"/) || [0, 1080])[1] + +(pm.match(/w:right="(\d+)"/) || [0, 1080])[1];
      const pm2 = pm.replace(/w:(top|bottom|left|right)="\d+"/g, (m, k) => `w:${k}="${tw}"`);
      tail = tail.replace(pm, pm2); styleShift = lr0 - 2 * tw;
      if (!opts.gdocs) body = shiftTabs(body, styleShift);
    }
    if (opts.adj && opts.adj.line != null) body = setLine(body, opts.adj.line);
    let doc = kit.head + body + tail;
    doc = swapFonts(doc, tid, opts.fontSet, opts.gdocs);
    if (opts.gdocs) doc = doc.replace(/w:lineRule="exact"/g, 'w:lineRule="auto"');
    zip.file('word/document.xml', doc);
    let st = await zip.file('word/styles.xml').async('string');
    st = fixColorOrder(accentStyles(swapFonts(st, tid, opts.fontSet, opts.gdocs), opts.accent));
    if (opts.gdocs) st = st.replace(/<w:tabs>[\s\S]*?<\/w:tabs>/g, '').replace(/w:lineRule="exact"/g, 'w:lineRule="auto"');
    else if (styleShift) st = shiftTabs(st, styleShift);
    st = adjustStyles(st, opts.adj, tid);
    zip.file('word/styles.xml', st);
    if (opts.stripFonts) {
      Object.keys(zip.files).filter(n => /^word\/fonts\//.test(n)).forEach(n => zip.remove(n));
      let ft = await zip.file('word/fontTable.xml').async('string');
      ft = ft.replace(/<w:embed\w+ [^>]*\/>/g, ''); zip.file('word/fontTable.xml', ft);
      let rels = zip.file('word/_rels/fontTable.xml.rels');
      if (rels) zip.remove('word/_rels/fontTable.xml.rels');
      let set = zip.file('word/settings.xml');
      if (set) { let s = await set.async('string'); s = s.replace(/<w:embedTrueTypeFonts\/>|<w:embedTrueTypeFonts [^>]*\/>|<w:saveSubsetFonts\/>|<w:saveSubsetFonts [^>]*\/>/g, ''); zip.file('word/settings.xml', s); }
    }
    return zip.generateAsync({ type: opts.type || 'uint8array', compression: 'DEFLATE', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }

  // Sorting: most recent end date first (Present first); ties broken by most recent start date.
  function dval(d, isEnd) {
    d = String(d || '').trim(); if (!d) return null;
    if (/present|current|now/i.test(d)) return 1e9;
    let m = d.match(/(\d{1,2})\/(\d{4})/); if (m) return +m[2] * 12 + (+m[1] - 1);
    m = d.match(/(\d{4})/); return m ? +m[1] * 12 + (isEnd ? 11 : 0) : null;
  }
  function byRecent(endOf, startOf) {
    return (a, b) => {
      const ea = endOf(a), eb = endOf(b), sa = startOf(a), sb = startOf(b);
      const ka = ea != null ? ea : (sa != null ? sa : -1), kb = eb != null ? eb : (sb != null ? sb : -1);
      if (kb !== ka) return kb - ka;
      return (sb != null ? sb : -1) - (sa != null ? sa : -1);
    };
  }
  function sortResume(R) {
    if (!R) return;
    const stable = (arr, cmp) => arr.map((x, i) => [x, i]).sort((p, q) => cmp(p[0], q[0]) || p[1] - q[1]).map(p => p[0]);
    R.jobs = stable(R.jobs || [], byRecent(j => dval(j.end, true), j => dval(j.start)));
    R.education = stable(R.education || [], byRecent(e => dval(e.end, true), e => dval(e.start)));
    R.certs = stable(R.certs || [], byRecent(c => dval(c.status, true), () => null));
  }
  const api = { DEFAULT_ORDER, amp, titleCase, sortResume, GFONT_SETS, GDEFAULT, TEMPLATES, FONT_SETS, ACCENTS, blocks, html, buildDocx, esc };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ResumeCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
