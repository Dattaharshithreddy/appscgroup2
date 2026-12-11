import type { ActiveTest, Question, State, TestResult, Paper } from './types';
import { B, bankFor, subjectOf, question, topic } from './content';
import { generate, hasGenerator, rng } from './generators';
import { score, reviewQuestion, isOpenMistake } from './scoring';
import { getState, setState } from './store';
import { today } from './content';
const seedOf = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
export function sample<T>(arr: T[], n: number, seed: number): T[] { const a = arr.slice(); const r = rng(seed); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n); }
/** Questions for one topic: the written bank first, generated questions to fill for mental-ability topics. */
export function topicQuestions(tid: string, n: number, seed: number): Question[] {
  const bank = sample(bankFor(tid), n, seed); if (bank.length >= n || !hasGenerator(tid)) return bank;
  return [...bank, ...generate(tid, n - bank.length, seed)];
}
export function subjectPool(sub: string, n: number, seed: number): Question[] {
  const ts = B.topics.filter((t) => t.subject === sub); const written = ts.flatMap((t) => bankFor(t.id)); const gens = ts.filter((t) => hasGenerator(t.id));
  if (!gens.length) return sample(written, n, seed);
  const w = sample(written, Math.min(written.length, Math.ceil(n / 2)), seed); const per = Math.ceil((n - w.length) / gens.length);
  return [...w, ...gens.flatMap((t, i) => generate(t.id, per, seed + i + 1))].slice(0, n);
}
export const subjectCapacity = (sub: string) => { const ts = B.topics.filter((t) => t.subject === sub); return ts.some((t) => hasGenerator(t.id)) ? Infinity : ts.reduce((s, t) => s + bankFor(t.id).length, 0); };
export function paperStatus(p: Paper) { const short = p.sections.map((s) => ({ subject: s.subject, need: s.questions, have: Math.min(s.questions, subjectCapacity(s.subject)) })); return { short, ready: short.every((x) => x.have >= x.need), missing: short.reduce((a, x) => a + (x.need - x.have), 0) }; }
export function allPapers(): Paper[] { return B.exam.stages.flatMap((s) => s.papers); }
function make(kind: string, title: string, questions: Question[], opts: Partial<ActiveTest> = {}): ActiveTest {
  const n = questions.length; const seconds = opts.seconds ?? n * 60;
  return { id: `${kind}-${Date.now()}`, kind, title, startedAt: Date.now(), seconds, left: seconds, mode: 'exam', negative: 1 / 3, questions, answers: Array(n).fill(-1), flags: Array(n).fill(false), conf: Array(n).fill(0), spent: Array(n).fill(0), idx: 0, timed: true, ...opts };
}
export const builders = {
  topic: (tid: string, n = 15, mode: 'exam' | 'practice' = 'practice') => make('topic', `${tid}: ${topic(tid)?.title ?? ''}`, topicQuestions(tid, n, Date.now()), { mode, timed: mode === 'exam' }),
  subject: (sub: string, n = 30) => make('subject', `Subject test: ${B.exam.subjects[sub]?.name ?? sub}`, subjectPool(sub, n, Date.now())),
  mixed: (n = 25) => { const subs = ['H', 'G', 'S', 'C', 'M']; const per = Math.ceil(n / subs.length); return make('mixed', 'Mixed test: Screening subjects', subs.flatMap((s, i) => subjectPool(s, per, Date.now() + i)).slice(0, n)); },
  ca: (month: string) => make('ca', `Current affairs test: ${month}`, B.questions.filter((q) => q.kind === 'current' && q.month === month)),
  caAll: (n = 30) => make('ca', 'Current affairs test: all months', sample(B.questions.filter((q) => q.kind === 'current'), n, Date.now())),
  daily: (date = today()) => { const seed = seedOf(date); const subs = ['H', 'G', 'S', 'C', 'M']; return make('daily', `Daily quiz: ${date}`, subs.flatMap((s, i) => subjectPool(s, 2, seed + i * 7)), { seconds: 600, id: `daily-${date}` }); },
  weekly: () => { const seed = seedOf('w' + today()); return make('weekly', 'Weekly test', ['H', 'G', 'S', 'C', 'M'].flatMap((s, i) => subjectPool(s, 10, seed + i)), { seconds: 3000 }); },
  paper: (p: Paper, no: number) => make('mock', `${p.id === 'SCR' ? 'Screening' : p.id === 'P1' ? 'Mains Paper I' : p.id === 'P2' ? 'Mains Paper II' : p.id} mock ${no}`, p.sections.flatMap((s, i) => subjectPool(s.subject, s.questions, seedOf(p.id + no) + i)), { seconds: p.minutes * 60, negative: p.negative, paper: p.id }),
  pyq: (paperId: string) => { const p = B.pyq.papers.find((x) => x.id === paperId); const qs = B.questions.filter((q) => q.kind === 'pyq' && q.paper === paperId); return make('pyq', `Previous paper: ${p?.short ?? paperId}`, qs, { seconds: qs.length * 60 }); },
  cptA: () => make('cpt', 'CPT Part A practice: computer basics', sample(bankFor('CP1'), 15, Date.now()), { seconds: 900, negative: 0 }),
  mistakes: (n = 20) => { const s = getState(); const ids = Object.entries(s.qs).filter(([, v]) => isOpenMistake(v)).sort((a, b) => a[1].due - b[1].due).map(([id]) => id); const qs = ids.map((id) => question(id) ?? s.genq[id]).filter(Boolean).slice(0, n) as Question[]; return make('mistakes', 'Mistake notebook retest', qs, { mode: 'practice', timed: false }); },
  due: (n = 20) => { const s = getState(); const now = Date.now(); const ids = Object.entries(s.qs).filter(([, v]) => v.due <= now && v.iv < 5).sort((a, b) => a[1].due - b[1].due).map(([id]) => id); const qs = ids.map((id) => question(id) ?? s.genq[id]).filter(Boolean).slice(0, n) as Question[]; return make('review', 'Spaced revision: questions due today', qs, { mode: 'practice', timed: false }); },
  weak: (tids: string[], n = 20) => { const per = Math.ceil(n / Math.max(1, tids.length)); return make('weak', 'Weak-topic training', tids.flatMap((t, i) => topicQuestions(t, per, Date.now() + i)).slice(0, n), { mode: 'practice', timed: false }); },
};
export function start(t: ActiveTest): boolean { if (!t.questions.length) return false; setState((s) => { s.active = t; }); return true; }
/** Scores the active test, updates revision schedules and the mistake notebook, and stores the result. */
export function finish(a: ActiveTest, now = Date.now()): TestResult {
  const sc = score(a.questions, a.answers, a.negative, subjectOf);
  const res: TestResult = { id: a.id.startsWith('daily-') ? a.id : `${a.kind}-${now}`, kind: a.kind, title: a.title, ts: now, secs: a.seconds - a.left, marks: sc.marks, max: sc.max, correct: sc.correct, wrong: sc.wrong, blank: sc.blank, negative: sc.negative, bySubject: sc.bySubject, byTopic: sc.byTopic, questions: a.questions, answers: a.answers };
  setState((s: State) => {
    const qs = { ...s.qs }; const genq = { ...s.genq }; const attempts = s.attempts.slice();
    a.questions.forEach((q, i) => { const ch = a.answers[i]; if (ch < 0) return; const ok = ch === q.answer; qs[q.id] = reviewQuestion(qs[q.id], ok, ch, now); attempts.push({ q: q.id, t: q.topic, ok, ch, s: a.spent[i] || 0, cf: a.conf[i] || 0, ts: now }); if (q.kind === 'generated') { if (!ok) genq[q.id] = q; else if (qs[q.id].streak >= 2) delete genq[q.id]; } });
    s.qs = qs; s.genq = genq; s.attempts = attempts.slice(-6000);
    const tests = [res, ...s.tests.filter((t) => t.id !== res.id)].slice(0, 60).map((t, i) => (i < 8 ? t : { ...t, questions: [], answers: [] }));
    s.tests = tests; s.active = null; s.streakDays = { ...s.streakDays, [today()]: true };
    if (a.kind === 'daily') s.planDone = { ...s.planDone };
  });
  return res;
}
export interface TopicAcc { topic: string; n: number; ok: number; acc: number; secs: number }
export function accuracy(s: State): { topics: TopicAcc[]; subjects: Record<string, { n: number; ok: number }>; total: { n: number; ok: number }; guess: { n: number; ok: number }; avgSecs: number } {
  const m: Record<string, TopicAcc> = {}; const subjects: Record<string, { n: number; ok: number }> = {}; const total = { n: 0, ok: 0 }, guess = { n: 0, ok: 0 }; let secs = 0;
  for (const a of s.attempts) { const t = (m[a.t] ||= { topic: a.t, n: 0, ok: 0, acc: 0, secs: 0 }); t.n++; t.secs += a.s; if (a.ok) t.ok++; const sub = (subjects[subjectOf(a.t)] ||= { n: 0, ok: 0 }); sub.n++; if (a.ok) sub.ok++; total.n++; if (a.ok) total.ok++; secs += a.s; if (a.cf === 1) { guess.n++; if (a.ok) guess.ok++; } }
  const topics = Object.values(m).map((t) => ({ ...t, acc: t.ok / t.n })).sort((a, b) => a.acc - b.acc);
  return { topics, subjects, total, guess, avgSecs: total.n ? secs / total.n : 0 };
}
/** Weak topics: at least five answers and under 60% correct, worst first. */
export const weakTopics = (s: State) => accuracy(s).topics.filter((t) => t.n >= 5 && t.acc < 0.6);
