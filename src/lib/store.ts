import { useSyncExternalStore } from 'react';
import type { State, Profile } from './types';
import { today, addDays } from './content';
export const KEY = 'ag2.state'; export const VERSION = 2;
export const defaultProfile = (): Profile => ({ onboarded: false, name: '', hours: 3, level: 1, lang: 'en', start: today(), examDate: addDays(today(), 59), covered: [], font: 16, dark: false, remind: false, remindAt: '06:30', focus: 'SCR' });
export const fresh = (): State => ({ v: VERSION, profile: defaultProfile(), attempts: [], qs: {}, cards: {}, lessons: {}, tests: [], active: null, planDone: {}, genq: {}, streakDays: {}, marks: {}, notes: {}, sync: { lastOk: 0, lastTry: 0, error: '' } });
/** Upgrades any older saved state to the current shape without losing progress. */
export function migrate(raw: any): State {
  const f = fresh(); if (!raw || typeof raw !== 'object') return f;
  const s: any = { ...f, ...raw, profile: { ...f.profile, ...(raw.profile || {}) }, sync: { ...f.sync, ...(raw.sync || {}) } };
  if ((raw.v || 1) < 2) { // v1 kept plan ticks per day: { day: { sessionId: true } }
    const flat: Record<string, boolean> = {};
    for (const [k, v] of Object.entries(raw.planDone || {})) { if (v && typeof v === 'object') Object.assign(flat, v); else if (v) flat[k] = true; }
    s.planDone = flat;
  }
  for (const k of ['attempts', 'tests']) if (!Array.isArray(s[k])) s[k] = [];
  for (const k of ['qs', 'cards', 'lessons', 'planDone', 'genq', 'streakDays', 'marks', 'notes']) if (!s[k] || typeof s[k] !== 'object') s[k] = {};
  s.v = VERSION; return s as State;
}
function load(): State { try { const raw = localStorage.getItem(KEY); return raw ? migrate(JSON.parse(raw)) : fresh(); } catch { return fresh(); } }
let state: State = load(); const subs = new Set<() => void>();
export const getState = () => state;
export function setState(fn: (s: State) => State | void, persist = true) {
  const draft = { ...state }; const out = fn(draft) || draft; state = out;
  if (persist) try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full: state stays in memory */ }
  subs.forEach((f) => f());
}
export function replaceState(raw: any) { state = migrate(raw); localStorage.setItem(KEY, JSON.stringify(state)); subs.forEach((f) => f()); }
export function resetState() { state = fresh(); localStorage.setItem(KEY, JSON.stringify(state)); subs.forEach((f) => f()); }
export function useStore<T>(sel: (s: State) => T): T { return useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb); }, () => sel(state)); }
export const toggleMark = (k: string) => setState((s) => { const m = { ...s.marks }; if (m[k]) delete m[k]; else m[k] = true; s.marks = m; });
export const setNote = (k: string, v: string) => setState((s) => { const n = { ...s.notes }; if (v.trim()) n[k] = v; else delete n[k]; s.notes = n; });
