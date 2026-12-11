// Parses /content into one bundle, validates it and writes a content report.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const C = (p) => path.join(root, 'content', p);
const errors = []; const warnings = [];
const exam = JSON.parse(fs.readFileSync(C('exam.json'), 'utf8'));
const REQUIRED = ['Simple', 'Detailed', 'Key facts', 'Compare', 'Mnemonics', 'Confusions', 'Traps', 'Current link', 'Quick sheet', 'Flashcards'];
const GENERATED = { M2: true, M3: true, M4: true }; // topics whose practice questions are generated in the app
const FEED = { C1: true, C2: true, C3: true }; // taught through the current-affairs feed
const MIN_Q = 15;

function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function shuffleSeeded(arr, seed) { const a = arr.slice(); let s = seed || 1; for (let i = a.length - 1; i > 0; i--) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }

const topics = fs.readFileSync(C('syllabus.txt'), 'utf8').split('\n').filter((l) => l.trim() && !l.startsWith('#')).map((l) => {
  const p = l.split(' | ').map((x) => x.trim());
  if (p.length < 7) errors.push('syllabus line malformed: ' + l.slice(0, 40));
  if (!exam.subjects[p[1]]) errors.push('unknown subject ' + p[1]);
  return { id: p[0], subject: p[1], title: p[2], te: p[3], official: p[4], hours: Number(p[5]), priority: Number(p[6]), prereq: (p[7] || '').split(',').map((x) => x.trim()).filter(Boolean), lesson: null };
});
const ids = new Set(topics.map((t) => t.id));
if (ids.size !== topics.length) errors.push('duplicate topic ids');
for (const t of topics) for (const p of t.prereq) if (!ids.has(p)) errors.push(`${t.id}: unknown prerequisite ${p}`);

function parseLesson(id) {
  const f = C(`lessons/${id}.md`);
  if (!fs.existsSync(f)) return null;
  const sections = {}; let cur = null;
  for (const line of fs.readFileSync(f, 'utf8').split('\n')) {
    const m = line.match(/^## (.+)$/);
    if (m) { cur = m[1].trim(); sections[cur] = []; } else if (cur) sections[cur].push(line);
  }
  for (const k of Object.keys(sections)) sections[k] = sections[k].join('\n').trim();
  for (const r of REQUIRED) if (!sections[r]) errors.push(`${id}: lesson section missing: ${r}`);
  const pairs = (s) => (s || '').split('\n').map((l) => l.replace(/^- /, '').split(' :: ').map((x) => x.trim())).filter((p) => p.length === 2 && p[0] && p[1]);
  const flashcards = pairs(sections['Flashcards']); const telugu = pairs(sections['Telugu']);
  delete sections['Flashcards']; delete sections['Telugu'];
  if (flashcards.length < 5) errors.push(`${id}: fewer than 5 flashcards`);
  const words = Object.values(sections).join(' ').split(/\s+/).length;
  if (words < 350) warnings.push(`${id}: lesson is short (${words} words)`);
  return { sections, flashcards, telugu, words };
}

const questions = [];
function parseQuestions(id) {
  const f = C(`questions/${id}.txt`);
  if (!fs.existsSync(f)) return 0;
  const blocks = fs.readFileSync(f, 'utf8').split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  blocks.forEach((b, i) => {
    const lines = b.split('\n').map((l) => l.trim());
    const qid = `${id}-${String(i + 1).padStart(2, '0')}`;
    const concept = (lines.find((l) => l.startsWith('@ ')) || '').slice(2);
    const correct = lines.filter((l) => l.startsWith('* ')).map((l) => l.slice(2));
    const wrong = lines.filter((l) => l.startsWith('- ')).map((l) => { const [o, w] = l.slice(2).split(' ~ '); return { o: (o || '').trim(), w: (w || '').trim() }; });
    const exp = (lines.find((l) => l.startsWith('= ')) || '').slice(2);
    const q = lines.filter((l) => !/^(@ |\* |- |= )/.test(l)).join('\n');
    if (!concept || !q || correct.length !== 1 || wrong.length !== 3 || !exp) { errors.push(`${qid}: malformed question`); return; }
    if (wrong.some((w) => !w.w)) errors.push(`${qid}: a distractor has no explanation`);
    const opts = shuffleSeeded([{ o: correct[0], w: exp, ok: true }, ...wrong.map((w) => ({ ...w, ok: false }))], hash(qid));
    if (new Set(opts.map((o) => o.o.toLowerCase())).size !== 4) errors.push(`${qid}: duplicate options`);
    questions.push({ id: qid, topic: id, kind: 'practice', concept, q, options: opts.map((o) => o.o), answer: opts.findIndex((o) => o.ok), exp, why: opts.map((o) => o.w) });
  });
  return blocks.length;
}

const report = [];
for (const t of topics) {
  t.lesson = parseLesson(t.id);
  const n = parseQuestions(t.id);
  t.generated = !!GENERATED[t.id]; t.feed = !!FEED[t.id];
  report.push({ id: t.id, title: t.title, subject: t.subject, lesson: !!t.lesson || t.feed, words: t.lesson ? t.lesson.words : 0, questions: n, generated: t.generated });
}

// current affairs
const AP = /andhra|\bAP\b|amaravati|visakhapatnam|vizag|tirupati|polavaram|bhogapuram|kuppam|godavari|vijayawada|nethanna|talliki|divyang shakti|molla|prabhala|veligonda|ramayapatnam|dugarajapatnam|quantum valley|jyothi yarraji|ssaat|penukonda|alluri|mee intiki|annadata|yogandhra|duggirala|INS Dega/i;
const INTL = /nepal|japan|fifa|nobel|opec|g7|g20|cop31|hungary|bulgaria|euro area|united nations international year|court of justice|booker|artemis|world environment day|islamabad|mecca|oscars|academy awards|us open|wimbledon|french open|bangladesh|iran/i;
const ca = { meta: JSON.parse(fs.readFileSync(C('ca/meta.json'), 'utf8')), months: [] };
let caItems = 0, caNoUrl = 0;
for (const f of fs.readdirSync(C('ca')).filter((x) => /^\d{4}-\d{2}\.json$/.test(x)).sort()) {
  const m = JSON.parse(fs.readFileSync(C('ca/' + f), 'utf8'));
  for (const it of m.items) { caItems++; if (!it.url) caNoUrl++; if (!it.headline || !it.facts || !it.status) errors.push(`${it.id}: incomplete current affairs item`); }
  m.mcqs.forEach((q, i) => {
    const qid = `CAQ-${m.month}-${String(i + 1).padStart(2, '0')}`;
    if (q.options.length !== 4 || q.answer < 0 || q.answer > 3) errors.push(`${qid}: bad options`);
    const text = q.q + ' ' + q.options.join(' ') + ' ' + q.exp;
    const topic = AP.test(text) ? 'C3' : INTL.test(text) ? 'C1' : 'C2';
    questions.push({ id: qid, topic, kind: 'current', concept: 'Current affairs ' + m.month, q: q.q, options: q.options, answer: q.answer, exp: q.exp, why: null, month: m.month });
  });
  ca.months.push({ month: m.month, items: m.items, revise: m.revise });
}

// previous-year papers: transcribed from scans of the real booklets; answers are not from an official key
const PAPERS = { 2024: ['Screening Test, 25 February 2024 (series A)', '2024'], 2019: ['Screening Test, 5 May 2019 (series C)', '2019'], 2017: ['Screening Test, 26 February 2017 (series A)', '2017'] };
const pyq = { papers: [], unkeyed: [] };
const pyqDir = C('pyq');
if (fs.existsSync(pyqDir)) for (const [year, [label, short]] of Object.entries(PAPERS)) {
  const files = fs.readdirSync(pyqDir).filter((f) => f.startsWith(year) && f.endsWith('.json')).sort(); if (!files.length) continue;
  const byNo = new Map(); const skipped = new Map();
  for (const f of files) { const d = JSON.parse(fs.readFileSync(path.join(pyqDir, f), 'utf8')); for (const q of d.questions || []) if (Number.isInteger(q.no) && !byNo.has(q.no)) byNo.set(q.no, q); for (const k of d.skipped || []) skipped.set(k.no, k.reason); }
  let keyed = 0, unkeyed = 0;
  for (const q of [...byNo.values()].sort((a, b) => a.no - b.no)) {
    const ok = typeof q.q === 'string' && q.q.trim().length > 8 && Array.isArray(q.options) && q.options.length === 4 && q.options.every((o) => typeof o === 'string' && o.trim()) && new Set(q.options.map((o) => o.trim().toLowerCase())).size === 4;
    if (!ok) { skipped.set(q.no, 'could not be transcribed cleanly'); continue; }
    const topic = ids.has(q.topic) ? q.topic : null;
    if (!topic) { warnings.push(`PYQ ${year} Q${q.no}: unknown topic ${q.topic}`); }
    const off = q.official; const L = (i) => `option ${i + 1}`;
    if (off === 'deleted') { unkeyed++; pyq.unkeyed.push({ paper: year, no: q.no, q: q.q.trim(), options: q.options.map((o) => o.trim()), why: 'APPSC deleted this question in its final key.' }); }
    else if (Array.isArray(off)) { unkeyed++; pyq.unkeyed.push({ paper: year, no: q.no, q: q.q.trim(), options: q.options.map((o) => o.trim()), why: `APPSC accepted more than one answer in its final key: ${off.map(L).join(' and ')}.` }); }
    else if (Number.isInteger(off) && off >= 0 && off < 4 && topic) { keyed++; const note = (q.exp || '').trim(); questions.push({ id: `PYQ-${year}-${String(q.no).padStart(3, '0')}`, topic, kind: 'pyq', concept: `${short} paper, Q${q.no}`, src: `APPSC Group 2 ${short} Screening Test, Q${q.no}`, year: Number(year), paper: year, official: true, q: q.q.trim(), options: q.options.map((o) => o.trim()), answer: off, exp: `Official APPSC final key: ${L(off)}.${note ? ' Explanation written for this app: ' + note : ''}`, why: null, stale: /^C[123]$/.test(topic) }); }
    else { unkeyed++; pyq.unkeyed.push({ paper: year, no: q.no, q: q.q.trim(), options: q.options.map((o) => o.trim()), why: 'No official key could be matched to this question.' }); }
  }
  pyq.papers.push({ id: year, label, short, total: 150, keyed, unkeyed, skipped: 150 - keyed - unkeyed });
}

// duplicates and contradictory keys
const seen = new Map(); const dropped = new Set();
for (const q of questions) {
  const k = (q.q + ' | ' + q.options.slice().sort().join(' | ')).toLowerCase().replace(/[^a-z0-9|]+/g, ' ').trim();
  if (q.kind !== 'pyq') { if (seen.has(k)) { warnings.push(`duplicate question text dropped: ${q.id} (same as ${seen.get(k)})`); dropped.add(q.id); } else seen.set(k, q.id); }
  if (!(q.answer >= 0 && q.answer < 4)) errors.push(`${q.id}: answer index invalid`);
}
for (let i = questions.length - 1; i >= 0; i--) if (dropped.has(questions[i].id)) questions.splice(i, 1);
const count = (tid) => questions.filter((q) => q.topic === tid && !q.stale).length;
for (const r of report) r.bank = count(r.id);

const body = { exam, topics, questions, ca, pyq };
const version = crypto.createHash('sha1').update(JSON.stringify(body)).digest('hex').slice(0, 12);
let builtAt = new Date().toISOString();
try { const prev = JSON.parse(fs.readFileSync(path.join(root, 'content-dist/version.json'), 'utf8')); if (prev.version === version) builtAt = prev.builtAt; } catch { /* first build */ }
const bundle = { version, builtAt, ...body };
fs.mkdirSync(path.join(root, 'src/generated'), { recursive: true });
fs.mkdirSync(path.join(root, 'content-dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'src/generated/bundle.json'), JSON.stringify(bundle));
fs.writeFileSync(path.join(root, 'content-dist/bundle.json'), JSON.stringify(bundle));
fs.writeFileSync(path.join(root, 'content-dist/version.json'), JSON.stringify({ version, builtAt: bundle.builtAt }));

const adequate = (r) => r.generated || r.bank >= MIN_Q;
const complete = report.filter((r) => r.lesson && adequate(r));
const lines = ['# Content validation report', '', `Bundle version \`${version}\`. Generated by \`npm run content\`.`, '',
  `- Official syllabus topics mapped: **${topics.length}**`,
  `- Topics with a lesson: **${report.filter((r) => r.lesson).length}**`,
  `- Topics with adequate practice (>= ${MIN_Q} questions, or generated in-app): **${report.filter(adequate).length}**`,
  `- Topics complete (lesson + adequate practice): **${complete.length}**`,
  `- Topics still pending: **${topics.length - complete.length}**`,
  `- Hand-written practice questions with validated keys and per-option explanations: **${questions.filter((q) => q.kind === 'practice').length}**`,
  `- Current-affairs questions: **${questions.filter((q) => q.kind === 'current').length}**`,
  `- Previous-year questions (text transcribed from real booklets; answers from the APPSC final keys supplied on 2026-12-11): **${questions.filter((q) => q.kind === 'pyq').length}** usable${pyq.papers.map((p) => `; ${p.short}: ${p.keyed} usable, ${p.unkeyed} deleted or multi-answer in the official key, ${p.skipped} not transcribed`).join('')}`,
  `- Current-affairs entries: **${caItems}**, without a source URL: **${caNoUrl}**`,
  `- Exam facts: ${exam.verificationNote}`, '',
  '| Topic | Subject | Lesson | Words | Bank | Status |', '| --- | --- | --- | --- | --- | --- |',
  ...report.map((r) => `| ${r.id} ${r.title} | ${r.subject} | ${r.lesson ? 'yes' : 'no'} | ${r.words || (r.lesson ? 'feed' : 0)} | ${r.generated ? 'generated' : r.bank} | ${r.lesson && adequate(r) ? 'complete' : 'PENDING'} |`), '',
  '## Warnings', ...(warnings.length ? warnings.map((w) => '- ' + w) : ['- none']), '', '## Errors', ...(errors.length ? errors.map((e) => '- ' + e) : ['- none']), ''];
fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
fs.writeFileSync(path.join(root, 'docs/CONTENT_REPORT.md'), lines.join('\n'));
console.log(`content: ${topics.length} topics, ${complete.length} complete, ${questions.length} questions, ${caItems} CA items, version ${version}`);
if (warnings.length) console.log('warnings:', warnings.length);
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
