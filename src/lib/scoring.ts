import type { Question, QStat, CardStat } from './types';
export interface Score { correct: number; wrong: number; blank: number; negative: number; marks: number; max: number; bySubject: Record<string, [number, number, number]>; byTopic: Record<string, [number, number, number]> }
const r2 = (n: number) => Math.round(n * 100) / 100;
/** One mark per question; `negative` marks are deducted per wrong answer; blanks are free. answers[i] = -1 for blank. */
export function score(questions: Question[], answers: number[], negative: number, subjectOf: (topic: string) => string): Score {
  const s: Score = { correct: 0, wrong: 0, blank: 0, negative: 0, marks: 0, max: questions.length, bySubject: {}, byTopic: {} };
  questions.forEach((q, i) => {
    const a = answers[i]; const k = a == null || a < 0 ? 2 : a === q.answer ? 0 : 1;
    if (k === 0) s.correct++; else if (k === 1) s.wrong++; else s.blank++;
    const sub = subjectOf(q.topic); (s.bySubject[sub] ||= [0, 0, 0])[k]++; (s.byTopic[q.topic] ||= [0, 0, 0])[k]++;
  });
  s.negative = r2(s.wrong * negative); s.marks = r2(s.correct - s.wrong * negative);
  return s;
}
export const DAY = 86400000;
/** Review gaps in days: same day, next day, then 3, 7, 14, and a final 30-day check. */
export const STEPS = [0, 1, 3, 7, 14, 30];
export function reviewQuestion(prev: QStat | undefined, ok: boolean, choice: number, now: number): QStat {
  const p = prev ?? { seen: 0, wrong: 0, streak: 0, due: 0, iv: 0, last: 0, ch: -1 };
  if (!ok) return { seen: p.seen + 1, wrong: p.wrong + 1, streak: 0, iv: 0, due: now, last: now, ch: choice };
  const iv = Math.min(p.iv + 1, STEPS.length - 1);
  return { seen: p.seen + 1, wrong: p.wrong, streak: p.streak + 1, iv, due: now + STEPS[iv] * DAY, last: now, ch: choice };
}
export function reviewCard(prev: CardStat | undefined, knew: boolean, now: number): CardStat {
  const p = prev ?? { due: 0, iv: 0, seen: 0 };
  if (!knew) return { due: now, iv: 0, seen: p.seen + 1 };
  const iv = Math.min(p.iv + 1, STEPS.length - 1);
  return { due: now + STEPS[iv] * DAY, iv, seen: p.seen + 1 };
}
/** A mistake stays in the notebook until it has been answered correctly twice in a row. */
export const isOpenMistake = (s: QStat) => s.wrong > 0 && s.streak < 2;
