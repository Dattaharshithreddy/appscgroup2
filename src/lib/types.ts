export interface Lesson { sections: Record<string, string>; flashcards: [string, string][]; telugu: [string, string][]; words: number }
export interface Topic { id: string; subject: string; title: string; te: string; official: string; hours: number; priority: number; prereq: string[]; lesson: Lesson | null; generated?: boolean; feed?: boolean }
export interface Question { id: string; topic: string; kind: 'practice' | 'current' | 'generated' | 'pyq'; concept: string; q: string; options: string[]; answer: number; exp: string; why: string[] | null; month?: string; table?: string[][]; src?: string; year?: number; paper?: string; stale?: boolean; official?: boolean }
export interface CaItem { id: string; date: string; headline: string; facts: string; why: string; source: string; url: string; status: string; high: boolean; scope: 'N' | 'A' | 'I'; cat: number }
export interface CaMonth { month: string; items: CaItem[]; revise: string[] }
export interface Section { subject: string; questions: number }
export interface Paper { id: string; name: string; questions: number; marks: number; minutes: number; negative: number; sections: Section[] }
export interface Bundle {
  version: string; builtAt: string;
  exam: { verifiedOn: string; verificationLevel: string; verificationNote: string; notification: { number: string; date: string; status: string }; syllabusVersion: string; syllabusChecked?: boolean; screeningDate: string;
    stages: { id: string; name: string; te: string; role: string; papers: Paper[] }[]; negativeMarking: string; medium: string; sources: { name: string; url: string }[]; subjects: Record<string, { name: string; te: string; paper: string }> };
  topics: Topic[]; questions: Question[]; pyq: { papers: { id: string; label: string; short: string; total: number; keyed: number; unkeyed: number; skipped: number }[]; unkeyed: { paper: string; no: number; q: string; options: string[]; why: string }[] }; ca: { meta: { categories: string[]; compiledOn: string; coverage: string; note: string }; months: CaMonth[] };
}
export interface Attempt { q: string; t: string; ok: boolean; ch: number; s: number; cf: number; ts: number }
export interface QStat { seen: number; wrong: number; streak: number; due: number; iv: number; last: number; ch: number }
export interface CardStat { due: number; iv: number; seen: number }
export interface TestResult { id: string; kind: string; title: string; ts: number; secs: number; marks: number; max: number; correct: number; wrong: number; blank: number; negative: number; bySubject: Record<string, [number, number, number]>; byTopic: Record<string, [number, number, number]>; questions: Question[]; answers: number[] }
export interface ActiveTest { id: string; kind: string; title: string; paper?: string; startedAt: number; seconds: number; left: number; mode: 'exam' | 'practice'; negative: number; questions: Question[]; answers: number[]; flags: boolean[]; conf: number[]; spent: number[]; idx: number; timed: boolean }
export interface Profile { onboarded: boolean; name: string; hours: number; level: number; lang: 'en' | 'te' | 'both'; start: string; examDate: string; covered: string[]; font: number; dark: boolean; remind: boolean; remindAt: string; focus: 'SCR' | 'ALL' }
export interface State { v: number; profile: Profile; attempts: Attempt[]; qs: Record<string, QStat>; cards: Record<string, CardStat>; lessons: Record<string, { done: boolean; ts: number }>; tests: TestResult[]; active: ActiveTest | null; planDone: Record<string, boolean>; genq: Record<string, Question>; streakDays: Record<string, boolean>; marks: Record<string, boolean>; notes: Record<string, string>; sync: { lastOk: number; lastTry: number; error: string } }
