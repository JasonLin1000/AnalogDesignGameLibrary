// The spotlight tour: dims the screen except one area, with Ohm's speech bubble next to it.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { TOURS, useTour, type TourId } from '../game/tours';
import { useT } from '../i18n';
import { Icon, Mentor } from './Icon';

const PAD = 6;
const GAP = 12;

const find = (target: string | null): HTMLElement | null => {
  if (!target) return null;
  for (const el of document.querySelectorAll<HTMLElement>(`[data-tour="${target}"]`)) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) return el;
  }
  return null;
};

type Box = { x: number; y: number; w: number; h: number };

/** Where the bubble goes: below the target if it fits, else above, else beside it, else over its middle. */
export function placeBubble(t: Box | null, bw: number, bh: number, vw: number, vh: number): { x: number; y: number } {
  const clampX = (x: number) => Math.max(GAP, Math.min(vw - bw - GAP, x));
  const clampY = (y: number) => Math.max(GAP, Math.min(vh - bh - GAP, y));
  if (!t) return { x: clampX((vw - bw) / 2), y: clampY((vh - bh) / 2) };
  const cx = t.x + t.w / 2;
  if (t.y + t.h + GAP + bh <= vh - GAP) return { x: clampX(cx - bw / 2), y: t.y + t.h + GAP };
  if (t.y - GAP - bh >= GAP) return { x: clampX(cx - bw / 2), y: t.y - GAP - bh };
  if (t.x + t.w + GAP + bw <= vw - GAP) return { x: t.x + t.w + GAP, y: clampY(t.y + t.h / 2 - bh / 2) };
  if (t.x - GAP - bw >= GAP) return { x: t.x - GAP - bw, y: clampY(t.y + t.h / 2 - bh / 2) };
  return { x: clampX(cx - bw / 2), y: clampY(t.y + t.h / 2 - bh / 2) };
}

export function TourOverlay() {
  const { t, L } = useT();
  const { id, step, go, stop } = useTour();
  const steps = id ? TOURS[id] : [];
  const [box, setBox] = useState<Box | null>(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const bubble = useRef<HTMLDivElement>(null);
  const dir = useRef(1);

  // skip steps whose target is not on this screen; scroll the target into view
  useEffect(() => {
    if (!id) return;
    const s = steps[step];
    if (!s) { stop(); return; }
    if (s.target && !find(s.target)) {
      const n = step + dir.current;
      if (n < 0 || n >= steps.length) stop(); else go(n);
      return;
    }
    find(s.target)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [id, step]); // eslint-disable-line react-hooks/exhaustive-deps

  // follow the target every frame (layout shifts, scrolling, resizing)
  useLayoutEffect(() => {
    if (!id) return;
    let raf = 0;
    const tick = () => {
      const el = find(steps[step]?.target ?? null);
      const r = el?.getBoundingClientRect();
      const b = r ? { x: r.left - PAD, y: r.top - PAD, w: r.width + 2 * PAD, h: r.height + 2 * PAD } : null;
      setBox((o) => (o && b && o.x === b.x && o.y === b.y && o.w === b.w && o.h === b.h) || (!o && !b) ? o : b);
      const bb = bubble.current?.getBoundingClientRect();
      if (bb) {
        const p = placeBubble(b, bb.width, bb.height, window.innerWidth, window.innerHeight);
        setPos((o) => (o.x === p.x && o.y === p.y ? o : p));
      }
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [id, step]); // eslint-disable-line react-hooks/exhaustive-deps

  const next = () => { dir.current = 1; if (step >= steps.length - 1) stop(); else go(step + 1); };
  const prev = () => { dir.current = -1; if (step > 0) go(step - 1); };

  useEffect(() => {
    if (!id) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') stop();
      else if (e.key === 'ArrowRight' || e.key === 'Enter') next();
      else if (e.key === 'ArrowLeft') prev();
      else return;
      e.preventDefault(); e.stopImmediatePropagation();
    };
    window.addEventListener('keydown', k, true);
    return () => window.removeEventListener('keydown', k, true);
  });

  if (!id || !steps[step]) return null;
  const last = step === steps.length - 1;
  const hole = box ?? { x: window.innerWidth / 2, y: window.innerHeight / 2, w: 0, h: 0 };
  return (
    <div className="tour" role="dialog" aria-modal="true" aria-label={t('tour.title')}>
      <div className="tour-block" />
      <div className={`tour-hole${box ? '' : ' none'}`} style={{ left: hole.x, top: hole.y, width: hole.w, height: hole.h }} />
      <div ref={bubble} className="tour-bubble" style={{ left: pos.x, top: pos.y }}>
        <div className="tour-text">
          <span className="avatar"><Mentor size={40} /></span>
          <p aria-live="polite">{L(steps[step].text)}</p>
        </div>
        <div className="tour-foot">
          <span className="tour-count">{step + 1} / {steps.length}</span>
          <button className="link" onClick={stop}>{t('tour.skip')}</button>
          <span className="spacer" />
          {step > 0 && <button onClick={prev}><Icon name="arrowLeft" size={14} /></button>}
          <button className="primary" autoFocus onClick={next}>{last ? t('tour.done') : t('tour.next')} {!last && <Icon name="arrowRight" size={14} />}</button>
        </div>
      </div>
    </div>
  );
}

/** The "?" button that replays a page's tour. */
export function TourButton({ tour }: { tour: TourId }) {
  const { t } = useT();
  const start = useTour((s) => s.start);
  return (
    <button className="tour-btn" onClick={() => start(tour)} title={t('tour.replay')} aria-label={t('tour.replay')}>?</button>
  );
}
