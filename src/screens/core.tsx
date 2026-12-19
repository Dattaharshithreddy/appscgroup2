import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Page, Bar, Md, Star, pct } from '../ui';
import { B, topic, topicStatus, bankFor, daysBetween, today, subjectName } from '../lib/content';
import { useStore, setState, setNote } from '../lib/store';
import { livePlan, PHASES } from '../lib/planner';
import { builders, start, accuracy } from '../lib/tests';
import { isOpenMistake } from '../lib/scoring';
import { t, tt } from '../lib/i18n';
import { hasGenerator } from '../lib/generators';

export function Onboarding() {
  const nav = useNavigate(); const p0 = useStore((s) => s.profile);
  const [p, setP] = useState({ ...p0, start: today() }); const [step, setStep] = useState(0);
  const scr = B.topics.filter((x) => ['H', 'G', 'S', 'M'].includes(x.subject));
  const done = () => { setState((s) => { s.profile = { ...p, onboarded: true }; }); nav('/', { replace: true }); };
  return (<main>
    <img src="./logo.png" alt="" width={72} height={72} style={{ borderRadius: 16, marginTop: 24 }} />
    <h1 style={{ marginTop: 8 }}>APPSC Group 2 · 60-day preparation</h1>
    <p className="mute">Four short questions set up your plan. You can change every answer later in Settings.</p>
    <Bar v={(step + 1) / 4} />
    <div className="card" style={{ marginTop: 14 }}>
      {step === 0 && <><h2>How many hours can you study each day?</h2>
        <div className="row wrap">{[1, 2, 3, 4, 6, 8].map((h) => <button key={h} className={p.hours === h ? 'on' : ''} onClick={() => setP({ ...p, hours: h })}>{h} h</button>)}</div>
        <label htmlFor="nm">Your name (optional)</label><input id="nm" value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} /></>}
      {step === 1 && <><h2>Where are you starting from?</h2>
        {['Beginner: first attempt, little studied', 'Intermediate: studied once, need practice', 'Advanced: revision and tests only'].map((l, i) => <button key={i} className={'opt' + (p.level === i ? ' sel' : '')} onClick={() => setP({ ...p, level: i })}>{l}</button>)}
        <h2 style={{ marginTop: 12 }}>What should the plan cover?</h2>
        <button className={'opt' + (p.focus === 'SCR' ? ' sel' : '')} onClick={() => setP({ ...p, focus: 'SCR' })}>Screening Test only (the next exam)</button>
        <button className={'opt' + (p.focus === 'ALL' ? ' sel' : '')} onClick={() => setP({ ...p, focus: 'ALL' })}>Screening and Mains together</button></>}
      {step === 2 && <><h2>Language</h2>
        {([['en', 'English'], ['te', 'తెలుగు labels'], ['both', 'English + తెలుగు']] as const).map(([v, l]) => <button key={v} className={'opt' + (p.lang === v ? ' sel' : '')} onClick={() => setP({ ...p, lang: v })}>{l}</button>)}
        <p className="small mute">Lessons and questions are written in English. Telugu covers menu labels, topic names, and a summary, quick sheet and glossary inside each lesson.</p></>}
      {step === 3 && <><h2>Which topics have you already covered?</h2><p className="small mute">Covered topics skip the learning sessions and go straight to revision.</p>
        {scr.map((x) => <label key={x.id} className="row" style={{ color: 'var(--ink)', fontSize: '1rem' }}><input type="checkbox" style={{ width: 22, minHeight: 22 }} checked={p.covered.includes(x.id)} onChange={() => setP({ ...p, covered: p.covered.includes(x.id) ? p.covered.filter((c) => c !== x.id) : [...p.covered, x.id] })} /><span>{x.id} {x.title}</span></label>)}</>}
    </div>
    <div className="row">{step > 0 && <button onClick={() => setStep(step - 1)}>Back</button>}<button className="pri right" onClick={() => (step < 3 ? setStep(step + 1) : done())}>{step < 3 ? 'Next' : 'Create my 60-day plan'}</button></div>
  </main>);
}

export function Home() {
  const s = useStore((x) => x); const nav = useNavigate();
  const plan = useMemo(() => livePlan(s.profile, B.topics, s.planDone, today()), [s.profile, s.planDone]);
  const day = plan.days[plan.today - 1]; const doneN = day.sessions.filter((x) => s.planDone[x.id]).length;
  const left = daysBetween(today() + 'T00:00:00', B.exam.screeningDate + 'T00:00:00'); const acc = accuracy(s);
  const now = Date.now(); const due = Object.values(s.qs).filter((v) => v.due <= now && v.iv < 5).length; const cardsDue = Object.values(s.cards).filter((c) => c.due <= now).length;
  const mistakes = Object.values(s.qs).filter(isOpenMistake).length; const dailyDone = s.tests.some((x) => x.id === 'daily-' + today());
  const complete = B.topics.filter((x) => topicStatus(x).complete).length;
  return (<Page title={s.profile.name ? `Hello, ${s.profile.name}` : 'APPSC Group 2'} back={false} right={<Link className="btn icon ghost" aria-label="Search" to="/search">🔍</Link>}>
    {s.active && <div className="banner warn row"><span className="grow">A test is in progress: {s.active.title}</span><button onClick={() => nav('/test')}>Resume</button></div>}
    <div className="grid3">
      <div className="stat"><b>{left >= 0 ? left : 0}</b><span className="small mute">{t('Days left')} to Screening</span></div>
      <div className="stat"><b>{plan.today}/60</b><span className="small mute">Plan day</span></div>
      <div className="stat"><b>{acc.total.n ? pct(acc.total.ok / acc.total.n) : '-'}</b><span className="small mute">Accuracy</span></div>
    </div>
    <h2 className="sec">{t('Today')} · Phase {day.phase}: {PHASES[day.phase - 1].name}</h2>
    <div className="card"><div className="row"><span className="grow">{doneN} of {day.sessions.length} sessions done</span><Link to="/plan">Open plan</Link></div><Bar v={doneN / Math.max(1, day.sessions.length)} />
      {plan.carried > 0 && <p className="small mute" style={{ marginTop: 8 }}>{plan.carried} missed learning session{plan.carried > 1 ? 's were' : ' was'} moved forward.</p>}</div>
    <div className="list">
      <button className="item" onClick={() => { if (dailyDone) nav('/result/daily-' + today()); else { start(builders.daily()); nav('/test'); } }}><span className="grow"><b>{t('Daily quiz')}</b><br /><span className="small mute">10 questions, 10 minutes, across the five Screening subjects</span></span><span className={'pill ' + (dailyDone ? 'ok' : '')}>{dailyDone ? 'Done' : 'Start'}</span></button>
      <Link className="item" to="/revise"><span className="grow"><b>Revision due</b><br /><span className="small mute">{due} questions and {cardsDue} flashcards are due</span></span><span>›</span></Link>
      <Link className="item" to="/mistakes"><span className="grow"><b>{t('Mistake notebook')}</b><br /><span className="small mute">{mistakes} open mistakes</span></span><span>›</span></Link>
      <Link className="item" to="/ca"><span className="grow"><b>{t('Current affairs')}</b><br /><span className="small mute">Compiled to {B.ca.meta.compiledOn}</span></span><span>›</span></Link>
    </div>
    <h2 className="sec">Content status</h2>
    <Link className="item" to="/audit"><span className="grow"><b>{complete} of {B.topics.length} syllabus topics are complete</b><br /><span className="small mute">The audit lists every topic that still needs a lesson or questions.</span></span><span>›</span></Link>
  </Page>);
}

export function ExamInfo() {
  const e = B.exam;
  return (<Page title={t('Exam information')}>
    <div className={'banner ' + (e.verificationLevel === 'OFFICIAL' ? 'ok' : 'warn')}><b>Verification: {e.verificationLevel === 'OFFICIAL' ? 'official source' : 'secondary sources only'}.</b> {e.verificationNote} Checked on {e.verifiedOn}.</div>
    <div className="card"><h2>Notification</h2><p>No. {e.notification.number}, dated {e.notification.date}.</p><p className="small mute">{e.notification.status}</p><p><b>Screening Test:</b> {e.screeningDate}</p><p><b>Syllabus:</b> {e.syllabusVersion}</p></div>
    {e.stages.map((st) => <div className="card" key={st.id}><h2>{tt(st.name, st.te)}</h2><p>{st.role}</p>
      {st.papers.map((p) => <div key={p.id} className="scroll" style={{ marginBottom: 8 }}><p><b>{p.name}</b></p><table><tbody><tr><th>Questions</th><td>{p.questions}</td><th>Marks</th><td>{p.marks}</td><th>Minutes</th><td>{p.minutes}</td></tr></tbody></table>
        <table style={{ marginTop: 6 }}><thead><tr><th>Section</th><th>Questions</th></tr></thead><tbody>{p.sections.map((x) => <tr key={x.subject}><td>{subjectName(x.subject)}</td><td>{x.questions}</td></tr>)}</tbody></table></div>)}</div>)}
    <div className="card"><h2>Negative marking</h2><p>{e.negativeMarking}</p><h2>Medium</h2><p>{e.medium}</p></div>
    <div className="card"><h2>Sources</h2>{e.sources.map((x) => <p key={x.url}><a href={x.url} target="_blank" rel="noreferrer">{x.name}</a></p>)}</div>
  </Page>);
}

export function Syllabus() {
  const lessons = useStore((s) => s.lessons); const [paper, setPaper] = useState('SCR'); const PN: Record<string, string> = { SCR: 'Screening', P1: 'Mains Paper I', P2: 'Mains Paper II', CPT: 'CPT' };
  const papers = [...new Set(Object.values(B.exam.subjects).map((x) => x.paper))];
  const subs = Object.entries(B.exam.subjects).filter(([, v]) => v.paper === paper);
  return (<Page title={t('Syllabus')} back={false} right={<Link className="btn icon ghost" aria-label="Search" to="/search">🔍</Link>}>
    <div className="tabs" role="tablist">{papers.map((p) => <button key={p} role="tab" aria-selected={p === paper} className={p === paper ? 'on' : ''} onClick={() => setPaper(p)}>{PN[p] ?? p}</button>)}</div>
    {subs.map(([sid, sub]) => { const ts = B.topics.filter((x) => x.subject === sid); const read = ts.filter((x) => lessons[x.id]?.done).length;
      return (<div key={sid}><h2 className="sec">{tt(sub.name, sub.te)} · {read}/{ts.length} read</h2><div className="list">
        {ts.map((x) => { const st = topicStatus(x); return (<Link key={x.id} className="item" to={`/lesson/${x.id}`}><span className="grow"><b>{x.id}</b> {tt(x.title, x.te)}<br /><span className="small mute">{x.hours} h · priority {x.priority}/3</span></span>
          {lessons[x.id]?.done ? <span className="pill ok">Read</span> : st.complete ? <span className="pill">Ready</span> : <span className="pill warn">Pending</span>}</Link>); })}</div></div>); })}
    <Link className="item" to="/audit"><span className="grow">{t('Content audit')}: what is complete and what is pending</span><span>›</span></Link>
  </Page>);
}

const DEPTH: Record<string, string[]> = { Story: ['Story'], Quick: ['Quick sheet'], Standard: ['Simple', 'Key facts', 'Chronology', 'Compare', 'Mnemonics', 'Confusions', 'Traps'], Detailed: ['Simple', 'Detailed', 'Key facts', 'Chronology', 'Compare', 'Mnemonics', 'Confusions', 'Traps', 'Current link', 'Quick sheet'], 'Fact bank': ['Fact bank'] };
const HEAD: Record<string, string> = { Story: 'The story', 'Telugu story': 'కథ రూపంలో', Simple: 'In simple words', Detailed: 'In detail', 'Key facts': 'Key facts', Chronology: 'Chronology', Compare: 'Comparison tables', Mnemonics: 'Memory tricks', Confusions: 'Commonly confused', Traps: 'How examiners set traps', 'Current link': 'Link to current affairs', 'Quick sheet': 'Quick revision sheet', 'Fact bank': 'Fact bank: finer details the exam picks' };
export function Lesson() {
  const { id = '' } = useParams(); const nav = useNavigate(); const x = topic(id); const [depth, setDepth] = useState('Standard'); const [storyTe, setStoryTe] = useState<boolean | null>(null);
  const done = useStore((s) => !!s.lessons[id]?.done); const note = useStore((s) => s.notes['l:' + id] || ''); const lang = useStore((s) => s.profile.lang);
  const ix = B.topics.findIndex((y) => y.id === id); const prevT = B.topics[ix - 1]; const nextT = B.topics[ix + 1];
  if (!x) return <Page title="Topic not found"><p>No topic has the code {id}.</p></Page>;
  const st = topicStatus(x); const n = bankFor(id).length;
  const practise = (mode: 'practice' | 'exam') => { if (start(builders.topic(id, 15, mode))) nav('/test'); };
  return (<Page title={`${x.id} ${x.title}`} right={<Star k={'l:' + id} />}>
    <p className="small mute">{tt(subjectName(x.subject), B.exam.subjects[x.subject].te)} · {x.te}</p>
    <div className="card"><h3>Official syllabus wording</h3><p className="small">{x.official}</p><p className="small mute">Text from the official APPSC syllabus for Group-II Services.</p></div>
    {x.feed && <div className="card"><p>This topic is taught through the current-affairs feed, which carries dated entries with source links, monthly revision lists and monthly tests.</p><Link className="btn pri" to={x.id === 'C3' ? '/ca?scope=A' : '/ca'}>Open current affairs</Link></div>}
    {!x.lesson && !x.feed && <div className="banner warn"><b>Lesson pending.</b> This topic is mapped from the syllabus but its lesson has not been written yet. It is listed in the content audit and is not counted as complete.</div>}
    {x.lesson && <>
      {lang !== 'en' && x.lesson.sections['Telugu summary'] && <div className="card" lang="te"><h2>తెలుగులో సారాంశం</h2><Md text={x.lesson.sections['Telugu summary']} />{x.lesson.sections['Telugu quick sheet'] && <><h2 style={{ marginTop: 10 }}>త్వరిత పునశ్చరణ</h2><Md text={x.lesson.sections['Telugu quick sheet']} /></>}<p className="small mute" lang="en">Telugu text was written by an AI model and has not been reviewed.</p></div>}
      <div className="tabs" role="tablist" aria-label="Explanation depth">{Object.keys(DEPTH).filter((d) => (d !== 'Fact bank' && d !== 'Story') || !!x.lesson!.sections[d]).map((d) => <button key={d} role="tab" aria-selected={d === depth} className={d === depth ? 'on' : ''} onClick={() => setDepth(d)}>{d}</button>)}</div>
      {depth === 'Story' && x.lesson.sections['Telugu story'] && (() => { const te = storyTe ?? lang === 'te'; return <div className="tabs" role="tablist" aria-label="Story language"><button role="tab" aria-selected={!te} className={!te ? 'on' : ''} onClick={() => setStoryTe(false)}>English</button><button role="tab" aria-selected={te} className={te ? 'on' : ''} lang="te" onClick={() => setStoryTe(true)}>తెలుగు</button></div>; })()}
      {(depth === 'Story' && x.lesson.sections['Telugu story'] && (storyTe ?? lang === 'te') ? ['Telugu story'] : DEPTH[depth]).filter((k) => x.lesson!.sections[k]).map((k) => <div className="card" key={k}><h2>{HEAD[k]}</h2><Md text={x.lesson!.sections[k]} /></div>)}
      {depth === 'Story' && x.lesson.sections['Telugu story'] && (storyTe ?? lang === 'te') && <p className="small mute">Telugu text was written by an AI model and has not been reviewed.</p>}
      {depth !== 'Quick' && x.lesson.telugu.length > 0 && <div className="card"><h2>తెలుగు పదకోశం · Telugu glossary</h2><div className="scroll"><table><tbody>{x.lesson.telugu.map((p, i) => <tr key={i}><td>{p[0]}</td><td>{p[1]}</td></tr>)}</tbody></table></div></div>}
      <div className="card"><h2>Flashcards</h2><p className="small mute">{x.lesson.flashcards.length} cards for this topic.</p><Link className="btn" to={`/cards?topic=${id}`}>Study these cards</Link></div>
    </>}
    <div className="card"><h2>Practice</h2>
      {x.generated ? <p className="small mute">Questions for this topic are generated fresh each time, with worked solutions.{n ? ` ${n} written questions are also in the bank.` : ''}</p> : <p className="small mute">{n} questions in the bank{n < 15 && !x.feed ? ' (15 are needed before this topic counts as complete)' : ''}.</p>}
      <div className="row wrap"><button className="pri" disabled={!n && !hasGenerator(id)} onClick={() => practise('practice')}>Practise with instant feedback</button><button disabled={!n && !hasGenerator(id)} onClick={() => practise('exam')}>Timed topic test</button></div></div>
    <div className="card"><label htmlFor="note" style={{ marginTop: 0 }}>My notes on this topic</label><textarea id="note" key={id} rows={3} defaultValue={note} onBlur={(e) => setNote('l:' + id, e.target.value)} /></div>
    {(x.lesson || x.feed) && <button className={done ? '' : 'pri'} style={{ width: '100%' }} onClick={() => setState((s) => { s.lessons = { ...s.lessons, [id]: { done: !done, ts: Date.now() } }; })}>{done ? 'Marked as read · tap to undo' : 'Mark lesson as read'}</button>}
    <div className="row" style={{ marginTop: 12 }}>{prevT && <Link className="btn" to={`/lesson/${prevT.id}`} replace>← {prevT.id}</Link>}{nextT && <Link className="btn right" to={`/lesson/${nextT.id}`} replace>{nextT.id} →</Link>}</div>
    {!st.complete && <p className="small mute" style={{ marginTop: 10 }}>Status: pending ({!st.hasLesson ? 'lesson missing' : ''}{!st.hasLesson && !st.hasQ ? ', ' : ''}{!st.hasQ ? `questions ${st.n}/15` : ''}).</p>}
  </Page>);
}

export function Audit() {
  const rows = B.topics.map((x) => ({ x, st: topicStatus(x) })); const c = rows.filter((r) => r.st.complete).length;
  const pyq = B.questions.filter((q) => q.kind === 'pyq').length;
  return (<Page title={t('Content audit')}>
    <div className="grid2"><div className="stat"><b>{B.topics.length}</b><span className="small mute">syllabus topics mapped</span></div><div className="stat"><b>{c}</b><span className="small mute">complete</span></div>
      <div className="stat"><b>{rows.filter((r) => r.st.hasLesson).length}</b><span className="small mute">with a lesson</span></div><div className="stat"><b>{rows.filter((r) => r.st.hasQ).length}</b><span className="small mute">with enough practice</span></div>
      <div className="stat"><b>{B.questions.length}</b><span className="small mute">questions in the bank</span></div><div className="stat"><b>{pyq}</b><span className="small mute">previous-year questions</span></div></div>
    <p className="small mute" style={{ marginTop: 10 }}>A topic is complete when it has a lesson and at least 15 questions (or a question generator). Bundle {B.version}, built {B.builtAt.slice(0, 10)}.</p>
    <div className="scroll"><table><thead><tr><th>Topic</th><th>Lesson</th><th>Questions</th><th>Status</th></tr></thead><tbody>
      {rows.map(({ x, st }) => <tr key={x.id}><td><Link to={`/lesson/${x.id}`}>{x.id}</Link> {x.title}</td><td>{x.feed ? 'feed' : st.hasLesson ? 'yes' : 'no'}</td><td>{x.generated ? 'generated' : st.n}</td><td><span className={'pill ' + (st.complete ? 'ok' : 'warn')}>{st.complete ? 'Complete' : 'Pending'}</span></td></tr>)}</tbody></table></div>
  </Page>);
}
