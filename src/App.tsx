import React, { useEffect, useState } from 'react';
import { HashRouter, Routes, Route, NavLink, Navigate, useLocation } from 'react-router-dom';
import { useStore, setState, getState } from './lib/store';
import { syncContent, syncFeed } from './lib/content';
import { Capacitor } from '@capacitor/core';
import { t } from './lib/i18n';
import { Onboarding, Home, ExamInfo, Syllabus, Lesson, Audit } from './screens/core';
import { TestRunner, Result, Results, Tests, Bank, Pyq, Mistakes, Weak } from './screens/testing';
import { CA, SearchScreen, Planner, Revise, Sheet, Cards } from './screens/study';
import { More, Cpt, Saved, Offline, Reminders, Settings, Sources, Backup } from './screens/more';
function Shell() {
  const p = useStore((s) => s.profile); const loc = useLocation(); const bare = loc.pathname === '/onboarding' || loc.pathname === '/test';
  useEffect(() => { document.documentElement.classList.toggle('dark', p.dark); document.documentElement.style.setProperty('--fs', p.font + 'px'); document.documentElement.lang = p.lang === 'te' ? 'te' : 'en'; }, [p.dark, p.font, p.lang]);
  useEffect(() => { window.scrollTo(0, 0); }, [loc.pathname]);
  useEffect(() => { if (!Capacitor.isNativePlatform()) return; let handle: { remove: () => void } | undefined; let dead = false;
    import('@capacitor/app').then(({ App: Native }) => Native.addListener('backButton', () => { const h = window.location.hash.replace(/^#/, ''); if (h === '/' || h === '' || h === '/onboarding') Native.exitApp(); else window.history.back(); })).then((x) => { if (dead) x.remove(); else handle = x; });
    return () => { dead = true; handle?.remove(); }; }, []);
  if (!p.onboarded && loc.pathname !== '/onboarding') return <Navigate to="/onboarding" replace />;
  return (<>
    <Routes>
      <Route path="/onboarding" element={<Onboarding />} /><Route path="/" element={<Home />} /><Route path="/exam" element={<ExamInfo />} /><Route path="/syllabus" element={<Syllabus />} /><Route path="/lesson/:id" element={<Lesson />} /><Route path="/audit" element={<Audit />} />
      <Route path="/test" element={<TestRunner />} /><Route path="/result/:id" element={<Result />} /><Route path="/results" element={<Results />} /><Route path="/tests" element={<Tests />} /><Route path="/bank" element={<Bank />} /><Route path="/pyq" element={<Pyq />} /><Route path="/mistakes" element={<Mistakes />} /><Route path="/weak" element={<Weak />} />
      <Route path="/ca" element={<CA />} /><Route path="/search" element={<SearchScreen />} /><Route path="/plan" element={<Planner />} /><Route path="/revise" element={<Revise />} /><Route path="/sheet" element={<Sheet />} /><Route path="/cards" element={<Cards />} />
      <Route path="/more" element={<More />} /><Route path="/cpt" element={<Cpt />} /><Route path="/saved" element={<Saved />} /><Route path="/offline" element={<Offline />} /><Route path="/reminders" element={<Reminders />} /><Route path="/settings" element={<Settings />} /><Route path="/sources" element={<Sources />} /><Route path="/backup" element={<Backup />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    {!bare && <nav className="bottom" aria-label="Main">{([['/', '🏠', 'Home'], ['/syllabus', '📚', 'Learn'], ['/tests', '📝', 'Tests'], ['/ca', '📰', 'News'], ['/more', '☰', 'More']] as const).map(([to, ic, l]) => <NavLink key={to} to={to} end={to === '/'}><span aria-hidden>{ic}</span>{t(l)}</NavLink>)}</nav>}
  </>);
}
export default function App() {
  const [ver, setVer] = useState(0);
  useEffect(() => { const s = getState().sync; if (Date.now() - s.lastTry < 6 * 3600 * 1000) return; // quiet check, at most every six hours
    syncFeed().then(() => setVer((v) => v));
    syncContent().then((r) => { setState((x) => { x.sync = { lastTry: Date.now(), lastOk: r.ok ? Date.now() : x.sync.lastOk, error: r.ok ? '' : r.message }; }); if (r.updated) setVer((v) => v + 1); }); }, []);
  return <HashRouter key={ver}><Shell /></HashRouter>;
}
