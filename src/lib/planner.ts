import type { Profile, Topic } from './types';
import { addDays, daysBetween } from './content';
export interface Session { id: string; type: 'learn' | 'revise' | 'ca' | 'quiz' | 'test' | 'weak' | 'mock' | 'cards' | 'review'; topic?: string; subject?: string; title: string; minutes: number; carried?: boolean }
export interface PlanDay { day: number; date: string; phase: 1 | 2 | 3; sessions: Session[] }
export const PHASES = [{ n: 1, from: 1, to: 25, name: 'Learn the syllabus', te: 'సిలబస్ నేర్చుకోవడం' }, { n: 2, from: 26, to: 42, name: 'Practise and revise', te: 'సాధన, పునశ్చరణ' }, { n: 3, from: 43, to: 60, name: 'Mock tests and final revision', te: 'మాక్ టెస్టులు, తుది పునశ్చరణ' }] as const;
export const phaseOf = (d: number): 1 | 2 | 3 => (d <= 25 ? 1 : d <= 42 ? 2 : 3);
const SCR = ['H', 'G', 'S', 'C', 'M'];
/** Orders topics so prerequisites come first, then by priority (3 = highest), then syllabus order. */
export function orderTopics(topics: Topic[]): Topic[] {
  const out: Topic[] = []; const done = new Set<string>(); const pool = topics.slice().sort((a, b) => b.priority - a.priority);
  let guard = 0;
  while (pool.length && guard++ < 500) { const i = pool.findIndex((t) => t.prereq.every((p) => done.has(p) || !topics.some((x) => x.id === p))); const t = pool.splice(i < 0 ? 0 : i, 1)[0]; out.push(t); done.add(t.id); }
  return out;
}
/** The fixed 60-day plan for a profile. Pure: the same profile always gives the same plan. */
export function basePlan(profile: Profile, topics: Topic[]): PlanDay[] {
  const days: PlanDay[] = Array.from({ length: 60 }, (_, i) => ({ day: i + 1, date: addDays(profile.start, i), phase: phaseOf(i + 1), sessions: [] }));
  const mine = topics.filter((t) => (profile.focus === 'ALL' ? true : SCR.includes(t.subject)) && !t.feed);
  const toLearn = orderTopics(mine.filter((t) => !profile.covered.includes(t.id)));
  const perDay = Math.max(30, profile.hours * 60 - 30); // 30 minutes a day are kept for current affairs and the daily quiz
  const levelFactor = [1.25, 1, 0.75][profile.level] ?? 1;
  const need = toLearn.reduce((s, t) => s + t.hours * 60 * levelFactor, 0);
  const scale = Math.min(1, (perDay * 25 * 0.8) / Math.max(1, need));
  let d = 0, used = 0; const learnedOn: Record<string, number> = {};
  for (const t of toLearn) {
    let left = Math.max(30, Math.round((t.hours * 60 * levelFactor * scale) / 10) * 10); let part = 1;
    while (left > 0 && d < 25) {
      const room = perDay * 0.8 - used; if (room < 20) { d++; used = 0; continue; }
      const m = Math.min(left, Math.max(20, Math.floor(room / 10) * 10));
      days[d].sessions.push({ id: `L-${t.id}-${part}`, type: 'learn', topic: t.id, subject: t.subject, title: t.title, minutes: m }); used += m; left -= m; part++; learnedOn[t.id] = d;
    }
  }
  for (const t of mine.filter((x) => profile.covered.includes(x.id))) learnedOn[t.id] ??= 0;
  for (const [tid, on] of Object.entries(learnedOn)) for (const gap of [1, 3, 7, 14]) { const k = on + gap; if (k < 42) { const t = topics.find((x) => x.id === tid)!; days[k].sessions.push({ id: `R-${tid}-${gap}`, type: 'revise', topic: tid, subject: t.subject, title: t.title, minutes: 10 }); } }
  const subs = [...new Set(mine.map((t) => t.subject))];
  days.forEach((day, i) => {
    day.sessions.unshift({ id: `CA-${day.day}`, type: 'ca', title: 'Current affairs', minutes: 15 }, { id: `Q-${day.day}`, type: 'quiz', title: 'Daily quiz', minutes: 15 });
    if (day.phase === 2) {
      const s = subs[(i - 25) % subs.length];
      day.sessions.push({ id: `T-${day.day}`, type: 'test', subject: s, title: 'Subject test', minutes: 35 }, { id: `W-${day.day}`, type: 'weak', title: 'Weak-topic training', minutes: 25 }, { id: `C-${day.day}`, type: 'cards', title: 'Flashcards due', minutes: 15 });
    }
    if (day.phase === 3) {
      if ((day.day - 43) % 3 === 0 && day.day < 60) day.sessions.push({ id: `M-${day.day}`, type: 'mock', title: 'Full-length Screening mock', minutes: 150 }, { id: `MA-${day.day}`, type: 'review', title: 'Review the mock: every wrong answer', minutes: 45 });
      else day.sessions.push({ id: `W-${day.day}`, type: 'weak', title: 'Weak-topic training', minutes: 30 }, { id: `X-${day.day}`, type: 'review', title: 'Mistake notebook', minutes: 30 }, { id: `C-${day.day}`, type: 'cards', title: 'Flashcards due', minutes: 20 });
      const s = subs[(i - 42) % subs.length]; if (day.day !== 60) day.sessions.push({ id: `F-${day.day}`, type: 'revise', subject: s, title: 'Final revision: quick sheets', minutes: 30 });
    }
  });
  return days;
}
export const dayNumber = (profile: Profile, todayIso: string) => daysBetween(profile.start + 'T12:00:00', todayIso + 'T12:00:00') + 1;
/** Today's view of the plan: unfinished learning from earlier days is moved to today and the days after it. */
export function livePlan(profile: Profile, topics: Topic[], done: Record<string, boolean>, todayIso: string): { days: PlanDay[]; today: number; carried: number; dropped: number } {
  const days = basePlan(profile, topics).map((d) => ({ ...d, sessions: d.sessions.slice() }));
  const t = Math.max(1, Math.min(60, dayNumber(profile, todayIso)));
  const missed: Session[] = [];
  for (const d of days) if (d.day < t) { d.sessions = d.sessions.filter((s) => { if (s.type === 'learn' && !done[s.id]) { missed.push({ ...s, carried: true }); return false; } return true; }); }
  const cap = Math.max(60, profile.hours * 60); let k = t - 1, dropped = 0; const total = missed.length;
  for (const s of missed) {
    while (k < 59 && days[k].sessions.reduce((a, x) => a + x.minutes, 0) + s.minutes > cap + 60) k++;
    if (k > 59) { dropped++; continue; }
    const at = days[k].sessions.findIndex((x) => x.type !== 'ca' && x.type !== 'quiz'); days[k].sessions.splice(at < 0 ? days[k].sessions.length : at, 0, s);
  }
  return { days, today: t, carried: total - dropped, dropped };
}
