/* Resume Rebuilder: Tab 2, the current resume version and cover letter (side panel) */
const vget = p => p.split('.').reduce((a, k) => a == null ? a : a[k], V());
const vset = (p, val) => { const ks = p.split('.'), last = ks.pop(); ks.reduce((a, k) => a[k], V())[last] = val; };
const vin = (label, p, o) => { o = o || {}; const v = vget(p) || ''; return `<div${o.wide ? ' style="grid-column:1/-1"' : ''}><label class="f">${label}</label>${o.area ? `<textarea rows="${o.rows || 3}" data-v="${p}"${o.ph ? ` placeholder="${esc(o.ph)}"` : ''}>${esc(v)}</textarea>` : `<input type="text" data-v="${p}" value="${esc(v)}"${o.ph ? ` placeholder="${esc(o.ph)}"` : ''}>`}</div>`; };
const vchk = (label, p, extra) => `<label class="tog"><input type="checkbox" data-vc="${p}"${vget(p) ? ' checked' : ''}> ${label}</label>${extra || ''}`;
const secO = (key, title, sub) => `<details class="card ed" data-sec="${key}"${S.open[key] ? ' open' : ''}><summary><span class="fmtsum"><h2>${title}</h2>${sub ? `<span class="sub">${sub}</span>` : ''}</span></summary>`;
const SEC_LABEL = { summary: 'Summary', skills: 'Skills', experience: 'Experience', volunteer: 'Volunteer Experience', education: 'Education', certs: 'Certifications', references: 'References' };
const SUGGEST_SECTIONS = ['Awards & Honors', 'Publications', 'Languages', 'Professional Affiliations', 'Training'];
const sectionKeys = v => { const L = v.layout; let o = (L.order || C.DEFAULT_ORDER[v.tid]).slice(); C.DEFAULT_ORDER[v.tid].forEach(k => { if (!o.includes(k)) o.push(k); }); v.custom.forEach(c => { if (!o.includes(c.id)) o.push(c.id); });
  return o.filter(k => (k !== 'volunteer' || L.volunteerSeparate) && (k !== 'certs' || !L.combineEduCerts) && (SEC_LABEL[k] || v.custom.some(c => c.id === k))); };
const hd = (key, label) => `<button type="button" class="hd" data-hd="${esc(key)}" aria-label="Move ${esc(label || '')}. Use the up and down arrow keys." title="Drag to reorder">⠿</button>`;

function renderEditor() {
  const P = S.P, v = V(), ed = $('#editor'); if (!P || !ed) return;
  const keep = keepFocus(ed); const R = buildR(v);
  let h = '';
  /* ----- Resume settings ----- */
  h += `${secO('settings', 'Resume settings', `<span id="fmtHint"></span>`)}
    <div class="recbox" id="rec"></div>
    <div class="f" style="margin-top:12px">Templates (click to switch) ${tip('Chronological is the industry standard and reads best in applicant tracking systems (ATS); use it for steady work history. Hybrid groups experience by skill, which helps with gaps, short jobs, or project and contract work.')}</div>
    <div class="strip" id="strip" aria-label="Templates"></div>
    <div class="controls">
      <div><label class="f" for="appSel">Finishing in</label><select id="appSel"><option value="word"${v.app === 'word' ? ' selected' : ''}>Microsoft Word</option><option value="gdocs"${v.app === 'gdocs' ? ' selected' : ''}>Google Docs</option></select></div>
      <div><label class="f" for="fontSel">Font ${tip('If a font isn\'t installed on the computer that opens the Word file, Word swaps in another one. Aptos, Georgia and Arial are on most Windows computers; Roboto is built into these templates.')}</label><select id="fontSel">${'<option value="default">Template default</option>' + Object.entries(SETS()).map(([k, x]) => `<option value="${k}"${v.fontSet === k ? ' selected' : ''}>${esc(x.label)}</option>`).join('')}</select></div>
      <div><label class="f" for="accSel">Color ${tip('Black prints cleanly on any printer, including fax and copy. Gray accents soften the name and headings and keep the template\'s light shading.')}</label><select id="accSel">${Object.entries(C.ACCENTS).map(([k, x]) => `<option value="${k}"${v.accent === k ? ' selected' : ''}>${esc(x.label)}</option>`).join('')}</select></div>
      <div style="flex:0 1 auto"><span class="f" style="display:block">Page margins ${tip('Most resumes use 0.5" to 1". Going under 0.5" risks text getting cut off when printed.')}</span><div class="mg"><button type="button" id="mgDown" aria-label="Decrease margins">−</button><output id="mgVal">Default</output><button type="button" id="mgUp" aria-label="Increase margins">+</button></div></div>
    </div>
    <div class="adjgrid" id="adjGrid"></div>
    <button type="button" class="sm" id="adjReset" style="margin-top:8px">Reset spacing &amp; sizes to template</button>
    <details class="adj" data-sec="sections"${S.open.sections ? ' open' : ''}><summary><span>Sections: show, hide &amp; order</span></summary>
      <p class="sub" style="margin:4px 0">Drag ⠿ to change the order (or focus it and use the arrow keys). Unchecked sections don't print.</p>
      <div data-sortable="sections">${sectionKeys(v).map(k => { const c = v.custom.find(x => x.id === k), lbl = c ? (c.title || 'Custom section') : k === 'education' && v.layout.combineEduCerts ? 'Education & Certifications' : SEC_LABEL[k];
        const on = k === 'references' ? !!v.layout.show.references : v.layout.show[k] !== false;
        return `<div class="srow" data-key="${esc(k)}">${hd(k, lbl)}<label class="tog" style="margin:0;flex:1"><input type="checkbox" data-secshow="${esc(k)}"${on ? ' checked' : ''}> ${esc(lbl)}</label></div>`; }).join('')}</div>
      ${vchk('Combine Education &amp; Certifications into one section', 'layout.combineEduCerts')}
      <br>${vchk('Put volunteer work in its own section', 'layout.volunteerSeparate', tip('Off: volunteer roles sit with paid jobs under Experience, which helps when paid experience is short. On: they move to a Volunteer Experience section.'))}
      <div class="dh" style="margin-top:12px"><span>Add a section</span></div>
      <div class="chips">${SUGGEST_SECTIONS.filter(t => !v.custom.some(c => c.title === t)).map(t => `<button type="button" data-vact="addsec" data-t="${esc(t)}">+ ${esc(t)}</button>`).join('')}<button type="button" data-vact="addsec" data-t="">+ Custom section</button>${!v.additional.show ? '<button type="button" data-vact="addl">+ Additional Related Experiences</button>' : ''}${!v.layout.volunteerSeparate && P.jobs.some(j => j.volunteer) ? '<button type="button" data-vact="volsep">+ Volunteer Experience</button>' : ''}</div>
      ${v.custom.map((c, i) => `<div class="job custom"><div class="row2"><div><label class="f">Section heading</label><input type="text" data-cs="${i}:title" value="${esc(c.title)}"></div><div class="rbtns"><button type="button" class="sm" data-vact="delsec" data-i="${i}">Remove section</button></div></div>
        ${c.items.map((it, k) => `<div class="addrow"><input type="text" data-cs="${i}:${k}:text" value="${esc(it.text)}" placeholder="Line (e.g. Employee of the Month)"><input type="text" class="dt" data-cs="${i}:${k}:date" value="${esc(it.date || '')}" placeholder="Date (optional)">${ib('trash', 'Remove line', `data-vact="delcsi" data-i="${i}" data-k="${k}"`)}</div>`).join('')}
        <button type="button" class="sm" data-vact="addcsi" data-i="${i}">+ Add a line</button></div>`).join('')}
    </details>
    <details class="adj" data-sec="fitbox"${S.open.fitbox === false ? '' : ' open'}><summary><span>1 Page Resume: Suggestions <span class="sub" id="fitHint"></span></span></summary><div class="fit hide" id="fit"></div></details>
  </details>`;
  /* ----- Target job ----- */
  const t = v.target;
  h += `${secO('target', 'Target job', t.text || t.url ? 'Set' : 'Optional')}<p class="sub" style="margin:0 0 6px">Paste a job listing or describe the job. Tailoring uses only what's confirmed in the Resume Bank.${tip('Tailoring rewrites this version\'s summary, picks the best-matching duties and skills from the bank, adds new duty ideas as suggestions, and can write the cover letter. Doing the resume and letter together uses less AI than doing them one at a time. You can undo it.')}</p>
    <textarea data-v="target.text" rows="5" placeholder="Paste the job posting, or e.g. Warehouse Supervisor at a food distributor">${esc(t.text)}</textarea>
    <label class="f">Job posting or career info link ${tip('This page can\'t open web links: browser security blocks it from loading other sites. Links from O*NET or CareerOneStop include an occupation code (like 53-7062.00) that the AI can use. For job postings, copy the text into the box above.')}</label><input type="text" data-v="target.url" inputmode="url" placeholder="https://…" value="${esc(t.url)}"><div id="urlNote">${urlNote()}</div>
    ${vin('Why do you want this specific job?', 'target.whyJob', { area: 1, rows: 2, ph: 'e.g. I like working with my hands and want steady full-time hours' })}
    ${vin('Why do you want to work for this employer?', 'target.whyEmployer', { area: 1, rows: 2, ph: 'e.g. My family has shopped there for years; they support local farms' })}
    <p class="sub" style="margin:4px 0 0">These answers help tailor this resume's summary and cover letter. They're checked for spelling and grammar with the bank.</p>
    <div class="gov"><div style="font-weight:600">Customize for a government job ${tip('Government resumes have their own rules. Checking a box adds those rules to tailoring, adds required fields, and shows a checklist.')}</div>
      <div style="display:flex;flex-wrap:wrap;gap:0 18px">${vchk('State (California, CalCareers)', 'target.gov.state')}${vchk('Federal (USAJOBS)', 'target.gov.federal')}</div>${govChecklist()}</div>
    <div class="tgtbar"><button type="button" class="pri" data-vact="tailor" data-w="resume"${S.tailorBusy ? ' disabled' : ''}>Tailor resume</button><button type="button" data-vact="tailor" data-w="letter"${S.tailorBusy ? ' disabled' : ''}>Tailor cover letter</button><button type="button" data-vact="tailor" data-w="both"${S.tailorBusy ? ' disabled' : ''}>Tailor both</button></div>
    <div class="tgtbar">${S.tailorBusy ? '<span class="sub"><span class="spin"></span>Tailoring…</span>' : S.tgtMsg ? `<span class="sub">${esc(S.tgtMsg)}</span>` : ''}${S.undo ? `<button type="button" class="sm" data-vact="undo">${ICON.undo.replace('<svg', '<svg class="ic"')} Undo ${esc(S.undo.label || 'last change')}</button>` : ''}</div>
    <details class="chatbox"${S.open.chat ? ' open' : ''} data-sec="chat"><summary><span>Chat with AI to customize ${tip('Ask for specific changes, like "make the summary focus on forklift safety," "add a duty about training new staff to the first job," or "add a job: Cashier at Safeway in Auburn, 3/2019 to 6/2021, part-time." Changes go into this version (and new duties or jobs into the bank). You can undo each change.')}</span></summary>
      <div class="chatlog" id="chatLog">${chatHTML()}</div>
      <textarea id="chatIn" rows="3" placeholder="e.g. Rewrite the summary for a warehouse supervisor job (Ctrl+Enter to send)">${esc(S.chatDraft || '')}</textarea>
      <div class="tgtbar"><button type="button" class="pri" data-vact="chat"${S.chatBusy ? ' disabled' : ''}>${S.chatBusy ? 'Working…' : 'Send'}</button>${v.chat.length ? '<button type="button" class="sm" data-vact="chatclear">Clear chat</button>' : ''}</div>
    </details></details>`;
  /* ----- Summary ----- */
  h += `${secO('summary', 'Summary', v.summary ? '' : 'Empty')}<label class="f">This resume's summary${tip('Keep it to 2–4 lines: occupation and years of experience, 2–3 strengths, then the kind of job wanted. Fill in any [brackets].')}${v.summaryDraft ? ' · <b style="color:var(--acc)">fill in the [brackets]</b>' : ''}</label><textarea rows="4" data-v="summary">${esc(v.summary)}</textarea>
    <div class="tgtbar">${P.summaries.length ? `<select id="sumPick" aria-label="Use a saved summary" style="width:auto;flex:1"><option value="">Use a saved summary…</option>${P.summaries.map(m => `<option value="${m.id}">${esc(m.name || 'Summary')}</option>`).join('')}</select>` : ''}<button type="button" class="sm" data-vact="savesum">Save to summary bank</button><button type="button" class="sm" data-vact="aisum"${S.sumBusy ? ' disabled' : ''}>${S.sumBusy ? 'Writing…' : 'Write with AI'}</button></div></details>`;
  /* ----- Skills ----- */
  const bankSk = P.skills.filter(s => s.state === 'bank'), onSk = v.skills.map(id => bankSk.find(s => s.id === id)).filter(Boolean), offSk = bankSk.filter(s => !v.skills.includes(s.id)), sugSk = P.skills.filter(s => s.state === 'sug');
  h += `${secO('skills', `Skills <span class="n">(${onSk.length})</span>`)}<p class="sub" style="margin:0 0 6px">Checked skills print in this order. Edit skill wording in the Resume Bank.</p>
    <div data-sortable="skills">${onSk.map(s => `<div class="srow" data-key="${s.id}">${hd(s.id, s.text)}<label class="tog" style="margin:0;flex:1"><input type="checkbox" data-vsk="${s.id}" checked> ${esc(s.text)}</label></div>`).join('')}</div>
    ${offSk.length ? `<details class="subd"${S.open.skoff ? ' open' : ''} data-sec="skoff"><summary>Other skills in the bank <span class="n">(${offSk.length})</span></summary>${offSk.map(s => `<label class="tog" style="display:flex"><input type="checkbox" data-vsk="${s.id}"> ${esc(s.text)}</label>`).join('')}</details>` : ''}
    ${sugSk.length ? `<div class="sub" style="margin-top:8px">Suggested: click to add to the bank and this resume</div><div class="chips">${sugSk.map(s => `<button type="button" data-vact="addsk" data-id="${s.id}">+ ${esc(s.text)}</button>`).join('')}</div>` : ''}
    ${['chrono-labor', 'chrono-it'].includes(v.tid) ? `<label class="f">Skill categories (this template): one per line, "Label: skill, skill"</label><textarea rows="3" data-vt="groups">${esc((v.skillGroups || []).map(g => g.label + ': ' + g.skills.join(', ')).join('\n'))}</textarea>` : ''}</details>`;
  /* ----- Experience ----- */
  const shown = P.jobs.filter(j => vjob(v, j.id).show && !(v.additional.show && v.additional.jobIds.includes(j.id))), notShown = P.jobs.filter(j => !vjob(v, j.id).show);
  h += `${secO('exp', `Experience <span class="n">(${shown.length})</span>`)}<p class="sub" style="margin:0 0 6px">Duties here come from the Resume Bank. Click ${ICON.arrow.replace('<svg', '<svg class="ic"')} to pick more from the bank. Editing a duty's words changes it in the bank too.</p>
    ${shown.map((j, i) => verJob(v, j, i)).join('') || '<p class="sub">No experience on this resume.</p>'}
    ${notShown.length ? `<details class="subd"${S.open.notshown ? ' open' : ''} data-sec="notshown"><summary>Experiences not on this resume <span class="n">(${notShown.length})</span></summary>${notShown.map(j => `<label class="tog" style="display:flex"><input type="checkbox" data-vjob="${j.id}"> ${esc(j.title || 'Untitled')}${j.employer ? ', ' + esc(j.employer) : ''} <span class="sub">${esc([j.start, j.end].filter(Boolean).join(' – '))}</span></label>`).join('')}</details>` : ''}
    <div class="tgtbar"><button type="button" class="sm" data-vact="tobank" data-sec="exp">+ Add a new experience (in the Resume Bank)</button></div></details>`;
  /* ----- Additional related experiences ----- */
  if (v.additional.show) h += `${secO('addl', 'Additional Related Experiences')}<p class="sub" style="margin:0 0 6px">Older or shorter jobs listed as one line each at the end of Experience: title, employer, location and dates, no duties.</p>
    ${vin('Heading', 'additional.title')}${P.jobs.map(j => `<label class="tog" style="display:flex"><input type="checkbox" data-addl="${j.id}"${v.additional.jobIds.includes(j.id) ? ' checked' : ''}> ${esc(j.title || 'Untitled')}${j.employer ? ', ' + esc(j.employer) : ''}</label>`).join('')}
    <div class="tgtbar"><button type="button" class="sm" data-vact="noaddl">Remove this list</button></div></details>`;
  /* ----- Skill themes (Hybrid – Basic) ----- */
  if (v.tid === 'hybrid-basic') h += `${secO('themes', 'Skill themes', 'Hybrid – Basic template')}${S.themesBusy ? '<p class="sub"><span class="spin"></span>Grouping duties into themes…</p>' : ''}
    <div data-sortable="themes">${(v.themes || []).map((th, i) => `<details class="subd theme" data-key="${i}"${S.open['th' + i] ? ' open' : ''} data-sec="th${i}"><summary>${hd(String(i), th.theme)}<label class="tog" style="margin:0" onclick="event.stopPropagation()"><input type="checkbox" data-th="${i}:show"${th.show !== false ? ' checked' : ''} aria-label="Show this theme"></label><b style="flex:1">${esc(th.theme || 'Theme')}</b><span class="n">${th.bullets.length}</span></summary>
      <label class="f">Theme name</label><input type="text" data-th="${i}:theme" value="${esc(th.theme)}">
      ${th.bullets.map((b, k) => `<div class="addrow"><textarea rows="1" data-th="${i}:${k}">${esc(b)}</textarea>${ib('trash', 'Remove line', `data-vact="delthb" data-i="${i}" data-k="${k}"`)}</div>`).join('')}
      <div class="tgtbar"><button type="button" class="sm" data-vact="addthb" data-i="${i}">+ Add a line</button><button type="button" class="sm" data-vact="delth" data-i="${i}">Delete theme</button></div></details>`).join('')}</div>
    <div class="tgtbar"><button type="button" class="sm" data-vact="addth">+ Add a theme</button><button type="button" class="sm" data-vact="regroup"${S.themesBusy ? ' disabled' : ''}>${(v.themes || []).length ? 'Regroup from current duties (AI)' : 'Group duties into themes (AI)'}</button></div>${S.themeErr ? `<p class="sub" style="color:var(--acc)">${esc(S.themeErr)}</p>` : ''}</details>`;
  /* ----- Education & certifications ----- */
  h += `${secO('edu', `Education <span class="n">(${R.education.length} of ${P.education.length})</span>`)}${P.education.map(e => { const o = v.edu[e.id] || {}; return `<div class="job"><label class="tog" style="display:flex;margin:0"><input type="checkbox" data-ved="${e.id}"${o.show !== false ? ' checked' : ''}> <b>${esc(e.program || 'Untitled')}</b>${e.institution ? ', ' + esc(e.institution) : ''}</label>
      ${(e.details || []).map((d, i) => `<label class="tog" style="display:flex;margin:4px 0 0 28px;font-size:14px"><input type="checkbox" data-vedd="${e.id}:${i}"${(o.hideDetails || []).includes(i) ? '' : ' checked'}> ${esc(d)}</label>`).join('')}
      <label class="tog" style="margin-left:28px;font-size:14px"><input type="checkbox" data-bc="E:${e.id}:showDates"${e.showDates ? ' checked' : ''}> Show dates</label></div>`; }).join('') || '<p class="sub">None in the bank.</p>'}<div class="tgtbar"><button type="button" class="sm" data-vact="tobank" data-sec="edu">+ Add education (in the Resume Bank)</button></div></details>`;
  h += `${secO('certs', `Certifications <span class="n">(${R.certs.length} of ${P.certs.length})</span>`)}${P.certs.map(c => `<div class="job"><label class="tog" style="display:flex;margin:0"><input type="checkbox" data-vce="${c.id}"${(v.certs[c.id] || {}).show !== false ? ' checked' : ''}> <b>${esc(c.name || 'Untitled')}</b>${c.status ? ' · ' + esc(c.status) : ''}</label><label class="tog" style="margin-left:28px;font-size:14px"><input type="checkbox" data-bc="C:${c.id}:showDates"${c.showDates !== false ? ' checked' : ''}> Show dates</label></div>`).join('') || '<p class="sub">None in the bank.</p>'}<div class="tgtbar"><button type="button" class="sm" data-vact="tobank" data-sec="certs">+ Add a certification (in the Resume Bank)</button></div></details>`;
  /* ----- References ----- */
  h += `${secO('refs', 'References', v.layout.show.references ? (v.layout.refsMode === 'page' ? 'On their own page' : 'Section on the resume') : 'Not shown')}
    <label class="tog"><input type="checkbox" data-secshow="references"${v.layout.show.references ? ' checked' : ''}> Include references</label>
    <div style="display:flex;gap:0 18px;flex-wrap:wrap"><label class="tog"><input type="radio" name="refmode" data-refmode="section"${v.layout.refsMode !== 'page' ? ' checked' : ''}> As a section on the resume</label><label class="tog"><input type="radio" name="refmode" data-refmode="page"${v.layout.refsMode === 'page' ? ' checked' : ''}> On their own page</label></div>
    ${tip('Most employers ask for references later, so many resumes leave them off. A separate references page uses the same heading as the resume and can be exported on its own.')}
    ${P.references.map(r => `<label class="tog" style="display:flex"><input type="checkbox" data-vref="${r.id}"${v.refs[r.id] !== false ? ' checked' : ''}> ${esc(r.name || 'Unnamed')}${r.title ? ', ' + esc(r.title) : ''}</label>`).join('') || '<p class="sub">No references in the bank yet.</p>'}
    <div class="tgtbar"><button type="button" class="sm" data-vact="tobank" data-sec="refs">+ Add a reference (in the Resume Bank)</button></div></details>`;
  /* ----- Cover letter ----- */
  const L = v.letter;
  h += `${secO('letter', 'Cover letter', L.show ? 'Included' : 'Not included')}
    <label class="tog"><input type="checkbox" data-vc="letter.show"${L.show ? ' checked' : ''}> Include a cover letter with this resume</label>
    <div class="row2" style="margin-top:6px"><div><label class="f">Start from</label><select id="ltrPick">${letterSources().map(x => `<option value="${x.id}"${x.id === L.source ? ' selected' : ''}>${esc(x.name)}${x.starter ? '' : ' (saved)'}</option>`).join('')}</select></div><div class="rbtns"><button type="button" class="sm" data-vact="ltrapply">Use this starter</button></div></div>
    <label class="f">Greeting</label>
    <div class="greet"><label class="tog"><input type="radio" name="greet" data-greet="dear"${L.greetingType === 'dear' ? ' checked' : ''}> Dear</label><input type="text" data-v="letter.dearName" value="${esc(L.dearName)}" aria-label="Name after Dear" style="width:auto;flex:1"${L.greetingType === 'dear' ? '' : ' disabled'}></div>
    <label class="tog"><input type="radio" name="greet" data-greet="twimc"${L.greetingType === 'twimc' ? ' checked' : ''}> To Whom It May Concern</label><br>
    ${L.greetingType === 'custom' ? `<div class="greet"><label class="tog"><input type="radio" name="greet" data-greet="custom" checked> Custom</label><input type="text" data-v="letter.custom" value="${esc(L.custom)}" placeholder="e.g. Dear Ms. Lopez and the Hiring Committee," style="flex:1"></div>` : '<button type="button" class="sm" data-greet-add="1" style="margin-top:6px">Add custom greeting</button>'}
    <div class="row2"><div><label class="f">Date</label><input type="text" data-v="letter.date" value="${esc(L.date)}" placeholder="${esc(todayStr())} (today)"></div><div class="rbtns">${L.date ? '<button type="button" class="sm" data-vact="today">Use today\'s date</button>' : '<span class="sub">Uses today\'s date until you type one.</span>'}</div></div>
    <div class="row2">${vin('Employer name', 'letter.employer')}${vin('Position title', 'letter.position')}</div>
    <button type="button" class="sm" data-vact="autocap" style="margin-top:6px">Auto fix capitalization</button>${tip('Capitalizes the employer name and position title the standard way (Warehouse Associate, Sierra Nevada Memorial Hospital). Words in all capitals, like UPS, are left alone.')}
    <label class="f">Paragraphs ${tip('Words in [brackets] fill in from the employer, position and your most recent job when they match, like [Employer]. Type over any others. Tailor cover letter writes all three from the Resume Bank, About me, and your why-this-job answers.')}</label>
    ${L.paragraphs.map((p, i) => `<div class="addrow"><textarea rows="4" data-lpara="${i}">${esc(p)}</textarea>${ib('trash', 'Remove paragraph', `data-vact="delpara" data-i="${i}"`)}</div>`).join('')}
    <div class="tgtbar"><button type="button" class="sm" data-vact="addpara">+ Add a paragraph</button><button type="button" class="sm" data-vact="tailor" data-w="letter"${S.tailorBusy ? ' disabled' : ''}>Tailor cover letter (AI)</button></div>
    <div class="addrow" style="margin-top:10px"><input type="text" id="ltrName" placeholder="Name for this letter, e.g. Warehouse jobs"><button type="button" class="sm" data-vact="saveltr">Save to cover letter bank</button></div></details>`;
  ed.innerHTML = h;
  renderRec(); renderAdj(); renderStrip(); if (S.resumePg && document.contains(S.resumePg)) renderFit(S.resumePg, S.resumeH, S.resumeAvail * maxPages());
  const mv = $('#mgVal'); if (mv) { mv.textContent = v.margin == null ? 'Default' : v.margin.toFixed(2) + '"'; }
  restoreFocus(ed, keep);
  if (S.focusSel) { const el = ed.querySelector(S.focusSel); S.focusSel = null; if (el) el.focus(); }
}
function verJob(v, j, idx) {
  const e = vjob(v, j.id), byId = Object.fromEntries(j.duties.map(d => [d.id, d]));
  const vis = e.duties.filter(id => byId[id] && byId[id].state === 'bank' && !(e.hidden || []).includes(id)), hid = e.duties.filter(id => byId[id] && byId[id].state === 'bank' && (e.hidden || []).includes(id));
  const sug = j.duties.filter(d => d.state === 'sug' && d.src !== 'quant').slice(0, 10), qn = j.duties.filter(d => d.state === 'sug' && d.src === 'quant');
  const row = (id, off) => { const d = byId[id]; return `<div class="drow on${off ? ' off' : ''}${d.src === 'orig' ? ' orig' : ''}" data-key="${id}">${off ? '<span class="hd" aria-hidden="true"></span>' : hd(id, 'duty')}<textarea rows="1" data-b="D:${j.id}:${id}" aria-label="Duty">${esc(d.text)}</textarea><button type="button" class="tb" data-vact="hide" data-j="${j.id}" data-id="${id}" aria-pressed="${!off}" title="${off ? 'Show this duty on the resume' : 'Hide this duty without removing it'}">${off ? 'Show' : 'Hide'}</button><button type="button" class="ib rm" data-vact="offres" data-j="${j.id}" data-id="${id}" aria-label="Take off this resume (stays in the bank)" title="Take off this resume (stays in the bank)">×</button></div>`; };
  const srow = d => `<div class="drow sg"><textarea rows="1" data-b="D:${j.id}:${d.id}" aria-label="Suggested duty">${esc(d.text)}</textarea>${ib('addres', 'Add to this resume (and the bank)', `data-vact="sugres" data-j="${j.id}" data-id="${d.id}"`, 'add')}${ib('addbank', 'Add to the bank only', `data-vact="sugbank" data-j="${j.id}" data-id="${d.id}"`)}${ib('trash', 'Delete suggestion', `data-vact="sugdel" data-j="${j.id}" data-id="${d.id}"`)}</div>`;
  return `<details class="jobd${S.flyJob === j.id ? ' flyon' : ''}" data-jo="${j.id}"${(S.open['jo' + j.id] == null ? idx === 0 : S.open['jo' + j.id]) ? ' open' : ''}><summary><span class="jt"><b>${esc(j.title || 'Untitled')}${j.volunteer ? '<span class="badge2">Volunteer</span>' : ''}</b><span class="sub">${esc([j.employer, [j.start, j.end].filter(Boolean).join(' – ')].filter(Boolean).join(' · '))}</span></span><span style="flex:1"></span><button type="button" class="sm" data-vact="hidejob" data-j="${j.id}" title="Take this job off this resume (it stays in the bank)">Remove</button>${ib('arrow', 'Pick duties from the bank', `data-vact="fly" data-j="${j.id}"`, 'flybtn')}</summary>
    <div class="dgroup"><div class="dh"><span>On this resume <span class="n">(${vis.length}${hid.length ? `, ${hid.length} hidden` : ''})</span>${tip('Drag ⠿ (or focus it and use the arrow keys) to change the order. Hidden duties move to the bottom and don\'t print. × takes a duty off this resume but keeps it in the bank. A teal edge marks the original wording from the resume.')}</span><button type="button" class="sm" data-vact="fly" data-j="${j.id}">Bank duties ${ICON.arrow.replace('<svg', '<svg class="ic"')}</button></div>
      <div data-sortable="duties:${j.id}">${vis.map(id => row(id, false)).join('')}</div>${hid.map(id => row(id, true)).join('')}${!vis.length && !hid.length ? '<p class="sub" style="margin:0">No duties picked yet. Use Bank duties to pick some, or add suggestions below.</p>' : ''}</div>
    <div class="addrow"><textarea rows="1" id="vnd-${j.id}" placeholder="Type a new duty for this job" aria-label="New duty"></textarea><button type="button" class="sm" data-vact="newduty" data-j="${j.id}" title="Adds it to the bank and this resume">+ Add</button></div>
    ${j.busy ? '<p class="sub"><span class="spin"></span>Writing suggested duties…</p>' : ''}
    ${sug.length ? `<div class="dgroup"><div class="dh"><span>Suggestions <span class="n">(top ${sug.length})</span>${tip('AI ideas, best first. Buttons: add to this resume (also saves it in the bank), add to the bank only, or delete.')}</span></div>${sug.map(srow).join('')}</div>` : !j.busy ? `<div class="tgtbar"><button type="button" class="sm" data-vact="sugduties" data-j="${j.id}"${j.title ? '' : ' disabled'}>Suggest duties for this job</button></div>` : ''}
    ${qn.length ? `<div class="dgroup qn"><div class="dh"><span>Ways to add numbers <span class="n">· fill in the [X]s</span>${tip('Numbers help employers picture the size of the job. If the exact number isn\'t known, use about, approximately, or a range. Never guess a specific figure.')}</span></div>${qn.map(srow).join('')}</div>` : ''}
    <div class="tgtbar" style="justify-content:flex-end"><button type="button" class="sm" data-vact="toaddl" data-j="${j.id}">Move to Additional Related Experiences</button></div>
  </details>`;
}
/* ----- the attached "bank duties" window ----- */
function renderFly() {
  const el = $('#flyout'); const j = S.flyJob && S.P.jobs.find(x => x.id === S.flyJob);
  if (!j || S.tab !== 'cur') { el.classList.add('hide'); return; }
  const v = V(), e = vjob(v, j.id), list = confirmedDuties(j), f = S.tagFilter[j.id] || [], vis = list.filter(d => !f.length || f.some(t => hasTag(d, t)));
  el.classList.remove('hide');
  el.innerHTML = `<div class="flyhead"><div><b>Bank duties</b><div class="sub">${esc(j.title)}${j.employer ? ' · ' + esc(j.employer) : ''}</div></div><button type="button" class="ib" data-fly="close" aria-label="Close" title="Close">×</button></div>
    <p class="sub" style="margin:0 0 6px">Green duties are on this resume. Click one to add or remove it.</p>
    ${tagFilterHTML(j, list, 'fly')}${vis.map(d => { const on = e.duties.includes(d.id); return `<button type="button" class="flyd${on ? ' on' : ''}" data-fly="tog" data-id="${d.id}" aria-pressed="${on}"><span class="ck">${on ? ICON.check : ''}</span><span>${esc(d.text)}<span class="ftags">${(d.cats || []).map(esc).join(' · ')}</span></span></button>`; }).join('') || `<p class="sub">${list.length ? 'No duties have the selected tags.' : 'No duties in the bank for this job yet.'}</p>`}
    <div class="addrow" style="margin-top:10px"><textarea rows="2" id="flyNew" placeholder="Add a brand-new duty"></textarea><button type="button" class="sm" data-fly="add" title="Adds it to the bank and this resume">+ Add</button></div>`;
}
$('#flyout').addEventListener('click', e => {
  const b = e.target.closest('[data-fly]'); if (!b) return; const j = S.P.jobs.find(x => x.id === S.flyJob), v = V(); if (!j) return; const en = vjob(v, j.id);
  if (b.dataset.fly === 'close') { S.flyJob = null; renderFly(); renderEditor(); return; }
  if (b.dataset.fly === 'tagf') { const f = S.tagFilter[j.id] || []; S.tagFilter[j.id] = f.includes(b.dataset.tag) ? f.filter(x => x !== b.dataset.tag) : f.concat([b.dataset.tag]); renderFly(); return; }
  if (b.dataset.fly === 'tagall') { S.tagFilter[j.id] = []; renderFly(); return; }
  if (b.dataset.fly === 'tog') { const id = b.dataset.id; if (en.duties.includes(id)) { en.duties = en.duties.filter(x => x !== id); en.hidden = (en.hidden || []).filter(x => x !== id); } else { en.duties.push(id); en.show = true; } }
  if (b.dataset.fly === 'add') { const t = $('#flyNew').value.trim(); if (!t) return; const d = newDuty(t, 'custom', 'bank', 'Miscellaneous'); j.duties.push(d); en.duties.push(d.id); en.show = true; }
  renderFly(); renderEditor(); later();
  if (b.dataset.fly === 'add') $('#flyNew').focus();
});
$('#flyout').addEventListener('keydown', e => { if (e.target.id === 'flyNew' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('[data-fly="add"]').click(); } });

function govChecklist() {
  const v = V(), g = v.target.gov; if (!g.federal && !g.state) return '';
  const R = buildR(v), J = R.jobs, mark = x => x === true ? '<span class="m y">✓</span>' : x === false ? '<span class="m n">!</span>' : '<span class="m i">•</span>';
  const li = (x, t) => `<li>${mark(x)}<span>${t}</span></li>`, LINK = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`; let h = '';
  if (g.federal) {
    const monthOk = J.every(j => /^\d{1,2}\/\d{4}$/.test(j.start || '') && (/^\d{1,2}\/\d{4}$/.test(j.end || '') || /present/i.test(j.end || '')));
    h += `<div style="margin-top:10px;font-weight:600">Federal resume checklist</div><ul class="chk">
      ${li(S.pages != null ? S.pages <= 2 : null, 'Two pages or fewer. USAJOBS won\'t consider anything longer.')}
      ${li(!!(R.contact.email && R.contact.phone && R.name), 'Name, email and phone number.')}
      ${li(monthOk, 'Start and end dates with month and year for every job.')}
      ${li(J.every(j => j.hours), 'Hours worked per week for every job (set in the Resume Bank).')}
      ${li(null, 'Series and grade for any past federal jobs, like GS-0343-11 (Resume Bank, under each job).')}
      ${li(v.tid.startsWith('chrono') ? true : false, 'Reverse-chronological format (most recent job first).')}
      ${li(null, 'Duties that show the qualifications and specialized experience in the announcement. Paste the announcement above and click Tailor resume.')}
      ${li(v.accent === 'black' ? true : null, 'Plain formatting: no images, icons, charts or decorative borders. Choosing Black under Color removes the gray shading.')}
    </ul><p class="sub" style="margin:4px 0 0">Sources: ${LINK('https://help.usajobs.gov/faq/application/documents/resume/what-to-include', 'USAJOBS: what to include')} · ${LINK('https://help.usajobs.gov/faq/application/documents/resume/page-limit', 'USAJOBS: page limit')} · ${LINK('https://www.nist.gov/careers/application-tips/section-4-resume-tips', 'NIST resume tips')}</p>`;
  }
  if (g.state) {
    h += `<div style="margin-top:10px;font-weight:600">California state job checklist</div><ul class="chk">
      ${li(null, 'Complete the State Application (STD 678) in CalCareers. It\'s required for every state job; the resume is an extra.')}
      ${li(null, 'Check the posting\'s "Required Application Package Documents." Some jobs also need a cover letter or a Statement of Qualifications (SOQ).')}
      ${li(null, 'Make the resume add to the STD 678, not repeat it: pick specific accomplishments and examples.')}
      ${li(null, 'Match duties to the job\'s duty statement and minimum qualifications. Paste the posting above and click Tailor resume.')}
      ${li(null, 'Use the same job titles and dates as the STD 678.')}
      ${li(null, 'Leave off salary and unrelated hobbies. No specific format is required; a clean, professional template is best.')}
    </ul><p class="sub" style="margin:4px 0 0">Sources: ${LINK('https://calhr.ca.gov/Documents/24-09-12%20State%20Application%20Checklist.pdf', 'CalHR application checklist')} · ${LINK('https://www.dgs.ca.gov/OHR/Careers/4How-to-Write-a-Great-Resume', 'DGS resume tips')} · ${LINK('https://gogovernment.org/apply/hiring-process/state-application-process/california-hiring/writing-resume/', 'Go Government: CalCareers resumes')}</p>`;
  }
  return h;
}
function urlNote() {
  const u = V().target.url; if (!u) return '';
  if (!/^https?:\/\//i.test(u)) return '<span style="color:var(--warn)">That doesn\'t look like a web link (it should start with https://).</span>';
  const code = socCode(u);
  if (code) return `<span style="color:var(--ok)">Found occupation code ${esc(code)}. Tailoring will use that occupation.</span> <span class="sub">The page itself can't be opened, so paste any extra details above.</span>`;
  return '<span style="color:var(--warn)">This page can\'t open that link (browser security blocks other sites). Copy the job posting text into the box above so the AI can use it.</span>';
}

/* ---------- side panel events ---------- */
const ed = $('#editor');
ed.addEventListener('input', e => {
  const t = e.target, v = V(); if (!v) return;
  if (t.id === 'chatIn') { S.chatDraft = t.value; return; }
  if (t.dataset.v) { vset(t.dataset.v, t.value); if (t.dataset.v === 'target.url') $('#urlNote').innerHTML = urlNote(); if (t.dataset.v === 'summary') v.summaryDraft = /\[/.test(t.value); later(); return; }
  if (t.dataset.b) { const r = bref(t.dataset.b); if (r) r.o[r.p] = t.value.replace(/\n+/g, ' '); later(); return; }
  if (t.dataset.lpara != null) { v.letter.paragraphs[+t.dataset.lpara] = t.value; later(); return; }
  if (t.dataset.cs) { const [i, k, f] = t.dataset.cs.split(':'); const c = v.custom[+i]; if (k === 'title') c.title = t.value; else c.items[+k][f] = t.value; later(); return; }
  if (t.dataset.th) { const [i, k] = t.dataset.th.split(':'), th = v.themes[+i]; if (k === 'theme') th.theme = t.value; else if (k !== 'show') th.bullets[+k] = t.value.replace(/\n+/g, ' '); later(); return; }
  if (t.dataset.vt === 'groups') { v.skillGroups = t.value.split('\n').map(l => l.trim()).filter(Boolean).map(l => { const m = l.split(':'); return { label: m.shift().trim(), skills: m.join(':').split(',').map(x => C.amp(x.trim())).filter(Boolean) }; }); later(); return; }
});
ed.addEventListener('change', e => {
  const t = e.target, v = V(), P = S.P;
  const done = () => { renderEditor(); renderPreview(); renderFlagsAll(); };
  if (t.dataset.vc) { vset(t.dataset.vc, t.checked); return done(); }
  if (t.dataset.secshow) { const k = t.dataset.secshow; v.layout.show[k] = t.checked; return done(); }
  if (t.dataset.refmode) { v.layout.refsMode = t.dataset.refmode; return done(); }
  if (t.dataset.vsk) { const id = t.dataset.vsk; v.skills = t.checked ? v.skills.concat(v.skills.includes(id) ? [] : [id]) : v.skills.filter(x => x !== id); return done(); }
  if (t.dataset.vjob) { const en = vjob(v, t.dataset.vjob); en.show = true; if (!en.duties.length) { const j = P.jobs.find(x => x.id === t.dataset.vjob); en.duties = confirmedDuties(j).slice(0, 6).map(d => d.id); } return done(); }
  if (t.dataset.addl) { const id = t.dataset.addl, A = v.additional; A.jobIds = t.checked ? A.jobIds.concat([id]) : A.jobIds.filter(x => x !== id); if (t.checked) vjob(v, id).show = true; return done(); }
  if (t.dataset.ved) { (v.edu[t.dataset.ved] = v.edu[t.dataset.ved] || {}).show = t.checked; return done(); }
  if (t.dataset.vedd) { const [id, i] = t.dataset.vedd.split(':'), o = v.edu[id] = v.edu[id] || {}; o.hideDetails = (o.hideDetails || []).filter(x => x !== +i).concat(t.checked ? [] : [+i]); return done(); }
  if (t.dataset.vce) { (v.certs[t.dataset.vce] = v.certs[t.dataset.vce] || {}).show = t.checked; return done(); }
  if (t.dataset.vref) { v.refs[t.dataset.vref] = t.checked; return done(); }
  if (t.dataset.bc) { const r = bref(t.dataset.bc); if (r) r.o[r.p] = t.checked; return done(); }
  if (t.dataset.th && /:show$/.test(t.dataset.th)) { v.themes[+t.dataset.th.split(':')[0]].show = t.checked; return done(); }
  if (t.dataset.greet) { v.letter.greetingType = t.dataset.greet; return done(); }
  if (t.id === 'sumPick' && t.value) { const m = P.summaries.find(x => x.id === t.value); if (m) { S.undo = { v: clone(v), label: 'summary' }; v.summary = m.text; v.summaryDraft = /\[/.test(m.text); } return done(); }
  if (t.id === 'appSel') { setApp(t.value); return; }
  if (t.id === 'fontSel') { v.fontSet = t.value; return renderPreview(); }
  if (t.id === 'accSel') { v.accent = t.value; return renderPreview(); }
});
ed.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const v = V(), P = S.P, d = b.dataset;
  if (d.greetAdd) { v.letter.greetingType = 'custom'; S.focusSel = '[data-v="letter.custom"]'; renderEditor(); renderPreview(); return; }
  if (b.id === 'mgDown' || b.id === 'mgUp') { const cur = v.margin == null ? 0.75 : v.margin; v.margin = Math.min(1, Math.max(0.5, Math.round((cur + (b.id === 'mgUp' ? .05 : -.05)) * 20) / 20)); renderPreview(); return; }
  if (b.id === 'adjReset') { v.adj = ADJ0(); renderAdj(); renderPreview(); return; }
  if (d.adj) { const o = ADJ.find(x => x.k === d.adj), cv = v.adj[o.k], cur = cv == null ? (o.base ? o.base() : 0) : cv; let n = Math.round((cur + o.step * +d.d) * 100) / 100;
    if (cv == null && o.base && (cur < o.min || cur > o.max)) n = Math.min(o.max, Math.max(o.min, cur)); v.adj[o.k] = Math.min(o.max, Math.max(o.min, n)); renderAdj(); renderPreview(); return; }
  if (d.tid) { v.tid = d.tid; renderAll(); if (sample && v.tid === 'hybrid-basic' && !(v.themes || []).length) makeThemes(); return; }
  if (d.fixfit) { const [k, x] = d.fixfit.split(':'); if (k === 'bpos') v.adj.bpos = +x; else if (k === 'margin') v.margin = +x; else if (k === 'font') v.fontSet = x; else if (k === 'tpl') v.tid = x; renderAll(); return; }
  const a = d.vact; if (!a) return;
  if (b.closest('summary')) e.preventDefault();
  const j = d.j && P.jobs.find(x => x.id === d.j), en = j && vjob(v, j.id), du = j && j.duties.find(x => x.id === d.id);
  if (a === 'fly') { S.flyJob = S.flyJob === d.j ? null : d.j; S.open['jo' + d.j] = true; renderEditor(); renderFly(); return; }
  if (a === 'tailor') { tailor(d.w); return; }
  if (a === 'undo') { undo(); return; }
  if (a === 'chat') { chatSend(); return; }
  if (a === 'chatclear') { v.chat = []; renderEditor(); return; }
  if (a === 'aisum') { writeSummary(false); return; }
  if (a === 'regroup') { makeThemes(); return; }
  if (a === 'sugduties' && j) { dutiesFor(j); return; }
  if (a === 'tobank') { S.bankOpen[d.sec] = true; setTab('bank'); const s = document.querySelector(`[data-bs="${d.sec}"]`); if (s) s.scrollIntoView({ block: 'start' }); return; }
  if (a === 'hide' && du) { en.hidden = en.hidden || []; if (en.hidden.includes(du.id)) en.hidden = en.hidden.filter(x => x !== du.id); else { en.hidden.push(du.id); en.duties = en.duties.filter(x => x !== du.id).concat([du.id]); } }
  else if (a === 'offres' && du) { en.duties = en.duties.filter(x => x !== du.id); en.hidden = (en.hidden || []).filter(x => x !== du.id); }
  else if (a === 'sugres' && du) { du.state = 'bank'; en.duties.push(du.id); en.show = true; }
  else if (a === 'sugbank' && du) { du.state = 'bank'; }
  else if (a === 'sugdel' && du) { du.state = 'discarded'; }
  else if (a === 'newduty' && j) { const ta = $('#vnd-' + j.id), t = ta.value.trim(); if (!t) { ta.focus(); return; } const nd = newDuty(t, 'custom', 'bank', 'Miscellaneous'); j.duties.push(nd); en.duties.push(nd.id); en.show = true; S.focusSel = '#vnd-' + j.id; }
  else if (a === 'hidejob' && j) { en.show = false; if (S.flyJob === j.id) S.flyJob = null; }
  else if (a === 'toaddl' && j) { v.additional.show = true; if (!v.additional.jobIds.includes(j.id)) v.additional.jobIds.push(j.id); S.open.addl = true; }
  else if (a === 'addl') { v.additional.show = true; S.open.addl = true; }
  else if (a === 'noaddl') { v.additional.show = false; v.additional.jobIds = []; }
  else if (a === 'volsep') { v.layout.volunteerSeparate = true; v.layout.show.volunteer = true; }
  else if (a === 'addsec') { const id = nid('cs'); v.custom.push({ id, title: d.t, items: [{ text: '', date: '' }] }); v.layout.show[id] = true; S.open.sections = true; S.focusSel = d.t ? `[data-cs="${v.custom.length - 1}:0:text"]` : `[data-cs="${v.custom.length - 1}:title"]`; }
  else if (a === 'delsec') { const c = v.custom.splice(+d.i, 1)[0]; if (c && v.layout.order) v.layout.order = v.layout.order.filter(k => k !== c.id); }
  else if (a === 'addcsi') { v.custom[+d.i].items.push({ text: '', date: '' }); S.focusSel = `[data-cs="${d.i}:${v.custom[+d.i].items.length - 1}:text"]`; }
  else if (a === 'delcsi') { v.custom[+d.i].items.splice(+d.k, 1); }
  else if (a === 'addsk') { const s = P.skills.find(x => x.id === d.id); if (s) { s.state = 'bank'; if (!v.skills.includes(s.id)) v.skills.push(s.id); } }
  else if (a === 'savesum') { if (!v.summary.trim()) return; P.summaries.push({ id: nid('m'), name: v.name + ' summary', text: v.summary }); flash(b, 'Saved'); return; }
  else if (a === 'addth') { v.themes.push({ theme: 'New Theme', bullets: [''], show: true }); S.open['th' + (v.themes.length - 1)] = true; }
  else if (a === 'delth') { v.themes.splice(+d.i, 1); }
  else if (a === 'addthb') { v.themes[+d.i].bullets.push(''); S.focusSel = `[data-th="${d.i}:${v.themes[+d.i].bullets.length - 1}"]`; }
  else if (a === 'delthb') { v.themes[+d.i].bullets.splice(+d.k, 1); }
  else if (a === 'ltrapply') { const src = letterSources().find(x => x.id === $('#ltrPick').value); if (src) { S.undo = { v: clone(v), label: 'cover letter' }; v.letter.paragraphs = src.paragraphs.slice(); v.letter.source = src.id; v.letter.show = true; } }
  else if (a === 'today') { v.letter.date = ''; }
  else if (a === 'autocap') { v.letter.employer = autoCap(v.letter.employer); v.letter.position = autoCap(v.letter.position); }
  else if (a === 'addpara') { v.letter.paragraphs.push(''); S.focusSel = `[data-lpara="${v.letter.paragraphs.length - 1}"]`; }
  else if (a === 'delpara') { v.letter.paragraphs.splice(+d.i, 1); }
  else if (a === 'saveltr') { const nm = $('#ltrName').value.trim() || (v.letter.position ? v.letter.position + ' letter' : 'Cover letter ' + (P.letters.length + 1)); const l = { id: nid('L'), name: nm, paragraphs: v.letter.paragraphs.slice() }; P.letters.push(l); v.letter.source = l.id; }
  else return;
  renderAll();
});
ed.addEventListener('keydown', e => {
  if (e.target.id === 'chatIn' && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); chatSend(); return; }
  if (/^vnd-/.test(e.target.id) && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.target.parentElement.querySelector('button').click(); }
});
ed.addEventListener('toggle', e => { const d = e.target; if (d.dataset.sec) S.open[d.dataset.sec] = d.open; else if (d.dataset.jo) S.open['jo' + d.dataset.jo] = d.open; }, true);

/* ---------- drag-and-drop ordering (duties, sections, skills, themes) ---------- */
function applyOrder(cont, keys) {
  const v = V(), [kind, id] = cont.split(':');
  if (kind === 'duties') { const en = vjob(v, id); en.duties = keys.concat(en.duties.filter(k => !keys.includes(k))); }
  else if (kind === 'sections') { v.layout.order = keys.concat((v.layout.order || C.DEFAULT_ORDER[v.tid]).filter(k => !keys.includes(k))); }
  else if (kind === 'skills') { v.skills = keys.concat(v.skills.filter(k => !keys.includes(k))); }
  else if (kind === 'themes') { const old = v.themes.slice(); v.themes = keys.map(k => old[+k]); }
  renderEditor(); later();
}
let drag = null;
ed.addEventListener('pointerdown', e => { const h = e.target.closest('.hd[data-hd]'); if (h) { const r = h.closest('[data-key]'); if (r) r.draggable = true; } });
ed.addEventListener('dragstart', e => { const r = e.target.closest && e.target.closest('[data-key]'); if (!r || !r.draggable) return; const c = r.parentElement.closest('[data-sortable]'); if (!c) return; drag = { cont: c.dataset.sortable, key: r.dataset.key }; r.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', drag.key); } catch (er) { } });
ed.addEventListener('dragover', e => { if (!drag) return; const r = e.target.closest && e.target.closest('[data-key]'); const c = r && r.parentElement.closest('[data-sortable]'); if (!r || !c || c.dataset.sortable !== drag.cont) return; e.preventDefault();
  $$('.dropb,.dropa').forEach(x => x.classList.remove('dropb', 'dropa')); const bx = r.getBoundingClientRect(); r.classList.add(e.clientY > bx.top + bx.height / 2 ? 'dropa' : 'dropb'); });
ed.addEventListener('drop', e => { if (!drag) return; const r = e.target.closest && e.target.closest('[data-key]'); const c = r && r.parentElement.closest('[data-sortable]'); if (!r || !c || c.dataset.sortable !== drag.cont) return; e.preventDefault();
  const keys = [...c.children].filter(x => x.dataset.key != null).map(x => x.dataset.key).filter(k => k !== drag.key); let at = keys.indexOf(r.dataset.key); if (r.classList.contains('dropa')) at++; if (r.dataset.key === drag.key) at = keys.length; keys.splice(Math.max(0, at), 0, drag.key);
  const cont = drag.cont; drag = null; applyOrder(cont, keys); });
ed.addEventListener('dragend', () => { $$('.dragging,.dropb,.dropa').forEach(x => x.classList.remove('dragging', 'dropb', 'dropa')); $$('[draggable=true]').forEach(x => x.draggable = false); drag = null; });
ed.addEventListener('keydown', e => {
  const h = e.target.closest && e.target.closest('.hd[data-hd]'); if (!h || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return; e.preventDefault();
  const r = h.closest('[data-key]'), c = r.parentElement.closest('[data-sortable]'); if (!c) return;
  const keys = [...c.children].filter(x => x.dataset.key != null).map(x => x.dataset.key), i = keys.indexOf(r.dataset.key), n = i + (e.key === 'ArrowUp' ? -1 : 1);
  if (n < 0 || n >= keys.length) return; keys.splice(i, 1); keys.splice(n, 0, r.dataset.key);
  const key = r.dataset.key, cont = c.dataset.sortable; applyOrder(cont, keys);
  const nh = document.querySelector(`[data-sortable="${cont}"] [data-hd="${CSS.escape(cont === 'themes' ? String(n) : key)}"]`); nh && nh.focus();
});
