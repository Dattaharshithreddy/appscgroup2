import { B } from './content';
export interface Hit { type: 'topic' | 'lesson' | 'question' | 'news' | 'card'; id: string; title: string; snippet: string; to: string; score: number }
const norm = (s: string) => s.toLowerCase();
export function search(query: string, limit = 60): Hit[] {
  const terms = norm(query).split(/\s+/).filter((t) => t.length > 1); if (!terms.length) return [];
  const hits: Hit[] = [];
  const test = (title: string, body: string) => { const a = norm(title), b = norm(body); let sc = 0; for (const t of terms) { const inT = a.includes(t), inB = b.includes(t); if (!inT && !inB) return 0; sc += inT ? 3 : 1; } return sc; };
  const snip = (body: string) => { const i = norm(body).indexOf(terms[0]); const st = Math.max(0, i - 50); return (st > 0 ? '... ' : '') + body.slice(st, st + 150).replace(/\s+/g, ' ') + (body.length > st + 150 ? ' ...' : ''); };
  for (const t of B.topics) {
    const sc = test(`${t.id} ${t.title} ${t.te}`, t.official); if (sc) hits.push({ type: 'topic', id: t.id, title: `${t.id} ${t.title}`, snippet: t.official, to: `/lesson/${t.id}`, score: sc + 4 });
    if (t.lesson) { for (const [name, body] of Object.entries(t.lesson.sections)) { const s2 = test('', body); if (s2) hits.push({ type: 'lesson', id: t.id + name, title: `${t.title}: ${name}`, snippet: snip(body), to: `/lesson/${t.id}`, score: s2 + 1 }); }
      t.lesson.flashcards.forEach((c, i) => { const s3 = test(c[0], c[1]); if (s3) hits.push({ type: 'card', id: t.id + i, title: c[0], snippet: c[1], to: `/lesson/${t.id}`, score: s3 }); }); }
  }
  for (const q of B.questions) { const sc = test(q.q, q.options.join(' ') + ' ' + q.exp); if (sc) hits.push({ type: 'question', id: q.id, title: q.q, snippet: q.exp, to: `/bank?q=${q.id}`, score: sc }); }
  for (const m of B.ca.months) for (const it of m.items) { const sc = test(it.headline, it.facts); if (sc) hits.push({ type: 'news', id: it.id, title: it.headline, snippet: snip(it.facts), to: `/ca?m=${m.month}&id=${it.id}`, score: sc }); }
  return hits.sort((a, b) => b.score - a.score).slice(0, limit);
}
