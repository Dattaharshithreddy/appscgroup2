import React from 'react';
import { useNavigate } from 'react-router-dom';
import type { Question } from './lib/types';
import { useStore, toggleMark } from './lib/store';
export function Page({ title, back = true, children, right }: { title: string; back?: boolean; children: React.ReactNode; right?: React.ReactNode }) {
  const nav = useNavigate();
  return (<><header className="top">{back ? <button className="icon ghost" aria-label="Back" onClick={() => nav(-1)}>←</button> : <img src="./logo.png" alt="" width={32} height={32} style={{ borderRadius: 8 }} />}<h1>{title}</h1>{right}<button className="icon ghost" aria-label="Forward" onClick={() => nav(1)}>→</button></header><main>{children}</main></>);
}
export const Bar = ({ v }: { v: number }) => <div className="bar" role="progressbar" aria-valuenow={Math.round(v * 100)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${Math.max(0, Math.min(1, v)) * 100}%` }} /></div>;
function inline(s: string, k: number): React.ReactNode { const parts = s.split(/(\*\*[^*]+\*\*)/g); return <React.Fragment key={k}>{parts.map((p, i) => (p.startsWith('**') ? <strong key={i}>{p.slice(2, -2)}</strong> : p))}</React.Fragment>; }
/** Renders the small markdown subset used by lessons: paragraphs, bullet and numbered lists, tables, bold. */
export function Md({ text }: { text: string }) {
  const out: React.ReactNode[] = []; const lines = text.split('\n'); let i = 0; let k = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    if (l.startsWith('### ')) { out.push(<h3 key={k++} style={{ margin: '14px 0 6px', fontSize: '1rem', color: 'var(--pri)' }}>{l.slice(4)}</h3>); i++; continue; }
    if (l.trim().startsWith('|')) { const rows: string[][] = []; while (i < lines.length && lines[i].trim().startsWith('|')) { const cells = lines[i].trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim()); if (!cells.every((c) => /^:?-+:?$/.test(c))) rows.push(cells); i++; }
      out.push(<div className="scroll" key={k++}><table><thead><tr>{rows[0].map((c, j) => <th key={j}>{inline(c, j)}</th>)}</tr></thead><tbody>{rows.slice(1).map((r, a) => <tr key={a}>{r.map((c, j) => <td key={j}>{inline(c, j)}</td>)}</tr>)}</tbody></table></div>); continue; }
    if (/^[-*] /.test(l)) { const items: string[] = []; while (i < lines.length && /^[-*] /.test(lines[i])) items.push(lines[i++].slice(2)); out.push(<ul key={k++}>{items.map((x, j) => <li key={j}>{inline(x, j)}</li>)}</ul>); continue; }
    if (/^\d+\. /.test(l)) { const items: string[] = []; while (i < lines.length && /^\d+\. /.test(lines[i])) items.push(lines[i++].replace(/^\d+\. /, '')); out.push(<ol key={k++}>{items.map((x, j) => <li key={j}>{inline(x, j)}</li>)}</ol>); continue; }
    out.push(<p key={k++}>{inline(l, 0)}</p>); i++;
  }
  return <div className="md">{out}</div>;
}
/** Puts numbered statements and list items of a one-line question on their own lines. */
export const layoutQ = (t: string) => { if (t.includes('\n') || !/statements|^Match|pairs/i.test(t)) return t; let o = t.replace(/\s+(?=[1-6]\.\s)/g, '\n'); if (/^Match/i.test(t)) o = o.replace(/\s+(?=[A-E]\.\s(?![A-Z]\.))/g, '\n').replace(/\s+with(?=\n1\.)/, '\nwith'); return o.replace(/\s+(?=Which (?:of the|is the|one of))/g, '\n'); };
export const KIND: Record<string, [string, string]> = { practice: ['New practice question', ''], current: ['Current-affairs question', ''], generated: ['Generated practice question', ''], pyq: ['Previous-year question', 'ok'] };
export function Star({ k }: { k: string }) { const on = useStore((s) => !!s.marks[k]); return <button className={'icon ghost' + (on ? ' on' : '')} aria-label={on ? 'Remove bookmark' : 'Bookmark'} aria-pressed={on} onClick={() => toggleMark(k)}>{on ? '★' : '☆'}</button>; }
/** A question with its options. When `reveal` is set it also shows the key and the explanations. */
export function QView({ q, chosen, onPick, reveal, n }: { q: Question; chosen: number; onPick?: (i: number) => void; reveal?: boolean; n?: number }) {
  return (<div>
    <div className="row" style={{ marginBottom: 6 }}><span className={'pill ' + KIND[q.kind][1]}>{KIND[q.kind][0]}</span><span className="small mute grow">{q.topic} · {q.src ?? q.concept}</span><Star k={'q:' + q.id} /></div>
    <p style={{ whiteSpace: 'pre-wrap', fontWeight: 600 }}>{n != null ? `${n}. ` : ''}{layoutQ(q.q)}</p>
    {q.table && <div className="scroll" style={{ marginBottom: 10 }}><table><thead><tr>{q.table[0].map((c, j) => <th key={j}>{c}</th>)}</tr></thead><tbody>{q.table.slice(1).map((r, a) => <tr key={a}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table></div>}
    {q.options.map((o, i) => { const cls = reveal ? (i === q.answer ? ' good' : i === chosen ? ' wrong' : '') : i === chosen ? ' sel' : '';
      return (<div key={i}><button className={'opt' + cls} disabled={!onPick} aria-pressed={i === chosen} onClick={() => onPick?.(i)}><b>{'ABCD'[i]}</b><span>{o}</span></button>
        {reveal && q.why && i !== q.answer && <p className="small mute" style={{ margin: '-4px 0 8px 34px' }}>{'ABCD'[i]} is wrong: {q.why[i]}</p>}</div>); })}
    {reveal && <div className="banner ok"><b>Answer: {'ABCD'[q.answer]}.</b> {q.exp}</div>}
  </div>);
}
export const pct = (n: number) => `${Math.round(n * 100)}%`;
export const mmss = (s: number) => { const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = Math.floor(s % 60); return (h ? h + ':' : '') + String(m).padStart(h ? 2 : 1, '0') + ':' + String(x).padStart(2, '0'); };
