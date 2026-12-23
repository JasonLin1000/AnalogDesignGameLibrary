import { useEffect, useState } from 'react';
import { TourButton, TourOverlay, TourTask } from './ui/Tour';
import { useTour, type Course } from './game/tours';
import { Icon, Logo } from './ui/Icon';
import { useCustom } from './game/custom';
import { useTheme } from './game/theme';
import { useT } from './i18n';
import { useSettings } from './game/settings';
import { SettingsPage } from './ui/SettingsPage';
import { findLevel } from './levels';
import { isLayoutLevel, type Level } from './levels/types';
import { CodexPage } from './ui/CodexPage';
import { HomeScreen } from './ui/HomeScreen';
import { LayoutWorkbench } from './ui/LayoutWorkbench';
import { LevelEditor } from './ui/LevelEditor';
import { Prologue, seenPrologue } from './ui/Prologue';
import { Workbench } from './ui/Workbench';
import { Toasts } from './ui/Toasts';
import { AchievementsPage } from './ui/AchievementsPage';
import { OhmScene } from './ui/OhmScene';
import { ReturnsPage } from './ui/ReturnsPage';
import { BasicsPage } from './ui/BasicsPage';
import { GlossaryTip } from './ui/Glossary';

type Route =
  | { page: 'home'; lab?: boolean; pick?: boolean } | { page: 'level'; id: string } | { page: 'sandbox' } | { page: 'codex' }
  | { page: 'editor'; id?: string } | { page: 'custom'; id: string } | { page: 'settings' } | { page: 'achv' } | { page: 'returns' } | { page: 'basics'; lesson?: string };

function parseHash(): Route {
  const h = location.hash.replace(/^#\/?/, '');
  if (h === 'chip') return { page: 'home', lab: true };
  if (h === 'pick') return { page: 'home', pick: true };
  if (h === 'sandbox') return { page: 'sandbox' };
  if (h === 'codex') return { page: 'codex' };
  if (h === 'returns') return { page: 'returns' };
  if (h === 'settings') return { page: 'settings' };
  if (h === 'achievements') return { page: 'achv' };
  const b = h.match(/^basics(?:\/(.+))?$/);
  if (b) return { page: 'basics', lesson: b[1] };
  let m = h.match(/^editor(?:\/(.+))?$/);
  if (m) return { page: 'editor', id: m[1] };
  m = h.match(/^custom\/(.+)$/);
  if (m) return { page: 'custom', id: m[1] };
  m = h.match(/^level\/(.+)$/);
  if (m && findLevel(m[1])) return { page: 'level', id: m[1] };
  return { page: 'home' };
}

export function App() {
  const { t, lang } = useT();
  const theme = useTheme();
  useSettings(); // applies the stored font size
  const custom = useCustom();
  const [route, setRoute] = useState<Route>(parseHash);
  const [story, setStory] = useState(!seenPrologue());
  useEffect(() => {
    const on = () => setRoute(parseHash());
    window.addEventListener('hashchange', on);
    document.documentElement.lang = lang === 'zh-TW' ? 'zh-Hant' : 'en';
    return () => window.removeEventListener('hashchange', on);
  }, [lang]);
  const go = (hash: string) => { location.hash = hash; };
  const routeLevel = route.page === 'level' ? findLevel(route.id) : undefined;
  const pageTour: Course | null = route.page === 'home' ? 'home' : routeLevel ? (isLayoutLevel(routeLevel) ? 'layout' : 'bench') : route.page === 'sandbox' || route.page === 'custom' ? 'bench' : null;
  const offer = useTour((s) => s.offer);
  useEffect(() => { if (route.page === 'home' && !story) { const id = setTimeout(() => offer('home'), 400); return () => clearTimeout(id); } }, [route.page, story, offer]);
  const customLevel = route.page === 'custom' ? custom.levels.find((l) => l.id === route.id) : undefined;

  return (
    <div className="app">
      <header className="appbar">
        <button className="brand" onClick={() => go('')}>
          <Logo /> <span className="brand-name">{t('app.name')}</span>
        </button>
        <span className="grow" />
        <nav className="appnav">
          <button className={route.page === 'home' ? 'active' : ''} onClick={() => go('')}>{t('nav.home')}</button>
          <button className={route.page === 'basics' ? 'active' : ''} onClick={() => go('basics')} data-tour="nav-basics"><Icon name="hint" /> {t('nav.basics')}</button>
          <button className={route.page === 'codex' ? 'active' : ''} onClick={() => go('codex')} data-tour="nav-codex"><Icon name="book" /> {t('nav.codex')}</button>
          <button className={route.page === 'achv' ? 'active' : ''} onClick={() => go('achievements')} data-tour="nav-achv"><Icon name="trophy" /> {t('nav.achv')}</button>
          <button className={route.page === 'settings' ? 'active' : ''} onClick={() => go('settings')} data-tour="nav-settings"><Icon name="gear" /> {t('nav.settings')}</button>
          <button className="theme-btn" onClick={theme.toggle} title={t(theme.theme === 'light' ? 'theme.toDark' : 'theme.toLight')} aria-label={t(theme.theme === 'light' ? 'theme.toDark' : 'theme.toLight')}><Icon name={theme.theme === 'light' ? 'moon' : 'sun'} size={17} /></button>
          {pageTour && <TourButton tour={pageTour} coach={!!routeLevel?.guide} />}
        </nav>
      </header>
      {route.page === 'home' && <HomeScreen key={`${!!route.lab}${!!route.pick}`} lab={route.lab} pick={route.pick} onPlay={(id) => go(`level/${id}`)} onSandbox={() => go('sandbox')} />}
      {route.page === 'level' && (() => {
        const lv = findLevel(route.id)!;
        return isLayoutLevel(lv)
          ? <LayoutWorkbench level={lv} onExit={() => go('')} onGoto={(id) => go(`level/${id}`)} onMap={() => go('pick')} />
          : <Workbench level={lv as Level} onExit={() => go('')} onGoto={(id) => go(`level/${id}`)} onMap={() => go('pick')} />;
      })()}
      {route.page === 'sandbox' && <Workbench level={null} onExit={() => go('')} onGoto={(id) => go(`level/${id}`)} onMap={() => go('pick')} />}
      {route.page === 'codex' && <CodexPage onPlay={(id) => go(`level/${id}`)} />}
      {route.page === 'editor' && <LevelEditor editId={route.id} onPlay={(id) => go(`custom/${id}`)} onExit={() => go('')} />}
      {route.page === 'custom' && (customLevel
        ? <Workbench level={customLevel} onExit={() => go('')} onGoto={() => go('')} onMap={() => go('')} />
        : <main className="home"><p className="empty">{t('custom.missing')}</p></main>)}
      {route.page === 'settings' && <SettingsPage onStory={() => setStory(true)} />}
      {route.page === 'returns' && <ReturnsPage />}
      {route.page === 'achv' && <AchievementsPage />}
      {route.page === 'basics' && <BasicsPage key={route.lesson ?? ''} open={route.lesson} />}
      <Toasts />
      <GlossaryTip />
      {story && <Prologue onClose={() => setStory(false)} />}
      <TourTask />
      <TourOverlay />
      <OhmScene />
    </div>
  );
}
