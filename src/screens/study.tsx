import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Page, Bar, Star, Md } from '../ui';
import { B, topic, today, daysBetween, addDays, getFeed, syncFeed } from '../lib/content';
import { useStore, setState } from '../lib/store';
import { livePlan, PHASES, Session } from '../lib/planner';
import { builders, start } from '../lib/tests';
import { reviewCard } from '../lib/scoring';
import { search } from '../lib/search';
import { t } from '../lib/i18n';
import type { CaItem } from '../lib/types';

const SCOPE: Record<string, string> = { N: 'National', A: 'Andhra Pradesh', I: 'International' };
export const caAge = () => daysBetween(B.ca.meta.compiledOn + 'T00:00:00', today() + 'T00:00:00');
const dayNum = (d: string) => { const m = d.match(/^(\d{1,2})/); return m ? Number(m[1]) : 0; };
function CaCard({ it, open }: { it: CaItem; open?: boolean }) {
  return (<div className="card" id={it.id} style={open ? { borderColor: 'var(--pri)' } : undefined}>
    <div className="row small mute"><span>{it.date}</span><span className="pill">{SCOPE[it.scope]}</span>{it.high && <span className="pill warn">High priority</span>}<span className="right" /><Star k={'ca:' + it.id} /></div>
    <p style={{ fontWeight: 600 }}>{it.headline}</p><p>{it.facts}</p><p className="small mute"><b>Why it matters:</b> {it.why}</p>
    <div className="row small"><span className={'pill ' + (it.status === 'VERIFIED' ? 'ok' : it.status === 'UNCERTAIN' ? 'bad' : '')}>{it.status === 'VERIFIED' ? 'Verified: two sources' : it.status === 'UNCERTAIN' ? 'Uncertain: check before relying on it' : 'Single source'}</span>
      {it.url ? <a className="right" href={it.url} target="_blank" rel="noreferrer">{it.source || 'Source'}</a> : <span className="right mute">{it.source || 'No link recorded'}</span>}</div></div>);
}

function Headlines() {
  const [feed, setFeed] = useState(getFeed()); const [scope, setScope] = useState(''); const [exam, setExam] = useState(true); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState('');
  const refresh = async () => { setBusy(true); const r = await syncFeed(); setMsg(r.message); setFeed(getFeed()); setBusy(false); };
  React.useEffect(() => { const age = feed.fetchedAt ? Date.now() - new Date(feed.fetchedAt).getTime() : Infinity; if (age > 6 * 3600 * 1000) refresh(); // eslint-disable-next-line
  }, []);
  const items = feed.items.filter((x) => (!scope || x.scope === scope) && (!exam || x.exam)); const hours = feed.fetchedAt ? Math.round((Date.now() - new Date(feed.fetchedAt).getTime()) / 3600000) : -1;
  const groups = useMemo(() => { const g = new Map<string, typeof items>(); for (const it of items.slice(0, 250)) { const d = new Date(it.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }); g.set(d, [...(g.get(d) || []), it]); } return [...g.entries()]; }, [items]);
  return (<>
    <div className={'banner ' + (hours < 0 || hours > 48 ? 'warn' : 'ok')}><b>{hours < 0 ? 'No headlines downloaded yet.' : hours > 48 ? `Stale: headlines were last fetched ${Math.round(hours / 24)} days ago.` : `Headlines fetched ${hours < 1 ? 'within the last hour' : hours + ' hours ago'}.`}</b> This list is filled automatically every six hours from news feeds. Nobody checks, summarises or selects it, so use it to spot topics and read the linked article for facts.</div>
    <div className="row wrap" style={{ marginBottom: 10 }}><button className="pri" disabled={busy} onClick={refresh}>{busy ? 'Updating...' : 'Update now'}</button><button className={exam ? 'on' : ''} aria-pressed={exam} onClick={() => setExam(!exam)}>Exam keywords only</button></div>
    {msg && <p className="small mute" role="status">{msg}</p>}
    <div className="tabs" aria-label="Scope">{[['', 'All'], ['N', 'National'], ['A', 'Andhra Pradesh'], ['I', 'International']].map(([v, l]) => <button key={v} className={scope === v ? 'on' : ''} onClick={() => setScope(v)}>{l}</button>)}</div>
    {feed.items.length > 0 && <p className="small mute">{items.length} headlines{items.length > 250 ? ' (latest 250 shown)' : ''}.</p>}
    {feed.items.length > 0 && items.length === 0 && <p className="mute">No headline matches these filters.</p>}
    {groups.map(([d, list]) => <div key={d}><h2 className="sec">{d}</h2><div className="list">{list.map((it) => <a key={it.id} className="item" href={it.url} target="_blank" rel="noreferrer"><span className="grow">{it.title}<br /><span className="small mute">{it.source}</span></span><span aria-hidden>↗</span></a>)}</div></div>)}
  </>);
}
export function CA() {
  const [sp, setSp] = useSearchParams(); const nav = useNavigate(); const months = B.ca.months;
  const month = sp.get('m') || months[months.length - 1].month; const scope = sp.get('scope') || ''; const focus = sp.get('id');
  const [mode, setMode] = useState<'digest' | 'feed'>('digest');
  const [view, setView] = useState<'day' | 'week' | 'month'>('month'); const [cat, setCat] = useState(0); const [high, setHigh] = useState(false);
  const m = months.find((x) => x.month === month) ?? months[months.length - 1];
  const set = (k: string, v: string) => { const n = new URLSearchParams(sp); if (v) n.set(k, v); else n.delete(k); n.delete('id'); setSp(n, { replace: true }); };
  const items = m.items.filter((it) => (!scope || it.scope === scope) && (!cat || it.cat === cat) && (!high || it.high));
  const groups = useMemo(() => { if (view === 'month') return [['', items] as [string, CaItem[]]]; const g = new Map<string, CaItem[]>();
    for (const it of items.slice().sort((a, b) => dayNum(b.date) - dayNum(a.date))) { const d = dayNum(it.date); const k = !d ? 'Date not specific to a day' : view === 'day' ? it.date : `Week ${Math.ceil(d / 7)} (days ${(Math.ceil(d / 7) - 1) * 7 + 1}-${Math.min(31, Math.ceil(d / 7) * 7)})`; g.set(k, [...(g.get(k) || []), it]); } return [...g.entries()]; }, [items, view]);
  const age = caAge(); const sync = useStore((s) => s.sync);
  React.useEffect(() => { if (focus) document.getElementById(focus)?.scrollIntoView({ block: 'center' }); }, [focus]);
  return (<Page title={scope === 'A' ? 'Andhra Pradesh current affairs' : t('Current affairs')} back={false}>
    <div className="tabs" role="tablist"><button role="tab" aria-selected={mode === 'digest'} className={mode === 'digest' ? 'on' : ''} onClick={() => setMode('digest')}>Exam digest</button><button role="tab" aria-selected={mode === 'feed'} className={mode === 'feed' ? 'on' : ''} onClick={() => setMode('feed')}>Latest headlines (auto)</button></div>
    {mode === 'feed' ? <Headlines /> : <><div className={'banner ' + (age > 7 ? 'warn' : 'ok')}><b>{age > 7 ? `Stale: last compiled ${age} days ago.` : `Compiled ${age <= 0 ? 'today' : age + (age === 1 ? ' day' : ' days') + ' ago'}.`}</b> Coverage: {B.ca.meta.coverage}. {sync.lastOk ? `Last update check: ${new Date(sync.lastOk).toLocaleString()}.` : 'No update check has succeeded on this device yet.'} <Link to="/offline">Check for updates</Link></div>
    <div className="tabs" aria-label="Scope">{[['', 'All'], ['N', 'National'], ['A', 'Andhra Pradesh'], ['I', 'International']].map(([v, l]) => <button key={v} className={scope === v ? 'on' : ''} onClick={() => set('scope', v)}>{l}</button>)}</div>
    <div className="row"><select aria-label="Month" value={m.month} onChange={(e) => set('m', e.target.value)}>{months.map((x) => <option key={x.month}>{x.month}</option>)}</select>
      <select aria-label="Category" value={cat} onChange={(e) => setCat(Number(e.target.value))}><option value={0}>All categories</option>{B.ca.meta.categories.map((c, i) => <option key={c} value={i + 1}>{c}</option>)}</select></div>
    <div className="tabs" style={{ marginTop: 10 }}>{(['day', 'week', 'month'] as const).map((v) => <button key={v} className={view === v ? 'on' : ''} onClick={() => setView(v)}>{v === 'day' ? 'Daily' : v === 'week' ? 'Weekly' : 'Monthly'}</button>)}<button className={high ? 'on' : ''} aria-pressed={high} onClick={() => setHigh(!high)}>High priority only</button></div>
    <p className="small mute">{items.length} entries in {m.month}{scope ? ', ' + SCOPE[scope] : ''}.</p>
    {items.length === 0 && <p className="mute">No entries match these filters in {m.month}.</p>}
    {groups.map(([g, list]) => <div key={g}>{g && <h2 className="sec">{g}</h2>}{list.map((it) => <CaCard key={it.id} it={it} open={it.id === focus} />)}</div>)}
    {view === 'month' && !scope && !cat && !high && <div className="card"><h2>{m.month}: 15 facts to revise</h2><ol>{m.revise.map((r, i) => <li key={i}>{r}</li>)}</ol><button className="pri" onClick={() => { if (start(builders.ca(m.month))) nav('/test'); }}>Take the {m.month} test</button></div>}
    <p className="small mute">{B.ca.meta.note} <Link to="/sources">Sources and freshness</Link></p>
  </>}
  </Page>);
}

export function SearchScreen() {
  const [q, setQ] = useState(''); const hits = useMemo(() => search(q), [q]); const L: Record<string, string> = { topic: 'Topic', lesson: 'Lesson', question: 'Question', news: 'Current affairs', card: 'Flashcard' };
  return (<Page title={t('Search')}>
    <input autoFocus type="search" aria-label="Search everything" placeholder="Search lessons, questions and current affairs" value={q} onChange={(e) => setQ(e.target.value)} />
    <p className="small mute" style={{ marginTop: 8 }}>{q.trim().length < 2 ? 'Type at least two letters. Search covers topics, lessons, flashcards, questions and current affairs, and works offline.' : `${hits.length} result${hits.length === 1 ? '' : 's'}${hits.length === 60 ? ' (first 60 shown)' : ''}`}</p>
    <div className="list">{hits.map((h) => <Link key={h.type + h.id} className="item" to={h.to}><span className="grow"><span className="pill">{L[h.type]}</span> <b>{h.title.slice(0, 110)}</b><br /><span className="small mute">{h.snippet.slice(0, 170)}</span></span></Link>)}</div>
  </Page>);
}

export function Planner() {
  const s = useStore((x) => x); const nav = useNavigate();
  const plan = useMemo(() => livePlan(s.profile, B.topics, s.planDone, today()), [s.profile, s.planDone]); const [d, setD] = useState(plan.today);
  const day = plan.days[d - 1]; const total = day.sessions.reduce((a, x) => a + x.minutes, 0);
  const auto = (x: Session) => x.type === 'quiz' && s.tests.some((r) => r.id === 'daily-' + day.date);
  const isDone = (x: Session) => !!s.planDone[x.id] || auto(x);
  const open = (x: Session) => { if (x.type === 'learn' && x.topic) nav('/lesson/' + x.topic); else if (x.type === 'revise' && x.topic) { if (start(builders.topic(x.topic, 10, 'practice'))) nav('/test'); else nav('/lesson/' + x.topic); } else if (x.type === 'revise') nav('/revise'); else if (x.type === 'ca') nav('/ca'); else if (x.type === 'quiz') { if (start(builders.daily())) nav('/test'); } else if (x.type === 'test' && x.subject) { if (start(builders.subject(x.subject, 30))) nav('/test'); } else if (x.type === 'weak') nav('/weak'); else if (x.type === 'mock') nav('/tests'); else if (x.type === 'cards') nav('/cards'); else nav('/mistakes'); };
  const started = daysBetween(s.profile.start + 'T12:00:00', today() + 'T12:00:00');
  return (<Page title={t('Planner')}>
    {started >= 60 && <div className="banner warn">Your 60 days ended on {addDays(s.profile.start, 59)}. Restart the plan from Settings.</div>}
    {plan.carried > 0 && <div className="banner warn">{plan.carried} learning session{plan.carried > 1 ? 's' : ''} missed on earlier days {plan.carried > 1 ? 'have' : 'has'} been moved to today and the days after it.{plan.dropped > 0 ? ` ${plan.dropped} could not fit before day 60.` : ''}</div>}
    <div className="card">{PHASES.map((p) => <div key={p.n} className="row small" style={{ marginBottom: 4 }}><span className={'pill ' + (day.phase === p.n ? 'ok' : '')}>Phase {p.n}</span><span className="grow">Days {p.from}-{p.to}: {p.name}</span></div>)}
      <div className="pal" style={{ gridTemplateColumns: 'repeat(10,1fr)', marginTop: 8 }}>{plan.days.map((x) => { const n = x.sessions.filter(isDoneFor(s, x.date)).length; return <button key={x.day} aria-label={`Day ${x.day}`} className={(n === x.sessions.length && n > 0 ? 'a ' : n > 0 ? 'f ' : '') + (x.day === d ? 'c' : '')} onClick={() => setD(x.day)}>{x.day}</button>; })}</div></div>
    <div className="row"><button disabled={d === 1} aria-label="Previous day" onClick={() => setD(d - 1)}>‹</button><div className="grow" style={{ textAlign: 'center' }}><b>Day {d}</b>{d === plan.today ? ' · today' : ''}<br /><span className="small mute">{day.date} · {Math.floor(total / 60)} h {total % 60} min planned</span></div><button disabled={d === 60} aria-label="Next day" onClick={() => setD(d + 1)}>›</button></div>
    <div className="list" style={{ marginTop: 10 }}>{day.sessions.map((x) => <div className="item" key={x.id}>
      <input type="checkbox" aria-label={`Done: ${x.title}`} style={{ width: 24, minHeight: 24 }} checked={isDone(x)} disabled={auto(x)} onChange={() => setState((st) => { const p = { ...st.planDone }; if (p[x.id]) delete p[x.id]; else p[x.id] = true; st.planDone = p; })} />
      <span className="grow">{x.type === 'learn' ? 'Learn: ' : x.type === 'revise' && x.topic ? 'Revise: ' : ''}{x.topic ? x.topic + ' ' : ''}{x.title}{x.subject && !x.topic ? ': ' + (B.exam.subjects[x.subject]?.name ?? '') : ''}<br /><span className="small mute">{x.minutes} min{x.carried ? ' · moved from an earlier day' : ''}{x.type === 'learn' && x.topic && !topic(x.topic)?.lesson ? ' · lesson pending' : ''}</span></span>
      <button onClick={() => open(x)}>Open</button></div>)}</div>
    {d !== plan.today && <button className="ghost" onClick={() => setD(plan.today)}>Go to today</button>}
  </Page>);
}
const isDoneFor = (s: { planDone: Record<string, boolean>; tests: { id: string }[] }, date: string) => (x: Session) => !!s.planDone[x.id] || (x.type === 'quiz' && s.tests.some((r) => r.id === 'daily-' + date));

export function Revise() {
  const s = useStore((x) => x); const nav = useNavigate(); const now = Date.now();
  const due = Object.values(s.qs).filter((v) => v.due <= now && v.iv < 5).length; const cards = allCards(); const cardsDue = cards.filter((c) => (s.cards[c.k]?.due ?? 0) <= now).length;
  const sheets = B.topics.filter((x) => x.lesson);
  return (<Page title="Revision">
    <p className="small mute">Anything you answer comes back after 1, 3, 7 and 14 days, with a final check after 30. Wrong answers come back the same day.</p>
    <div className="card"><h2>Questions due: {due}</h2><button className="pri" disabled={!due} onClick={() => { if (start(builders.due(20))) nav('/test'); }}>Revise {Math.min(20, due)} questions</button>{!due && <p className="small mute" style={{ margin: '8px 0 0' }}>Nothing is due. Questions enter the schedule once you answer them in a quiz or test.</p>}</div>
    <div className="card"><h2>{t('Flashcards')} due: {cardsDue}</h2><p className="small mute">{cards.length} cards across {sheets.length} lessons.</p><Link className="btn pri" to="/cards">Study flashcards</Link></div>
    <h2 className="sec">Quick revision sheets</h2><div className="list">{sheets.map((x) => <Link key={x.id} className="item" to={`/sheet?topic=${x.id}`}><span className="grow"><b>{x.id}</b> {x.title}</span><span>›</span></Link>)}</div>
  </Page>);
}
export function Sheet() { const [sp] = useSearchParams(); const x = topic(sp.get('topic') || ''); if (!x?.lesson) return <Page title="Quick sheet"><p>No quick sheet for this topic yet.</p></Page>; return <Page title={`${x.id} quick sheet`}><div className="card"><Md text={x.lesson.sections['Quick sheet']} /></div><div className="card"><h2>Memory tricks</h2><Md text={x.lesson.sections['Mnemonics']} /></div><Link className="btn" to={`/lesson/${x.id}`}>Open the full lesson</Link></Page>; }

const allCards = () => B.topics.flatMap((x) => (x.lesson ? x.lesson.flashcards.map((c, i) => ({ k: `${x.id}#${i}`, topic: x.id, front: c[0], back: c[1] })) : []));
export function Cards() {
  const [sp] = useSearchParams(); const tid = sp.get('topic'); const stats = useStore((s) => s.cards);
  const deck = useMemo(() => { const now = Date.now(); return allCards().filter((c) => (tid ? c.topic === tid : (stats[c.k]?.due ?? 0) <= now)).slice(0, tid ? 99 : 20); /* fixed for the session */ // eslint-disable-next-line
  }, [tid]);
  const [i, setI] = useState(0); const [flip, setFlip] = useState(false); const [known, setKnown] = useState(0);
  if (!deck.length) return <Page title={t('Flashcards')}><div className="card"><p>No flashcards are due right now. Cards you know return after 1, 3, 7, 14 and 30 days.</p><Link className="btn" to="/syllabus">Open a lesson to study its cards</Link></div></Page>;
  if (i >= deck.length) return <Page title={t('Flashcards')}><div className="card"><h2>Session finished</h2><p>You knew {known} of {deck.length} cards. The others return today; the ones you knew return later.</p><Link className="btn pri" to="/revise">Back to revision</Link></div></Page>;
  const c = deck[i]; const mark = (ok: boolean) => { setState((s) => { s.cards = { ...s.cards, [c.k]: reviewCard(s.cards[c.k], ok, Date.now()) }; s.streakDays = { ...s.streakDays, [today()]: true }; }); if (ok) setKnown(known + 1); setFlip(false); setI(i + 1); };
  return (<Page title={t('Flashcards')}>
    <div className="row small mute"><span>Card {i + 1} of {deck.length}</span><span className="right">{c.topic}</span></div><Bar v={i / deck.length} />
    <button className="card flash" style={{ width: '100%', marginTop: 10 }} aria-live="polite" onClick={() => setFlip(!flip)}>{flip ? c.back : c.front}</button>
    {!flip ? <button className="pri" style={{ width: '100%' }} onClick={() => setFlip(true)}>Show answer</button> : <div className="row"><button className="grow" onClick={() => mark(false)}>Did not know</button><button className="pri grow" onClick={() => mark(true)}>Knew it</button></div>}
  </Page>);
}
