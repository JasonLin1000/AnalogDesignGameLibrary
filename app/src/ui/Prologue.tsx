// The opening: a dark chip, and one button to hold. Holding charges it along a real RC curve (letting go
// discharges it); at full charge power floods the die and the camera draws back to show the whole chip.
import { useEffect, useRef, useState } from 'react';
import { CELLS, cellOf } from '../die/floorplan';
import { DieRenderer, WHOLE, prefersReducedMotion } from '../die/renderer';
import { sfx } from '../game/sfx';
import { dayOfTheme, useTheme, type Theme } from '../game/theme';
import { useT } from '../i18n';
import { Icon, Mentor } from './Icon';
import type { MessageKey } from '../i18n';

export const seenPrologue = () => { try { return localStorage.getItem('adg.prologue') === '1'; } catch { return true; } };

const TAU = 0.62;          // seconds
const FULL = 0.95;         // three time constants
/** Capacitor voltage (0–1) after dt seconds of charging or discharging. */
export const rcStep = (v: number, dt: number, charging: boolean) => (charging ? 1 - (1 - v) * Math.exp(-dt / TAU) : v * Math.exp(-dt / TAU));

export function Prologue({ onClose }: { onClose: () => void }) {
  const { t } = useT();
  const cv = useRef<HTMLCanvasElement>(null);
  const sp = useRef<HTMLCanvasElement>(null);
  const scope = useRef<HTMLCanvasElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const hold = useRef(false);
  const [stage, setStage] = useState<'dark' | 'lit'>('dark');
  const [volts, setVolts] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const stageRef = useRef(stage);
  const start = useRef<() => void>(() => {});

  useEffect(() => {
    const d = new DieRenderer(cv.current!, sp.current!);
    const first = cellOf('0-0')!;
    const origin = { x: 60, y: first.y + first.h / 2 };
    d.setPower(new Set(CELLS.map((c) => c.id))); // a glimpse of the finished chip
    d.resize();
    const near = { x: first.x - 60, y: first.y - 20, w: first.w + 100, h: first.h + 60 };
    d.jumpTo(near, 1);
    d.hold(origin.x, origin.y, 0);
    d.dim = 0.22;
    d.start();
    const ro = new ResizeObserver(() => { d.resize(); d.flyTo(stageRef.current === 'dark' ? near : WHOLE, stageRef.current === 'dark' ? 1 : 0.98); });
    ro.observe(root.current!);
    start.current = () => {
      if (stageRef.current === 'lit') return;
      stageRef.current = 'lit'; setStage('lit');
      hold.current = false;
      sfx.powerOn();
      d.pulse(origin.x, origin.y, 420, 150);
      d.flyTo(WHOLE, 0.98, 0.85);
    };
    let v = 0, last = performance.now(), raf = 0, hum: ReturnType<typeof sfx.charge> = null;
    const trace: number[] = [];
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (stageRef.current === 'lit') { d.dim += (1 - d.dim) * Math.min(1, dt * 2.2); d.day += (dayOfTheme(useTheme.getState().theme) - d.day) * Math.min(1, dt * 3); hum?.stop(); hum = null; return; }
      v = rcStep(v, dt, hold.current);
      if (hold.current && !hum) hum = sfx.charge();
      if (!hold.current && hum) { hum.stop(); hum = null; }
      hum?.set(v);
      d.dim = 0.22 + 0.5 * v;
      d.hold(origin.x, origin.y, 1 + v * 150);
      trace.push(v); if (trace.length > 200) trace.shift();
      drawScope(scope.current, trace);
      setVolts(Math.round(v * 180) / 100);
      if (v >= FULL) start.current();
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); hum?.stop(); ro.disconnect(); d.dispose(); };
  }, []);

  const close = () => {
    try { localStorage.setItem('adg.prologue', '1'); } catch { /* ignore */ }
    if (prefersReducedMotion()) { onClose(); return; }
    setLeaving(true); setTimeout(onClose, 450);
  };
  useEffect(() => {
    const up = () => { hold.current = false; };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('pointerup', up); window.addEventListener('blur', up); window.addEventListener('keydown', esc);
    return () => { window.removeEventListener('pointerup', up); window.removeEventListener('blur', up); window.removeEventListener('keydown', esc); };
  }); // eslint-disable-line react-hooks/exhaustive-deps
  const press = () => { if (prefersReducedMotion()) start.current(); else hold.current = true; };

  return (
    <div className={`boot${stage === 'dark' ? ' force-dark' : ''} ${stage}${leaving ? ' leaving' : ''}`} ref={root} role="dialog" aria-modal="true" aria-label={t('story.title')}>
      <canvas ref={cv} aria-hidden="true" /><canvas ref={sp} aria-hidden="true" />
      <button className="link boot-skip" onClick={close}>{t('story.skip')}</button>
      {stage === 'dark' ? (
        <div className="boot-dark">
          <h1>{t('boot.dark')}</h1>
          <button className="boot-hold" autoFocus onPointerDown={press} onKeyDown={(e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); press(); } }} onKeyUp={() => { hold.current = false; }} onContextMenu={(e) => e.preventDefault()}>
            <Icon name="bolt" size={30} /><span>{t('boot.hold')}</span>
          </button>
          <div className="boot-scope"><canvas ref={scope} width={440} height={110} aria-hidden="true" /><output>{volts.toFixed(2)} V</output></div>
          <p>{t('boot.why')}</p>
        </div>
      ) : (
        <div className="boot-lit">
          <h1>{t('app.name')}</h1>
          <p className="boot-tag">{t('boot.tag', { n: CELLS.length })}</p>
          <div className="boot-ohm"><Mentor size={46} /><p>{t('boot.ohm')}</p></div>
          <ThemePick />
          <button className="primary big" autoFocus onClick={close}>{t('story.start')} <Icon name="arrowRight" size={18} /></button>
        </div>
      )}
    </div>
  );
}

/** Light or dark, tried on at once: the chip behind changes with it. */
function ThemePick() {
  const { t } = useT();
  const { theme, choose } = useTheme();
  return (
    <div className="theme-pick" role="radiogroup" aria-label={t('theme.pick')}>
      <span>{t('theme.pick')}</span>
      {(['light', 'dark'] as Theme[]).map((v) => (
        <button key={v} role="radio" aria-checked={theme === v} className={`${v}${theme === v ? ' on' : ''}`} onClick={() => choose(v)}><Icon name={v === 'light' ? 'sun' : 'moon'} size={16} /> {t(`theme.${v}` as MessageKey)}</button>
      ))}
    </div>
  );
}

function drawScope(cv: HTMLCanvasElement | null, v: number[]) {
  const g = cv?.getContext('2d');
  if (!cv || !g) return;
  const { width: w, height: h } = cv, y = (q: number) => h - 8 - q * (h - 20);
  g.clearRect(0, 0, w, h);
  g.strokeStyle = 'rgba(255,255,255,.28)'; g.setLineDash([4, 6]); g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(0, y(FULL)); g.lineTo(w, y(FULL)); g.stroke(); g.setLineDash([]);
  g.strokeStyle = '#ffc66b'; g.lineWidth = 3.5; g.shadowColor = '#ff9a3d'; g.shadowBlur = 12;
  g.beginPath(); v.forEach((q, i) => { const x = w - (v.length - 1 - i) * (w / 200) - 6; if (i) g.lineTo(x, y(q)); else g.moveTo(x, y(q)); }); g.stroke();
  g.fillStyle = '#fff3d6'; g.beginPath(); g.arc(w - 6, y(v[v.length - 1]), 5, 0, 7); g.fill(); g.shadowBlur = 0;
}
