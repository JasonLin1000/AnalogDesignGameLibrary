// The home screen's map: the die itself. Chapters are blocks, levels are cells; passed cells are powered.
// Drag to move, scroll to zoom, or just click a cell. Every label is a real button, so it works from the keyboard.
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import { BLOCKS, CELLS, SOUND_PATH, blockOf, cellOf } from '../die/floorplan';
import { DieRenderer, WHOLE, type Insets } from '../die/renderer';
import { chapterComplete, darkTraces, forkPending, levelUnlocked, passed, useProgress, waitingFork } from '../game/progress';
import { dayOfTheme, useTheme } from '../game/theme';
import { useT } from '../i18n';
import { CHAPTERS } from '../levels';
import { maxStars } from '../levels/evaluate';
import { ROLES } from '../levels/product';
import { prereqs } from '../levels/unlock';
import { Stars } from './BriefPanel';
import { PeekBadge } from './HintLadder';
import { Icon } from './Icon';

export interface DieMapHandle { overview: () => void; toChapter: (id: number) => void; dive: (levelId: string) => void }
/** "第 4 章：差動電路" → "差動電路"; "Chapter 4: Differential circuits" → "Differential circuits" */
export const shortTitle = (s: string) => s.replace(/^[^：:]*[：:]\s*/, '');

export const DieMap = forwardRef<DieMapHandle, {
  current?: string; selected?: string; selectedChapter?: number; route?: boolean; insets: (w: number) => Insets;
  onLevel: (id: string) => void; onChapter: (id: number) => void;
}>(function DieMap({ current, selected, selectedChapter, route, insets, onLevel, onChapter }, ref) {
  const { t, L } = useT();
  const { stars, unlockAll, routes } = useProgress();
  const root = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const sp = useRef<HTMLCanvasElement>(null);
  const die = useRef<DieRenderer | null>(null);
  const els = useRef(new Map<string, HTMLElement>());
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const insetsRef = useRef(insets);
  insetsRef.current = insets;
  const theme = useTheme((s) => s.theme);
  const lit = useMemo(() => new Set(CELLS.filter((c) => passed(stars, c.id)).map((c) => c.id)), [stars]);

  useEffect(() => {
    const el = root.current!;
    const d = new DieRenderer(cv.current!, sp.current!);
    die.current = d;
    d.onFrame = (cam, w, h) => {
      const put = (id: string, x: number, y: number, bw: number, bh: number) => {
        const e = els.current.get(id);
        if (!e) return;
        e.style.transform = `translate(${((x - cam.x) * cam.z + w / 2).toFixed(1)}px, ${((y - cam.y) * cam.z + h / 2).toFixed(1)}px)`;
        e.style.width = `${(bw * cam.z).toFixed(1)}px`; e.style.height = `${(bh * cam.z).toFixed(1)}px`;
      };
      for (const b of BLOCKS) put(`b${b.chapter}`, b.x, b.y, b.w, 26);
      for (const c of CELLS) put(c.id, c.x, c.y, c.w, c.h);
      el.classList.toggle('near', cam.z > 1.05);
      el.classList.toggle('far', cam.z < 0.5);
    };
    const size = () => { d.insets = insetsRef.current(el.clientWidth); d.resize(); };
    size();
    // arrive close to where the player left off, then draw back to show the whole chip
    const here = current ? cellOf(current) : undefined;
    if (here) d.jumpTo(here, 2.2); else d.jumpTo(WHOLE, 1.04);
    d.flyTo(WHOLE, 1.04, 2.2);
    d.pulse(60, 200, 700);
    d.start();
    const ro = new ResizeObserver(() => { size(); d.flyTo(WHOLE, 1.04); });
    ro.observe(el);
    // not a React handler: wheel listeners must be non-passive to keep the page from scrolling
    const wheel = (e: WheelEvent) => { e.preventDefault(); const r = el.getBoundingClientRect(); d.zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.0014)); };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => { el.removeEventListener('wheel', wheel); ro.disconnect(); d.dispose(); die.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { die.current?.setPower(lit, lit, unlockAll ? undefined : darkTraces(stars, routes)); }, [lit, routes]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (die.current) die.current.day = dayOfTheme(theme); }, [theme]);
  useEffect(() => { if (die.current) die.current.route = route ? SOUND_PATH : null; }, [route]);

  useImperativeHandle(ref, () => ({
    overview: () => die.current?.flyTo(WHOLE, 1.04),
    toChapter: (id) => { const b = blockOf(id); if (b) die.current?.flyTo(b, 1.35); },
    dive: (id) => { const c = cellOf(id); if (c) die.current?.flyTo(c, 0.8, 7); },
  }), []);

  const reg = (id: string) => (e: HTMLElement | null) => { if (e) els.current.set(id, e); else els.current.delete(id); };
  // a drag that started on a cell must not count as a click on it
  const click = (f: () => void) => () => { if (!drag.current?.moved) f(); };

  return (
    <div className="die-map" ref={root} data-tour="tree" role="group" aria-label={t('home.map')}
      onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY, moved: false }; }}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        die.current?.setPointer({ x: e.clientX - r.left, y: e.clientY - r.top });
        const g = drag.current;
        if (!g || !(e.buttons & 1)) return;
        if (!g.moved && Math.hypot(e.clientX - g.x, e.clientY - g.y) < 5) return;
        die.current?.panBy(e.clientX - g.x, e.clientY - g.y);
        drag.current = { x: e.clientX, y: e.clientY, moved: true };
      }}
      onPointerLeave={() => die.current?.setPointer(null)}>
      <canvas ref={cv} aria-hidden="true" /><canvas ref={sp} aria-hidden="true" />
      {CHAPTERS.map((c) => (
        <div key={c.id} className="die-block" role="group" aria-label={L(c.title)}>
          <button ref={reg(`b${c.id}`)} className={`die-name${chapterComplete(stars, c.id) ? ' done' : ''}${selectedChapter === c.id ? ' sel' : ''}`} onClick={click(() => onChapter(c.id))}>
            <b>{c.id}</b><span>{shortTitle(L(c.title))}</span>
          </button>
          {c.levels.map((l) => {
            const open = levelUnlocked(stars, l, unlockAll), done = lit.has(l.id), fork = forkPending(stars, l.id, unlockAll), held = open ? undefined : waitingFork(stars, l);
            return (
              <button key={l.id} ref={reg(l.id)} onClick={click(() => onLevel(l.id))}
                className={`die-cell ${done ? 'done' : open ? 'open' : 'locked'}${l.id === current ? ' current' : ''}${l.id === selected ? ' sel' : ''}${fork ? ' fork' : ''}${held ? ' held' : ''}`}
                title={`${l.id} ${L(ROLES[l.id].part)} · ${L(l.title)}${held ? ` · ${t('fork.goTo', { id: held.fork })}` : open ? '' : ` · ${t('tree.needs', { ids: prereqs(l).map((q) => q.id).join(', ') })}`}`}>
                <span className="die-tag">{fork ? <Icon name="bolt" size={11} /> : !open && <Icon name={held ? 'bolt' : 'lock'} size={11} />}<b>{l.id}</b><span className="die-title">{L(ROLES[l.id].part)}</span></span>
                {done && <span className="die-stars"><Stars n={stars[l.id] ?? 0} max={maxStars(l)} /><PeekBadge levelId={l.id} /></span>}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
});
