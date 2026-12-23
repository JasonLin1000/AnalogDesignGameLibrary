// Home: the player's chip fills the screen; one panel says what to do next (or shows the selected cell or chapter).
import { useEffect, useRef, useState } from 'react';
import { PeekBadge } from './HintLadder';
import { downloadJson, readJsonFile, useCustom, validateLevel } from '../game/custom';
import { chapterComplete, chapterUnlocked, forkPending, levelUnlocked, openLevels, passed, useProgress, waitingFork } from '../game/progress';
import { FORKS } from '../levels/forks';
import { experience, useQuiz } from '../game/xp';
import { ACHIEVEMENTS, liveStreak, useAchv } from '../game/achievements';
import { useT } from '../i18n';
import { CHAPTERS, EVERY_LEVEL, findLevel } from '../levels';
import { maxStars } from '../levels/evaluate';
import type { AnyLevel, Chapter } from '../levels/types';
import { prereqs } from '../levels/unlock';
import { prefersReducedMotion } from '../die/renderer';
import { Stars } from './BriefPanel';
import { Icon } from './Icon';
import { IpStepper } from './IpStepper';
import { Junction } from './usePass';
import { DieMap, type DieMapHandle } from './DieMap';
import { ChipCard } from './ChipCard';
import { useReturns } from '../game/returns';
import { dayOf } from '../game/cases';
import { ChipPhoto } from './ChipPhoto';
import { ChipLab } from './ChipLab';
import { RoleNote, missionOf } from './MissionCard';
import { lessonsDone } from './BasicsPage';
import { LESSONS } from '../levels/basics';

/** The level the player should do next: the first open, unpassed level of the first unfinished chapter. */
export function currentLevel(stars: Record<string, number>, all: boolean): AnyLevel | null {
  for (const ch of CHAPTERS) {
    if (!chapterUnlocked(stars, ch.id, all)) continue; // chapters open out of order on the die
    if (chapterComplete(stars, ch.id)) continue;
    const open = ch.levels.filter((l) => levelUnlocked(stars, l, all) && !passed(stars, l.id));
    if (open.length) return open.find((l) => !l.skipTest) ?? open[0]; // the rest may be waiting for a fork
  }
  return openLevels(stars, all)[0] ?? null;
}

/** Passed forks whose power has not gone anywhere yet: the player has to choose before the map makes sense. */
export const undecided = (stars: Record<string, number>, all: boolean, routes: Record<string, unknown[]>) =>
  Object.keys(FORKS).filter((id) => !routes[id]?.length && forkPending(stars, id, all));

type View = { kind: 'level'; id: string } | { kind: 'chapter'; id: number } | { kind: 'custom' } | { kind: 'lab' } | { kind: 'pick' } | null;
const NARROW = 820;

export function HomeScreen({ onPlay, onSandbox, lab, pick: choosing }: { onPlay: (id: string) => void; onSandbox: () => void; lab?: boolean; pick?: boolean }) {
  const { t } = useT();
  const p = useProgress();
  const cur = currentLevel(p.stars, p.unlockAll);
  const [view, setView] = useState<View>(lab ? { kind: 'lab' } : choosing ? { kind: 'pick' } : null);
  const [junction, setJunction] = useState<string | null>(null);
  const waiting = undecided(p.stars, p.unlockAll, p.routes)[0];
  const [photo, setPhoto] = useState(false);
  const [diving, setDiving] = useState(false);
  const map = useRef<DieMapHandle>(null);
  const dailyDone = useReturns((s) => !!s.days[dayOf()]);

  const level = view?.kind === 'level' ? findLevel(view.id) ?? null : cur;
  const back = () => { if (lab || choosing) { location.hash = ''; return; } setView(null); map.current?.overview(); };
  const showChapter = (id: number) => { setView({ kind: 'chapter', id }); map.current?.toChapter(id); };
  // fly into the cell, then open the level
  const play = (id: string) => {
    if (diving) return;
    if (prefersReducedMotion()) { onPlay(id); return; }
    setDiving(true);
    map.current?.dive(id);
    setTimeout(() => onPlay(id), 520);
  };
  const pick = (id: string) => {
    const l = findLevel(id)!;
    if (level?.id === id && view?.kind !== 'chapter' && levelUnlocked(p.stars, l, p.unlockAll)) { play(id); return; }
    setView({ kind: 'level', id });
    map.current?.toChapter(l.chapter);
  };
  useEffect(() => {
    if (!view) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && !photo && !junction) back(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [view, photo, junction]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <main className={`die-home${diving ? ' diving' : ''}`}>
      <DieMap ref={map} current={cur?.id} selected={view?.kind === 'level' ? view.id : undefined} selectedChapter={view?.kind === 'chapter' ? view.id : undefined} route={view?.kind === 'lab'}
        insets={(w) => (w > NARROW ? { l: 392, r: 12, t: 12, b: 66 } : { l: 0, r: 0, t: 8, b: 8 })} onLevel={pick} onChapter={showChapter} />

      <section className="die-panel" data-tour="home-mission" aria-live="polite">
        {view && <button className="link die-back" onClick={back}><Icon name="arrowLeft" size={14} /> {t('home.whole')}</button>}
        {view?.kind === 'pick' ? <PickView onPlay={play} onPick={pick} onJunction={setJunction} />
          : !view && waiting ? <ForkView id={waiting} onJunction={setJunction} onPick={() => setView({ kind: 'pick' })} />
          : view?.kind === 'lab' ? <ChipLab onPick={pick} /> : view?.kind === 'custom' ? <CustomSection onEdit={(id) => { location.hash = id ? `editor/${id}` : 'editor'; }} onPlayCustom={(id) => { location.hash = `custom/${id}`; }} />
          : view?.kind === 'chapter' ? <ChapterView ch={CHAPTERS.find((c) => c.id === view.id)!} current={cur?.id} onPlay={play} />
          : level ? <LevelView level={level} isCurrent={level.id === cur?.id} onPlay={play} onPick={pick} onJunction={setJunction} />
          : <AllDone onSandbox={onSandbox} />}
      </section>

      <RankCard />

      <nav className="die-dock" data-tour="home-dock" aria-label={t('home.more')}>
        <button className="lab-btn" onClick={() => { setView({ kind: 'lab' }); map.current?.overview(); }}><Icon name="sound" /> {t('lab.open')}</button>
        <button className="returns-btn" onClick={() => { location.hash = 'returns'; }}><Icon name="microscope" /> {t('ret.title')}{!dailyDone && <i className="new-dot" title={t('ret.daily')} />}</button>
        <button onClick={() => { location.hash = 'basics'; }}><Icon name="hint" /> {t('nav.basics')}{lessonsDone() < LESSONS.length && <small>{lessonsDone()}/{LESSONS.length}</small>}</button>
        <button onClick={onSandbox}><Icon name="flask" /> {t('home.sandbox')}</button>
        <button onClick={() => setView({ kind: 'custom' })}><Icon name="wrench" /> {t('custom.title')}</button>
        <button onClick={() => setPhoto(true)}><Icon name="save" /> {t('photo.open')}</button>
      </nav>
      {junction && <Junction id={junction} onClose={() => setJunction(null)} onGo={(id) => { setJunction(null); play(id); }} />}
      {photo && <ChipPhoto onClose={() => setPhoto(false)} />}
    </main>
  );
}

/** A passed fork with its power still switched off: the first thing to settle. */
function ForkView({ id, onJunction, onPick }: { id: string; onJunction: (id: string) => void; onPick: () => void }) {
  const { t, L } = useT();
  return (
    <>
      <p className="die-kicker">{t('fork.title')}</p>
      <h1><span className="mission-id">{id}</span> {L(findLevel(id)!.title)}</h1>
      <p className="mission-story">{L(FORKS[id].lead)}</p>
      <button className="primary big" onClick={() => onJunction(id)} data-tour="home-start"><Icon name="bolt" size={18} /> {t('fork.go')}</button>
      <button className="link" onClick={onPick}>{t('pick.instead')}</button>
    </>
  );
}

/** After a chapter: everything that is open, for the player to choose from. */
function PickView({ onPlay, onPick, onJunction }: { onPlay: (id: string) => void; onPick: (id: string) => void; onJunction: (id: string) => void }) {
  const { t, L } = useT();
  const p = useProgress();
  const open = openLevels(p.stars, p.unlockAll);
  const forks = Object.keys(FORKS).filter((id) => forkPending(p.stars, id, p.unlockAll));
  if (!open.length && !forks.length) return <><h1>{t('home.allDone')}</h1><p className="mission-story">{t('home.allDoneBody')}</p></>;
  return (
    <>
      <h1>{t('pick.title')}</h1>
      <p className="mission-story">{t('pick.lead')}</p>
      {CHAPTERS.filter((c) => open.some((l) => l.chapter === c.id)).map((c) => (
        <section key={c.id} className="pick-group">
          <h2>{L(c.title)}</h2>
          {open.filter((l) => l.chapter === c.id).map((l) => (
            <button key={l.id} className="pick-card" onClick={() => onPlay(l.id)} onContextMenu={(e) => { e.preventDefault(); onPick(l.id); }}>
              <span className="level-id">{l.id}</span><span><b>{L(l.title)}{l.skipTest && <span className="tag gold">{t('home.skipTest')}</span>}</b><small>{L(missionOf(l).goal)}</small></span><Icon name="arrowRight" size={15} />
            </button>
          ))}
        </section>
      ))}
      {forks.length > 0 && <section className="pick-group"><h2>{t('pick.forks')}</h2>{forks.map((id) => (
        <button key={id} className="pick-card fork" onClick={() => onJunction(id)}><span className="level-id">{id}</span><span><b>{L(findLevel(id)!.title)}</b><small>{t('pick.forkNote')}</small></span><Icon name="bolt" size={15} /></button>
      ))}</section>}
    </>
  );
}

function LevelView({ level, isCurrent, onPlay, onPick, onJunction }: { level: AnyLevel; isCurrent: boolean; onPlay: (id: string) => void; onPick: (id: string) => void; onJunction: (id: string) => void }) {
  const { t, L } = useT();
  const p = useProgress();
  const ch = CHAPTERS.find((c) => c.id === level.chapter)!;
  const open = levelUnlocked(p.stars, level, p.unlockAll);
  const got = p.stars[level.id] ?? 0;
  const held = open ? undefined : waitingFork(p.stars, level);
  const test = ch.levels.find((l) => l.skipTest);
  // other paths that are open besides the current mission
  const others = isCurrent && !p.unlockAll ? EVERY_LEVEL.filter((l) => l.id !== level.id && !l.skipTest && !passed(p.stars, l.id) && levelUnlocked(p.stars, l)).slice(0, 3) : [];
  const starter = isCurrent && Object.keys(p.stars).length < 3 && lessonsDone() < LESSONS.length;
  return (
    <>
      <p className="die-kicker">{isCurrent ? t('home.mission') : L(ch.title)}</p>
      <h1><span className="mission-id">{level.id}</span> {L(level.title)}</h1>
      {got > 0 && <p className="die-got"><Stars n={got} max={maxStars(level)} /><PeekBadge levelId={level.id} /></p>}
      {level.part && <IpStepper levelId={level.id} part={level.part} />}
      <RoleNote id={level.id} />
      <p className="mission-story">{L(level.story)}</p>
      {open ? (
        <>
          <p className="mission-goal"><strong>{t('brief.objective')}</strong>{L(missionOf(level).goal)}</p>
          <button className="primary big" onClick={() => onPlay(level.id)} data-tour="home-start">
            {got > 0 || hasDraft(level.id) ? t('home.continue') : t('home.start')} <Icon name="arrowRight" size={18} />
          </button>
        </>
      ) : held ? (
        <div className="die-needs"><p><Icon name="bolt" size={14} /> {t('fork.held', { id: held.fork, title: L(findLevel(held.fork)!.title), when: L(FORKS[held.fork][held.side].when) })}</p>
          <button className="primary" onClick={() => onJunction(held.fork)}>{t('fork.goTo', { id: held.fork })}</button></div>
      ) : (
        <div className="die-needs"><Icon name="lock" size={14} /> {t('home.needs')}
          {prereqs(level).filter((q) => !passed(p.stars, q.id)).map((q) => <button key={q.id} className="path-chip" onClick={() => onPick(q.id)}><span className="level-id">{q.id}</span> {L(q.title)}</button>)}
        </div>
      )}
      {forkPending(p.stars, level.id, p.unlockAll) && <button onClick={() => onJunction(level.id)}><Icon name="bolt" size={14} /> {t('fork.other')}</button>}
      {isCurrent && test && test.id !== level.id && !p.unlockAll && (
        <button className="link" onClick={() => onPlay(test.id)}><Icon name="skip" size={14} /> {t('home.skipTo', { id: test.id })}</button>
      )}
      {others.length > 0 && (
        <p className="also-open"><span className="muted">{t('home.alsoOpen')}</span>
          {others.map((l) => <button key={l.id} className="path-chip" onClick={() => onPick(l.id)}><span className="level-id">{l.id}</span> {L(l.title)}</button>)}
        </p>
      )}
      {starter && <p className="die-starter"><strong>{t('basics.bannerTitle')}</strong> {t('basics.bannerBody', { n: LESSONS.length })} <button className="link" onClick={() => { location.hash = 'basics'; }}>{lessonsDone() ? t('basics.bannerGoOn') : t('basics.bannerGo')} <Icon name="arrowRight" size={13} /></button></p>}
    </>
  );
}

function ChapterView({ ch, current, onPlay }: { ch: Chapter; current?: string; onPlay: (id: string) => void }) {
  const { t, L } = useT();
  const p = useProgress();
  return (
    <>
      <h1>{L(ch.title)}</h1>
      <p className="mission-story">{L(ch.intro)}</p>
      <ChipCard chapterId={ch.id} />
      <ol className="level-rows">
        {ch.levels.map((lv) => {
          const unlocked = levelUnlocked(p.stars, lv, p.unlockAll);
          return (
            <li key={lv.id}>
              <button className={`level-row${current === lv.id ? ' current' : ''}`} disabled={!unlocked} onClick={() => onPlay(lv.id)}>
                <span className="level-id">{lv.id}</span>
                <span className="level-title">{L(lv.title)}
                  {lv.guide && <span className="tag soft">{t('home.tagTutorial')}</span>}
                  {lv.part && <span className="tag soft">{lv.part.step < lv.part.of ? t('home.tagPart', { n: lv.part.step, of: lv.part.of }) : t('home.tagAssemble')}</span>}
                  {lv.skipTest && <span className="tag gold">{t('home.skipTest')}</span>}
                </span>
                {unlocked ? <Stars n={p.stars[lv.id] ?? 0} max={maxStars(lv)} /> : <Icon name="lock" size={14} />}
              </button>
            </li>
          );
        })}
      </ol>
    </>
  );
}

function AllDone({ onSandbox }: { onSandbox: () => void }) {
  const { t } = useT();
  return (
    <>
      <p className="die-kicker">{t('home.mission')}</p>
      <h1>{t('home.allDone')}</h1>
      <p className="mission-story">{t('home.allDoneBody')}</p>
      <button className="primary big" onClick={onSandbox} data-tour="home-start"><Icon name="flask" /> {t('home.sandbox')}</button>
    </>
  );
}

function RankCard() {
  const { t, L } = useT();
  const stars = useProgress((s) => s.stars);
  const answers = useQuiz((s) => s.answers);
  const achv = useAchv();
  const nAchv = Object.keys(achv.unlocked).length;
  const xp = experience(stars, answers, nAchv);
  const streak = liveStreak(achv.stats);
  const total = EVERY_LEVEL.reduce((s, l) => s + maxStars(l), 0);
  const got = EVERY_LEVEL.reduce((s, l) => s + (stars[l.id] ?? 0), 0);
  return (
    <aside className="die-rank" aria-label={t('rank.title')}>
      <span className="rank-name">{L(xp.rank.title)}</span>
      <div className="xp-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(xp.progress * 100)} title={xp.next ? t('rank.next', { xp: xp.xp, need: xp.next.xp - xp.xp, name: L(xp.next.title) }) : t('rank.max', { xp: xp.xp })}>
        <span style={{ width: `${Math.round(xp.progress * 100)}%` }} />
      </div>
      <span className="rank-extra">
        <span><span className="stars"><span className="on">★</span></span> {got}/{total}</span>
        <button className="link" onClick={() => { location.hash = 'achievements'; }} title={t('nav.achv')}><Icon name="trophy" size={14} /> {nAchv}/{ACHIEVEMENTS.length}</button>
        <span className={`streak${streak > 0 ? ' lit' : ''}`} title={t('achv.streakHint')}><Icon name="flame" size={14} /> {t('home.streak', { n: streak })}</span>
      </span>
    </aside>
  );
}

const hasDraft = (id: string) => { try { return !!localStorage.getItem(`adg.draft.${id}`) || !!localStorage.getItem(`adg.layout.${id}`); } catch { return false; } };

/** Player-made levels: play, edit, export, delete, import. */
function CustomSection({ onEdit, onPlayCustom }: { onEdit: (id?: string) => void; onPlayCustom: (id: string) => void }) {
  const { t, L } = useT();
  const custom = useCustom();
  const p = useProgress();
  const file = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState('');
  const importFile = async (f: File) => {
    try {
      const d = await readJsonFile(f);
      if (!validateLevel(d)) throw new Error('invalid');
      const id = custom.levels.some((l) => l.id === d.id) ? `${d.id}-${Date.now().toString(36)}` : d.id;
      custom.upsert({ ...d, id, chapter: -1 });
      setMsg(t('custom.imported', { title: L(d.title) }));
    } catch { setMsg(t('rec.badFile')); }
  };
  return (
    <section className="custom-levels">
      <h3>{t('custom.title')}</h3>
      <p className="note">{t('custom.intro')}</p>
      {custom.levels.length > 0 && (
        <div className="levels">
          {custom.levels.map((lv) => (
            <div key={lv.id} className="level-card custom">
              <span className="level-id">{t('custom.tag')}</span>
              <span className="level-title">{L(lv.title)}</span>
              <Stars n={p.stars[lv.id] ?? 0} max={maxStars(lv)} /><PeekBadge levelId={lv.id} />
              <div className="card-actions">
                <button onClick={() => onPlayCustom(lv.id)} aria-label={t('edit.play')}><Icon name="play" size={14} /></button>
                <button onClick={() => onEdit(lv.id)} aria-label={t('custom.edit')}><Icon name="edit" size={14} /></button>
                <button onClick={() => downloadJson(`${lv.id}.level.json`, lv)} aria-label={t('custom.export')}>⤓</button>
                <button onClick={() => { if (confirm(t('custom.deleteConfirm'))) custom.remove(lv.id); }} aria-label={t('tool.delete')}><Icon name="trash" size={14} /></button>
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="hero-actions">
        <button onClick={() => onEdit()}>+ {t('custom.new')}</button>
        <button onClick={() => file.current?.click()}><Icon name="folder" /> {t('custom.import')}</button>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void importFile(f); e.target.value = ''; }} />
        {msg && <span className="muted">{msg}</span>}
      </div>
    </section>
  );
}
