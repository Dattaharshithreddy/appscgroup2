import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { Page, QView, mmss } from '../ui';
import { B, topic, question, today, syncContent, usingDownloaded, removeDownloaded, bundledVersion, REMOTE, bankFor } from '../lib/content';
import { useStore, setState, getState, replaceState, resetState, toggleMark, setNote } from '../lib/store';
import { builders, start } from '../lib/tests';
import { evalFormula, Grid } from '../lib/formula';
import { t } from '../lib/i18n';
import { caAge } from './study';

export function More() {
  const items: [string, string, string][] = [['/plan', 'Planner', '60-day plan with rescheduling'], ['/exam', 'Exam information', 'Stages, papers, marks, negative marking'], ['/search', 'Search', 'Lessons, questions, current affairs'], ['/revise', 'Flashcards', 'Spaced revision and quick sheets'], ['/mistakes', 'Mistake notebook', 'Every wrong answer, until fixed'], ['/weak', 'Weak-topic training', 'Practice built from your accuracy'], ['/results', 'Results and analytics', 'Scores, accuracy, time per question'], ['/bank', 'Question bank', 'Browse by topic and type'], ['/pyq', 'Previous-year questions', 'Verified papers only'], ['/cpt', 'Computer Proficiency Test', 'Part A test, typing, spreadsheet formulas'], ['/ca?scope=A', 'Andhra Pradesh', 'State current affairs'], ['/saved', 'Saved and notes', 'Bookmarks and your notes'], ['/audit', 'Content audit', 'Complete and pending topics'], ['/sources', 'Sources and freshness', 'Where content comes from, how old it is'], ['/offline', 'Offline content', 'Bundled content and updates'], ['/reminders', 'Reminders', 'Daily study notification'], ['/backup', 'Backup and export', 'Save or restore your progress'], ['/settings', 'Settings', 'Hours, language, theme, text size']];
  return (<Page title={t('More')} back={false}><div className="list">{items.map(([to, l, d]) => <Link key={to} className="item" to={to}><span className="grow"><b>{t(l)}</b><br /><span className="small mute">{d}</span></span><span>›</span></Link>)}</div></Page>);
}

const PASSAGES = ['The Andhra Pradesh Public Service Commission conducts recruitment to the Group Two services through a screening test followed by a main examination. A candidate who types accurately saves time, because every correction costs more seconds than careful typing does.', 'A spreadsheet stores numbers in cells arranged in rows and columns. A formula begins with an equals sign and can add a range, find an average or pick the largest value. Save the workbook often and give each sheet a clear name.', 'Open the document, select the heading and apply bold formatting. Set the line spacing to one and a half, justify the paragraphs and insert a page number at the bottom centre. Check the spelling before you print or share the file.'];
function Typing() {
  const [pi, setPi] = useState(0); const text = PASSAGES[pi]; const [val, setVal] = useState(''); const [t0, setT0] = useState(0); const [secs, setSecs] = useState(0); const done = val.length >= text.length;
  useEffect(() => { if (!t0 || done) return; const id = setInterval(() => setSecs(Math.round((Date.now() - t0) / 1000)), 500); return () => clearInterval(id); }, [t0, done]);
  const correct = val.split('').filter((c, i) => c === text[i]).length; const mins = Math.max(secs, 1) / 60; const gross = Math.round(val.length / 5 / mins); const acc = val.length ? Math.round((correct / val.length) * 100) : 100; const net = Math.max(0, Math.round((correct / 5) / mins));
  const reset = (n = pi) => { setPi(n); setVal(''); setT0(0); setSecs(0); };
  return (<div className="card"><h2>Typing practice</h2><p className="small mute">Type the passage exactly. The clock starts on your first key.</p>
    <p className="typing" aria-label="Passage to type">{text.split('').map((c, i) => <span key={i} className={i < val.length ? (val[i] === c ? 'g' : 'b') : i === val.length ? 'cur' : ''}>{c}</span>)}</p>
    <textarea aria-label="Type here" rows={4} value={val} disabled={done} autoCapitalize="off" autoCorrect="off" spellCheck={false} onChange={(e) => { if (!t0) setT0(Date.now()); setVal(e.target.value.slice(0, text.length)); }} />
    <div className="grid3" style={{ marginTop: 10 }}><div className="stat"><b>{t0 ? net : '-'}</b><span className="small mute">net words/min</span></div><div className="stat"><b>{t0 ? acc + '%' : '-'}</b><span className="small mute">accuracy</span></div><div className="stat"><b>{mmss(secs)}</b><span className="small mute">time</span></div></div>
    {done && <div className="banner ok" style={{ marginTop: 10 }}>Finished: {gross} gross and {net} net words per minute at {acc}% accuracy.</div>}
    <div className="row" style={{ marginTop: 10 }}><button onClick={() => reset()}>Restart</button><button className="right" onClick={() => reset((pi + 1) % PASSAGES.length)}>Next passage</button></div></div>);
}
const GRID: Grid = [['Item', 'Qty', 'Price'], ['Pens', 12, 10], ['Books', 5, 60], ['Bags', 3, 450], ['Files', 20, 15], ['Maps', 8, 35]];
const TASKS: [string, string, string][] = [['Total quantity of all items (cells B2 to B6)', '=SUM(B2:B6)', 'SUM adds every number in a range.'], ['Average price (cells C2 to C6)', '=AVERAGE(C2:C6)', 'AVERAGE divides the total by the count.'], ['Highest price', '=MAX(C2:C6)', 'MAX returns the largest value in a range.'], ['Lowest quantity', '=MIN(B2:B6)', 'MIN returns the smallest value.'], ['Amount for Pens: quantity multiplied by price', '=B2*C2', 'Multiply two cells with *.'], ['How many items have a quantity entered', '=COUNT(B2:B6)', 'COUNT counts cells that hold numbers.'], ['Total amount for Books and Bags together', '=B3*C3+B4*C4', 'Multiplication is done before addition.'], ['Show "Bulk" if the quantity of Files is above 10, otherwise "Retail"', '=IF(B5>10,"Bulk","Retail")', 'IF(test, value if true, value if false).']];
function SheetPractice() {
  const [i, setI] = useState(0); const [f, setF] = useState('='); const [msg, setMsg] = useState<[string, string] | null>(null); const [solved, setSolved] = useState<Record<number, boolean>>({}); const task = TASKS[i];
  const check = () => { try { const got = evalFormula(f, GRID); const want = evalFormula(task[1], GRID); if (!/[A-Z]\d/i.test(f)) return setMsg(['bad', `That gives ${got}, but it does not use any cell. Refer to the cells so the answer updates when the data changes.`]);
    if (String(got).toUpperCase() === String(want).toUpperCase()) { setSolved({ ...solved, [i]: true }); setMsg(['ok', `Correct: the result is ${want}. ${task[2]}`]); } else setMsg(['bad', `Your formula gives ${got}. The expected result is ${want}.`]); } catch (e) { setMsg(['bad', (e as Error).message]); } };
  const goTo = (n: number) => { setI(n); setF('='); setMsg(null); };
  return (<div className="card"><h2>Spreadsheet formulas</h2><p className="small mute">Task {i + 1} of {TASKS.length} · {Object.keys(solved).length} solved. Type the formula as you would in Excel or Calc.</p>
    <div className="scroll"><table className="sheet"><thead><tr><th></th><th>A</th><th>B</th><th>C</th></tr></thead><tbody>{GRID.map((r, a) => <tr key={a}><th>{a + 1}</th>{r.map((c, b) => <td key={b}>{c}</td>)}</tr>)}</tbody></table></div>
    <p style={{ marginTop: 10 }}><b>{task[0]}</b></p><input aria-label="Formula" value={f} autoCapitalize="characters" autoCorrect="off" spellCheck={false} onChange={(e) => setF(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && check()} />
    {msg && <div className={'banner ' + msg[0]} style={{ marginTop: 10 }} role="status">{msg[1]}</div>}
    <div className="row wrap" style={{ marginTop: 10 }}><button className="pri" onClick={check}>Check</button><button onClick={() => setMsg(['warn', `One correct formula: ${task[1]}. ${task[2]}`])}>Show a solution</button><button className="right" disabled={i === 0} onClick={() => goTo(i - 1)}>‹</button><button disabled={i === TASKS.length - 1} onClick={() => goTo(i + 1)}>›</button></div></div>);
}
export function Cpt() {
  const nav = useNavigate(); const stage = B.exam.stages.find((s) => s.id === 'CPT'); const [tab, setTab] = useState('About'); const ts = B.topics.filter((x) => x.subject === 'CP');
  return (<Page title={t('Computer Proficiency Test')}>
    <div className="tabs">{['About', 'Part A test', 'Typing', 'Spreadsheet'].map((x) => <button key={x} className={tab === x ? 'on' : ''} onClick={() => setTab(x)}>{x}</button>)}</div>
    {tab === 'About' && <><div className="card"><p>{stage?.role}</p><p className="small mute">These rules come from secondary sources and the 2018 CPT syllabus title on the APPSC site. Confirm the rules that apply to your notification on psc.ap.gov.in.</p></div>
      <div className="list">{ts.map((x) => <Link key={x.id} className="item" to={`/lesson/${x.id}`}><span className="grow"><b>{x.id}</b> {x.title}</span><span className={'pill ' + (x.lesson ? 'ok' : 'warn')}>{x.lesson ? 'Lesson ready' : 'Lesson pending'}</span></Link>)}</div>
      <p className="small mute">The typing and spreadsheet tools here practise skills on a phone. The real Part B is done on a computer in an office suite, so practise there as well.</p></>}
    {tab === 'Part A test' && <div className="card"><h2>Computer basics: 15 questions, 15 minutes</h2><p className="small mute">{bankFor('CP1').length} questions in the bank. No negative marking is applied in this practice set.</p><button className="pri" onClick={() => { if (start(builders.cptA())) nav('/test'); }}>Start</button></div>}
    {tab === 'Typing' && <Typing />}{tab === 'Spreadsheet' && <SheetPractice />}
  </Page>);
}

export function Saved() {
  const marks = useStore((s) => s.marks); const notes = useStore((s) => s.notes); const genq = useStore((s) => s.genq); const [open, setOpen] = useState<string | null>(null);
  const keys = Object.keys(marks); const qs = keys.filter((k) => k.startsWith('q:')).map((k) => question(k.slice(2)) ?? genq[k.slice(2)]).filter(Boolean);
  const ls = keys.filter((k) => k.startsWith('l:')).map((k) => topic(k.slice(2))).filter(Boolean); const cas = keys.filter((k) => k.startsWith('ca:')).map((k) => B.ca.months.flatMap((m) => m.items.map((it) => ({ it, m: m.month }))).find((x) => x.it.id === k.slice(3))).filter(Boolean);
  const noteKeys = Object.keys(notes);
  return (<Page title={t('Saved and notes')}>
    {keys.length + noteKeys.length === 0 && <div className="card"><p>Nothing saved yet. Tap the star on a lesson, a question or a current-affairs entry to keep it here. Notes you write inside a lesson also appear here.</p></div>}
    {ls.length > 0 && <><h2 className="sec">Lessons</h2><div className="list">{ls.map((x) => <Link key={x!.id} className="item" to={`/lesson/${x!.id}`}><span className="grow">{x!.id} {x!.title}</span><span>›</span></Link>)}</div></>}
    {cas.length > 0 && <><h2 className="sec">Current affairs</h2><div className="list">{cas.map((x) => <Link key={x!.it.id} className="item" to={`/ca?m=${x!.m}&id=${x!.it.id}`}><span className="grow">{x!.it.headline}<br /><span className="small mute">{x!.it.date} · {x!.m}</span></span></Link>)}</div></>}
    {qs.length > 0 && <><h2 className="sec">Questions</h2>{qs.map((q) => <div className="card" key={q!.id}>{open === q!.id ? <QView q={q!} chosen={-1} reveal /> : <p style={{ fontWeight: 600 }}>{q!.q}</p>}<div className="row"><button className="ghost" onClick={() => setOpen(open === q!.id ? null : q!.id)}>{open === q!.id ? 'Hide' : 'Show answer'}</button><button className="ghost right" onClick={() => toggleMark('q:' + q!.id)}>Remove</button></div></div>)}</>}
    {noteKeys.length > 0 && <><h2 className="sec">My notes</h2>{noteKeys.map((k) => <div className="card" key={k}><Link to={`/lesson/${k.slice(2)}`}><b>{k.slice(2)} {topic(k.slice(2))?.title}</b></Link><p style={{ whiteSpace: 'pre-wrap', marginTop: 6 }}>{notes[k]}</p><button className="ghost" onClick={() => setNote(k, '')}>Delete note</button></div>)}</>}
  </Page>);
}

export function useSync() { const [busy, setBusy] = useState(false); const [msg, setMsg] = useState(''); const run = async () => { setBusy(true); const r = await syncContent(); setState((s) => { s.sync = { lastTry: Date.now(), lastOk: r.ok ? Date.now() : s.sync.lastOk, error: r.ok ? '' : r.message }; }); setMsg(r.message); setBusy(false); return r; }; return { busy, msg, run }; }
export function Offline() {
  const sync = useStore((s) => s.sync); const { busy, msg, run } = useSync(); const [, force] = useState(0);
  const size = useMemo(() => Math.round(JSON.stringify(B).length / 1024), [msg]); const lessons = B.topics.filter((x) => x.lesson).length; const items = B.ca.months.reduce((a, m) => a + m.items.length, 0);
  return (<Page title={t('Offline content')}>
    <div className="banner ok">Everything listed here is stored inside the app and works without a connection.</div>
    <div className="scroll"><table><tbody><tr><th>Lessons</th><td>{lessons} of {B.topics.length} topics</td></tr><tr><th>Questions</th><td>{B.questions.length} written, plus generated mental-ability questions</td></tr><tr><th>Current affairs</th><td>{items} entries, {B.ca.months.length} months</td></tr><tr><th>Size</th><td>about {size} KB</td></tr><tr><th>Content version</th><td>{B.version}, built {B.builtAt.slice(0, 16).replace('T', ' ')} UTC</td></tr><tr><th>In use</th><td>{usingDownloaded() ? 'Downloaded update' : 'Content shipped with the app'}</td></tr></tbody></table></div>
    <div className="card" style={{ marginTop: 12 }}><h2>Content updates</h2><p className="small mute">The app checks the project repository for a newer content bundle. An update is installed only if it passes validation. Last successful check: {sync.lastOk ? new Date(sync.lastOk).toLocaleString() : 'never on this device'}.</p>
      {sync.error && !msg && <p className="small" style={{ color: 'var(--bad)' }}>Last attempt failed: {sync.error}</p>}{msg && <div className="banner warn" role="status">{msg}</div>}
      <div className="row wrap"><button className="pri" disabled={busy} onClick={run}>{busy ? 'Checking...' : 'Check for updates now'}</button>{usingDownloaded() && <button onClick={() => { removeDownloaded(); force((n) => n + 1); }}>Remove downloaded update (back to version {bundledVersion})</button>}</div>
      <p className="small mute" style={{ marginTop: 8 }}>Update address: {REMOTE}</p></div>
  </Page>);
}

export async function scheduleReminder(on: boolean, at: string): Promise<string> {
  if (!Capacitor.isNativePlatform()) return 'Reminders are delivered by the installed Android app. This browser preview cannot schedule them.';
  const { LocalNotifications } = await import('@capacitor/local-notifications');
  await LocalNotifications.cancel({ notifications: [{ id: 1 }] }).catch(() => undefined);
  if (!on) return 'Reminder turned off.';
  const perm = await LocalNotifications.requestPermissions(); if (perm.display !== 'granted') return 'Android did not grant notification permission. Allow notifications for this app in system settings.';
  const [h, m] = at.split(':').map(Number);
  await LocalNotifications.schedule({ notifications: [{ id: 1, title: 'APPSC Group 2: today\'s plan', body: 'Open your plan, the daily quiz and the questions due for revision.', schedule: { on: { hour: h, minute: m }, allowWhileIdle: true } }] });
  return `Daily reminder set for ${at}.`;
}
export function Reminders() {
  const p = useStore((s) => s.profile); const [msg, setMsg] = useState('');
  const apply = async (on: boolean, at: string) => { setState((s) => { s.profile = { ...s.profile, remind: on, remindAt: at }; }); try { setMsg(await scheduleReminder(on, at)); } catch (e) { setMsg('Could not set the reminder: ' + (e as Error).message); } };
  return (<Page title={t('Reminders')}>
    <div className="card"><label className="row" style={{ color: 'var(--ink)', fontSize: '1rem', marginTop: 0 }}><input type="checkbox" style={{ width: 24, minHeight: 24 }} checked={p.remind} onChange={(e) => apply(e.target.checked, p.remindAt)} /><span>Daily study reminder</span></label>
      <label htmlFor="at">Time</label><input id="at" type="time" value={p.remindAt} onChange={(e) => apply(p.remind, e.target.value)} />
      {msg && <div className="banner warn" style={{ marginTop: 10 }} role="status">{msg}</div>}
      <p className="small mute" style={{ marginTop: 10 }}>The reminder is a local notification on this phone. It needs no account and no internet. Android may delay it by a few minutes to save battery.</p></div>
  </Page>);
}

export function Settings() {
  const p = useStore((s) => s.profile); const up = (patch: Partial<typeof p>) => setState((s) => { s.profile = { ...s.profile, ...patch }; }); const [ask, setAsk] = useState(false);
  return (<Page title={t('Settings')}>
    <div className="card"><label htmlFor="nm" style={{ marginTop: 0 }}>Name</label><input id="nm" value={p.name} onChange={(e) => up({ name: e.target.value })} />
      <label htmlFor="hr">Study hours per day</label><select id="hr" value={p.hours} onChange={(e) => up({ hours: Number(e.target.value) })}>{[1, 2, 3, 4, 5, 6, 8, 10].map((h) => <option key={h} value={h}>{h}</option>)}</select>
      <label htmlFor="lv">Level</label><select id="lv" value={p.level} onChange={(e) => up({ level: Number(e.target.value) })}><option value={0}>Beginner</option><option value={1}>Intermediate</option><option value={2}>Advanced</option></select>
      <label htmlFor="fo">Plan covers</label><select id="fo" value={p.focus} onChange={(e) => up({ focus: e.target.value as 'SCR' | 'ALL' })}><option value="SCR">Screening Test only</option><option value="ALL">Screening and Mains</option></select>
      <label htmlFor="lg">Language</label><select id="lg" value={p.lang} onChange={(e) => up({ lang: e.target.value as 'en' })}><option value="en">English</option><option value="te">తెలుగు labels</option><option value="both">English + తెలుగు</option></select></div>
    <div className="card"><label className="row" style={{ color: 'var(--ink)', fontSize: '1rem', marginTop: 0 }}><input type="checkbox" style={{ width: 24, minHeight: 24 }} checked={p.dark} onChange={(e) => up({ dark: e.target.checked })} /><span>Dark mode</span></label>
      <label htmlFor="fs">Text size: {p.font}px</label><input id="fs" type="range" min={14} max={22} step={1} value={p.font} onChange={(e) => up({ font: Number(e.target.value) })} /></div>
    <div className="card"><h2>60-day plan</h2><p className="small mute">Started on {p.start}. Changing hours or level rebuilds the plan; sessions you ticked stay ticked.</p>
      {!ask ? <button onClick={() => setAsk(true)}>Restart the plan from today</button> : <div className="row"><button onClick={() => setAsk(false)}>Cancel</button><button className="pri right" onClick={() => { setState((s) => { s.profile = { ...s.profile, start: today() }; s.planDone = {}; }); setAsk(false); }}>Restart and clear ticks</button></div>}
      <p style={{ marginTop: 10 }}><Link to="/onboarding">Run the setup questions again</Link></p></div>
    <p className="small mute">No account, no tracking and no API keys: all progress is stored on this device only. Version 0.1.0 · content {B.version}.</p>
  </Page>);
}

export function Sources() {
  const sync = useStore((s) => s.sync); const age = caAge();
  const by = useMemo(() => { const m = new Map<string, number>(); for (const mo of B.ca.months) for (const it of mo.items) m.set(it.source || 'No source recorded', (m.get(it.source || 'No source recorded') || 0) + 1); return [...m.entries()].sort((a, b) => b[1] - a[1]); }, []);
  const st = useMemo(() => { const c: Record<string, number> = {}; for (const mo of B.ca.months) for (const it of mo.items) c[it.status] = (c[it.status] || 0) + 1; return c; }, []);
  return (<Page title={t('Sources and freshness')}>
    <div className="scroll"><table><tbody>
      <tr><th>Exam facts</th><td>{B.exam.verificationLevel === 'OFFICIAL' ? 'Official' : 'Secondary sources'}; checked {B.exam.verifiedOn}</td></tr>
      <tr><th>Syllabus wording</th><td>{B.exam.syllabusVersion}</td></tr>
      <tr><th>Lessons and questions</th><td>Written for this app from standard textbook knowledge. Not copied from any paper. Not yet reviewed by a subject expert.</td></tr>
      <tr><th>Previous-year papers</th><td>{B.pyq.papers.length ? B.pyq.papers.map((p) => `${p.short}: ${p.keyed} of ${p.total} questions usable`).join('; ') + '. Question text is transcribed from scans of the real booklets. No official key was available, so answers were worked out for this app.' : 'None imported'}</td></tr>
      <tr><th>Current affairs</th><td>Compiled {B.ca.meta.compiledOn} ({age} days ago){age > 7 ? ' · STALE' : ''}; coverage {B.ca.meta.coverage}</td></tr>
      <tr><th>Content bundle</th><td>{B.version}, built {B.builtAt.slice(0, 10)}</td></tr>
      <tr><th>Last update check</th><td>{sync.lastOk ? new Date(sync.lastOk).toLocaleString() : 'never succeeded on this device'}</td></tr></tbody></table></div>
    <div className="banner warn" style={{ marginTop: 12 }}>{B.exam.verificationNote}</div>
    <h2 className="sec">Exam sources</h2>{B.exam.sources.map((x) => <p key={x.url}><a href={x.url} target="_blank" rel="noreferrer">{x.name}</a></p>)}
    <h2 className="sec">Current-affairs entries by confidence</h2><div className="scroll"><table><tbody><tr><td>Verified (two independent sources)</td><td>{st.VERIFIED || 0}</td></tr><tr><td>Single source</td><td>{st['SINGLE-SOURCE'] || 0}</td></tr><tr><td>Uncertain</td><td>{st.UNCERTAIN || 0}</td></tr></tbody></table></div>
    <p className="small mute">{B.ca.meta.note}</p>
    <h2 className="sec">Current-affairs entries by source</h2><div className="scroll"><table><tbody>{by.map(([k, n]) => <tr key={k}><td>{k}</td><td>{n}</td></tr>)}</tbody></table></div>
  </Page>);
}

export function Backup() {
  const [msg, setMsg] = useState<[string, string] | null>(null); const [ask, setAsk] = useState(false); const [text, setText] = useState(''); const file = useRef<HTMLInputElement>(null); const s = useStore((x) => x);
  const payload = () => JSON.stringify({ app: 'appsc-group2', exported: new Date().toISOString(), state: { ...getState(), active: null } });
  const exportIt = async () => { const name = `appsc-group2-backup-${today()}.json`; try {
    if (Capacitor.isNativePlatform()) { const { Filesystem, Directory, Encoding } = await import('@capacitor/filesystem'); const { Share } = await import('@capacitor/share'); const r = await Filesystem.writeFile({ path: name, data: payload(), directory: Directory.Cache, encoding: Encoding.UTF8 }); await Share.share({ title: 'APPSC Group 2 backup', url: r.uri }); setMsg(['ok', 'Backup file created. Choose where to save or send it.']); }
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([payload()], { type: 'application/json' })); a.download = name; a.click(); setMsg(['ok', `Backup downloaded as ${name}.`]); } } catch (e) { setMsg(['bad', 'Export failed: ' + (e as Error).message]); } };
  const restore = (raw: string) => { try { const j = JSON.parse(raw); if (j.app !== 'appsc-group2' || !j.state || !j.state.profile) throw new Error('This is not a backup made by this app.'); replaceState(j.state); setMsg(['ok', `Backup from ${String(j.exported).slice(0, 10)} restored.`]); setText(''); } catch (e) { setMsg(['bad', 'Restore failed: ' + (e as Error).message]); } };
  return (<Page title={t('Backup and export')}>
    <div className="card"><h2>What is stored</h2><p className="small mute">{s.attempts.length} answers, {s.tests.length} test results, {Object.keys(s.marks).length} bookmarks, {Object.keys(s.notes).length} notes and your plan. It is kept only on this device, so uninstalling the app deletes it unless you export a backup.</p><button className="pri" onClick={exportIt}>Export backup file</button></div>
    <div className="card"><h2>Restore</h2><p className="small mute">Restoring replaces the progress on this device.</p><input ref={file} type="file" accept="application/json,.json" aria-label="Backup file" onChange={async (e) => { const f = e.target.files?.[0]; if (f) restore(await f.text()); e.target.value = ''; }} />
      <label htmlFor="paste">Or paste the backup text</label><textarea id="paste" rows={3} value={text} onChange={(e) => setText(e.target.value)} /><button style={{ marginTop: 8 }} disabled={!text.trim()} onClick={() => restore(text)}>Restore from text</button></div>
    {msg && <div className={'banner ' + msg[0]} role="status">{msg[1]}</div>}
    <div className="card"><h2>Erase progress</h2>{!ask ? <button onClick={() => setAsk(true)}>Erase all progress on this device</button> : <div className="row"><button onClick={() => setAsk(false)}>Cancel</button><button className="pri right" onClick={() => { resetState(); setAsk(false); setMsg(['ok', 'All progress erased.']); }}>Erase everything</button></div>}</div>
  </Page>);
}
