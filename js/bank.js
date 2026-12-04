/* Resume Rebuilder: Tab 1, the Resume Bank (everything about the person, kept once) */
/* Field keys are id-based so they survive sorting: "P:name", "A:fun", "J:<id>:title", "J:<id>:app.phone", "D:<jobId>:<dutyId>", "E:<id>:program", "C:<id>:name", "R:<id>:name", "S:<id>", "M:<id>:text", "L:<id>:name" */
function bref(key) {
  const P = S.P, [t, a, b, c] = key.split(':'); const deep = (o, p) => { const ks = p.split('.'); const last = ks.pop(); return { o: ks.reduce((x, k) => x[k], o), p: last }; };
  if (t === 'P') return { o: P.personal, p: a }; if (t === 'A') return { o: P.about, p: a };
  if (t === 'J') { const j = P.jobs.find(x => x.id === a); return j && deep(j, b); }
  if (t === 'D') { const j = P.jobs.find(x => x.id === a), d = j && j.duties.find(x => x.id === b); return d && { o: d, p: c || 'text' }; }
  const list = { E: P.education, C: P.certs, R: P.references, M: P.summaries, L: P.letters }[t];
  if (list) { const x = list.find(y => y.id === a); return x && { o: x, p: b }; }
  if (t === 'S') { const s = P.skills.find(x => x.id === a); return s && { o: s, p: 'text' }; }
  if (t === 'VN') { const v = P.versions.find(x => x.id === a); return v && { o: v, p: 'name' }; }
}
const bget = k => { const r = bref(k); return r ? r.o[r.p] : ''; };
const bin = (label, key, o) => { o = o || {}; const v = bget(key); return `<div${o.wide ? ' style="grid-column:1/-1"' : ''}><label class="f">${label}</label>${o.area ? `<textarea rows="${o.rows || 3}" data-b="${key}"${o.ph ? ` placeholder="${esc(o.ph)}"` : ''}>${esc(Array.isArray(v) ? v.join('\n') : v)}</textarea>` : `<input type="text" data-b="${key}" value="${esc(v || '')}"${o.ph ? ` placeholder="${esc(o.ph)}"` : ''}>`}</div>`; };
const bsel = (label, key, opts) => `<div><label class="f">${label}</label><select data-b="${key}">${opts.map(([v, t]) => `<option value="${esc(v)}"${(bget(key) || '') === v ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></div>`;
const bsec = (key, title, body, extra) => `<details class="card ed bsec" data-bs="${key}"${S.bankOpen[key] ? ' open' : ''}><summary><h2>${title}</h2>${extra || ''}</summary>${body}</details>`;
const ICON = {
  addres: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M12 11v6M9 14h6"/></svg>',
  addbank: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9"/><path d="M12 12v5M9.5 14.5h5"/></svg>',
  trash: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/><path d="M10 11v6M14 11v6"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  undo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/></svg>'
};
const ib = (icon, label, attrs, cls) => `<button type="button" class="ib ico ${cls || ''}" aria-label="${esc(label)}" title="${esc(label)}" ${attrs}>${ICON[icon]}</button>`;
const SRC_LBL = { orig: 'From original resume', sug: 'Suggested', quant: 'Number idea', custom: 'Added' };

function renderBank() {
  const P = S.P, v = V(), el = $('#bankPane'); if (!P || !el) return;
  const keep = keepFocus(el);
  let h = `<details class="card bankflags none" id="bankFlags" data-bs="flags"${S.bankOpen.flags ? ' open' : ''}><summary><h2>Items Requiring Attention <span class="fcount n"></span></h2></summary><p class="sub" style="margin:0 0 6px">Things in the bank that may need a second look. Show me opens the spot to fix. Items about one resume or cover letter show above that page in the Current resume &amp; cover letter tab.</p><div class="fbody flagsbar"></div></details>`;
  // personal
  h += bsec('personal', 'Personal details', `<div class="row2">${bin('Full name', 'P:name')}${bin('Main occupation', 'P:occupation')}${bin('City, ST', 'P:location')}${bin('Phone', 'P:phone')}${bin('Email', 'P:email', { wide: 1 })}${bin('LinkedIn (optional)', 'P:linkedin')}${bin('Website (optional)', 'P:website')}</div>`);
  // about me
  h += bsec('about', 'About me', `<p class="sub" style="margin:0 0 4px">This never prints on the resume by itself. It helps the AI write a summary or cover letter that sounds like a real person, for example linking a love of the outdoors to a parks job, or a value like reliability to the employer's mission. Spelling and grammar are checked with the rest of the bank.</p>
    ${bin('What I do for fun / hobbies', 'A:fun', { area: 1, rows: 2, ph: 'e.g. hiking, fixing up old bikes, baking for friends' })}${bin('Side projects', 'A:projects', { area: 1, rows: 2, ph: 'e.g. built a website for my church, run a small Etsy shop' })}${bin('Passions & values', 'A:passions', { area: 1, rows: 3, ph: 'e.g. helping people feel welcome, doing a job right the first time, my community' })}`);
  // experience
  const nJobs = P.jobs.length;
  h += bsec('exp', `Experience <span class="n">(${nJobs})</span>`, `<div class="addjob"><button type="button" class="pri sm" data-bk="addjob">+ Add an experience</button>${tip('Every job and volunteer role goes here once. Each resume version picks which ones to show and which duties to use. Check Volunteer for unpaid roles; resume settings decide whether they show with paid work or in their own section.')}</div>${P.jobs.map(bankJob).join('') || '<p class="sub">No experience yet.</p>'}`);
  // education
  h += bsec('edu', `Education <span class="n">(${P.education.length})</span>`, P.education.map(e => `<div class="job"><h3><span>${esc(e.program || 'New entry')}</span>${delBtn('E', e.id)}</h3>
    <div class="row2">${bin('Degree / program', `E:${e.id}:program`)}${bin('School', `E:${e.id}:institution`)}</div>
    <div class="row3">${bin('City, ST', `E:${e.id}:location`)}${bin('Start', `E:${e.id}:start`)}${bin('End', `E:${e.id}:end`)}</div>
    ${bin('Details (one per line: honors, classes, GPA)', `E:${e.id}:details`, { area: 1, rows: 2 })}
    <label class="tog"><input type="checkbox" data-bc="E:${e.id}:showDates"${e.showDates ? ' checked' : ''}> Show dates on resumes</label>${tip('Dates are still used to put entries in order. Leaving graduation and class dates off helps reduce age bias. Show them when they matter, like a program in progress.')}</div>`).join('') + `<button class="sm" type="button" data-bk="addedu">+ Add education</button>`);
  // certifications
  h += bsec('certs', `Certifications <span class="n">(${P.certs.length})</span>`, P.certs.map(c => `<div class="job"><h3><span>${esc(c.name || 'New certification')}</span>${delBtn('C', c.id)}</h3>
    <div class="row2">${bin('Certification or license', `C:${c.id}:name`)}${bin('Issued by', `C:${c.id}:issuer`)}${bin('City, ST (optional)', `C:${c.id}:location`)}${bin('Status (Active through M/YYYY)', `C:${c.id}:status`)}</div>
    <label class="tog"><input type="checkbox" data-bc="C:${c.id}:showDates"${c.showDates !== false ? ' checked' : ''}> Show dates on resumes</label>${tip('For certifications and licenses, showing the expiration or valid-through date is usually worth it, so employers know it\'s current.')}</div>`).join('') + `<button class="sm" type="button" data-bk="addcert">+ Add certification</button>`);
  // references
  h += bsec('refs', `References <span class="n">(${P.references.length})</span>`, `<p class="sub" style="margin:0 0 6px">References are hidden on resumes unless a resume version turns them on (as a section, or on their own page). Ask each person first, and tell them what jobs you're applying for.</p>` + P.references.map(r => `<div class="job"><h3><span>${esc(r.name || 'New reference')}</span>${delBtn('R', r.id)}</h3>
    <div class="row2">${bin('Name', `R:${r.id}:name`)}${bin('Their job title', `R:${r.id}:title`)}${bin('Employer', `R:${r.id}:employer`)}${bin('Phone', `R:${r.id}:phone`)}${bin('Email', `R:${r.id}:email`)}${bin('Years known', `R:${r.id}:years`)}
    ${bsel('Type', `R:${r.id}:type`, [['', '(choose)'], ['professional', 'Professional'], ['personal', 'Personal'], ['both', 'Both']])}</div>
    ${bin('Notes (not printed): how you know them, best time to call', `R:${r.id}:notes`, { area: 1, rows: 2 })}</div>`).join('') + `<button class="sm" type="button" data-bk="addref">+ Add a reference</button>`);
  // skills
  const bs = P.skills.filter(s => s.state === 'bank'), sg = P.skills.filter(s => s.state === 'sug');
  h += bsec('skills', `Skills <span class="n">(${bs.length})</span>`, `<p class="sub" style="margin:0 0 6px">Title Case, 20 characters max. "and" turns into "&amp;" automatically.${tip('Short skills line up in clean columns and are easy to scan. Each resume version picks which skills to show and in what order.')}</p>
    <div class="skgrid">${bs.map(s => `<div class="skrow"><input type="text" data-b="S:${s.id}" value="${esc(s.text)}" maxlength="24" aria-label="Skill"${s.text.length > 20 ? ' class="over"' : ''}>${ib('trash', 'Delete skill', `data-bk="delskill" data-id="${s.id}"`)}</div>`).join('')}</div>
    <div class="addrow"><input type="text" id="newSkill" placeholder="Add a skill" maxlength="24"><button type="button" class="sm" data-bk="addskill">+ Add</button></div>
    ${sg.length ? `<div class="sub" style="margin-top:10px">Suggested skills: click to add to the bank</div><div class="chips">${sg.map(s => `<button type="button" data-bk="okskill" data-id="${s.id}">+ ${esc(s.text)}</button>`).join('')}</div>` : ''}
    <div class="tgtbar"><button type="button" class="sm" data-bk="sugskills"${S.skBusy ? ' disabled' : ''}>${S.skBusy ? 'Suggesting…' : 'Suggest more skills'}</button>${S.skErr ? `<span class="sub" style="color:var(--acc)">${esc(S.skErr)}</span>` : ''}</div>`);
  // summaries
  h += bsec('sums', `Summaries <span class="n">(${P.summaries.length})</span>`, `<p class="sub" style="margin:0 0 6px">Keep a few summaries for different kinds of jobs. Each resume version uses its own copy, so edits there don't change these.</p>` + P.summaries.map(m => `<div class="job"><div class="row2">${bin('Name', `M:${m.id}:name`)}<div class="rbtns"><button type="button" class="sm" data-bk="usesum" data-id="${m.id}">Use on "${esc(v.name)}"</button>${delBtn('M', m.id)}</div></div>${bin('Summary', `M:${m.id}:text`, { area: 1, rows: 3 })}</div>`).join('') + `<div class="tgtbar"><button class="sm" type="button" data-bk="addsum">+ Add a summary</button><button class="sm" type="button" data-bk="aisum"${S.sumBusy ? ' disabled' : ''}>${S.sumBusy ? 'Writing…' : 'Write one with AI'}</button></div>`);
  // cover letters
  h += bsec('letters', `Cover letters <span class="n">(${P.letters.length} saved)</span>`, `<p class="sub" style="margin:0 0 6px">Starting points for cover letters. Use one on the current resume version, then tailor it. Words in [brackets] fill in from the job details or need typing over.</p>
    <div class="dh"><span>Starters</span></div><div class="chips">${Object.entries(LETTERS).map(([k, x]) => `<button type="button" data-bk="useletter" data-id="${k}">Use ${esc(x.name)}</button>`).join('')}</div>
    ${P.letters.length ? '<div class="dh" style="margin-top:12px"><span>Saved letters</span></div>' : ''}${P.letters.map(l => `<div class="job"><div class="row2">${bin('Name', `L:${l.id}:name`)}<div class="rbtns"><button type="button" class="sm" data-bk="useletter" data-id="${l.id}">Use on "${esc(v.name)}"</button>${delBtn('L', l.id)}</div></div><label class="f">Paragraphs (blank line between)</label><textarea rows="6" data-lp="${l.id}">${esc(l.paragraphs.join('\n\n'))}</textarea></div>`).join('')}
    <p class="sub">To save a letter here, use Save to cover letter bank in the Cover letter section of the Current tab.</p>`);
  // versions
  h += bsec('versions', `Resume versions <span class="n">(${P.versions.length})</span>`, `<p class="sub" style="margin:0 0 6px">Each version is one resume (and its cover letter) built from this bank: its own template, summary, chosen jobs, duties and skills. Edits to the bank show up in every version.</p>
    <ul class="savelist">${P.versions.map(x => `<li><span class="nm" style="flex:1 1 220px"><input type="text" data-b="VN:${x.id}" value="${esc(x.name)}" aria-label="Version name"><span class="sub">${esc(C.TEMPLATES.find(t => t.id === x.tid).name)}${x.preset ? ' · preset' : ''}${x.letter.show ? ' · with cover letter' : ''}${x.id === P.cur ? ' · <b>current</b>' : ''}</span></span>
      <span class="ac"><button type="button" class="pri sm" data-bk="openver" data-id="${x.id}">Open</button><button type="button" class="sm" data-bk="dupver" data-id="${x.id}">Duplicate</button>${P.versions.length > 1 ? `<button type="button" class="sm" data-bk="${S.confirm === 'V' + x.id ? 'delverok' : 'delver'}" data-id="${x.id}">${S.confirm === 'V' + x.id ? 'Confirm delete' : 'Delete'}</button>` : ''}</span></li>`).join('')}</ul>
    <div class="dh" style="margin-top:10px"><span>Add a version</span>${tip('Presets pick the duties and skills from the bank that fit that kind of job, using each duty\'s category, and choose a fitting template. Advanced Labor is only used when most of the work history is hands-on labor or trades. No AI use.')}</div>
    <div class="chips"><button type="button" data-bk="newver">+ Blank (everything in the bank)</button>${Object.entries(PRESETS).map(([k, x]) => `<button type="button" data-bk="preset" data-id="${k}">+ ${esc(x.name)}${P.versions.some(y => y.preset === k) ? ' (another)' : ''}</button>`).join('')}</div>`);
  el.innerHTML = h;
  renderFlagsAll(); restoreFocus(el, keep);
}
const delBtn = (t, id) => `<button class="sm" type="button" data-bk="${S.confirm === t + id ? 'delok' : 'del'}" data-t="${t}" data-id="${id}">${S.confirm === t + id ? 'Confirm delete' : 'Delete'}</button>`;
function bankJob(j) {
  const v = V(), e = vjob(v, j.id), fed = S.P.versions.some(x => x.target.gov.federal);
  const conf = confirmedDuties(j), sug = j.duties.filter(d => d.state === 'sug'), disc = j.duties.filter(d => d.state === 'discarded');
  const live = j.duties.filter(d => d.state !== 'discarded'), filt = (S.tagFilter[j.id] || []), shown = d => !filt.length || filt.some(t => hasTag(d, t));
  const row = d => d.state === 'bank'
    ? `<div class="drow bk${onResume(v, j, d) ? ' onres' : ''}"><label class="onr" title="${onResume(v, j, d) ? 'On' : 'Not on'} the current resume (${esc(v.name)}). Click to ${onResume(v, j, d) ? 'take it off' : 'add it'}."><input type="checkbox" data-onres="${j.id}:${d.id}"${onResume(v, j, d) ? ' checked' : ''}><span>${ICON.check}</span></label><div class="dmain"><textarea rows="1" data-b="D:${j.id}:${d.id}" aria-label="Duty">${esc(d.text)}</textarea>${tagLine(j, d)}</div>${ib('trash', 'Discard duty', `data-bk="discard" data-j="${j.id}" data-id="${d.id}"`)}</div>`
    : `<div class="drow sg"><span class="badge3">${d.src === 'quant' ? 'Number idea' : 'Suggested'}</span><div class="dmain"><textarea rows="1" data-b="D:${j.id}:${d.id}" aria-label="Suggested duty">${esc(d.text)}</textarea>${tagLine(j, d)}</div>${ib('addbank', 'Add to the bank', `data-bk="confirm" data-j="${j.id}" data-id="${d.id}"`, 'add')}${ib('trash', 'Delete suggestion', `data-bk="discard" data-j="${j.id}" data-id="${d.id}"`)}</div>`;
  return `<details class="jobd${j.volunteer ? ' vol' : ''}" data-bj="${j.id}"${S.bankOpen['j' + j.id] ? ' open' : ''}><summary><span class="jt"><b>${esc(j.title || 'New experience')}${j.volunteer ? '<span class="badge2">Volunteer</span>' : ''}</b><span class="sub">${esc([j.employer, [j.start, j.end].filter(Boolean).join(' – ')].filter(Boolean).join(' · '))} · ${conf.length} duties${sug.length ? `, ${sug.length} suggestions` : ''}</span></span></summary>
    <div class="row2">${bin('Job title', `J:${j.id}:title`)}${bin('Employer', `J:${j.id}:employer`)}</div>
    <div class="row3">${bin('City, ST', `J:${j.id}:location`)}${bin('Start (M/YYYY)', `J:${j.id}:start`)}${bin('End (M/YYYY or Present)', `J:${j.id}:end`)}</div>
    <div class="row2">${bsel('Schedule ' + '', `J:${j.id}:schedule`, SCHEDULES.map(o => [o, o || '(not shown)']))}${bin('Hours per week' + (fed ? ' (required for federal)' : ' (optional)'), `J:${j.id}:hours`)}${fed ? bin('Series &amp; grade (past federal jobs only)', `J:${j.id}:grade`) : ''}</div>
    ${bin('Subheading: seasonal, remote, about the employer, department, etc. (Chronological Basic)', `J:${j.id}:context`, { wide: 1 })}
    <label class="tog"><input type="checkbox" data-bc="J:${j.id}:volunteer"${j.volunteer ? ' checked' : ''}> Volunteer (unpaid)</label>
    <details class="subd"${S.bankOpen['ja' + j.id] ? ' open' : ''} data-bs="ja${j.id}"><summary>Application details <span class="sub">(never printed on the resume)</span></summary>
      <p class="sub" style="margin:4px 0">Many job applications ask for these. Keeping them here saves looking them up each time.</p>
      <div class="row2">${bin('Employer street address', `J:${j.id}:app.address`, { wide: 1 })}${bin('Supervisor\'s name', `J:${j.id}:app.supervisor`)}${bin('Employer phone', `J:${j.id}:app.phone`)}${bin('Reason for leaving', `J:${j.id}:app.reason`, { wide: 1 })}
      ${bsel('OK to contact this employer?', `J:${j.id}:app.okContact`, [['', '(not set)'], ['yes', 'Yes'], ['no', 'No']])}${bin('Desired pay for jobs like this', `J:${j.id}:app.desiredPay`)}</div>
      <p class="sub" style="margin:4px 0 0">Past pay isn't stored on purpose: in California, employers can't ask about salary history (${'<a href="https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=LAB&sectionNum=432.3" target="_blank" rel="noopener">Labor Code §432.3</a>'}). They can ask what pay you expect.</p></details>
    <div class="dutybank"><div class="dh"><span>Duties <span class="n">· ${conf.length} in bank</span> ${tip('Each duty has one or more tags (categories) so resume versions can pick the right ones. Click a tag\'s × to remove it, or type in + Tag to add one; type a new name to make your own tag. Use Show to see only duties with certain tags. A green check means the duty is on the current resume version (' + v.name + '); click it to add or remove. Suggestions are AI ideas: add the good ones to the bank, delete the rest.')}</span>
      <span class="fa">${j.busy ? '<span class="sub"><span class="spin"></span>Suggesting…</span>' : `<button type="button" class="sm" data-bk="sugduties" data-j="${j.id}"${j.title ? '' : ' disabled title="Add a job title first"'}>${sug.length ? 'New suggestions' : 'Suggest duties'}</button>`}</span></div>
      ${j.err ? `<p class="sub" style="color:var(--acc)">${esc(j.err)}</p>` : ''}
      ${tagSugHTML(j)}${tagFilterHTML(j, live, 'bk')}
      ${live.filter(shown).length ? live.filter(d => d.state === 'bank' && shown(d)).map(row).join('') + live.filter(d => d.state === 'sug' && shown(d)).map(row).join('') : `<p class="sub">${live.length ? 'No duties have the selected tags.' : 'No duties yet.'}</p>`}
      <div class="addrow"><textarea rows="1" id="nd-${j.id}" placeholder="Type a new duty" aria-label="New duty"></textarea><div class="tags newtags">${(S.newTags[j.id] || []).map(t => `<span class="tag">${esc(t)}<button type="button" data-bk="untagnew" data-j="${j.id}" data-tag="${esc(t)}" aria-label="Remove tag ${esc(t)}">×</button></span>`).join('')}${tagPick(j.id + ':new', S.newTags[j.id] || [])}</div><button type="button" class="sm" data-bk="addduty" data-j="${j.id}">+ Add</button></div>
      ${disc.length ? `<details class="subd"><summary>Discarded duties <span class="n">(${disc.length})</span></summary>${disc.map(d => `<div class="drow dc"><span class="dtext">${esc(d.text)}</span><button type="button" class="tb" data-bk="restore" data-j="${j.id}" data-id="${d.id}">Restore</button><button type="button" class="tb" data-bk="purge" data-j="${j.id}" data-id="${d.id}">Delete forever</button></div>`).join('')}</details>` : ''}
    </div>
    <div style="display:flex;justify-content:flex-end;margin-top:10px">${delBtn('J', j.id)}</div>
  </details>`;
}
/* ----- tags ----- */
/* "+ Tag" button; when open, a list of every tag not already on the duty, a search box, and "Create" for a new tag */
function tagPick(key, have) {
  const open = S.tagOpen === key;
  const btn = `<button type="button" class="tagbtn" data-bk="tagopen" data-key="${key}" aria-expanded="${open}" aria-haspopup="listbox">+ Tag</button>`;
  if (!open) return btn;
  const avail = tagsByRecent().filter(t => !have.includes(t)), recent = (S.P.tagRecent || []);
  return btn + `<div class="tagmenu" role="dialog" aria-label="Add a tag"><input type="text" class="tagq" data-tagq="${key}" placeholder="Search, or type a new tag" aria-label="Search tags or type a new one" autocomplete="off">
    <div class="taglist" role="listbox">${avail.map((t, i) => (i && recent.includes(avail[i - 1]) && !recent.includes(t) ? '<div class="tsep" aria-hidden="true"></div>' : '') + (i === 0 && recent.includes(t) ? '<div class="thd">Recently used</div>' : '') + `<button type="button" role="option" class="topt" data-bk="tagpick" data-key="${key}" data-tag="${esc(t)}">${esc(t)}${S.P.customTags.includes(t) ? ' <span class="n">(yours)</span>' : ''}</button>`).join('')}</div>
    <button type="button" class="topt new hide" data-bk="tagnew" data-key="${key}"></button>
    <div class="tmfoot"><span class="sub">Pick as many as you like.</span><button type="button" class="sm" data-bk="tagclose">Done</button></div></div>`;
}
function pickTag(key, tag) {
  const [jid, did] = key.split(':'); const tags = normTags(tag, true); noteTagUse(tags);
  if (did === 'new') S.newTags[jid] = [...new Set((S.newTags[jid] || []).concat(tags))];
  else addTagTo(jid, did, tags);
}
function filterTagMenu(q) {
  const m = bankPane.querySelector('.tagmenu'); if (!m) return; q = q.trim().toLowerCase();
  m.querySelectorAll('.taglist .topt').forEach(b => b.classList.toggle('hide', !!q && !b.dataset.tag.toLowerCase().includes(q)));
  const nb = m.querySelector('.topt.new'), exact = allTags().some(t => t.toLowerCase() === q);
  nb.classList.toggle('hide', !q || exact); nb.textContent = q ? `+ Create "${tidyTag(q)}"` : ''; nb.dataset.tag = tidyTag(q);
}
const tagLine = (j, d) => `<div class="tags">${(d.cats || []).map(t => `<span class="tag">${esc(t)}<button type="button" data-bk="untag" data-j="${j.id}" data-id="${d.id}" data-tag="${esc(t)}" aria-label="Remove tag ${esc(t)}" title="Remove tag">×</button></span>`).join('')}${tagPick(j.id + ':' + d.id, d.cats || [])}</div>`;
const tagOrder = list => { const all = allTags(); return list.slice().sort((a, b) => (all.indexOf(a) < 0 ? 999 : all.indexOf(a)) - (all.indexOf(b) < 0 ? 999 : all.indexOf(b))); };
/* Quick filter: pick which tags to show, or show all. where: 'bk' (bank) or 'fly' (bank duties window) */
function tagFilterHTML(j, list, where) {
  const used = tagOrder([...new Set(list.flatMap(d => d.cats || []))]); if (used.length < 2) return '';
  const f = S.tagFilter[j.id] || [], attr = where === 'fly' ? 'data-fly' : 'data-bk';
  return `<div class="tagf" role="group" aria-label="Show duties with these tags"><span class="sub">Show:</span><button type="button" class="chip${f.length ? '' : ' on'}" ${attr}="tagall" data-j="${j.id}" aria-pressed="${!f.length}">All duties (${list.length})</button>${used.map(t => { const on = f.includes(t); return `<button type="button" class="chip${on ? ' on' : ''}" ${attr}="tagf" data-j="${j.id}" data-tag="${esc(t)}" aria-pressed="${on}">${esc(t)} (${list.filter(d => hasTag(d, t)).length})</button>`; }).join('')}</div>`;
}
function tagSugHTML(j) {
  const s = tagSuggestions(j); if (!s.length) return '';
  return `<div class="tagsug"><span class="sub">Suggested tags ${tip('Tags that fit some of this job\'s duties, based on their wording. Click one to add it to those duties. It also becomes one of your tags. × hides the suggestion for this job.')}:</span>${s.map(x => `<span class="sugchip"><button type="button" data-bk="tagsug" data-j="${j.id}" data-tag="${esc(x.tag)}" title="Add to ${x.ids.length} dut${x.ids.length > 1 ? 'ies' : 'y'}">+ ${esc(x.tag)} <span class="n">(${x.ids.length})</span></button><button type="button" class="x" data-bk="tagdis" data-j="${j.id}" data-tag="${esc(x.tag)}" aria-label="Hide suggestion ${esc(x.tag)}">×</button></span>`).join('')}</div>`;
}
function addTagTo(jid, did, val) {
  const j = S.P.jobs.find(x => x.id === jid), d = j && j.duties.find(x => x.id === did); if (!d || !String(val || '').trim()) return false;
  setDutyTags(d, (d.cats || []).concat(normTags(val, true))); return true;
}
/* keep the cursor where the person is typing across re-renders */
function keepFocus(root) { const a = document.activeElement; if (!a || !root.contains(a)) return null; return { sel: ['data-b', 'data-v', 'data-lp', 'id'].map(k => a.getAttribute(k) ? `[${k}="${a.getAttribute(k)}"]` : null).find(Boolean), s: a.selectionStart, e: a.selectionEnd }; }
function restoreFocus(root, k) { if (!k || !k.sel) return; const el = root.querySelector(k.sel); if (!el) return; el.focus({ preventScroll: true }); try { el.setSelectionRange(k.s, k.e); } catch (e) { } }

/* ---------- bank events ---------- */
const bankPane = $('#bankPane');
bankPane.addEventListener('input', e => {
  const t = e.target, P = S.P; if (!P) return;
  if (t.dataset.tagq != null) { filterTagMenu(t.value); return; }
  if (t.dataset.b) { const r = bref(t.dataset.b); if (!r) return; let val = t.value;
    if (/^E:.*:details$/.test(t.dataset.b)) val = val.split('\n').map(x => x.replace(/^\s*[-•●▪*]\s*/, '').trim()).filter(Boolean);
    if (/^S:/.test(t.dataset.b)) { val = val.replace(/\s+and\s+/gi, ' & '); t.classList.toggle('over', val.length > 20); }
    if (/^D:/.test(t.dataset.b)) val = val.replace(/\n+/g, ' ');
    r.o[r.p] = val; if (/:(start|end)$/.test(t.dataset.b)) S.needSort = true; later(); return; }
  if (t.dataset.lp) { const l = P.letters.find(x => x.id === t.dataset.lp); if (l) l.paragraphs = t.value.split(/\n\s*\n/).map(x => x.trim()).filter(Boolean); return; }
});
bankPane.addEventListener('change', e => {
  const t = e.target, P = S.P, v = V();
  if (t.dataset.bc) { const r = bref(t.dataset.bc); if (r) r.o[r.p] = t.checked; renderBank(); later(); return; }
  if (t.dataset.onres) { const [jid, did] = t.dataset.onres.split(':'), en = vjob(v, jid); if (t.checked) { if (!en.duties.includes(did)) en.duties.push(did); en.show = true; } else { en.duties = en.duties.filter(x => x !== did); en.hidden = (en.hidden || []).filter(x => x !== did); } renderBank(); later(); return; }
  if (t.tagName === 'SELECT' && t.dataset.b) { const r = bref(t.dataset.b); if (r) r.o[r.p] = t.value; renderBank(); later(); }
});
bankPane.addEventListener('focusout', e => {
  if (!S.needSort) return; const j = el => el && el.closest && el.closest('details.jobd, .job');
  if (e.relatedTarget && j(e.relatedTarget) && j(e.relatedTarget) === j(e.target)) return;
  setTimeout(() => { if (!S.needSort) return; S.needSort = false; sortBank(); renderBank(); later(); }, 0);
});
bankPane.addEventListener('toggle', e => { const d = e.target; if (d.dataset && d.dataset.bs) S.bankOpen[d.dataset.bs] = d.open; else if (d.dataset && d.dataset.bj) S.bankOpen['j' + d.dataset.bj] = d.open; }, true);
bankPane.addEventListener('keydown', e => { const t = e.target;
  if (t.dataset && t.dataset.tagq != null) {
    if (e.key === 'Escape') { e.preventDefault(); const k = S.tagOpen; S.tagOpen = null; renderBank(); const b = bankPane.querySelector(`[data-bk="tagopen"][data-key="${k}"]`); b && b.focus(); return; }
    if (e.key === 'Enter') { e.preventDefault(); const q = t.value.trim(); if (!q) return; const vis = [...bankPane.querySelectorAll('.tagmenu .taglist .topt:not(.hide)')]; const exact = vis.find(b => b.dataset.tag.toLowerCase() === q.toLowerCase());
      const tag = exact ? exact.dataset.tag : vis.length === 1 ? vis[0].dataset.tag : tidyTag(q); pickTag(t.dataset.tagq, tag); renderBank(); const n = bankPane.querySelector('.tagq'); n && n.focus(); later(); return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); const f = bankPane.querySelector('.tagmenu .topt:not(.hide)'); f && f.focus(); return; }
  }
  if (t.classList && t.classList.contains('topt') && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); const all = [...bankPane.querySelectorAll('.tagmenu .topt:not(.hide)')], i = all.indexOf(t), n = all[i + (e.key === 'ArrowDown' ? 1 : -1)]; if (n) n.focus(); else if (e.key === 'ArrowUp') bankPane.querySelector('.tagq').focus(); return; }
  if (t.closest && t.closest('.tagmenu') && e.key === 'Escape') { e.preventDefault(); S.tagOpen = null; renderBank(); return; } if (e.key === 'Enter' && (t.id === 'newSkill' || (/^nd-/.test(t.id) && !e.shiftKey))) { e.preventDefault(); const b = t.parentElement.querySelector('button'); b && b.click(); } });
bankPane.addEventListener('click', e => {
  const b = e.target.closest('[data-bk]'); if (!b) return; const P = S.P, v = V(), d = b.dataset, a = d.bk;
  if (b.closest('summary')) e.preventDefault();
  const job = d.j && P.jobs.find(x => x.id === d.j), duty = job && job.duties.find(x => x.id === d.id);
  if (a === 'addjob') { const j = newJob(); P.jobs.unshift(j); P.versions.forEach(x => x.jobs[j.id] = { show: x === v, duties: [], hidden: [] }); S.bankOpen.exp = true; S.bankOpen['j' + j.id] = true; renderBank(); const t = bankPane.querySelector(`[data-b="J:${j.id}:title"]`); if (t) { t.focus(); t.scrollIntoView({ block: 'center' }); } later(); return; }
  if (a === 'addedu') { P.education.push(newEdu()); }
  else if (a === 'addcert') { P.certs.push(newCert()); }
  else if (a === 'addref') { P.references.push(newRef()); }
  else if (a === 'del') { S.confirm = d.t + d.id; renderBank(); setTimeout(() => { if (S.confirm === d.t + d.id) { S.confirm = null; renderBank(); } }, 6000); return; }
  else if (a === 'delok') { const key = { J: 'jobs', E: 'education', C: 'certs', R: 'references', M: 'summaries', L: 'letters' }[d.t]; P[key] = P[key].filter(x => x.id !== d.id); if (d.t === 'J') P.versions.forEach(x => { delete x.jobs[d.id]; x.additional.jobIds = x.additional.jobIds.filter(y => y !== d.id); }); S.confirm = null; }
  else if (a === 'discard' && duty) { duty.state = 'discarded'; P.versions.forEach(x => { const en = x.jobs[job.id]; if (en) { en.duties = en.duties.filter(y => y !== duty.id); en.hidden = (en.hidden || []).filter(y => y !== duty.id); } }); }
  else if (a === 'confirm' && duty) { duty.state = 'bank'; }
  else if (a === 'restore' && duty) { duty.state = 'bank'; }
  else if (a === 'purge' && job) { job.duties = job.duties.filter(x => x !== duty); }
  else if (a === 'addduty' && job) { const ta = $('#nd-' + job.id), t = (ta.value || '').trim(); if (!t) { ta.focus(); return; } job.duties.push(newDuty(t, 'custom', 'bank', S.newTags[job.id] || [], true)); S.newTags[job.id] = []; S.tagOpen = null; renderBank(); later(); const n = $('#nd-' + job.id); n && n.focus(); return; }
  else if (a === 'sugduties' && job) { dutiesFor(job); return; }
  else if (a === 'tagopen') { S.tagOpen = S.tagOpen === d.key ? null : d.key; renderBank(); const q = bankPane.querySelector('.tagq'); if (q) q.focus(); return; }
  else if (a === 'tagclose') { const k = S.tagOpen; S.tagOpen = null; renderBank(); const b2 = bankPane.querySelector(`[data-bk="tagopen"][data-key="${k}"]`); b2 && b2.focus(); return; }
  else if (a === 'tagpick' || a === 'tagnew') { if (!d.tag) return; pickTag(d.key, d.tag); renderBank(); const q = bankPane.querySelector('.tagq'); if (q) q.focus(); later(); return; }
  else if (a === 'untagnew') { S.newTags[d.j] = (S.newTags[d.j] || []).filter(x => x !== d.tag); }
  else if (a === 'untag' && duty) { setDutyTags(duty, (duty.cats || []).filter(t => t !== d.tag)); }
  else if (a === 'tagsug' && job) { applyTagSuggestion(job, d.tag); }
  else if (a === 'tagdis' && job) { job.tagDismissed = (job.tagDismissed || []).concat([d.tag]); }
  else if (a === 'tagf') { const f = S.tagFilter[d.j] || []; S.tagFilter[d.j] = f.includes(d.tag) ? f.filter(x => x !== d.tag) : f.concat([d.tag]); }
  else if (a === 'tagall') { S.tagFilter[d.j] = []; }
  else if (a === 'addskill') { const i = $('#newSkill'), t = C.amp(i.value.trim()); if (!t) return; const ex = P.skills.find(s => s.text.toLowerCase() === t.toLowerCase()); if (ex) ex.state = 'bank'; else P.skills.push(newSkill(t)); renderBank(); later(); $('#newSkill').focus(); return; }
  else if (a === 'delskill') { P.skills = P.skills.filter(s => s.id !== d.id); P.versions.forEach(x => x.skills = x.skills.filter(y => y !== d.id)); }
  else if (a === 'okskill') { const s = P.skills.find(x => x.id === d.id); if (s) s.state = 'bank'; }
  else if (a === 'sugskills') { suggestSkills(); return; }
  else if (a === 'addsum') { P.summaries.push({ id: nid('m'), name: 'Summary ' + (P.summaries.length + 1), text: '' }); }
  else if (a === 'aisum') { writeSummary(true); return; }
  else if (a === 'usesum') { const m = P.summaries.find(x => x.id === d.id); if (m) { v.summary = m.text; v.summaryDraft = /\[/.test(m.text); flash(b, 'Used'); } later(); return; }
  else if (a === 'useletter') { const src = letterSources().find(x => x.id === d.id); if (src) { v.letter.paragraphs = src.paragraphs.slice(); v.letter.source = d.id; v.letter.show = true; flash(b, 'Used'); } later(); return; }
  else if (a === 'openver') { P.cur = d.id; showWork('cur'); return; }
  else if (a === 'dupver') { const src = P.versions.find(x => x.id === d.id), c = clone(src); c.id = nid('v'); c.name = src.name + ' (copy)'; c.preset = ''; c.chat = []; P.versions.push(c); }
  else if (a === 'delver') { S.confirm = 'V' + d.id; renderBank(); return; }
  else if (a === 'delverok') { P.versions = P.versions.filter(x => x.id !== d.id); if (P.cur === d.id) P.cur = P.versions[0].id; S.confirm = null; }
  else if (a === 'newver') { const x = fillVersionAll(newVersion('Resume ' + (P.versions.length + 1), { tid: (P.rec || {}).template || 'chrono-basic', app: v.app })); P.versions.push(x); }
  else if (a === 'preset') { const x = makePreset(d.id); if (P.versions.filter(y => y.preset === d.id).length > 1) x.name += ' ' + P.versions.filter(y => y.preset === d.id).length; }
  else return;
  renderBank(); later();
});
const flash = (b, t) => { const o = b.textContent; b.textContent = t; b.disabled = true; setTimeout(() => { b.textContent = o; b.disabled = false; }, 1200); };
document.addEventListener('click', e => { if (!S.tagOpen || !S.P) return; const t = e.target; if (t.closest && (t.closest('.tagmenu') || t.closest('[data-bk="tagopen"]'))) return; S.tagOpen = null; if (S.tab === 'bank') renderBank(); });
