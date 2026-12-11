import bundled from '../generated/bundle.json';
import type { Bundle, Question, Topic } from './types';
const KEY = 'ag2.bundle';
export const REMOTE = 'https://raw.githubusercontent.com/Dattaharshithreddy/appscgroup2/main/content-dist/';
function valid(b: any): b is Bundle { return !!b && typeof b.version === 'string' && Array.isArray(b.topics) && b.topics.length > 0 && Array.isArray(b.questions) && b.ca && Array.isArray(b.ca.months) && b.pyq && Array.isArray(b.pyq.papers) && b.exam && Array.isArray(b.exam.stages); }
function pickInitial(): Bundle {
  try { const raw = localStorage.getItem(KEY); if (raw) { const b = JSON.parse(raw); if (valid(b) && b.builtAt > (bundled as any).builtAt) return b; } } catch { /* use bundled */ }
  return bundled as unknown as Bundle;
}
export let B: Bundle = pickInitial();
export const bundledVersion = (bundled as any).version as string;
export const usingDownloaded = () => B.version !== bundledVersion;
let topicMap = new Map<string, Topic>(); let qMap = new Map<string, Question>();
function index() { topicMap = new Map(B.topics.map((t) => [t.id, t])); qMap = new Map(B.questions.map((q) => [q.id, q])); }
index();
export const topic = (id: string) => topicMap.get(id);
export const question = (id: string) => qMap.get(id);
/** Questions used for practice and mocks in a topic. Old current-affairs questions from past papers are left out. */
export const bankFor = (tid: string) => B.questions.filter((q) => q.topic === tid && !q.stale);
export const subjectOf = (tid: string) => topic(tid)?.subject ?? tid.replace(/\d+$/, '');
export const subjectName = (s: string) => B.exam.subjects[s]?.name ?? s;
export const MIN_Q = 15;
export function topicStatus(t: Topic) { const n = bankFor(t.id).length; const hasLesson = !!t.lesson || !!t.feed; const hasQ = !!t.generated || n >= MIN_Q; return { hasLesson, hasQ, n, complete: hasLesson && hasQ }; }
export function removeDownloaded() { localStorage.removeItem(KEY); B = bundled as unknown as Bundle; index(); }
/** Checks the repository for a newer content bundle. Returns a human-readable outcome; never throws. */
export async function syncContent(fetcher: typeof fetch = fetch): Promise<{ ok: boolean; updated: boolean; message: string }> {
  try {
    const v = await (await fetcher(REMOTE + 'version.json?t=' + Date.now(), { cache: 'no-store' })).json();
    if (!v || !v.version) return { ok: false, updated: false, message: 'The update server returned an unexpected reply.' };
    if (v.version === B.version || v.builtAt <= B.builtAt) return { ok: true, updated: false, message: 'Content is already up to date.' };
    const nb = await (await fetcher(REMOTE + 'bundle.json?t=' + Date.now(), { cache: 'no-store' })).json();
    if (!valid(nb)) return { ok: false, updated: false, message: 'The downloaded content failed validation and was not installed.' };
    localStorage.setItem(KEY, JSON.stringify(nb)); B = nb; index();
    return { ok: true, updated: true, message: `Content updated to version ${nb.version}.` };
  } catch (e) { return { ok: false, updated: false, message: 'Could not reach the update server. You are offline or the server is unavailable; your saved content still works.' }; }
}
export interface FeedItem { id: string; date: string; title: string; url: string; source: string; scope: 'N' | 'A' | 'I'; exam: boolean }
export interface Feed { fetchedAt: string; note: string; sources: { name: string; ok: boolean; count: number }[]; items: FeedItem[] }
const FEED_KEY = 'ag2.feed';
export function getFeed(): Feed { try { const f = JSON.parse(localStorage.getItem(FEED_KEY) || 'null'); if (f && Array.isArray(f.items)) return f; } catch { /* none yet */ } return { fetchedAt: '', note: '', sources: [], items: [] }; }
/** Downloads the automatic headline feed. Independent of the content bundle; never throws. */
export async function syncFeed(fetcher: typeof fetch = fetch): Promise<{ ok: boolean; message: string }> {
  try { const f = await (await fetcher(REMOTE + 'feed.json?t=' + Date.now(), { cache: 'no-store' })).json();
    if (!f || !Array.isArray(f.items)) return { ok: false, message: 'The headline feed had an unexpected format.' };
    if (!f.items.length) return { ok: true, message: 'The headline feed is empty at the moment.' };
    localStorage.setItem(FEED_KEY, JSON.stringify(f)); return { ok: true, message: `Headlines updated: ${f.items.length} items, fetched ${String(f.fetchedAt).slice(0, 16).replace('T', ' ')} UTC.` };
  } catch { return { ok: false, message: 'Could not download headlines. Check your connection.' }; }
}
export const daysBetween = (a: string | number, b: string | number) => Math.floor((new Date(b).getTime() - new Date(a).getTime()) / 86400000);
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const addDays = (iso: string, n: number) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
