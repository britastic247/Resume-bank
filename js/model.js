/* Resume Rebuilder: shared state, person model, versions, presets, migration */
const C = window.ResumeCore, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], esc = C.esc;
const FORMAT_VERSION = 3; // 3: duties carry several tags (cats[]) and people can add custom tags // bump when the saved data shape changes; add a step to migrate()
const S = { tagFilter: {}, newTags: {}, tagOpen: null, tab: 'bank', ai: 'chatgpt', open: {}, bankOpen: {}, hl: {}, fgOpen: {}, flyJob: null, undo: null, P: null };
let sample = null, mcp = null, downloads = null, kits = null, srcText = '';
const CL = (window.claude && typeof window.claude.use === 'function') ? window.claude : null;
let modeKnown = !CL;

const CATS = ['Job Context', 'Customer Service', 'Sales', 'Equipment & Programs', 'Physical Work', 'Office & Admin', 'Technology', 'Care & Health', 'Management', 'Supervision', 'Outreach', 'Judgment & Problem Solving', 'Miscellaneous'];
/* Tags: the standard list plus the person's own custom tags */
const allTags = () => CATS.concat((S.P && S.P.customTags) || []);
const tidyTag = t => String(t || '').trim().replace(/\s+/g, ' ').replace(/\s+and\s+/gi, ' & ').replace(/(^|\s)([a-z])/g, (m, a, b) => a + b.toUpperCase()).slice(0, 30);
/* Turn a tag (or a list, or an old single category) into a clean list. allowNew: keep unknown tags (custom); otherwise map them to the closest standard tag. */
function normTags(x, allowNew) {
  const list = (Array.isArray(x) ? x : String(x || '').split(/[,;|]/)).map(t => String(t || '').trim()).filter(Boolean), out = [];
  list.forEach(t => { const lc = t.toLowerCase(); let m = allTags().find(y => y.toLowerCase() === lc) || CATS.find(y => lc.length > 4 && y.toLowerCase().startsWith(lc.slice(0, 5)));
    if (!m && allowNew) { m = tidyTag(t); addCustomTag(m); } if (m && !out.includes(m)) out.push(m); });
  return out.length ? out.slice(0, 5) : ['Miscellaneous'];
}
/* Most recently picked tags first (kept with the person, so it survives saving) */
function noteTagUse(tags) { if (!S.P) return; S.P.tagRecent = [...new Set([].concat(tags).reverse().concat(S.P.tagRecent || []))].slice(0, 40); }
const tagsByRecent = () => { const r = (S.P && S.P.tagRecent) || [], all = allTags(); return r.filter(t => all.includes(t)).concat(all.filter(t => !r.includes(t))); };
function addCustomTag(t) { if (!S.P || !t || allTags().some(y => y.toLowerCase() === t.toLowerCase())) return; S.P.customTags.push(t); }
function setDutyTags(d, tags) { tags = [...new Set(tags)]; d.cats = tags.length ? tags : ['Miscellaneous']; if (d.cats.length > 1) d.cats = d.cats.filter(t => t !== 'Miscellaneous'); }
const normCat = c => { c = String(c || '').trim().toLowerCase(); return CATS.find(x => x.toLowerCase() === c) || CATS.find(x => c && x.toLowerCase().startsWith(c.slice(0, 5))) || 'Miscellaneous'; };
const SCHEDULES = ['', 'Full-time', 'Part-time', 'Intermittent', 'Project-based', 'Seasonal', 'Contract', 'Temporary', 'Supplemental', 'On-call'];
const ADJ0 = () => ({ title: 0, h1: 0, before: null, after: null, line: null, bpos: null });
const nid = p => p + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3);
const clone = o => JSON.parse(JSON.stringify(o));
const todayStr = () => new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

/* ---------- person (the bank) ---------- */
function newPerson() {
  return { v: FORMAT_VERSION, personal: { name: '', occupation: '', location: '', phone: '', email: '', linkedin: '', website: '' }, about: { fun: '', projects: '', passions: '' },
    jobs: [], education: [], certs: [], references: [], skills: [], customTags: [], tagRecent: [], summaries: [], letters: [], versions: [], cur: null,
    flags: [], dismissed: [], proofAI: [], rec: null, chat: [] };
}
function newJob(o) {
  o = o || {};
  return Object.assign({ id: nid('j'), title: '', employer: '', location: '', start: '', end: '', schedule: '', hours: '', grade: '', context: '', volunteer: false,
    app: { address: '', supervisor: '', phone: '', reason: '', okContact: '', desiredPay: '' }, duties: [], aiTags: [], tagDismissed: [] }, o, { app: Object.assign({ address: '', supervisor: '', phone: '', reason: '', okContact: '', desiredPay: '' }, o.app || {}) });
}
const newDuty = (text, src, state, cats, allowNew) => { const d = { id: nid('d'), text: String(text || '').trim(), src: src || 'custom', state: state || 'bank', cats: [] }; setDutyTags(d, normTags(cats, allowNew)); return d; };
const hasTag = (d, t) => (d.cats || []).includes(t);
const tagW = (w, d) => Math.max(0, ...(d.cats || []).map(t => w[t] || 0));
const newEdu = o => Object.assign({ id: nid('e'), program: '', institution: '', location: '', start: '', end: '', details: [], showDates: false }, o || {});
const newCert = o => Object.assign({ id: nid('c'), name: '', issuer: '', location: '', status: '', showDates: true }, o || {});
const newRef = o => Object.assign({ id: nid('r'), name: '', title: '', employer: '', phone: '', email: '', years: '', type: '', notes: '' }, o || {});
const newSkill = (text, state) => ({ id: nid('s'), text: String(text || '').trim(), state: state || 'bank' });

/* ---------- suggested tags for a job's existing duties (keyword hints, free; plus any the AI suggested) ---------- */
const TAG_HINTS = [
  ['Retail', /\b(cash(ier| register)|registers?|merchandis|stock(ed|ing)? shelves|point[- ]of[- ]sale|\bpos\b|price tags?|sales floor|returns and exchanges|checkout|shoppers?)/i],
  ['Restaurants', /\b(restaurant|diners?|dining|tables?|menus?|host(ed|ess)?|seated|bus(sed|sing)? tables|take orders|food orders|servers?\b|front of house)/i],
  ['Cooking', /\b(cook(ed|ing)?|prep(ped|ared)? (food|meals|ingredients)|food prep|grill|fryer|line cook|kitchen|recipes?|bak(ed|ing))/i],
  ['Bartending', /\b(bartend|cocktails?|mixed drinks|beer|wine|liquor|alcohol|pour(ed)?|\bbar\b)/i],
  ['Landscaping', /\b(landscap|mow(ed|ing)?|lawns?|prun(ed|ing)|trimm(ed|ing) (trees|shrubs|hedges)|irrigation|weed|yards?|shrubs|planting|mulch|gardens?)/i],
  ['Maintenance', /\b(repair(ed|s)?|maintenance|maintain(ed)? (equipment|buildings?|facilit)|work orders?|plumbing|electrical|paint(ed|ing)|hvac|fixtures|preventive)/i],
  ['Mechanics', /\b(engines?|brakes?|vehicles?|automotive|diagnos(ed|tic)|oil changes?|tires?|transmissions?|mechanic)/i],
  ['Construction', /\b(construction|framing|drywall|concrete|roofing|carpentry|job ?sites?|blueprints|demolition|power tools)/i],
  ['Warehouse & Logistics', /\b(warehouse|pallets?|forklift|shipping|receiving|freight|loading docks?|pick(ed)?,? pack|inventory counts?|bills? of lading)/i],
  ['Childcare & Teaching', /\b(child(ren)?|kids|students?|classroom|lessons?|tutor|teach|toddlers?|infants?|preschool|homework)/i],
  ['Cleaning & Janitorial', /\b(clean(ed|ing)? (rooms?|restrooms?|floors|buildings?|offices?)|sanitiz|janitor|mopp?(ed|ing)?|vacuum|custodial|housekeeping)/i],
  ['Driving & Delivery', /\b(deliver(ed|ies|y)|drove|driving|routes?|dispatch|commercial vehicle|cdl|transport(ed)? (goods|passengers|clients))/i],
  ['Business Operations', /\b(budgets?|payroll|invoic|vendors?|purchas(ed|ing)|bookkeep|operations|policies|procedures|reports? to (management|owners?)|contracts?|scheduling staff|staff schedules?)/i],
  ['Crisis Management', /\b(crisis|de-?escalat|emergenc(y|ies)|incidents?|conflicts?|safety plans?|first aid|cpr|evacuat)/i],
  ['Security', /\b(security|patrol(led)?|surveillance|access control|guard(ed)?)/i],
  ['Animal Care', /\b(animals?|pets?|dogs?|cats?|livestock|kennel|grooming|veterinar)/i],
  ['Hospitality', /\b(guests?|check-?ins?|front desk|reservations|hotel|housekeeping|concierge)/i]
];
function tagSuggestions(j) {
  const ds = confirmedDuties(j), out = [], skip = new Set((j.tagDismissed || []).map(t => t.toLowerCase()));
  const need = ds.length <= 3 ? 1 : 2;
  TAG_HINTS.forEach(([tag, re]) => { if (skip.has(tag.toLowerCase())) return; const ids = ds.filter(d => re.test(d.text) && !hasTag(d, tag)).map(d => d.id); if (ids.length >= need) out.push({ tag, ids }); });
  (j.aiTags || []).forEach(s => { if (!s || !s.tag || skip.has(s.tag.toLowerCase())) return; const ids = (s.ids || []).filter(id => ds.some(d => d.id === id && !hasTag(d, s.tag))); if (!ids.length) return; const ex = out.find(x => x.tag.toLowerCase() === s.tag.toLowerCase()); if (ex) ids.forEach(id => { if (!ex.ids.includes(id)) ex.ids.push(id); }); else out.push({ tag: s.tag, ids }); });
  return out.sort((a, b) => b.ids.length - a.ids.length).slice(0, 8);
}
function applyTagSuggestion(j, tag) {
  const s = tagSuggestions(j).find(x => x.tag === tag); if (!s) return; addCustomTag(tag);
  j.duties.forEach(d => { if (s.ids.includes(d.id)) setDutyTags(d, (d.cats || []).concat([tag])); }); noteTagUse(tag);
}

/* ---------- versions (one resume + cover letter each) ---------- */
function newVersion(name, o) {
  return Object.assign({ id: nid('v'), name: name || 'Resume', preset: '', tid: 'chrono-basic', fontSet: 'default', accent: 'gray', margin: null, adj: ADJ0(), app: 'word',
    layout: { order: null, show: { summary: true, skills: true, experience: true, education: true, certs: true, references: false, volunteer: true }, combineEduCerts: true, volunteerSeparate: false, refsMode: 'section' },
    summary: '', summaryDraft: false, skills: [], skillGroups: [], jobs: {}, edu: {}, certs: {}, refs: {},
    additional: { show: false, title: 'Additional Related Experiences', jobIds: [] }, custom: [], themes: [],
    target: { text: '', url: '', whyJob: '', whyEmployer: '', gov: { state: false, federal: false } }, chat: [],
    letter: { show: false, source: 'basic', greetingType: 'dear', dearName: 'Hiring Team', custom: '', date: '', employer: '', position: '', paragraphs: LETTERS.basic.paragraphs.slice() },
    pages: { resume: true, letter: false, refs: false } }, o || {});
}
const V = () => S.P && (S.P.versions.find(v => v.id === S.P.cur) || S.P.versions[0]);
const vjob = (v, id) => v.jobs[id] || (v.jobs[id] = { show: false, duties: [], hidden: [] });
const confirmedDuties = j => j.duties.filter(d => d.state === 'bank');
const onResume = (v, j, d) => (vjob(v, j.id).duties || []).includes(d.id);

/* Fill a version with everything in the bank (used for the first "General" version). */
function fillVersionAll(v) {
  const P = S.P;
  P.jobs.forEach(j => { v.jobs[j.id] = { show: true, duties: confirmedDuties(j).map(d => d.id), hidden: [] }; });
  v.skills = P.skills.filter(s => s.state === 'bank').map(s => s.id);
  v.summary = (P.summaries[0] || {}).text || '';
  if (P.jobs.some(j => j.volunteer)) v.layout.show.volunteer = true;
  return v;
}

/* ---------- presets: built locally from duty categories (no AI use) ---------- */
const PRESETS = {
  cs: { name: 'Customer Service', w: { 'Customer Service': 5, Sales: 4, Retail: 4, Restaurants: 4, Bartending: 3, Outreach: 3, 'Judgment & Problem Solving': 2, 'Office & Admin': 1, 'Job Context': 1 }, occ: 'Customer Service' },
  office: { name: 'Office & Admin', w: { 'Office & Admin': 5, 'Business Operations': 4, Technology: 3, 'Customer Service': 2, Management: 2, 'Judgment & Problem Solving': 1, 'Job Context': 1 }, occ: 'Office' },
  labor: { name: 'Manual Labor', w: { 'Physical Work': 5, 'Equipment & Programs': 4, Landscaping: 4, Maintenance: 4, Construction: 4, 'Warehouse & Logistics': 4, Mechanics: 3, Supervision: 2, 'Judgment & Problem Solving': 1, 'Job Context': 1 }, occ: 'Manual Labor' },
  it: { name: 'IT & Tech', w: { Technology: 5, 'Equipment & Programs': 3, 'Judgment & Problem Solving': 2, 'Customer Service': 1, 'Job Context': 1 }, occ: 'IT' },
  health: { name: 'Healthcare', w: { 'Care & Health': 5, 'Crisis Management': 2, 'Customer Service': 2, 'Judgment & Problem Solving': 2, 'Office & Admin': 1, 'Job Context': 1 }, occ: 'Healthcare' }
};
function presetScore(key) {
  const w = PRESETS[key].w; return S.P.jobs.reduce((a, j) => a + confirmedDuties(j).filter(d => tagW(w, d) >= 4).length, 0);
}
function laborHeavy() {
  const all = S.P.jobs.flatMap(confirmedDuties); if (all.length < 4) return false;
  return all.filter(d => ['Physical Work', 'Equipment & Programs', 'Landscaping', 'Maintenance', 'Mechanics', 'Construction', 'Warehouse & Logistics'].some(t => hasTag(d, t))).length / all.length >= 0.4;
}
function makePreset(key) {
  const P = S.P, pr = PRESETS[key], base = V() || newVersion();
  const v = newVersion(pr.name, { preset: key, app: base.app, accent: base.accent });
  v.tid = key === 'it' ? 'chrono-it' : key === 'labor' ? (laborHeavy() ? 'chrono-labor' : 'chrono-basic') : (P.rec && /^hybrid/.test(P.rec.template) ? P.rec.template : key === 'office' && P.jobs.length >= 5 ? 'chrono-pro' : 'chrono-basic');
  P.jobs.forEach(j => {
    const ds = confirmedDuties(j).map((d, i) => ({ d, s: tagW(pr.w, d) * 100 - i })).sort((a, b) => b.s - a.s);
    const pick = ds.filter(x => x.s > 0).slice(0, 6); const use = (pick.length >= 2 ? pick : ds.slice(0, 3)).map(x => x.d);
    const order = confirmedDuties(j).filter(d => use.includes(d)).map(d => d.id); // keep bank order
    v.jobs[j.id] = { show: true, duties: order, hidden: [] };
  });
  v.skills = P.skills.filter(s => s.state === 'bank').map(s => s.id);
  const sm = P.summaries.find(s => (s.name || '').toLowerCase().includes(pr.name.toLowerCase().split(' ')[0])) || P.summaries[0];
  v.summary = sm ? sm.text : '';
  const lt = LETTERS[key] || LETTERS.basic; v.letter.source = LETTERS[key] ? key : 'basic'; v.letter.paragraphs = lt.paragraphs.slice();
  P.versions.push(v); return v;
}
function autoPresets() {
  Object.keys(PRESETS).forEach(k => { if (!S.P.versions.some(v => v.preset === k) && presetScore(k) >= 3) makePreset(k); });
}

/* ---------- cover letter starters (from the project's cover letter template) ---------- */
const LETTERS = {
  basic: { name: 'Basic', paragraphs: [
    'I am writing to apply for the [Position Title] role at [Employer]. With [X years] of experience in [field/industry] and a background in [relevant skill or education], I am confident I would bring strong [key skill] to your team. I was drawn to this opportunity because [brief reason tied to the role or company].',
    'In my previous role as [Job Title] at [Company], I [key responsibility/accomplishment]. This experience strengthened my [relevant skill], which directly applies to the [specific duty from job posting] required for this position. Additionally, my [education/certification/training] gave me a solid foundation in [relevant knowledge area], preparing me to contribute right away.',
    'I am particularly excited about this opportunity because of [Employer]\'s commitment to [mission/value], which aligns closely with my own approach to [related value/goal]. I would welcome the chance to bring my skills in [top 1-2 skills] to your team and contribute to [specific goal or project of the employer, if known]. Thank you for considering my application. I look forward to the opportunity to discuss how I can contribute to [Employer].'] },
  cs: { name: 'Customer Service', paragraphs: [
    'I am writing to apply for the [Position Title] role at [Employer]. With [X years] of experience helping customers in [type of business], I know how to stay friendly and calm, listen carefully, and solve problems quickly. I was drawn to this opportunity because [brief reason tied to the role or company].',
    'In my previous role as [Job Title] at [Company], I helped about [X] customers a day with [questions, orders, returns, payments]. I handled [cash register/point-of-sale system/phones] and worked with my team to keep lines moving and customers coming back. This experience prepared me for the [specific duty from job posting] in this position.',
    'I would welcome the chance to bring my patience, reliability and [top skill] to [Employer]. Thank you for considering my application. I look forward to talking with you about how I can help your customers and your team.'] },
  office: { name: 'Office & Admin', paragraphs: [
    'I am writing to apply for the [Position Title] role at [Employer]. With [X years] of office experience, including [scheduling, data entry, records, phones], I bring strong organization and attention to detail. I was drawn to this opportunity because [brief reason tied to the role or company].',
    'In my previous role as [Job Title] at [Company], I [key responsibility/accomplishment]. I am comfortable with [Microsoft Office/Google Workspace/other software] and keep accurate records while handling a busy front desk. These skills apply directly to the [specific duty from job posting] in this position.',
    'I would welcome the chance to help [Employer] run smoothly and serve the people who rely on it. Thank you for considering my application. I look forward to discussing how I can contribute to your team.'] },
  labor: { name: 'Manual Labor', paragraphs: [
    'I am writing to apply for the [Position Title] role at [Employer]. I have [X years] of hands-on experience in [warehouse, construction, landscaping, production] work, and I take pride in working safely, showing up on time and getting the job done right.',
    'As [Job Title] at [Company], I [key responsibility/accomplishment]. I am experienced with [forklift, power tools, pallet jack, equipment] and follow safety rules closely. I am ready for the physical demands of this job, including [lifting, standing, outdoor work] for full shifts.',
    'I would welcome the chance to bring my work ethic and [top skill] to your crew. Thank you for considering my application. I look forward to talking with you about the position.'] },
  it: { name: 'IT & Tech', paragraphs: [
    'I am writing to apply for the [Position Title] role at [Employer]. With [X years] of experience in [help desk, networking, systems, software], I enjoy solving technical problems and explaining solutions in plain language.',
    'As [Job Title] at [Company], I [key responsibility/accomplishment]. I have worked with [systems, tools, languages] and supported [number/type] users. My [certification/training] gave me a solid foundation in [knowledge area] that applies directly to the [specific duty from job posting] in this position.',
    'I would welcome the chance to support [Employer]\'s team and technology. Thank you for considering my application. I look forward to discussing how I can contribute.'] },
  health: { name: 'Healthcare', paragraphs: [
    'I am writing to apply for the [Position Title] role at [Employer]. With [X years] of experience in [caregiving, patient care, medical office] settings, I bring compassion, patience and a strong commitment to safety.',
    'As [Job Title] at [Company], I [key responsibility/accomplishment]. I follow privacy and safety rules closely and work well with patients, families and care teams. My [certification/training] prepared me for the [specific duty from job posting] in this position.',
    'I would be glad to bring my care and dependability to [Employer]. Thank you for considering my application. I look forward to talking with you about how I can help your patients and team.'] }
};
const letterSources = () => [...Object.entries(LETTERS).map(([k, x]) => ({ id: k, name: x.name, paragraphs: x.paragraphs, starter: true })), ...(S.P ? S.P.letters : [])];
function letterFill(t, v) {
  const P = S.P, L = v.letter, j = P.jobs.find(x => !x.volunteer && confirmedDuties(x).length) || P.jobs[0];
  const rep = { 'Position Title': L.position, Employer: L.employer, 'Your Name': P.personal.name, 'Job Title': j && j.title, Company: j && j.employer };
  return String(t || '').replace(/\[([^\]]+)\]/g, (m, k) => rep[k] ? rep[k] : m).replace(/\[Employer\]'s/g, m => L.employer ? L.employer + '\'s' : m);
}
function letterGreeting(L) { return L.greetingType === 'twimc' ? 'To Whom It May Concern,' : L.greetingType === 'custom' ? (L.custom || '').trim() : `Dear ${(L.dearName || 'Hiring Team').trim()},`; }

/* ---------- render data for core.js ---------- */
function buildR(v) {
  v = v || V(); const P = S.P, A = v.additional || {};
  const vis = j => vjob(v, j.id).show;
  const jobOut = j => { const e = vjob(v, j.id), byId = Object.fromEntries(j.duties.map(d => [d.id, d]));
    return Object.assign({}, j, { duties: (e.duties || []).filter(id => !(e.hidden || []).includes(id)).map(id => byId[id]).filter(d => d && d.state === 'bank' && d.text.trim()).map(d => d.text.trim()) }); };
  const addIds = A.show ? (A.jobIds || []) : [];
  const ed = v.edu, ce = v.certs;
  return {
    name: P.personal.name, occupation: P.personal.occupation,
    contact: { location: P.personal.location, phone: P.personal.phone, email: P.personal.email, linkedin: P.personal.linkedin, website: P.personal.website },
    summary: v.summary, skills: v.skills.map(id => (P.skills.find(s => s.id === id) || {}).text).filter(Boolean), skillGroups: v.skillGroups || [],
    jobs: P.jobs.filter(j => vis(j) && !addIds.includes(j.id)).map(jobOut),
    additional: { show: !!A.show, title: A.title, jobs: P.jobs.filter(j => vis(j) && addIds.includes(j.id)).map(jobOut) },
    education: P.education.filter(e => !(ed[e.id] && ed[e.id].show === false)).map(e => Object.assign({}, e, { details: (e.details || []).filter((d, i) => !((ed[e.id] || {}).hideDetails || []).includes(i)) })),
    certs: P.certs.filter(c => !(ce[c.id] && ce[c.id].show === false)),
    references: P.references.filter(r => v.refs[r.id] !== false && r.name),
    themes: (v.themes || []).filter(t => t.show !== false), custom: v.custom, layout: v.layout, gov: v.target.gov,
    letter: { show: v.letter.show, date: v.letter.date || todayStr(), greeting: letterGreeting(v.letter), paragraphs: v.letter.paragraphs.map(p => letterFill(p, v)) }
  };
}
const sortBank = () => C.sortResume(S.P);

/* ---------- migration of saved files, links and browser saves ---------- */
// v1 (single resume, Nov 2026) -> v2 (bank + versions). Future formats: add another step here.
function migrate(snap) {
  if (!snap || snap.app !== 'resume-rebuilder') { if (snap && snap.state && snap.state.R) snap.app = 'resume-rebuilder'; else throw new Error('That file or link doesn\'t contain a Resume Rebuilder resume.'); }
  let v = +snap.v || 1;
  if (v === 1) { snap = { app: 'resume-rebuilder', v: 2, name: snap.name, savedAt: snap.savedAt, person: fromV1(snap.state) }; v = 2; }
  if (v === 2) { snap.v = v = 3; } // single category -> tag list happens in normalize()
  if (v > FORMAT_VERSION) { snap.newer = true; }
  if (!snap.person || !Array.isArray(snap.person.jobs)) throw new Error('That file or link doesn\'t contain a Resume Rebuilder resume.');
  return snap;
}
function fromV1(st) {
  if (!st || !st.R || !Array.isArray(st.R.jobs)) throw new Error('That file or link doesn\'t contain a Resume Rebuilder resume.');
  const R = st.R, P = newPerson(), c = R.contact || {};
  P.personal = { name: R.name || '', occupation: R.occupation || '', location: c.location || '', phone: c.phone || '', email: c.email || '', linkedin: c.linkedin || '', website: c.website || '' };
  const v = newVersion(R.name ? 'Main resume' : 'Resume', { tid: st.tid || 'chrono-basic', fontSet: st.fontSet || 'default', accent: st.accent || 'gray', margin: st.margin == null ? null : st.margin, adj: Object.assign(ADJ0(), st.adj || {}), app: st.app || 'word' });
  v.target = { text: st.target || '', url: st.targetUrl || '', whyJob: '', whyEmployer: '', gov: Object.assign({ state: false, federal: false }, st.gov || R.gov || {}) };
  v.chat = st.chat || [];
  R.jobs.forEach(o => {
    const j = newJob({ title: o.title || '', employer: o.employer || '', location: o.location || '', start: o.start || '', end: o.end || '', schedule: o.schedule || '', hours: o.hours || '', grade: o.grade || '', context: o.context || '' });
    const e = { show: !o.hidden, duties: [], hidden: [] };
    const items = o.items || (o.duties || []).map((t, k) => ({ text: t, src: 'orig', state: 'on', t: k }));
    items.slice().sort((a, b) => (a.t || 0) - (b.t || 0)).forEach(x => {
      if (!String(x.text || '').trim()) return;
      const st2 = x.state === 'on' ? 'bank' : x.state === 'avail' ? 'sug' : 'discarded';
      const d = newDuty(x.text, x.src === 'orig' ? 'orig' : x.src === 'quant' ? 'quant' : x.src === 'sug' ? 'sug' : 'custom', st2, 'Miscellaneous');
      j.duties.push(d);
      if (x.state === 'on') { e.duties.push(d.id); if (x.off) e.hidden.push(d.id); }
    });
    P.jobs.push(j); v.jobs[j.id] = e;
  });
  (R.skills || []).forEach(t => { const s = newSkill(t); P.skills.push(s); v.skills.push(s.id); });
  (st.extraSkills || []).forEach(t => P.skills.push(newSkill(t, 'sug')));
  v.skillGroups = R.skillGroups || [];
  if (R.summary) P.summaries.push({ id: nid('m'), name: 'Main', text: R.summary });
  v.summary = R.summary || ''; v.summaryDraft = !!st.summaryDraft;
  (R.education || []).forEach(e => P.education.push(newEdu({ program: e.program || '', institution: e.institution || '', location: e.location || '', start: e.start || '', end: e.end || '', details: e.details || [], showDates: !!e.showDates })));
  (R.certs || []).forEach(x => P.certs.push(newCert({ name: x.name || '', issuer: x.issuer || '', location: x.location || '', status: x.status || '', showDates: x.showDates !== false })));
  v.themes = (R.themes || []).map(t => ({ theme: t.theme, bullets: t.bullets || [], show: true }));
  P.flags = st.flags || []; P.dismissed = st.dismissed || []; P.proofAI = st.proofAI || []; P.rec = st.rec || { template: v.tid, reason: '' };
  P.versions = [v]; P.cur = v.id; P.migratedFrom = 1;
  return P;
}
/* Fill in anything missing (older v2 data, hand-edited files) so the app never trips on undefined. */
function normalize(P) {
  S.P = P;
  const d = newPerson(); Object.keys(d).forEach(k => { if (P[k] == null) P[k] = d[k]; });
  P.personal = Object.assign(d.personal, P.personal); P.about = Object.assign(d.about, P.about);
  P.customTags = (P.customTags || []).filter(Boolean); P.tagRecent = (P.tagRecent || []).filter(Boolean);
  P.jobs = P.jobs.map(j => { const n = newJob(j); n.duties = (j.duties || []).map(x => Object.assign(newDuty(x.text, x.src, x.state, x.cats || x.cat, true), { id: x.id || nid('d') })); return n; });
  P.education = P.education.map(newEdu); P.certs = P.certs.map(newCert); P.references = P.references.map(newRef);
  P.skills = P.skills.map(s => Object.assign(newSkill(s.text, s.state), { id: s.id || nid('s') }));
  if (!P.versions.length) { const v = newVersion('Main resume'); P.versions.push(v); }
  P.versions = P.versions.map(v => { const n = newVersion(v.name, v); n.layout = Object.assign(newVersion().layout, v.layout || {}); n.layout.show = Object.assign(newVersion().layout.show, (v.layout || {}).show || {});
    n.target = Object.assign(newVersion().target, v.target || {}); n.target.gov = Object.assign({ state: false, federal: false }, n.target.gov); n.letter = Object.assign(newVersion().letter, v.letter || {});
    n.additional = Object.assign(newVersion().additional, v.additional || {}); n.adj = Object.assign(ADJ0(), v.adj || {}); n.pages = Object.assign(newVersion().pages, v.pages || {}); return n; });
  if (!P.versions.find(v => v.id === P.cur)) P.cur = P.versions[0].id;
  P.v = FORMAT_VERSION; return P;
}
