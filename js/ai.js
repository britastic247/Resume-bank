/* Resume Rebuilder: AI prompts and requests (Claude built in, or copy-and-paste) */
const AI_USAGE = {
  chatgpt: { name: 'ChatGPT', url: 'https://help.openai.com/en/articles/9275245-chatgpt-free-tier-faq', how: 'Everyday text chats are unlimited on the free plan. If ChatGPT hits a limit, it shows a notice with the reset time right in the chat.' },
  claude: { name: 'Claude', url: 'https://claude.ai/settings/usage', how: 'See what you\'ve used and when it resets in Claude under Settings > Usage. The session limit resets every 5 hours.' },
  gemini: { name: 'Gemini', url: 'https://gemini.google.com/usage', how: 'See your remaining usage at gemini.google.com/usage. Limits refresh through the day.' },
  copilot: { name: 'Copilot', url: '', how: 'Copilot shows a notice in the chat if you reach a limit.' },
  other: { name: 'your AI', url: '', how: 'Most AI chats show a notice with a reset time if you reach a limit.' }
};
function usageNote() { const a = AI_USAGE[sample ? 'claude' : S.ai]; return `${esc(a.how)}${a.url ? ` <a href="${a.url}" target="_blank" rel="noopener">Check my remaining usage</a>` : ''}`; }

const TODAY = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
const FILLER = 'spearheaded, leveraged, fostered, ensured, utilized, orchestrated, streamlined, synergy, dynamic';
const STYLE_RULES = `- Plain, one line each (about 90 characters max), action verb first. Combine short related tasks into one bullet (e.g. "Planned age-appropriate activities, crafts, and outings").
- State the task itself. Never add a purpose or goal clause: no "to keep...", "to support...", "to ensure...", "in order to...", "helping to...". Write "Followed licensing and safety rules and maintained a safe, clean classroom", not "Followed licensing rules to keep children safe". Write "Supervised indoor and outdoor play", not "Supervised play to promote healthy development".
- Avoid AI filler words: ${FILLER}.
- 7th-12th grade vocabulary matched to the profession. Plain text, no bullet characters.`;
const CAT_RULE_FN = () => `cats: 1-3 tags for each duty, chosen from: ${allTags().join(', ')}. "Job Context" is for a line that describes the workplace or role itself (size, setting, who was served). Use "Miscellaneous" only when nothing else fits.`;
const PARSE = `You are a resume assistant. Today is ${TODAY}.
Read the resume text below and return ONLY a JSON object (no prose, no code fences) with this shape:
{"name":"","occupation":"","contact":{"location":"City, ST","phone":"","email":"","linkedin":"","website":""},
"summary":"","summaryDraft":"","skills":[],"suggestedSkills":[],"skillGroups":[{"label":"","skills":[]}],
"jobs":[{"title":"","employer":"","location":"","start":"","end":"","context":"","schedule":"","volunteer":false,"duties":[],"dutyCats":[[]]}],
"education":[{"program":"","institution":"","location":"","start":"","end":"","details":[]}],
"certs":[{"name":"","issuer":"","location":"","status":""}],
"flags":[{"text":"","target":"","group":""}],"recommendation":{"template":"","reason":""}}

REARRANGE RULES (follow exactly):
- Rearrange each job and education entry using only that entry's own fields; never borrow a date, location or detail from another entry.
- Jobs newest first, education newest first, as separate groups. Sort by end date, or start date if current.
- Dates are M/YYYY with no leading zero on the month (4/2026, never 04/2026). If the position is current/ongoing, end is "Present". If only a year is given, keep just the year. Leave a date "" if not given.
- Location is "City, ST" with the two-letter state. If a city has no state and is a real California city, use CA. If it is not a real California city, leave the state off and add a flag asking to confirm. If a state is given, use it. Multiple locations: "City1 & City2, ST" (same state) or "City1, ST & City2, ST".
- duties and education details: copy the resume's lines word for word, in their order. Do not reword, trim, improve or add.
- dutyCats: one list of tags per duty, same order as duties. ${CAT_RULE_FN()}
- volunteer: true only if the entry is unpaid volunteer work.
- schedule: the job's time type if the resume states it, exactly one of: Full-time, Part-time, Intermittent, Project-based, Seasonal, Contract, Temporary, Supplemental, On-call; else "".
- A line under a job that describes the job's timing or arrangement rather than a task (e.g. "Seasonal position", "Intermittent work between other jobs", "Supplemental income", "Part-time while in school", "Temporary assignment through an agency") is NOT a duty: leave it out of duties, set schedule from it, and put its wording (shortened, without the schedule word if that would repeat it) in context, e.g. "between other jobs" or "through Express Employment". Do not flag these.
- context: a short subheading the resume gives about the job (seasonal, remote, what the employer does); "" if none. Don't invent one.
- Certifications/licenses go in certs; status like "Active through 5/2027", "Expired 10/2025" or "Anticipated Completion 2/2026" when known, else "".
- flags: objects {"text":"","target":"","group":""}. group is a 2-4 word label for the kind of problem (e.g. "Missing dates", "Confirm location", "Missing employer"); use the exact same label for flags of the same kind. text is a short neutral instruction that never mentions the customer, client or staff (e.g. "No dates are given for this degree; please confirm."); target is a short exact phrase copied from that entry as it will appear (job title, employer, school or certification name), or "". Flag anything confusing: missing employer or dates, a date range that doesn't make sense, a city/state mismatch, details that don't match the entry, or anything you couldn't sort confidently. Never silently fix these.
- summary: the resume's own summary/objective word for word, or "" if none. summaryDraft: if summary is "", write 2-3 short sentences in this pattern: "[Positive attribute] [occupation] with [X] years of experience in [industry]. Known for [strength 1], [strength 2], and [strength 3]. Seeking a [full/part-time] [role]." Use only facts in the resume; keep brackets for anything unknown.
- occupation: the person's main occupation title, short.
- skills: skills listed on the resume, Title Case, 20 characters max each, use "&" instead of "and". suggestedSkills: 6-12 more skills reasonably shown by their work history (same format), not repeating skills.
- skillGroups: 3 groups for a categorized skills section. For trades/labor use labels like Knowledge, Equipment, Other; for IT/tech use labels like Systems, Software, Support; otherwise pick fitting labels. 3-6 skills each, drawn from skills and suggestedSkills.

TEMPLATE RECOMMENDATION. Pick exactly one template id:
- Chronological (industry standard, best for ATS) fits a consistent work history: most jobs lasted at least 6 months, only minor gaps, and if returning to work after up to 3 years, the history before that is steady.
- Hybrid (skills-based with a work history list) fits limited experience, lots of gaps, short stints, or mostly project-based work (contractors, skilled trades, self-employed).
- "chrono-labor": chronological; ONLY when most of the work history is manual labor or skilled trades (warehouse, construction, equipment operation, driving, manufacturing).
- "chrono-it": chronological; IT support, software, data, technical roles.
- "chrono-pro": chronological; long professional, office, management or administrative career.
- "chrono-basic": chronological; everything else, including entry-level, mixed and service work.
- "hybrid-project": hybrid; project-based, contract, self-employed or trades work.
- "hybrid-basic": hybrid; gaps, short stints, or limited experience.
reason: 1-2 plain sentences naming the facts from the work history that drove the choice.

RESUME TEXT:
`;
const DUTY_RULES_FN = () => `suggested rules: new duty bullets inferred from the job title, employer, location and details only; 15-20 bullets, ordered with the duties most important for describing the position first, weighted toward relevance to the target job if one is given; present tense if the job end is "Present", otherwise past tense; no numbers unless the resume gave them; don't repeat the job's existing duties. Each suggestion is {"text":"","cats":[]}.
${STYLE_RULES}
${CAT_RULE_FN()}
quant rules: exactly 3 of the most useful ways to add numbers to the job (scope, scale, volume, frequency or impact), each {"text":"","cats":[]} as a resume-ready line with bracketed placeholders for unknown figures, e.g. "Managed inventory of [X] SKUs in a [X] sq. ft. warehouse"; same tense rule; never invent a figure.`;
const PROOF_RULES = `proof rules: list spelling, grammar, capitalization, punctuation, verb tense and consistency problems in the text. Consistency means the same thing written two ways, e.g. "California" in one location and "CA" in another, "Sept 2020" vs "9/2020", "Mgr" vs "Manager", job titles capitalized differently, or "&" in some duties and "and" in others. Never flag "&" versus "and" in section headings, job titles, employer names, school names or skills; those always use "&". Each item: {"find":"exact text as written (the word or short phrase, copied character for character)","replace":"corrected text","kind":"spelling|grammar|capitalization|punctuation|tense|consistency","note":"short reason"}. Don't flag style preferences, don't rewrite whole sentences, don't flag [X] or [bracket] placeholders. At most 30 items; [] if none.`;

function dutyPrompt(j) {
  const ex = j.duties.filter(d => d.state === 'bank');
  return `You write job duty bullets for a master resume.
Job entry: ${j.title} — ${j.employer} [${[j.start, j.end].filter(Boolean).join(' – ') || 'dates not given'}] ${j.location || ''}${j.context ? '; ' + j.context : ''}${j.volunteer ? ' (volunteer)' : ''}
${tgtNote()}Existing duties (don't repeat these; use them as context):
${ex.map((d, i) => `[${i}] ${d.text}`).join('\n') || '(none)'}

Return ONLY JSON: {"suggested":[{"text":"","cats":[]}],"quant":[{"text":"","cats":[]}],"existingCats":[[]],"suggestTags":[{"tag":"","duties":[]}]}
existingCats: one list of tags for each existing duty, in the same order as the [numbers] above.
suggestTags: up to 4 industry or work-type tags that are NOT in the tag list but fit 2 or more existing duties, like Retail, Landscaping, Maintenance, Mechanics, Childcare & Teaching, Cooking, Bartending, Restaurants, Business Operations, Crisis Management. tag is 1-3 words in Title Case with "&" not "and"; duties is the [numbers] of the duties it fits. [] if none.
${DUTY_RULES_FN()}`;
}
function buildPrompt(text) {
  return PARSE.replace('"duties":[],"dutyCats":[[]]}]', '"duties":[],"dutyCats":[[]],"suggested":[{"text":"","cats":[]}],"quant":[{"text":"","cats":[]}],"suggestTags":[{"tag":"","duties":[]}]}]')
    .replace('"recommendation":{"template":"","reason":""}}', '"recommendation":{"template":"","reason":""},"proof":[]}')
    .replace('\nRESUME TEXT:\n', `\nFOR EACH JOB also fill "suggested", "quant" and "suggestTags":\n${DUTY_RULES_FN()}\nsuggestTags: up to 4 industry or work-type tags that are NOT in the tag list but fit 2 or more of that job's duties, like Retail, Landscaping, Maintenance, Mechanics, Childcare & Teaching, Cooking, Bartending, Restaurants, Business Operations, Crisis Management; duties is the 0-based positions of those duties in that job's "duties" list; [] if none.\n\nAlso fill "proof" for the original resume text:\n${PROOF_RULES}\n\nRESUME TEXT:\n`) + text;
}

const socCode = u => { const m = String(u || '').match(/\b(\d{2}-\d{4}(?:\.\d{2})?)\b/); return m ? m[1] : ''; };
const GOV_NOTE = t => [
  t.gov.federal ? 'FEDERAL (USAJOBS) resume: duties must show, in plain specific terms, the qualifications and specialized experience asked for in the announcement, using its keywords; show the level and scope of the work; the whole resume must fit on two pages, so keep bullets tight.' : '',
  t.gov.state ? 'CALIFORNIA STATE JOB (CalCareers): match duties to the job\'s duty statement and minimum qualifications; the resume complements the required STD 678 application, so favor specific accomplishments and examples over a list of routine tasks.' : ''
].filter(Boolean).join('\n');
function tgtNote(v) {
  v = v || V(); if (!v) return ''; const t = v.target, parts = [];
  if (GOV_NOTE(t)) parts.push(GOV_NOTE(t));
  if (t.text.trim()) parts.push(t.text.trim().slice(0, 6000));
  const code = socCode(t.url); if (code) parts.push(`O*NET / SOC occupation code: ${code}. Use what you know about this occupation's typical tasks and skills.`);
  else if (t.url) parts.push(`Link given (not opened, only use obvious job-title words in it): ${t.url}`);
  return parts.length ? `\nTARGET JOB the person is applying for (tailor toward it, but only with what is believable for their actual jobs):\n${parts.join('\n')}\n` : '';
}
function whyNote(v) {
  v = v || V(); const t = v.target, a = S.P.about, out = [];
  if (t.whyJob.trim()) out.push('Why they want this job: ' + t.whyJob.trim());
  if (t.whyEmployer.trim()) out.push('Why they want to work for this employer: ' + t.whyEmployer.trim());
  if (a.fun.trim()) out.push('For fun / hobbies: ' + a.fun.trim());
  if (a.projects.trim()) out.push('Side projects: ' + a.projects.trim());
  if (a.passions.trim()) out.push('Passions & values: ' + a.passions.trim());
  return out.length ? '\nABOUT THE PERSON (use only when it fits naturally):\n' + out.join('\n') + '\n' : '';
}
/* Confirmed bank content only: never unconfirmed suggestions. */
function bankText(opts) {
  const P = S.P, L = [];
  L.push(`${P.personal.name} | ${[P.personal.location, P.personal.phone, P.personal.email].filter(Boolean).join(' | ')}`);
  P.jobs.forEach((j, i) => { L.push(`[job ${i}] ${j.title} | ${j.employer} | ${j.location} | ${[j.start, j.end].filter(Boolean).join(' – ')}${j.volunteer ? ' | volunteer' : ''}${j.context ? ' | ' + j.context : ''}`);
    confirmedDuties(j).forEach((d, k) => L.push(opts && opts.ids ? `  (${i}.${k}) ${d.text}` : '  - ' + d.text)); });
  P.education.forEach(e => L.push(`Education: ${[e.program, e.institution, e.location].filter(Boolean).join(' | ')}${(e.details || []).length ? ' — ' + e.details.join('; ') : ''}`));
  P.certs.forEach(c => L.push(`Certification: ${[c.name, c.issuer, c.status].filter(Boolean).join(' | ')}`));
  const sk = P.skills.filter(s => s.state === 'bank').map(s => s.text); if (sk.length) L.push('Skills: ' + sk.join(', '));
  return L.join('\n');
}
function proofText() {
  const P = S.P, v = V(), L = [bankText()];
  P.summaries.forEach(s => s.text && L.push('Summary: ' + s.text));
  if (v.summary) L.push('Summary: ' + v.summary);
  ['fun', 'projects', 'passions'].forEach(k => P.about[k] && L.push('About me: ' + P.about[k]));
  if (v.target.whyJob) L.push('Why this job: ' + v.target.whyJob);
  if (v.target.whyEmployer) L.push('Why this employer: ' + v.target.whyEmployer);
  if (v.letter.show) v.letter.paragraphs.forEach(p => L.push('Cover letter: ' + p));
  P.references.forEach(r => L.push(`Reference: ${[r.name, r.title, r.employer].filter(Boolean).join(', ')}`));
  return L.join('\n');
}
const proofPrompt = () => `Proofread this text from a person's resume, cover letter and notes. Return ONLY JSON: {"proof":[]}\n${PROOF_RULES}\n\nTEXT:\n${proofText()}`;
function skillPrompt() {
  const have = S.P.skills.map(s => s.text);
  return `Suggest resume skills for this person. Return ONLY JSON: {"skills":[]}
Rules: 12-18 skills, most relevant first; Title Case; 20 characters max each including spaces; use "&" not "and"; only skills reasonably shown by their work history below; don't repeat these existing skills: ${have.join(', ') || '(none)'}.${tgtNote()}
WORK HISTORY:
${bankText()}`;
}
/* Tailor the current resume version (and optionally its cover letter) to the target job. */
function tailorPrompt(what) {
  const v = V(), P = S.P, wantR = what !== 'letter', wantL = what !== 'resume';
  const shape = [wantR ? '"summary":"","pick":[{"job":0,"duties":["0.1"]}],"skills":[],"newSkills":[],"suggest":[{"job":0,"duties":[{"text":"","cats":[]}]}]' : '', wantL ? '"letter":{"position":"","employer":"","paragraphs":["","",""]}' : ''].filter(Boolean).join(',');
  return `You tailor one person's resume${wantL ? (wantR ? ' and cover letter' : ' cover letter') : ''} to a target job. Return ONLY JSON: {${shape}}
Use ONLY the confirmed facts below (their work history, education, certifications and skills) plus the notes about the person. Never invent employers, dates, numbers, credentials or skills.${tgtNote(v)}${whyNote(v)}
${wantR ? `RESUME rules:
- summary: 2-4 short lines: occupation and years of experience, 2-3 strengths that match the target, the kind of job wanted. Weave in a value or passion from the notes only if it fits the job. No filler words (${FILLER}).
- pick: for each job, the ids (like "0.3") of the 3-6 existing duties that best match the target, strongest first. Only ids shown below.
- skills: up to 12 existing skills (exact text) that best match the target, strongest first. newSkills: up to 6 more skills clearly shown by the work history (Title Case, 20 characters max, "&" not "and").
- suggest: for each job, up to 5 NEW duty bullets that match the target and are believable for that job. Present tense for current jobs, past tense otherwise.
${STYLE_RULES}
${CAT_RULE_FN()}
` : ''}${wantL ? `COVER LETTER rules (3 paragraphs, about 250-350 words total, plain and warm, no filler words):
1. Intro: the position and employer, years of experience and field, a key strength, and why they want this job (use their own reasons when given).
2. Experience: a real past role and what they did there, the skills it built and how they apply to this job's duties; mention a relevant credential if they have one.
3. Closing: why this employer (their reasons, or the employer's mission if the posting states it), connecting to their own values when it fits; thank the reader and look forward to discussing the role.
position and employer: from the target job if stated, else "". Use [brackets] for anything unknown. No greeting, date or signature lines.
` : ''}
CONFIRMED FACTS:
${bankText({ ids: true })}`;
}
function themePrompt(R) {
  return `Group these resume duty bullets into 3 or 4 skill themes for a hybrid (skills-based) resume, e.g. "Customer Service", "Equipment Operation", "Administration".
Return ONLY JSON: {"themes":[{"theme":"","bullets":[]}]}
Rules: copy bullets word for word from the list; each bullet used at most once; 3-6 bullets per theme, strongest first; theme names 1-3 words in Title Case, "&" not "and"; skip weak or repeated bullets.
BULLETS:
${(R.jobs || []).flatMap(j => (j.duties || []).map(d => '- ' + d)).join('\n')}`;
}
function summaryPrompt() {
  return `Write a resume summary for this person. Return ONLY JSON: {"summary":""}
2-4 short lines: occupation and years of experience, 2-3 strengths, the kind of job wanted. Use only the facts below; [brackets] for unknowns. No filler words (${FILLER}).${tgtNote()}${whyNote()}
FACTS:
${bankText()}`;
}

/* ---------- AI chat (edits the current version and the bank) ---------- */
function chatPrompt(msg) {
  const v = V(), R = buildR(v), P = S.P;
  const hist = (v.chat || []).slice(-11, -1).map(m => (m.role === 'u' ? 'USER: ' : 'ASSISTANT: ') + m.text).join('\n');
  return `You are a resume assistant helping edit one resume${v.letter.show ? ' and cover letter' : ''}. Answer the user's latest message and, only if they ask for changes, make them.
Return ONLY JSON: {"reply":"","changes":[]}
reply: short, plain, friendly (1-4 sentences). Say what you changed, or answer the question.
changes: a list of edits to apply, each one of:
{"type":"set_summary","text":""}
{"type":"replace_text","find":"exact text currently on the resume or letter","replace":"new text"}
{"type":"add_duty","job":0,"text":""}
{"type":"remove_duty","job":0,"text":"exact duty text"}
{"type":"add_skill","text":""}
{"type":"remove_skill","text":""}
{"type":"set_letter","paragraphs":["",""]}
{"type":"add_job","title":"","employer":"","location":"City, ST","start":"M/YYYY","end":"M/YYYY or Present","schedule":"","context":"","volunteer":false,"duties":[]}
For add_job: use only details the user gives; dates are M/YYYY with no leading zero (a year alone if that's all they give, "Present" if current); location is "City, ST" (CA for a real California city with no state given); schedule is "" or one of Full-time, Part-time, Intermittent, Project-based, Seasonal, Contract, Temporary, Supplemental, On-call (a time-type note the user gives goes here and in context, never in duties); duties: write 4-8 one-line duty bullets from the title and details they give, in the right tense, unless they list duties themselves (then copy theirs word for word). If title, employer or dates are missing, ask for them in reply instead of adding the job.
Rules: only change what the user asks for; never invent employers, dates, numbers, credentials or skills (use [X] placeholders for unknown numbers); duties follow these rules:
${STYLE_RULES}
Skills are Title Case, 20 characters max, "&" not "and". If the user only asks for advice, return an empty changes list.${tgtNote(v)}
RESUME (job numbers refer to the work history list):
Name: ${R.name} | ${[R.contact.location, R.contact.phone, R.contact.email].filter(Boolean).join(' | ')}
Summary: ${R.summary}
Skills: ${R.skills.join(', ')}
${P.jobs.map((j, i) => `[job ${i}] ${j.title} — ${j.employer}, ${j.location} (${[j.start, j.end].filter(Boolean).join(' – ')})${vjob(v, j.id).show ? '' : ' [not on this resume]'}\n${(R.jobs.concat(R.additional.jobs).find(x => x.id === j.id) || { duties: [] }).duties.map(d => '  - ' + d).join('\n')}`).join('\n')}
Education: ${R.education.map(e => [e.program, e.institution].filter(Boolean).join(', ')).join('; ') || '(none)'}
Certifications: ${R.certs.map(c => c.name).join('; ') || '(none)'}
${v.letter.show ? 'COVER LETTER:\n' + R.letter.paragraphs.join('\n\n') + '\n' : ''}${hist ? '\nCONVERSATION SO FAR:\n' + hist : ''}
USER: ${msg}`;
}

/* ---------- making requests ---------- */
function parseLoose(t) {
  t = String(t || '').replace(/```(?:json)?/gi, '').replace(/[“”]/g, '"').trim();
  const a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a < 0 || b <= a) throw new Error('No JSON found');
  const j = t.slice(a, b + 1);
  try { return JSON.parse(j); } catch (e) { return JSON.parse(j.replace(/,\s*([}\]])/g, '$1')); }
}
let pmResolve = null, pmReject = null;
function pasteAsk(prompt, title) {
  return new Promise((ok, no) => {
    pmResolve = ok; pmReject = no;
    $('#pmTitle').textContent = title || 'AI step'; $('#pmPrompt').value = prompt; $('#pmAnswer').value = ''; $('#pmStatus').textContent = ''; $('#pmCopied').textContent = '';
    $('#pmUsage').innerHTML = `<b>If the AI says you've reached a limit:</b> your work here is kept. Click Cancel, wait for the reset, then try the step again. ${usageNote()}`;
    $('#pasteModal').classList.remove('hide'); $('#pmCopy').focus();
  });
}
$('#pmCopy').onclick = async () => { try { await navigator.clipboard.writeText($('#pmPrompt').value); $('#pmCopied').textContent = 'Copied. Now paste it into your AI chat.'; } catch (e) { $('#pmCopied').textContent = 'Copy was blocked. Open "See the prompt" below and copy it by hand.'; } };
$('#pmUse').onclick = () => { try { const v = parseLoose($('#pmAnswer').value); $('#pasteModal').classList.add('hide'); const f = pmResolve; pmResolve = pmReject = null; f && f(v); } catch (e) { $('#pmStatus').className = 'status err'; $('#pmStatus').textContent = (/limit|try again later|upgrade|too many/i.test($('#pmAnswer').value) ? 'It looks like the AI hit a usage limit. Click Cancel, wait for it to reset, then try again. ' : '') + 'That answer doesn\'t look complete. Make sure you copied the whole reply. If it stopped partway, type "continue" in the AI chat and paste both parts together.'; } };
$('#pmCancel').onclick = () => { $('#pasteModal').classList.add('hide'); const f = pmReject; pmResolve = pmReject = null; f && f(new Error('Cancelled.')); };
async function ask(prompt, opts) {
  if (!sample) return pasteAsk(prompt + '\n\nReply with only the JSON object, nothing before or after it.', (opts || {}).title);
  const o = Object.assign({ modelTier: 'default' }, opts || {}, { model: 'claude-sonnet-5-5' }); delete o.title;
  try { return await sample.json(prompt, o); }
  catch (e) { if (e && e.code === 'rate_limited') throw new Error('Claude is busy or you\'ve reached your usage limit for now. Your work here is kept. Check Settings > Usage in Claude for when it resets, then try again.'); if (e && e.code === 'not_granted') throw new Error('Claude access was not allowed for this page.'); throw new Error((e && e.message) || 'Claude could not finish.'); }
}
