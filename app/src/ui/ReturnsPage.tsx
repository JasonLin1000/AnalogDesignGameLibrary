// The returns desk: read the complaint, touch the circuit with the probe, name the broken part.
import { useMemo, useRef, useState } from 'react';
import { trackCase } from '../game/achievements';
import { CASES, MAX_WRONG, casesFor, caseStars, consistent, dailyCase, dayOf, openCase, parFor, pickFault, sameVolts, seeded, suspects, type CaseDef, type CaseFile, type Fault } from '../game/cases';
import { CAUSES, COMPLAINTS, INNOCENT, useReturns, type Result } from '../game/returns';
import { sfx } from '../game/sfx';
import { useT } from '../i18n';
import { analyze, key } from '../schematic/connectivity';
import { partBox, schematicBox } from '../schematic/geometry';
import { PARTS } from '../schematic/parts';
import { G, PartSymbol } from '../schematic/PartSymbol';
import { formatEng } from '../schematic/units';
import { simulate } from '../sim/client';
import { Stars } from './BriefPanel';
import { Icon, Mentor } from './Icon';

const volt = (v: number) => (Math.abs(v) < 0.0005 ? '0 V' : `${formatEng(v, 'V', 3)}`);
interface Play { file: CaseFile; fault: Fault; seed: string; day?: string }

export function ReturnsPage() {
  const { t, L } = useT();
  const desk = useReturns();
  const [play, setPlay] = useState<Play | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  const today = dayOf(), done = desk.days[today];
  const open = async (def: CaseDef, seed: string, day?: string) => {
    setBusy(true); setErr(false);
    try { const file = await openCase(def, simulate); setPlay({ file, fault: pickFault(file, seed), seed, day }); }
    catch { setErr(true); }
    setBusy(false);
  };
  const another = () => {
    const pool = casesFor(desk.solved).filter((c) => c.id !== play?.file.def.id), seed = `${Date.now()}`;
    void open(pool[Math.floor(seeded(seed)() * pool.length)], seed);
  };
  if (play) return <Bench key={play.seed} {...play} onAgain={another} onLeave={() => setPlay(null)} busy={busy} />;
  const streak = (() => { let n = 0; const d = new Date(); if (!desk.days[dayOf(d)]?.solved) d.setDate(d.getDate() - 1); while (desk.days[dayOf(d)]?.solved) { n++; d.setDate(d.getDate() - 1); } return n; })();
  const next = CASES.find((c) => !casesFor(desk.solved).includes(c));
  return (
    <main className="returns on-die lobby">
      <div className="desk">
        <h1>{t('ret.title')}</h1>
        <p className="lead">{t('ret.lead')}</p>
        <div className="boxes">
          <button className="parcel today" disabled={busy || !!done} onClick={() => void open(dailyCase(today), today, today)}>
            <span className="tape" aria-hidden="true" /><b>{t('ret.daily')}</b><span>{L(dailyCase(today).title)}</span>
            {done ? <span className="stamp">{done.solved ? t('ret.stampOk') : t('ret.stampBad')}</span> : <small>{t('ret.dailyNote')}</small>}
          </button>
          <button className="parcel" disabled={busy} onClick={another}>
            <span className="tape" aria-hidden="true" /><b>{t('ret.any')}</b><span>{t('ret.anyNote', { n: casesFor(desk.solved).length, of: CASES.length })}</span>
            {next && <small>{t('ret.unlock', { n: next.tier * 2 - 2 - desk.solved, name: L(next.title) })}</small>}
          </button>
        </div>
        {busy && <p role="status">{t('ret.opening')}</p>}
        {err && <p role="alert">{t('ret.error')}</p>}
        <p className="tally">{t('ret.tally', { n: desk.solved, streak })}</p>
        {done && <ShareLine r={done} day={today} />}
      </div>
    </main>
  );
}

function ShareLine({ r, day }: { r: Result; day: string }) {
  const { t, L } = useT();
  const [ok, setOk] = useState(false);
  const def = CASES.find((c) => c.id === r.caseId)!;
  const text = `${t('app.name')} · ${t('ret.title')} ${day}\n${L(def.title)} ${r.solved ? '★'.repeat(r.stars) + '☆'.repeat(3 - r.stars) : '💀'}\n${'🔬'.repeat(r.probes) || '🔮'}${'❌'.repeat(r.wrong)}${r.solved ? '✅' : ''}`;
  return (
    <div className="share">
      <pre>{text}</pre>
      <button onClick={() => { void navigator.clipboard?.writeText(text).then(() => setOk(true), () => setOk(false)); }}><Icon name={ok ? 'check' : 'copy'} size={14} /> {t(ok ? 'ret.copied' : 'ret.copy')}</button>
    </div>
  );
}

function Bench({ file, fault, seed, day, onAgain, onLeave, busy }: Play & { onAgain: () => void; onLeave: () => void; busy: boolean }) {
  const { t, L } = useT();
  const { def } = file;
  const [probed, setProbed] = useState<string[]>([]);
  const [cleared, setCleared] = useState<Set<string>>(new Set());
  const [wrong, setWrong] = useState<string[]>([]);
  const [helped, setHelped] = useState(false);
  const [accused, setAccused] = useState<string | null>(null);
  const [end, setEnd] = useState<Result | null>(null);
  const [say, setSay] = useState<string | null>(null);
  const par = useMemo(() => parFor(file, fault), [file, fault]);
  const list = suspects(def);
  const rnd = useMemo(() => { const r = seeded(`words ${seed}`); return [r(), r()]; }, [seed]);
  const known = [def.out, ...probed];
  const worth = Math.max(1, caseStars(probed.length, wrong.length, par) - (helped ? 1 : 0));

  const probe = (net: string) => {
    if (end || known.includes(net)) return;
    sfx.probe(fault.volts[net], !sameVolts(fault.volts[net], file.healthy[net]));
    setProbed([...probed, net]); setSay(null);
  };
  const toggle = (p: string) => setCleared((s) => { const n = new Set(s); if (n.has(p)) n.delete(p); else n.add(p); return n; });
  const reason = () => {
    const left = new Set(consistent(file, fault, known).map((f) => f.part));
    setCleared(new Set(list.map((p) => p.name).filter((p) => !left.has(p)))); setHelped(true);
    setSay(t('ret.reasoned', { n: left.size }));
  };
  const finish = (solved: boolean, bad: number) => {
    const r: Result = { caseId: def.id, probes: probed.length, wrong: bad, stars: solved ? Math.max(1, caseStars(probed.length, bad, par) - (helped ? 1 : 0)) : 0, solved };
    useReturns.getState().finish(r, day);
    if (solved) { trackCase(useReturns.getState().solved, probed.length); sfx.success(r.stars); } else sfx.fail();
    setEnd(r); setAccused(null);
  };
  const accuse = () => {
    if (!accused) return;
    if (accused === fault.part) { finish(true, wrong.length); return; }
    const w = [...wrong, accused];
    setWrong(w); setCleared((s) => new Set([...s, accused])); setAccused(null);
    if (w.length >= MAX_WRONG) { finish(false, w.length); return; }
    sfx.fail();
    setSay(L(INNOCENT[(w.length - 1) % INNOCENT.length]).replaceAll('{p}', accused));
  };
  const cause = CAUSES[fault.kind];
  return (
    <main className={`returns on-die bench${end ? ' over' : ''}`}>
      <aside className="ticket">
        <button className="link" onClick={onLeave}><Icon name="arrowLeft" size={14} /> {t('ret.back')}</button>
        <div className="paper">
          <small>{day ? t('ret.formDaily', { day }) : t('ret.form')}</small>
          <h2>{L(def.title)}</h2>
          <p className="quote">{t('ret.quote', { q: L(COMPLAINTS[Math.floor(rnd[0] * COMPLAINTS.length)]) })}</p>
          <p>{L(def.blurb)}</p>
          <p className="symptom">{t('ret.symptom', { net: def.out, got: volt(fault.volts[def.out]), want: volt(file.healthy[def.out]) })}</p>
        </div>
        {!end && (
          <>
            <h3>{t('ret.suspects')} <Stars n={worth} max={3} /></h3>
            <p className="note">{t('ret.how')}</p>
            <ul className="lineup">
              {list.map((p) => (
                <li key={p.id} className={cleared.has(p.name) ? 'cleared' : ''}>
                  <button className="who" onClick={() => setAccused(p.name)} disabled={wrong.includes(p.name)}><b>{p.name}</b> <span>{L(PARTS[p.kind].title).replace(/[（(].*/, '')}</span></button>
                  <button className="strike" onClick={() => toggle(p.name)} aria-pressed={cleared.has(p.name)} aria-label={t('ret.strike', { p: p.name })} title={t('ret.strike', { p: p.name })}><Icon name="close" size={13} /></button>
                </li>
              ))}
            </ul>
            <button className="reason" onClick={reason}><Icon name="hint" size={14} /> {t(helped ? 'ret.reasonAgain' : 'ret.reason')}</button>
          </>
        )}
      </aside>
      <section className="table">
        <Board file={file} fault={fault} known={known} end={!!end} cleared={cleared} accused={accused} onProbe={probe} onPart={(p) => !end && !wrong.includes(p) && setAccused(p)} />
        {(say || accused) && !end && (
          <div className="speech" role="status">
            <Mentor size={40} />
            {accused ? <><p>{t('ret.sure', { p: accused })}</p><button onClick={() => setAccused(null)}>{t('ret.notSure')}</button><button className="primary" autoFocus onClick={accuse}>{t('ret.accuse')}</button></> : <p>{say}</p>}
          </div>
        )}
        {end && (
          <div className="verdict" role="status">
            <div><h2>{end.solved ? t('ret.solved', { p: fault.part }) : t('ret.lost', { p: fault.part })}</h2>
              {end.solved && <div className="big-stars pop"><Stars n={end.stars} max={3} /></div>}
              <p><b>{L(cause.what)}</b></p><p>{L(cause.why[Math.floor(rnd[1] * cause.why.length)])}</p>
              <p className="note">{t('ret.score', { n: end.probes, par })}</p></div>
            <div className="verdict-side">{day && <ShareLine r={end} day={day} />}<div className="actions"><button onClick={onLeave}>{t('ret.back')}</button><button className="primary" autoFocus disabled={busy} onClick={onAgain}>{t('ret.again')} <Icon name="arrowRight" size={14} /></button></div></div>
          </div>
        )}
      </section>
    </main>
  );
}

function Board({ file, fault, known, end, cleared, accused, onProbe, onPart }: { file: CaseFile; fault: Fault; known: string[]; end: boolean; cleared: Set<string>; accused: string | null; onProbe: (net: string) => void; onPart: (p: string) => void }) {
  const { t } = useT();
  const { sch } = file.def;
  const conn = useMemo(() => analyze(sch), [sch]);
  const [hover, setHover] = useState<string | null>(null);
  const [tip, setTip] = useState<{ x: number; y: number } | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const b = schematicBox(sch)!;
  const vb = [(b.x0 - 10) * G, (b.y0 - 5) * G, (b.x1 - b.x0 + 24) * G, (b.y1 - b.y0 + 10) * G];
  const tags = useMemo(() => {
    const W = 118, H = 36, taken = sch.parts.map((p) => { const q = partBox(p), v = PARTS[p.kind].valueText(p.params); const side = p.kind === 'GND' ? 0 : Math.max(p.name.length * 9, v.length * 7.5) + 8; return { x0: q.x0 * G - (p.mirror ? side : 0), x1: q.x1 * G + (p.mirror ? 0 : side), y0: q.y0 * G, y1: q.y1 * G }; });
    const lines = sch.wires.map((w) => ({ x0: Math.min(w.a.x, w.b.x) * G - 2, x1: Math.max(w.a.x, w.b.x) * G + 2, y0: Math.min(w.a.y, w.b.y) * G - 2, y1: Math.max(w.a.y, w.b.y) * G + 2 }));
    const over = (a: { x0: number; x1: number; y0: number; y1: number }, l: typeof taken) => l.reduce((s, c) => s + Math.max(0, Math.min(a.x1, c.x1) - Math.max(a.x0, c.x0)) * Math.max(0, Math.min(a.y1, c.y1) - Math.max(a.y0, c.y0)), 0);
    // one readout per net (for the output, at the output itself); the other places it is wired to get a plain name
    const main = (l: (typeof sch.labels)[number]) => { const all = sch.labels.filter((m) => m.name === l.name); return (l.name === file.def.out ? all[all.length - 1] : all[0]) === l; };
    const names = sch.labels.filter((l) => !main(l));
    for (const l of names) taken.push({ x0: l.x * G - 20, x1: l.x * G + 20, y0: l.y * G - 18, y1: l.y * G });
    const boxes = sch.labels.filter((l) => file.nets.includes(l.name.toLowerCase()) && main(l)).sort((a, b) => Number(b.name === file.def.out) - Number(a.name === file.def.out)).map((l) => {
      const x = l.x * G, y = l.y * G;
      const spots = [[6, -H / 2], [-W - 6, -H / 2], [-W / 2, -H - 6], [-W / 2, 6], [6, -H - 5], [6, 5], [-W - 6, -H - 5], [-W - 6, 5], [-W / 2, 34], [-W / 2, -H - 40], [14, 34], [14, -H - 40], [-W - 14, 34], [-W - 14, -H - 40], [-W / 2, 78], [-W / 2, -H - 84]].map(([dx, dy]) => ({ x0: x + dx, y0: y + dy, x1: x + dx + W, y1: y + dy + H }));
      const best = spots.map((b, k) => ({ b, c: over(b, taken) * 4 + over(b, lines) * 3 + k })).sort((a, b) => a.c - b.c)[0].b;
      taken.push(best);
      return { l, x: best.x0, y: best.y0 };
    });
    return { boxes, names };
  }, [sch, file]);
  const show = (net: string) => known.includes(net) || end;
  const cls = (net: string) => (net === '0' ? 'gnd' : !show(net) ? 'unknown' : sameVolts(fault.volts[net], file.healthy[net]) ? 'good' : 'bad') + (hover === net ? ' hover' : '');
  const move = (e: React.PointerEvent) => { const m = svg.current?.getScreenCTM(); if (m) setTip(new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())); };
  return (
    <svg ref={svg} className={`case-board${hover ? ' probing' : ''}`} viewBox={vb.join(' ')} onPointerMove={move} onPointerLeave={() => setTip(null)} aria-label={t('ret.board')}>
      {sch.wires.map((w) => {
        const net = conn.netOfPoint.get(key(w.a))!;
        return <line key={w.id} x1={w.a.x * G} y1={w.a.y * G} x2={w.b.x * G} y2={w.b.y * G} className={`cw ${cls(net)}`} />;
      })}
      {conn.junctions.map((p) => <circle key={`${p.x},${p.y}`} cx={p.x * G} cy={p.y * G} r={3.4} className={`cj ${cls(conn.netOfPoint.get(key(p))!)}`} />)}
      {sch.parts.map((p) => {
        const box = partBox(p), vertical = p.rot % 2 === 0, can = suspects(file.def).some((q) => q.id === p.id);
        const tx = vertical ? (p.mirror ? box.x0 - 0.6 : box.x1 + 0.6) : (box.x0 + box.x1) / 2, ty = vertical ? (box.y0 + box.y1) / 2 - 0.4 : box.y0 - 1.7;
        const state = `${can ? ' can' : ''}${cleared.has(p.name) && !(end && p.name === fault.part) ? ' cleared' : ''}${accused === p.name ? ' accused' : ''}${end && p.name === fault.part ? ' culprit' : ''}`;
        const val = PARTS[p.kind].valueText(p.params), anchor = vertical ? (p.mirror ? 'end' : 'start') : 'middle';
        return (
          <g key={p.id} className={`cp${state}`} onClick={() => can && onPart(p.name)}>
            {can && <rect x={(box.x0 - 0.4) * G} y={(box.y0 + 0.6) * G} width={(box.x1 - box.x0 + 0.8) * G} height={(box.y1 - box.y0 - 1.2) * G} rx={6} className="cp-hit" />}
            <PartSymbol kind={p.kind} x={p.x} y={p.y} rot={p.rot} mirror={p.mirror} />
            {p.kind !== 'GND' && <text x={tx * G} y={ty * G} textAnchor={anchor} className="cp-name">{p.name}</text>}
            {val && <text x={tx * G} y={(ty + 1.35) * G} textAnchor={anchor} className="cp-val">{val}</text>}
          </g>
        );
      })}
      {/* wide invisible wires on top: easy to touch with the probe */}
      {sch.wires.map((w) => {
        const net = conn.netOfPoint.get(key(w.a))!;
        return net === '0' ? null : <line key={`h${w.id}`} x1={w.a.x * G} y1={w.a.y * G} x2={w.b.x * G} y2={w.b.y * G} className="cw-hit" onPointerEnter={() => setHover(net)} onPointerLeave={() => setHover(null)} onClick={() => onProbe(net)} />;
      })}
      {tags.names.map((l) => <text key={l.id} x={l.x * G} y={l.y * G - 6} textAnchor="middle" className={`cl-alias ${cls(l.name.toLowerCase())}`}>{l.name}</text>)}
      {tags.boxes.map(({ l, x, y }) => {
        const net = l.name.toLowerCase();
        const on = show(net), text = on ? volt(fault.volts[net]) : '?';
        return (
          <g key={l.id} className={`cl ${cls(net)}`} transform={`translate(${x} ${y})`} role="button" tabIndex={on ? -1 : 0} aria-label={t('ret.measure', { net })}
            onClick={() => onProbe(net)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onProbe(net); } }} onPointerEnter={() => setHover(net)} onPointerLeave={() => setHover(null)}>
            <line className="leader" x1={l.x * G - x} y1={l.y * G - y} x2={Math.max(0, Math.min(118, l.x * G - x))} y2={Math.max(0, Math.min(36, l.y * G - y))} />
            <circle className="leader-end" cx={l.x * G - x} cy={l.y * G - y} r={3.6} />
            <rect width={118} height={36} rx={5} />
            <text x={8} y={15} className="cl-name">{net} · {text}</text>
            <text x={8} y={29} className="cl-ref">{t('ret.normal', { v: volt(file.healthy[net]) })}</text>
          </g>
        );
      })}
      {hover && tip && !end && !known.includes(hover) && <g className="probe-tip" transform={`translate(${tip.x} ${tip.y})`}><path d="M0,0 L7,-12 L34,-39 L41,-32 L14,-5 Z" /><path d="M37,-36 C60,-60 50,-90 90,-100" /></g>}
    </svg>
  );
}
