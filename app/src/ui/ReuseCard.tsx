// "From your parts library": drop a circuit you made in an earlier level onto this level's bench.
import { useEffect, useState } from 'react';
import { backfill, useLibrary } from '../game/library';
import { passed, useProgress } from '../game/progress';
import { useT } from '../i18n';
import { REUSE, ROLES, placeBlock, type Reuse } from '../levels/product';
import { PARTS } from '../schematic/parts';
import { useEditor } from '../schematic/store';
import { Icon } from './Icon';

export function ReuseCard({ levelId }: { levelId: string }) {
  const { t, L } = useT();
  const list = REUSE[levelId];
  const blocks = useLibrary((s) => s.blocks);
  const stars = useProgress((s) => s.stars);
  const parts = useEditor((e) => e.sch.parts);
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => { setMsg(null); if (list) void backfill(list.map((x) => x.from)); }, [levelId]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!list) return null;
  const inUse = (x: Reuse) => parts.some((p) => p.id.startsWith(`libb${x.from.replace(/\W/g, '')}`));
  const place = (x: Reuse) => {
    const ed = useEditor.getState();
    const out = placeBlock(ed.sch, blocks[x.from].parts, x, ed.remaining);
    if ('full' in out) { setMsg(t('reuse.full', { kind: L(PARTS[out.full].title) })); return; }
    ed.commit((doc) => { Object.assign(doc, out.sch); });
    setMsg(x.note ? L(x.note) : t('reuse.done'));
  };
  return (
    <div className="reuse">
      <h3><Icon name="chip" size={14} /> {t('reuse.title')}</h3>
      {list.map((x) => (
        <div key={x.from} className="reuse-row">
          <span><b>{x.from}</b> {L(ROLES[x.from].part)}</span>
          {blocks[x.from]
            ? <button onClick={() => place(x)} disabled={inUse(x)}>{inUse(x) ? <><Icon name="check" size={13} /> {t('reuse.placed')}</> : t('reuse.place')}</button>
            : <button className="link" onClick={() => { location.hash = `level/${x.from}`; }}>{t(passed(stars, x.from) ? 'reuse.rerun' : 'reuse.first')}</button>}
        </div>
      ))}
      {msg && <p className="note" role="status">{msg}</p>}
    </div>
  );
}
