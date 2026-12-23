// Plays a LabFx on the workbench, and the blackout: levels about lighting an LED begin with the power out.
import { useEffect, useRef, useState } from 'react';
import { create } from 'zustand';
import type { LabFx } from '../game/labfx';
import { useSession } from '../game/session';
import { sfx } from '../game/sfx';
import { useT } from '../i18n';
import { useEditor } from '../schematic/store';
import { partCurrent } from '../sim/measure';
import { Mentor } from './Icon';

const useFx = create<{ fx: LabFx | null; done: (() => void) | null }>(() => ({ fx: null, done: null }));
const reduced = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Resolves when the effect has finished (or was skipped with a click or a key). */
export function playFx(fx: LabFx): Promise<void> {
  useFx.getState().done?.();
  return new Promise((resolve) => {
    let over = false;
    const done = () => { if (over) return; over = true; clearTimeout(id); useFx.setState({ fx: null, done: null }); resolve(); };
    const id = setTimeout(done, reduced() ? 1800 : fx.ms + 500);
    useFx.setState({ fx, done });
  });
}

export function LabFxLayer() {
  const { L } = useT();
  const fx = useFx((s) => s.fx), done = useFx((s) => s.done);
  const gauge = useRef<HTMLOutputElement>(null);
  const haze = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!fx) return;
    const skip = () => done?.();
    window.addEventListener('pointerdown', skip); window.addEventListener('keydown', skip);
    const off = () => { window.removeEventListener('pointerdown', skip); window.removeEventListener('keydown', skip); };
    const bench = document.querySelector<HTMLElement>('.wb-main');
    if (reduced() || !bench) return off;
    let anim: Animation | undefined, raf = 0;
    if (fx.kind === 'shake') {
      anim = bench.animate(fx.frames.map((x) => ({ transform: `translate(${(x * 22).toFixed(1)}px, ${(Math.abs(x) * -5).toFixed(1)}px) rotate(${(x * 0.75).toFixed(2)}deg)` })), { duration: fx.ms });
      sfx.ring(fx.zeta, fx.ms / 1000);
    } else if (fx.kind === 'lights') {
      anim = bench.animate(fx.frames.map((b) => ({ filter: `brightness(${b.toFixed(3)})` })), { duration: fx.ms });
    } else {
      const t0 = performance.now();
      const tick = (now: number) => {
        const i = Math.min(fx.temps.length - 1, Math.floor((Math.max(0, now - t0) / fx.ms) * fx.temps.length)), T = fx.temps[i];
        if (gauge.current) gauge.current.textContent = `${T < 0 ? '−' : ''}${Math.abs(Math.round(T))} °C   ${fx.volts[i].toFixed(3)} V`;
        if (haze.current) { haze.current.style.background = T < 25 ? 'radial-gradient(transparent 35%, #7fc8ff)' : 'radial-gradient(transparent 30%, #ff6a1f)'; haze.current.style.opacity = String(Math.min(0.75, Math.abs(T - 25) / (T < 25 ? 85 : 130))); }
        if (i < fx.temps.length - 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }
    return () => { off(); anim?.cancel(); cancelAnimationFrame(raf); };
  }, [fx, done]);
  if (!fx) return null;
  return (
    <div className="labfx" role="status">
      {fx.kind === 'climate' && <><div className="haze" ref={haze} aria-hidden="true" /><output className="thermo" ref={gauge} /></>}
      <p><Mentor size={34} /> {L(fx.say)}</p>
    </div>
  );
}

export const DARK_LEVELS = ['0-2', '2-2'];
/** 0 = pitch dark, 1 = fully lit: an LED at 10 mA lights the room. */
export const roomLight = (amps: number) => (Number.isFinite(amps) && amps > 0 ? Math.min(1, (amps / 0.01) ** 0.6) : 0);

export function Blackout({ levelId }: { levelId: string }) {
  const { t } = useT();
  const res = useSession((s) => s.result), simVersion = useSession((s) => s.simVersion), status = useSession((s) => s.status);
  const version = useEditor((e) => e.version);
  const [cord, setCord] = useState(false);
  const el = useRef<HTMLDivElement>(null);
  let amps = 0;
  if (res && status === 'done' && simVersion === version) try { amps = partCurrent(res, 'LED1'); } catch { /* no LED current yet */ }
  const light = cord ? 1 : roomLight(amps);
  const before = useRef(light);
  useEffect(() => { if (light > 0.5 && before.current <= 0.5 && !cord) sfx.powerOn(); before.current = light; }, [light, cord]);
  useEffect(() => {
    const wrap = el.current?.parentElement;
    if (!wrap) return;
    const move = (e: PointerEvent) => { const r = wrap.getBoundingClientRect(); el.current?.style.setProperty('--mx', `${e.clientX - r.left}px`); el.current?.style.setProperty('--my', `${e.clientY - r.top}px`); };
    window.addEventListener('pointermove', move);
    return () => window.removeEventListener('pointermove', move);
  }, []);
  useEffect(() => setCord(false), [levelId]);
  return (
    <>
      <div className={`blackout${light < 0.5 ? " on" : ""}`} ref={el} style={{ opacity: 0.94 * (1 - light) }} aria-hidden="true" />
      {light < 0.99 && (
        <div className="blackout-note"><span>{t(amps > 0 ? 'dark.dim' : 'dark.out')}</span><button onClick={() => setCord(true)}>{t('dark.cord')}</button></div>
      )}
    </>
  );
}
