import { useEffect, useRef, useState } from 'react';
import { passed, useProgress, newlyUnlocked } from '../game/progress';
import { useSession } from '../game/session';
import { useT } from '../i18n';
import { sfx } from '../game/sfx';
import { useView } from '../game/settings';
import type { Level } from '../levels/types';
import { SchematicCanvas } from '../schematic/SchematicCanvas';
import { useEditor } from '../schematic/store';
import type { Schematic } from '../schematic/types';
import { emptySchematic } from '../schematic/types';
import { analyze } from '../schematic/connectivity';
import { useOhm } from '../game/ohm';
import { BottomPanel } from './BottomPanel';
import { BriefPanel } from './BriefPanel';
import { LabelPrompt, PropertyDialog } from './Dialogs';
import { PartsPanel } from './PartsPanel';
import { SandboxPanel, defaultSetup, setupToAnalyses, setupToSweep, type SandboxSetup } from './SandboxPanel';
import { SuccessModal } from './SuccessModal';
import { assisted } from '../levels/demo';
import type { AnyLevel } from '../levels/types';
import { IntroCards, hasIntro, introSeen } from './IntroCards';
import { usePass } from './usePass';
import { forgetLevel } from '../game/backup';
import { useTour } from '../game/tours';
import { Calculator } from './Calculator';
import { FormulaDock } from './FormulaDock';
import { MISSIONS } from '../levels/missions';
import { fxFor } from '../game/labfx';
import { Blackout, DARK_LEVELS, LabFxLayer, playFx } from './LabFx';
import { StatusBar, Toolbar } from './Toolbar';
import { Icon } from './Icon';
import { trackPass, trackRiddleSim, trackSim, type Achievement } from '../game/achievements';
import { keepDesign } from '../game/library';
import { parParts, playerPartCount, useRecords, type Metric, type Rec } from '../game/records';
import { circuitHeat, supplyPower } from '../sim/heat';
import { mosRegion } from '../sim/measure';
import { isMos } from '../schematic/parts';
import { maxStars } from '../levels/evaluate';

export interface DesignReport { rec: Rec; prev?: Rec; improved: Metric[]; par?: number; achv: Achievement[]; opened: AnyLevel[] }

const draftKey = (id: string) => `adg.draft.${id}`;
function loadDraft(id: string): Schematic | null {
  try { const s = localStorage.getItem(draftKey(id)); return s ? JSON.parse(s) : null; } catch { return null; }
}

export function Workbench({ level, onExit, onGoto, onMap }: { level: Level | null; onExit: () => void; onGoto: (id: string) => void; onMap: () => void }) {
  const { t } = useT();
  const ed = useEditor();
  const session = useSession();
  const progress = useProgress();
  const [setup, setSetup] = useState<SandboxSetup>(defaultSetup);
  const pass = usePass(level, onGoto, onMap);
  const [intro, setIntro] = useState(false);
  const docKey = level ? level.id : 'sandbox';
  const lastRun = useRef(-1);
  const visit = useRef({ t0: Date.now(), sims: 0, fails: 0 });
  const [design, setDesign] = useState<DesignReport | undefined>();
  const [redo, setRedo] = useState(0);

  // load document
  useEffect(() => {
    const draft = loadDraft(docKey);
    ed.load(draft ?? (level ? level.start : emptySchematic()), level ? level.palette : null);
    session.reset((level?.plots ?? []).map((p) => ({ analysis: p.analysis, node: p.node, show: p.show })));
    setIntro(!!level && hasIntro(level.id) && !introSeen(level.id));
    lastRun.current = useEditor.getState().version; // live mode waits for the first edit
    visit.current = { t0: Date.now(), sims: 0, fails: 0 };
    if (level) assisted.delete(level.id);
    setDesign(undefined);
  }, [docKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // first visit to a workbench: the interface tour, once the tutorial cards are closed
  const offerTour = useTour((s) => s.offer), task = useTour((s) => s.task);
  const scene = useOhm((s) => s.queue.length > 0);
  useEffect(() => {
    if (!level || level.guide || intro || scene) return; // tool tutorials have their own coach
    const id = setTimeout(() => useTour.getState().offerCourse('bench'), 900);
    return () => clearTimeout(id);
  }, [level, intro, scene]);
  useEffect(() => () => useTour.getState().leave(), [docKey]);
  // "your turn" notes: tell the tour what the player has managed so far
  useEffect(() => {
    if (!task) return;
    const placed = ed.sch.parts.some((p) => !p.locked && p.kind !== 'GND');
    useTour.getState().report({ bench1: placed, bench2: placed && analyze(ed.sch).danglingPins.length === 0, bench3: session.status === 'done' || session.status === 'error' });
  }, [task, ed.sch, session.status]);

  // autosave drafts (per-viewer convenience)
  useEffect(() => {
    const id = setTimeout(() => { try { localStorage.setItem(draftKey(docKey), JSON.stringify(ed.sch)); } catch { /* ignore */ } }, 300);
    return () => clearTimeout(id);
  }, [ed.sch, docKey]);

  const here = useRef(docKey);
  here.current = docKey;
  const fxOn = useView((v) => v.fx);
  const run = async () => {
    if (session.status === 'running') return;
    const analyses = level ? level.analyses : setupToAnalyses(setup);
    if (!analyses.length) return;
    lastRun.current = ed.version;
    await session.start({ sch: ed.sch, version: ed.version, level, analyses, corner: level?.corner ?? setup.corner, sweep: level ? undefined : setupToSweep(setup) });
    const s = useSession.getState();
    if (s.status === 'done' && s.result) {
      visit.current.sims++;
      const res = s.result;
      const saturated = res.circuit.parts.some((p) => { if (!isMos(p.kind)) return false; try { return mosRegion(res, p.name) === 2; } catch { return false; } });
      trackSim({ sandbox: !level, saturated });
      if (level) trackRiddleSim(level.id, { res, heat: circuitHeat(res), score: s.score });
    }
    // the lab acts out the result; a pass waits for it before the win stage
    const fx = level && s.status === 'done' && s.result && fxOn && !useView.getState().live ? fxFor(level.id, s.result) : null;
    if (fx && !(s.score && s.score.stars > 0)) void playFx(fx);
    if (level && s.status === 'done' && s.score && s.score.stars === 0) visit.current.fails++;
    // first run that did not pass (a pass opens the success window instead): explain the results
    if (level && (s.status === 'done' || s.status === 'error') && !level.guide && !(s.score && s.score.stars > 0)) setTimeout(() => offerTour('results'), 300);
    if (!level && s.status === 'done' && !s.probes.length) {
      // sandbox: probe every labelled net by default
      const kind = analyses.find((a) => a.kind !== 'op' && a.kind !== 'noise')?.kind;
      if (kind) for (const l of ed.sch.labels) s.addProbe({ analysis: kind, node: l.name.toLowerCase(), show: kind === 'ac' ? 'db' : 'v' });
    }
    if (level && s.status === 'done' && s.score && s.score.stars === 0 && !useView.getState().live) sfx.fail();
    const route = level && s.status === 'done' && s.result && !(s.score && s.score.stars > 0) && passed(useProgress.getState().stars, level.id) ? pass.steer(s.result) : undefined;
    if (route) pass.tellRoute(route);
    if (level && s.score && s.score.stars > 0) {
      const starsBefore = useProgress.getState().stars;
      const before = starsBefore[level.id] ?? 0;
      progress.record(level.id, s.score.stars, !assisted.has(level.id));
      keepDesign(level, ed.sch, s.score);
      const opened = before === 0 ? newlyUnlocked(starsBefore, useProgress.getState().stars) : [];
      // design record: parts added, supply power, time since opening the level, simulations this visit
      const par = parParts(level);
      const rec: Rec = { parts: playerPartCount(level, ed.sch), power: s.result ? supplyPower(s.result) : undefined, time: (Date.now() - visit.current.t0) / 1000, sims: visit.current.sims };
      const { improved, prev } = useRecords.getState().submit(level.id, rec);
      const steered = s.result ? pass.steer(s.result) : undefined;
      // in live mode only interrupt the player for a new best, not on every tweak
      const show = !useView.getState().live || s.score.stars > before;
      const report = s.score.stars >= maxStars(level) && before < maxStars(level);
      const achv = trackPass({
        levelId: level.id, earned: s.score.stars, max: maxStars(level), before, stars: useProgress.getState().stars,
        sims: visit.current.sims, fails: visit.current.fails, seconds: rec.time, live: useView.getState().live, assisted: assisted.has(level.id),
        swept: level.specs.some((sp) => sp.over === 'pvt' || sp.over === 'mc'), parts: rec.parts, par, improved: improved.length > 0,
      }, report);
      // achievements of earlier passes this visit wait for the report page too
      setDesign((d) => ({ rec, prev: d?.prev ?? prev, improved: [...new Set([...(d?.improved ?? []), ...improved])], par, achv: [...(d?.achv ?? []), ...achv], opened }));
      if (show && fx) await playFx(fx);
      if (here.current === level.id) pass.award(s.score.stars, before, opened, { quiet: !show, route: steered });
    }
  };

  // live mode: re-simulate shortly after every edit (EveryCircuit-style instant feedback)
  const live = useView((v) => v.live);
  const runRef = useRef(run);
  runRef.current = run;
  useEffect(() => {
    if (!live || ed.version === lastRun.current || pass.busy || intro) return;
    const id = setTimeout(() => {
      if (useSession.getState().status !== 'running') void runRef.current();
    }, 650);
    return () => clearTimeout(id);
  }, [live, ed.version, session.status, pass.busy, intro]);

  const restart = () => {
    if (!confirm(t(level ? 'wb.redoConfirm' : 'wb.restartConfirm'))) return;
    if (level) forgetLevel(level.id); else try { localStorage.removeItem(draftKey(docKey)); } catch { /* ignore */ }
    ed.load(level ? level.start : emptySchematic(), level ? level.palette : null);
    session.reset((level?.plots ?? []).map((p) => ({ ...p })));
    if (level) { setIntro(hasIntro(level.id)); setRedo((n) => n + 1); assisted.delete(level.id); visit.current = { t0: Date.now(), sims: 0, fails: 0 }; pass.reset(); setDesign(undefined); }
  };

  return (
    <div className="workbench">
      <div className="wb-top">
        <button className="link" onClick={onExit}><Icon name="arrowLeft" size={14} /> {t('wb.back')}</button>
        <Toolbar onRun={run} running={session.status === 'running'} progress={session.progress} levelId={level?.id} calcLevel={!!level && !!MISSIONS[level.id]?.calc} />
        <button className="link" data-tour="redo" onClick={restart}>{t(level ? 'wb.redo' : 'wb.restart')}</button>
      </div>
      <div className="wb-main">
        {level ? <BriefPanel key={`${level.id}-${redo}`} level={level} best={progress.stars[level.id] ?? 0} onIntro={hasIntro(level.id) ? () => setIntro(true) : undefined} paused={intro || pass.busy} /> : <SandboxPanel setup={setup} onChange={setSetup} />}
        <div className="wb-center">
          <div className="canvas-wrap" data-tour="canvas"><SchematicCanvas onRun={run} /><SelectionHint /><FormulaDock levelId={level?.id} /><div id="hint-slot" />{level && fxOn && DARK_LEVELS.includes(level.id) && <Blackout levelId={level.id} />}</div>
          <StatusBar />
          <BottomPanel />
        </div>
        <PartsPanel />
      </div>
      {pass.layer}
      {level && intro && <IntroCards level={level} onClose={() => setIntro(false)} />}
      <LabFxLayer />
      <Calculator levelId={level?.id} schematic />
      <PropertyDialog />
      <LabelPrompt />
      {level && pass.success !== null && <SuccessModal level={level} stars={pass.success} next={pass.next} design={design} opened={pass.opened} onStay={pass.stay} onGo={pass.go} />}
    </div>
  );
}

/** A one-line reminder of what can be done with the current selection (drag, arrows, copy). */
function SelectionHint() {
  const { t } = useT();
  const n = useEditor((e) => e.selection.length);
  const tool = useEditor((e) => e.tool.kind);
  if (!n || tool !== 'select') return null;
  return <p className="canvas-hint" aria-live="polite">{t('canvas.selHint', { n })}</p>;
}
