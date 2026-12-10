import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Page, QView, Bar, pct, mmss, KIND } from '../ui';
import { B, topic, subjectName, question, bankFor, today } from '../lib/content';
import { useStore, setState, getState } from '../lib/store';
import { builders, start, finish, accuracy, weakTopics, allPapers, paperStatus, subjectCapacity } from '../lib/tests';
import { isOpenMistake, STEPS } from '../lib/scoring';
import { hasGenerator } from '../lib/generators';
import { t } from '../lib/i18n';
import type { ActiveTest, Question } from '../lib/types';

export function go(nav: ReturnType<typeof useNavigate>, tst: ActiveTest) { if (start(tst)) nav('/test'); }

export function TestRunner() {
  const nav = useNavigate(); const a = useStore((s) => s.active);
  const [left, setLeft] = useState(a?.left ?? 0); const [pal, setPal] = useState(false); const [confirm, setConfirm] = useState(false); const [warn, setWarn] = useState('');
  const leftRef = useRef(left); leftRef.current = left; const qStart = useRef(Date.now());
  const save = (fn?: (x: ActiveTest) => void) => setState((s) => { if (!s.active) return; const x = { ...s.active, answers: s.active.answers.slice(), flags: s.active.flags.slice(), conf: s.active.conf.slice(), spent: s.active.spent.slice(), left: leftRef.current }; const d = Math.round((Date.now() - qStart.current) / 1000); x.spent[x.idx] += d; qStart.current = Date.now(); fn?.(x); s.active = x; });
  const submit = () => { save(); const cur = getState().active; if (!cur) return; const r = finish({ ...cur, left: leftRef.current }); nav('/result/' + r.id, { replace: true }); };
  useEffect(() => { if (!a || !a.timed) return; const id = setInterval(() => { setLeft((l) => { const n = l - 1; if (n === 600 && a.seconds > 900) setWarn('10 minutes left.'); if (n === 60) setWarn('1 minute left.'); if (n % 10 === 0) setTimeout(() => save(), 0); if (n <= 0) { clearInterval(id); setTimeout(submit, 0); return 0; } return n; }); }, 1000);
    const vis = () => { if (document.hidden) save(); }; document.addEventListener('visibilitychange', vis); return () => { clearInterval(id); document.removeEventListener('visibilitychange', vis); }; // eslint-disable-next-line
  }, [a?.id]);
  if (!a) return <Page title="Test"><p>No test is in progress.</p><Link className="btn pri" to="/tests">Choose a test</Link></Page>;
  const q = a.questions[a.idx]; const ans = a.answers[a.idx]; const practice = a.mode === 'practice'; const shown = practice && ans >= 0;
  const answered = a.answers.filter((x) => x >= 0).length;
  const move = (i: number) => save((x) => { x.idx = Math.max(0, Math.min(x.questions.length - 1, i)); });
  return (<>
    <header className="top"><h1>{a.title}</h1>{a.timed && <span className={'timer' + (left < 60 ? ' low' : '')} aria-label="Time left">{mmss(left)}</span>}<button className="icon" aria-label="Question palette" onClick={() => setPal(!pal)}>▦</button></header>
    <main>
      {warn && <div className="banner warn row" role="alert"><span className="grow">{warn}</span><button className="ghost" onClick={() => setWarn('')}>OK</button></div>}
      <div className="row small mute" style={{ marginBottom: 8 }}><span>Question {a.idx + 1} of {a.questions.length}</span><span className="right">{answered} answered{a.negative > 0 ? ' · wrong answer costs 1/3 mark' : ''}</span></div>
      <Bar v={(a.idx + 1) / a.questions.length} />
      {pal && <div className="card" style={{ marginTop: 10 }}><div className="pal">{a.questions.map((_, i) => <button key={i} className={(a.answers[i] >= 0 ? 'a ' : '') + (a.flags[i] ? 'f ' : '') + (i === a.idx ? 'c' : '')} aria-label={`Question ${i + 1}${a.answers[i] >= 0 ? ', answered' : ''}${a.flags[i] ? ', marked for review' : ''}`} onClick={() => { move(i); setPal(false); }}>{i + 1}</button>)}</div><p className="small mute" style={{ margin: '8px 0 0' }}>Green: answered. Yellow: marked for review.</p></div>}
      <div className="card" style={{ marginTop: 10 }}><QView q={q} chosen={ans} reveal={shown} onPick={shown ? undefined : (i) => save((x) => { x.answers[x.idx] = x.answers[x.idx] === i && !practice ? -1 : i; })} />
        {shown && <Link className="small" to={`/lesson/${q.topic}`}>Revisit lesson {q.topic}</Link>}</div>
      <div className="row wrap">
        <button className={a.flags[a.idx] ? 'on' : ''} aria-pressed={a.flags[a.idx]} onClick={() => save((x) => { x.flags[x.idx] = !x.flags[x.idx]; })}>⚑ Mark for review</button>
        <button className={a.conf[a.idx] === 1 ? 'on' : ''} aria-pressed={a.conf[a.idx] === 1} onClick={() => save((x) => { x.conf[x.idx] = x.conf[x.idx] === 1 ? 0 : 1; })}>Guess</button>
        {!practice && ans >= 0 && <button onClick={() => save((x) => { x.answers[x.idx] = -1; })}>Clear</button>}
      </div>
      <div className="row" style={{ marginTop: 10 }}><button disabled={a.idx === 0} onClick={() => move(a.idx - 1)}>{t('Previous')}</button>
        {a.idx < a.questions.length - 1 ? <button className="pri right" onClick={() => move(a.idx + 1)}>{t('Next')}</button> : <button className="pri right" onClick={() => setConfirm(true)}>{t('Submit')}</button>}</div>
      {a.idx < a.questions.length - 1 && <button className="ghost" style={{ marginTop: 6 }} onClick={() => setConfirm(true)}>Finish and submit</button>}
      {confirm && <div className="card" role="alertdialog" aria-label="Submit test" style={{ marginTop: 10 }}><p><b>Submit now?</b> {answered} answered, {a.questions.length - answered} blank, {a.flags.filter(Boolean).length} marked for review.</p><div className="row"><button onClick={() => setConfirm(false)}>Keep working</button><button className="pri right" onClick={submit}>Submit test</button></div></div>}
      <button className="ghost small" style={{ marginTop: 16 }} onClick={() => { save(); nav('/'); }}>Pause and leave (progress is saved)</button>
    </main></>);
}

export function Result() {
  const { id = '' } = useParams(); const r = useStore((s) => s.tests.find((x) => x.id === id)); const [only, setOnly] = useState<'all' | 'wrong'>('wrong');
  if (!r) return <Page title="Result"><p>This result is no longer stored.</p></Page>;
  const rows = Object.entries(r.bySubject);
  const list = r.questions.map((q, i) => ({ q, i })).filter(({ q, i }) => only === 'all' || r.answers[i] !== q.answer);
  return (<Page title="Result">
    <div className="card"><h2>{r.title}</h2><p className="small mute">{new Date(r.ts).toLocaleString()} · time used {mmss(r.secs)}</p>
      <p style={{ fontSize: '1.6rem', fontWeight: 700, margin: 0 }}>{r.marks} / {r.max}</p><p className="small mute">{r.correct} correct − {r.negative} lost to {r.wrong} wrong answers = {r.marks} marks. {r.blank} left blank.</p>
      <Bar v={Math.max(0, r.marks) / r.max} /></div>
    <div className="grid3"><div className="stat"><b>{r.correct}</b><span className="small mute">Correct</span></div><div className="stat"><b>{r.wrong}</b><span className="small mute">Wrong</span></div><div className="stat"><b>{r.blank}</b><span className="small mute">Blank</span></div></div>
    <h2 className="sec">By subject</h2><div className="scroll"><table><thead><tr><th>Subject</th><th>Correct</th><th>Wrong</th><th>Blank</th><th>Marks</th></tr></thead><tbody>{rows.map(([s, v]) => <tr key={s}><td>{subjectName(s)}</td><td>{v[0]}</td><td>{v[1]}</td><td>{v[2]}</td><td>{Math.round((v[0] - v[1] * (r.wrong ? r.negative / r.wrong : 0)) * 100) / 100}</td></tr>)}</tbody></table></div>
    <h2 className="sec">By topic</h2><div className="scroll"><table><tbody>{Object.entries(r.byTopic).map(([tp, v]) => <tr key={tp}><td><Link to={`/lesson/${tp}`}>{tp}</Link> {topic(tp)?.title}</td><td>{v[0]}/{v[0] + v[1] + v[2]}</td></tr>)}</tbody></table></div>
    {r.questions.length > 0 ? <><h2 className="sec">Review</h2><div className="tabs"><button className={only === 'wrong' ? 'on' : ''} onClick={() => setOnly('wrong')}>Wrong and blank</button><button className={only === 'all' ? 'on' : ''} onClick={() => setOnly('all')}>All questions</button></div>
      {list.length === 0 && <p className="mute">Nothing wrong or blank in this test.</p>}
      {list.map(({ q, i }) => <div className="card" key={q.id}><QView q={q} chosen={r.answers[i]} reveal n={i + 1} /><p className="small mute">{r.answers[i] < 0 ? 'You left this blank.' : r.answers[i] === q.answer ? 'You answered correctly.' : `You chose ${'ABCD'[r.answers[i]]}.`} <Link to={`/lesson/${q.topic}`}>Revisit lesson {q.topic}</Link></p></div>)}</> : <p className="small mute">Question-by-question review is kept for the eight most recent tests.</p>}
  </Page>);
}

export function Results() {
  const s = useStore((x) => x); const a = useMemo(() => accuracy(s), [s.attempts]);
  const mocks = s.tests.filter((x) => x.kind === 'mock');
  return (<Page title={t('Results and analytics')}>
    {a.total.n === 0 && <div className="card"><p>No answers recorded yet. Analytics appear after your first quiz or test.</p><Link className="btn pri" to="/tests">Take a test</Link></div>}
    {a.total.n > 0 && <><div className="grid3"><div className="stat"><b>{a.total.n}</b><span className="small mute">answers</span></div><div className="stat"><b>{pct(a.total.ok / a.total.n)}</b><span className="small mute">accuracy</span></div><div className="stat"><b>{Math.round(a.avgSecs)}s</b><span className="small mute">per question</span></div></div>
      {a.guess.n > 0 && <p className="small mute" style={{ marginTop: 8 }}>Answers you marked as guesses: {a.guess.ok} of {a.guess.n} correct ({pct(a.guess.ok / a.guess.n)}). With 1/3 negative marking a guess pays only above 25%.</p>}
      <h2 className="sec">By subject</h2>{Object.entries(a.subjects).map(([k, v]) => <div className="card" key={k}><div className="row"><span className="grow">{subjectName(k)}</span><b>{pct(v.ok / v.n)}</b></div><Bar v={v.ok / v.n} /><span className="small mute">{v.ok} of {v.n}</span></div>)}
      <h2 className="sec">By topic, weakest first</h2><div className="scroll"><table><thead><tr><th>Topic</th><th>Answers</th><th>Accuracy</th><th>Avg time</th></tr></thead><tbody>{a.topics.map((x) => <tr key={x.topic}><td><Link to={`/lesson/${x.topic}`}>{x.topic}</Link> {topic(x.topic)?.title}</td><td>{x.n}</td><td>{pct(x.acc)}</td><td>{Math.round(x.secs / x.n)}s</td></tr>)}</tbody></table></div></>}
    {mocks.length > 1 && <><h2 className="sec">Mock score trend</h2><div className="card">{mocks.slice().reverse().map((m) => <div key={m.id} style={{ marginBottom: 6 }}><div className="row small"><span className="grow">{new Date(m.ts).toLocaleDateString()}</span><b>{m.marks}/{m.max}</b></div><Bar v={Math.max(0, m.marks) / m.max} /></div>)}</div></>}
    <h2 className="sec">Test history</h2>{s.tests.length === 0 && <p className="mute">No tests taken yet.</p>}
    <div className="list">{s.tests.map((x) => <Link key={x.id} className="item" to={`/result/${x.id}`}><span className="grow">{x.title}<br /><span className="small mute">{new Date(x.ts).toLocaleString()}</span></span><b>{x.marks}/{x.max}</b></Link>)}</div>
  </Page>);
}

export function Tests() {
  const nav = useNavigate(); const tests = useStore((s) => s.tests); const [sub, setSub] = useState('H'); const [month, setMonth] = useState(B.ca.months[B.ca.months.length - 1].month);
  const papers = allPapers(); const dailyDone = tests.some((x) => x.id === 'daily-' + today());
  return (<Page title={t('Tests')} back={false}>
    <h2 className="sec">Full-length mocks</h2>
    {papers.map((p) => { const st = paperStatus(p); return (<div className="card" key={p.id}><h3>{p.name}</h3><p className="small mute">{p.questions} questions · {p.marks} marks · {p.minutes} minutes · 1/3 negative marking</p>
      {st.ready ? <><div className="row wrap">{[1, 2, 3, 4].map((n) => <button key={n} onClick={() => go(nav, builders.paper(p, n))}>Mock {n}</button>)}</div>
        <p className="small mute" style={{ marginTop: 8 }}>Question pool: {st.short.map((x) => `${subjectName(x.subject)} ${subjectCapacity(x.subject) === Infinity ? 'written + generated' : subjectCapacity(x.subject)}`).join('; ')}. A section with fewer than twice the questions it needs will repeat some questions across mocks.</p></>
        : <div className="banner warn" style={{ marginBottom: 0 }}><b>Locked: needs {st.missing} more questions.</b> {st.short.filter((x) => x.have < x.need).map((x) => `${subjectName(x.subject)}: ${x.have}/${x.need}`).join('; ')}. A full paper will not be offered until every section can be filled with real questions.</div>}</div>); })}
    <h2 className="sec">Shorter tests</h2>
    <div className="list">
      <button className="item" onClick={() => (dailyDone ? nav('/result/daily-' + today()) : go(nav, builders.daily()))}><span className="grow"><b>{t('Daily quiz')}</b><br /><span className="small mute">10 questions · 10 minutes</span></span><span className={'pill ' + (dailyDone ? 'ok' : '')}>{dailyDone ? 'Done today' : 'Start'}</span></button>
      <button className="item" onClick={() => go(nav, builders.weekly())}><span className="grow"><b>Weekly test</b><br /><span className="small mute">50 questions · 50 minutes · all five Screening subjects</span></span><span>›</span></button>
      <button className="item" onClick={() => go(nav, builders.mixed(25))}><span className="grow"><b>Mixed test</b><br /><span className="small mute">25 questions · 25 minutes</span></span><span>›</span></button>
    </div>
    <div className="card"><h3>Subject test</h3><div className="row"><select aria-label="Subject" value={sub} onChange={(e) => setSub(e.target.value)}>{Object.entries(B.exam.subjects).filter(([k]) => B.topics.some((x) => x.subject === k && (bankFor(x.id).length || hasGenerator(x.id)))).map(([k, v]) => <option key={k} value={k}>{v.name}</option>)}</select><button className="pri" onClick={() => go(nav, builders.subject(sub, 30))}>{t('Start')}</button></div><p className="small mute" style={{ margin: '8px 0 0' }}>Up to 30 questions from the topics that have content.</p></div>
    <div className="card"><h3>Current-affairs test</h3><div className="row"><select aria-label="Month" value={month} onChange={(e) => setMonth(e.target.value)}>{B.ca.months.map((m) => <option key={m.month}>{m.month}</option>)}</select><button className="pri" onClick={() => go(nav, builders.ca(month))}>{t('Start')}</button></div><button className="ghost" onClick={() => go(nav, builders.caAll(30))}>30 questions from all months</button></div>
    <div className="list"><Link className="item" to="/bank"><span className="grow">{t('Question bank')} and topic tests</span><span>›</span></Link><Link className="item" to="/pyq"><span className="grow">{t('Previous-year questions')}</span><span>›</span></Link><Link className="item" to="/cpt"><span className="grow">{t('Computer Proficiency Test')} practice</span><span>›</span></Link><Link className="item" to="/results"><span className="grow">{t('Results and analytics')}</span><span>›</span></Link></div>
  </Page>);
}

export function Bank() {
  const nav = useNavigate(); const [sp] = useSearchParams(); const focus = sp.get('q'); const fq = focus ? question(focus) : undefined;
  const [tid, setTid] = useState(fq?.topic ?? 'H1'); const [show, setShow] = useState<string | null>(focus);
  const qs = bankFor(tid); const counts = useMemo(() => { const c: Record<string, number> = {}; for (const q of B.questions) c[q.kind] = (c[q.kind] || 0) + 1; return c; }, []);
  const withQ = B.topics.filter((x) => bankFor(x.id).length || hasGenerator(x.id));
  return (<Page title={t('Question bank')}>
    <div className="card"><h3>What is in the bank</h3><div className="scroll"><table><tbody>
      <tr><td>A. Previous-year questions (text from real booklets; answers not from the official key)</td><td>{counts.pyq || 0}</td></tr><tr><td>B. Adapted from previous-year questions</td><td>0</td></tr><tr><td>C. New practice questions (written for this app)</td><td>{(counts.practice || 0) + (counts.current || 0)}</td></tr><tr><td>D. Generated mental-ability questions</td><td>unlimited, computed</td></tr></tbody></table></div>
      <p className="small mute" style={{ margin: '8px 0 0' }}>Every question carries its type. A question is labelled as a previous-year question only when its text was transcribed from a real APPSC booklet.</p></div>
    <label htmlFor="tp">Topic</label><select id="tp" value={tid} onChange={(e) => { setTid(e.target.value); setShow(null); }}>{withQ.map((x) => <option key={x.id} value={x.id}>{x.id} {x.title} ({hasGenerator(x.id) && !bankFor(x.id).length ? 'generated' : bankFor(x.id).length})</option>)}</select>
    <div className="row wrap" style={{ margin: '10px 0' }}><button className="pri" onClick={() => go(nav, builders.topic(tid, 15, 'practice'))}>Practise this topic</button><button onClick={() => go(nav, builders.topic(tid, 15, 'exam'))}>Timed test</button></div>
    {qs.length === 0 && <p className="mute">Questions for this topic are generated when you start a practice set.</p>}
    {qs.map((q, i) => <div className="card" key={q.id}>{show === q.id ? <QView q={q} chosen={-1} reveal n={i + 1} /> : <><p style={{ fontWeight: 600 }}>{i + 1}. {q.q}</p><div className="row"><span className="pill">{KIND[q.kind][0]}</span><button className="ghost right" onClick={() => setShow(q.id)}>Show answer</button></div></>}</div>)}
  </Page>);
}

export function Pyq() {
  const nav = useNavigate(); const papers = B.pyq.papers; const [pid, setPid] = useState(papers[papers.length - 1]?.id ?? ''); const [show, setShow] = useState<string | null>(null); const [tab, setTab] = useState<'keyed' | 'open'>('keyed');
  const qs = useMemo(() => B.questions.filter((q) => q.kind === 'pyq' && q.paper === pid), [pid]); const open = B.pyq.unkeyed.filter((q) => q.paper === pid); const p = papers.find((x) => x.id === pid);
  if (!papers.length) return (<Page title={t('Previous-year questions')}><div className="banner warn"><b>No previous-year paper has been imported yet.</b> This section stays empty until a real paper is added.</div><button className="pri" onClick={() => nav('/tests')}>Open tests</button></Page>);
  return (<Page title={t('Previous-year questions')}>
    <div className="banner warn"><b>Read this first.</b> The questions below are transcribed from scans of the real APPSC booklets. APPSC's official answer keys were not available, so every answer shown here was worked out for this app and may differ from the official key. Questions that depend on a picture, or whose answer could not be settled with confidence, are not used in tests.</div>
    <div className="tabs">{papers.map((x) => <button key={x.id} className={x.id === pid ? 'on' : ''} onClick={() => { setPid(x.id); setShow(null); }}>{x.short}</button>)}</div>
    {p && <div className="card"><h2>{p.label}</h2><div className="grid3"><div className="stat"><b>{p.keyed}</b><span className="small mute">usable in tests</span></div><div className="stat"><b>{p.unkeyed}</b><span className="small mute">no confident answer</span></div><div className="stat"><b>{p.skipped}</b><span className="small mute">not transcribed</span></div></div>
      <button className="pri" style={{ marginTop: 10, width: '100%' }} disabled={!qs.length} onClick={() => go(nav, builders.pyq(pid))}>Take this paper · {qs.length} questions · {qs.length} minutes</button>
      {pid !== '2024' && <p className="small mute" style={{ margin: '8px 0 0' }}>This paper followed the older pattern, which also asked AP history, polity and economy in the Screening Test, and its current-affairs questions are dated.</p>}</div>}
    <div className="tabs"><button className={tab === 'keyed' ? 'on' : ''} onClick={() => setTab('keyed')}>With answers ({qs.length})</button><button className={tab === 'open' ? 'on' : ''} onClick={() => setTab('open')}>Without a confident answer ({open.length})</button></div>
    {tab === 'keyed' && qs.map((q) => <div className="card" key={q.id}>{show === q.id ? <QView q={q} chosen={-1} reveal /> : <><p style={{ fontWeight: 600, whiteSpace: 'pre-wrap' }}>{q.src?.split(', ').pop()}. {q.q}</p><div className="row"><span className="pill">{q.topic}</span><button className="ghost right" onClick={() => setShow(q.id)}>Show answer</button></div></>}</div>)}
    {tab === 'open' && open.map((q) => <div className="card" key={q.no}><p style={{ fontWeight: 600, whiteSpace: 'pre-wrap' }}>Q{q.no}. {q.q}</p><ol>{q.options.map((o, i) => <li key={i}>{o}</li>)}</ol>{q.why && <p className="small mute">Why no answer is given: {q.why}</p>}</div>)}
  </Page>);
}

export function Mistakes() {
  const s = useStore((x) => x); const nav = useNavigate(); const [open, setOpen] = useState<string | null>(null);
  const items = Object.entries(s.qs).filter(([, v]) => isOpenMistake(v)).map(([id, v]) => ({ q: (question(id) ?? s.genq[id]) as Question | undefined, v })).filter((x) => x.q).sort((a, b) => b.v.last - a.v.last);
  return (<Page title={t('Mistake notebook')}>
    <p className="small mute">A question stays here until you answer it correctly twice in a row. Each one returns for revision after {STEPS.slice(1).join(', ')} days.</p>
    {items.length === 0 ? <div className="card"><p>No open mistakes. Wrong answers from any quiz or test are collected here automatically.</p><Link className="btn pri" to="/tests">Take a test</Link></div>
      : <button className="pri" style={{ width: '100%', marginBottom: 12 }} onClick={() => go(nav, builders.mistakes(20))}>Retest {Math.min(20, items.length)} mistakes</button>}
    {items.map(({ q, v }) => <div className="card" key={q!.id}>{open === q!.id ? <QView q={q!} chosen={v.ch} reveal /> : <p style={{ fontWeight: 600 }}>{q!.q}</p>}
      <div className="row small mute"><span className="grow">{q!.topic} · wrong {v.wrong}× · correct streak {v.streak}/2</span><button className="ghost" onClick={() => setOpen(open === q!.id ? null : q!.id)}>{open === q!.id ? 'Hide' : 'Explain'}</button></div></div>)}
  </Page>);
}

export function Weak() {
  const s = useStore((x) => x); const nav = useNavigate(); const weak = useMemo(() => weakTopics(s), [s.attempts]);
  return (<Page title={t('Weak-topic training')}>
    <p className="small mute">A topic is weak when you have answered at least five of its questions and fewer than 60% were correct.</p>
    {weak.length === 0 ? <div className="card"><p>No weak topics found yet. {s.attempts.length < 20 ? 'Answer more questions so the app can measure each topic.' : 'Every topic you have attempted is at 60% or above.'}</p><Link className="btn pri" to="/tests">Take a test</Link></div>
      : <><button className="pri" style={{ width: '100%', marginBottom: 12 }} onClick={() => go(nav, builders.weak(weak.slice(0, 4).map((w) => w.topic), 20))}>Train my {Math.min(4, weak.length)} weakest topics · 20 questions</button>
        {weak.map((w) => <div className="card" key={w.topic}><div className="row"><span className="grow"><b>{w.topic}</b> {topic(w.topic)?.title}</span><b>{pct(w.acc)}</b></div><Bar v={w.acc} /><div className="row" style={{ marginTop: 8 }}><Link className="btn" to={`/lesson/${w.topic}`}>Re-read lesson</Link><button className="right" onClick={() => go(nav, builders.weak([w.topic], 10))}>10 questions</button></div></div>)}</>}
  </Page>);
}
