import { describe, it, expect } from 'vitest';
import { score, reviewQuestion, reviewCard, isOpenMistake, DAY } from '../src/lib/scoring';
import { basePlan, livePlan, orderTopics } from '../src/lib/planner';
import { generate } from '../src/lib/generators';
import { evalFormula } from '../src/lib/formula';
import { B, bankFor, topicStatus, syncContent, subjectOf } from '../src/lib/content';
import { migrate, defaultProfile, getState, VERSION } from '../src/lib/store';
import { builders, finish, paperStatus, allPapers, weakTopics } from '../src/lib/tests';
import { search } from '../src/lib/search';
import type { Question } from '../src/lib/types';
const q = (id: string, topic: string, answer: number): Question => ({ id, topic, kind: 'practice', concept: 'c', q: id, options: ['a', 'b', 'c', 'd'], answer, exp: 'e', why: null });

describe('scoring and negative marking', () => {
  const qs = [q('1', 'H1', 0), q('2', 'H1', 1), q('3', 'G1', 2), q('4', 'G1', 3), q('5', 'M1', 0), q('6', 'M1', 0)];
  it('deducts one third of a mark for each wrong answer and nothing for blanks', () => {
    const s = score(qs, [0, 1, 0, 0, 1, -1], 1 / 3, (t) => t[0]);
    expect([s.correct, s.wrong, s.blank]).toEqual([2, 3, 1]); expect(s.negative).toBe(1); expect(s.marks).toBe(1); expect(s.max).toBe(6);
    expect(s.bySubject.H).toEqual([2, 0, 0]); expect(s.bySubject.G).toEqual([0, 2, 0]); expect(s.bySubject.M).toEqual([0, 1, 1]);
  });
  it('rounds to two decimals and can go below zero', () => { expect(score(qs, [1, 0, -1, -1, -1, -1], 1 / 3, (t) => t).marks).toBe(-0.67); expect(score(qs, [0, 0, -1, -1, -1, -1], 1 / 3, (t) => t).marks).toBe(0.67); });
  it('applies no penalty when the paper has none', () => { expect(score(qs, [1, 1, 1, 1, 1, 1], 0, (t) => t).marks).toBe(1); });
  it('150 questions: 90 right, 45 wrong, 15 blank gives 75', () => { const big = Array.from({ length: 150 }, (_, i) => q('b' + i, 'H1', 0)); const ans = big.map((_, i) => (i < 90 ? 0 : i < 135 ? 1 : -1)); expect(score(big, ans, 1 / 3, (t) => t).marks).toBe(75); });
});

describe('spaced repetition', () => {
  it('follows the gaps 1, 3, 7, 14, 30 days on correct answers', () => { let s = undefined as any; const gaps = []; for (let i = 0; i < 6; i++) { s = reviewQuestion(s, true, 0, 0); gaps.push(s.due / DAY); } expect(gaps).toEqual([1, 3, 7, 14, 30, 30]); });
  it('brings a wrong answer back the same day and resets progress', () => { let s = reviewQuestion(undefined, true, 0, 0); s = reviewQuestion(s, true, 0, 0); s = reviewQuestion(s, false, 2, 500); expect(s.due).toBe(500); expect(s.iv).toBe(0); expect(s.streak).toBe(0); expect(s.wrong).toBe(1); expect(s.ch).toBe(2); });
  it('keeps a mistake open until two correct answers in a row', () => { let s = reviewQuestion(undefined, false, 1, 0); expect(isOpenMistake(s)).toBe(true); s = reviewQuestion(s, true, 0, 0); expect(isOpenMistake(s)).toBe(true); s = reviewQuestion(s, true, 0, 0); expect(isOpenMistake(s)).toBe(false); });
  it('schedules flashcards the same way', () => { let c = reviewCard(undefined, true, 0); expect(c.due).toBe(DAY); c = reviewCard(c, false, 99); expect(c.due).toBe(99); });
});

describe('60-day planner', () => {
  const p = { ...defaultProfile(), start: '2026-12-10', hours: 3 };
  const plan = basePlan(p, B.topics);
  it('has 60 days in three phases 1-25, 26-42, 43-60', () => { expect(plan.length).toBe(60); expect(plan[24].phase).toBe(1); expect(plan[25].phase).toBe(2); expect(plan[41].phase).toBe(2); expect(plan[42].phase).toBe(3); expect(plan[59].date).toBe('2027-02-07'); });
  it('schedules every Screening topic for learning in phase 1, prerequisites first', () => { const learn = plan.flatMap((d) => d.sessions.filter((s) => s.type === 'learn').map((s) => ({ t: s.topic!, d: d.day }))); const want = B.topics.filter((t) => 'HGSM'.includes(t.subject)); for (const t of want) expect(learn.some((l) => l.t === t.id), t.id).toBe(true); expect(Math.max(...learn.map((l) => l.d))).toBeLessThanOrEqual(25);
    const first = (id: string) => Math.min(...learn.filter((l) => l.t === id).map((l) => l.d)); for (const t of want) for (const pre of t.prereq) if (want.some((w) => w.id === pre)) expect(first(pre)).toBeLessThanOrEqual(first(t.id)); });
  it('gives every day current affairs and a daily quiz, and has unique session ids', () => { for (const d of plan) { expect(d.sessions[0].type).toBe('ca'); expect(d.sessions[1].type).toBe('quiz'); } const ids = plan.flatMap((d) => d.sessions.map((s) => s.id)); expect(new Set(ids).size).toBe(ids.length); });
  it('places six full mocks in phase 3', () => { expect(plan.flatMap((d) => d.sessions).filter((s) => s.type === 'mock').length).toBe(6); });
  it('skips learning for covered topics and for a Mains-inclusive plan adds Mains topics', () => { const c = basePlan({ ...p, covered: ['H1'] }, B.topics); expect(c.flatMap((d) => d.sessions).some((s) => s.id.startsWith('L-H1-'))).toBe(false); const all = basePlan({ ...p, focus: 'ALL' }, B.topics); expect(all.flatMap((d) => d.sessions).some((s) => s.topic === 'IC1')).toBe(true); });
  it('moves missed learning sessions to today and keeps done ones in place', () => { const day1 = plan[0].sessions.filter((s) => s.type === 'learn'); const done = { [day1[0].id]: true }; const live = livePlan(p, B.topics, done, '2026-12-13');
    expect(live.today).toBe(4); const missed = plan.slice(0, 3).flatMap((d) => d.sessions).filter((s) => s.type === 'learn' && !done[s.id]); expect(live.carried).toBe(missed.length);
    expect(live.days[0].sessions.some((s) => s.id === day1[0].id)).toBe(true); const future = live.days.slice(3).flatMap((d) => d.sessions); for (const m of missed) expect(future.filter((s) => s.id === m.id).length).toBe(1); expect(live.days.slice(0, 3).flatMap((d) => d.sessions).some((s) => s.type === 'learn' && !done[s.id])).toBe(false); });
  it('orders topics deterministically', () => { expect(orderTopics(B.topics).map((t) => t.id)).toEqual(orderTopics(B.topics).map((t) => t.id)); });
});

describe('generated questions', () => {
  for (const tid of ['M2', 'M3', 'M4']) it(`${tid}: 300 questions all have four distinct options and a valid key`, () => { const qs = generate(tid, 300, 12345); expect(qs.length).toBe(300); for (const x of qs) { expect(x.options.length).toBe(4); expect(new Set(x.options).size).toBe(4); expect(x.answer).toBeGreaterThanOrEqual(0); expect(x.answer).toBeLessThan(4); expect(x.exp.length).toBeGreaterThan(10); expect(x.kind).toBe('generated'); expect(x.q).not.toMatch(/NaN|undefined|Infinity/); expect(x.options.join()).not.toMatch(/NaN|undefined|Infinity/); } });
  it('is reproducible for a seed', () => { expect(generate('M3', 5, 7).map((x) => x.q)).toEqual(generate('M3', 5, 7).map((x) => x.q)); });
  it('computes known answers correctly', () => { const all = generate('M3', 400, 99); const si = all.find((x) => x.concept === 'Simple interest')!; const m = si.q.match(/Rs (\d+) at (\d+)% a year for (\d+) years/)!; expect(si.options[si.answer]).toBe(`Rs ${(+m[1] * +m[2] * +m[3]) / 100}`);
    const tw = all.find((x) => x.concept === 'Time and work')!; const w = tw.q.match(/in (\d+) days and B in (\d+) days/)!; expect(si && tw.options[tw.answer]).toBe(`${(+w[1] * +w[2]) / (+w[1] + +w[2])} days`); });
});

describe('spreadsheet formulas', () => {
  const g = [['Item', 'Qty', 'Price'], ['Pens', 12, 10], ['Books', 5, 60], ['Bags', 3, 450], ['Files', 20, 15], ['Maps', 8, 35]];
  it('evaluates functions, ranges and arithmetic', () => { expect(evalFormula('=SUM(B2:B6)', g)).toBe(48); expect(evalFormula('=average(c2:c6)', g)).toBe(114); expect(evalFormula('=MAX(C2:C6)-MIN(C2:C6)', g)).toBe(440); expect(evalFormula('=B3*C3+B4*C4', g)).toBe(1650); expect(evalFormula('=COUNT(A1:C6)', g)).toBe(10); expect(evalFormula('=IF(B5>10,"Bulk","Retail")', g)).toBe('BULK'); expect(evalFormula('=(2+3)*4', g)).toBe(20); expect(evalFormula('=ROUND(10/3,2)', g)).toBe(3.33); });
  it('reports errors instead of guessing', () => { expect(() => evalFormula('SUM(B2:B6)', g)).toThrow(); expect(() => evalFormula('=B2/0', g)).toThrow('#DIV/0!'); expect(() => evalFormula('=FOO(1)', g)).toThrow(); expect(() => evalFormula('=B2:B6', g)).toThrow(); expect(() => evalFormula('=Z99', g)).toThrow(); });
});

describe('content integrity', () => {
  it('has 47 mapped topics and unique question ids', () => { expect(B.topics.length).toBe(47); expect(new Set(B.questions.map((x) => x.id)).size).toBe(B.questions.length); });
  it('every question has four distinct options, a valid key and an explanation', () => { for (const x of B.questions) { expect(x.options.length, x.id).toBe(4); expect(new Set(x.options.map((o) => o.toLowerCase())).size, x.id).toBe(4); expect(x.answer >= 0 && x.answer < 4, x.id).toBe(true); expect(x.exp.length, x.id).toBeGreaterThan(5); expect(B.topics.some((t) => t.id === x.topic), x.id).toBe(true); } });
  it('labels a question as previous-year only when it comes from an imported paper, with its year and number', () => { const years = B.pyq.papers.map((p) => p.id); for (const x of B.questions.filter((y) => y.kind === 'pyq')) { expect(years).toContain(x.paper); expect(x.src).toMatch(/Screening Test, Q\d+$/); expect(x.id).toMatch(/^PYQ-\d{4}-\d{3}$/); } for (const x of B.questions.filter((y) => y.kind !== 'pyq')) expect(x.src).toBeUndefined(); for (const p of B.pyq.papers) expect(p.keyed + p.unkeyed + p.skipped).toBe(150); });
  it('written practice questions explain every wrong option', () => { for (const x of B.questions.filter((y) => y.kind === 'practice')) { expect(x.why!.length).toBe(4); x.why!.forEach((w) => expect(w.length, x.id).toBeGreaterThan(3)); } });
  it('a topic counts as complete only with a lesson and enough practice', () => { for (const t of B.topics) { const st = topicStatus(t); if (st.complete) { expect(!!t.lesson || !!t.feed).toBe(true); expect(t.generated || bankFor(t.id).length >= 15).toBe(true); } } const fake = { ...B.topics[0], id: 'ZZ9', lesson: null, feed: false, generated: false }; expect(topicStatus(fake as any).complete).toBe(false); });
  it('every lesson has all teaching sections and at least five flashcards', () => { for (const t of B.topics.filter((x) => x.lesson)) { for (const s of ['Simple', 'Detailed', 'Key facts', 'Compare', 'Mnemonics', 'Confusions', 'Traps', 'Current link', 'Quick sheet']) expect(t.lesson!.sections[s]?.length, `${t.id} ${s}`).toBeGreaterThan(20); expect(t.lesson!.flashcards.length).toBeGreaterThanOrEqual(5); } });
  it('current-affairs entries carry a status, and almost all carry a source link', () => { const items = B.ca.months.flatMap((m) => m.items); expect(items.length).toBe(490); for (const it of items) expect(['VERIFIED', 'SINGLE-SOURCE', 'UNCERTAIN']).toContain(it.status); expect(items.filter((i) => !/^https:\/\//.test(i.url)).length).toBeLessThanOrEqual(3); });
});

describe('test engine', () => {
  it('builds a 150-question Screening mock with 30 per section and offers a Mains paper only when every section can be filled', () => { const [scr, p1, p2] = allPapers(); expect(paperStatus(scr).ready).toBe(true); const m = builders.paper(scr, 1); expect(m.questions.length).toBe(150); expect(m.seconds).toBe(9000); expect(new Set(m.questions.map((x) => x.id)).size).toBe(150);
    const per: Record<string, number> = {}; for (const x of m.questions) per[subjectOf(x.topic)] = (per[subjectOf(x.topic)] || 0) + 1; expect(per).toEqual({ H: 30, G: 30, S: 30, C: 30, M: 30 }); for (const p of [p1, p2]) { const st = paperStatus(p); expect(st.ready).toBe(st.missing === 0); expect(st.short.reduce((a, x) => a + x.need, 0)).toBe(150); if (st.ready) expect(builders.paper(p, 1).questions.length).toBe(150); } });
  it('the daily quiz is the same all day and has 10 questions', () => { const a = builders.daily('2026-12-10'), b = builders.daily('2026-12-10'); expect(a.questions.length).toBe(10); expect(a.questions.map((x) => x.q)).toEqual(b.questions.map((x) => x.q)); expect(builders.daily('2026-12-11').questions.map((x) => x.q)).not.toEqual(a.questions.map((x) => x.q)); });
  it('finishing a test stores the result, schedules revision and fills the mistake notebook', () => { const tst = builders.topic('H1', 15, 'exam'); tst.questions.forEach((x, i) => { tst.answers[i] = i < 5 ? x.answer : i < 11 ? (x.answer + 1) % 4 : -1; }); tst.left = tst.seconds - 100; const r = finish(tst);
    expect([r.correct, r.wrong, r.blank]).toEqual([5, 6, 4]); expect(r.marks).toBe(3); expect(r.secs).toBe(100); const s = getState(); expect(s.tests[0].id).toBe(r.id); expect(s.active).toBe(null); expect(s.attempts.length).toBe(11); expect(Object.values(s.qs).filter(isOpenMistake).length).toBe(6);
    expect(weakTopics(s).map((w) => w.topic)).toEqual(['H1']); const re = builders.mistakes(); expect(re.questions.length).toBe(6); expect(builders.due().questions.length).toBe(6); });
});

describe('saved state and sync', () => {
  it('migrates a version 1 backup without losing progress', () => { const old = { v: 1, profile: { onboarded: true, name: 'A', hours: 4 }, attempts: [{ q: 'H1-01', t: 'H1', ok: true, ch: 0, s: 3, cf: 0, ts: 1 }], planDone: { '2026-12-10': { 'L-H1-1': true, 'CA-1': true } } }; const s = migrate(old); expect(s.v).toBe(VERSION); expect(s.profile.name).toBe('A'); expect(s.profile.focus).toBe('SCR'); expect(s.planDone).toEqual({ 'L-H1-1': true, 'CA-1': true }); expect(s.attempts.length).toBe(1); expect(s.genq).toEqual({}); });
  it('survives corrupt data', () => { expect(migrate(null).profile.onboarded).toBe(false); expect(migrate({ attempts: 'x', qs: 5 }).attempts).toEqual([]); });
  it('sync reports failure honestly and rejects an invalid bundle', async () => { const off = await syncContent((() => Promise.reject(new Error('offline'))) as any); expect(off.ok).toBe(false); expect(off.updated).toBe(false);
    const bad = await syncContent(((u: string) => Promise.resolve({ json: () => Promise.resolve(u.includes('version') ? { version: 'zzz', builtAt: '2099-01-01' } : { version: 'zzz', topics: [] }) })) as any); expect(bad.ok).toBe(false); expect(B.version).not.toBe('zzz');
    const same = await syncContent((() => Promise.resolve({ json: () => Promise.resolve({ version: B.version, builtAt: B.builtAt }) })) as any); expect(same).toMatchObject({ ok: true, updated: false }); });
});

describe('search', () => { it('finds lessons, questions and current affairs, and returns nothing for nonsense', () => { const h = search('Harappa'); expect(h.some((x) => x.type === 'lesson' || x.type === 'topic')).toBe(true); expect(h.some((x) => x.type === 'question')).toBe(true); expect(search('Amaravati').some((x) => x.type === 'news')).toBe(true); expect(search('qzxjv')).toEqual([]); expect(search('a')).toEqual([]); }); });
