// One scene with Ohm, full screen: his lines are typed out with a voice that gets clearer as the chip does.
import { useEffect, useRef, useState } from 'react';
import { useOhm } from '../game/ohm';
import { playTune, sfx } from '../game/sfx';
import { useT, type Localized } from '../i18n';
import { Icon } from './Icon';

type Line = { who: 'ohm' | 'you'; text: Localized; mood?: string };

export function OhmScene() {
  const { t, L, lang } = useT();
  const scene = useOhm((s) => s.queue[0]), next = useOhm((s) => s.next);
  const [i, setI] = useState(0);
  const [reply, setReply] = useState<{ you: Localized; ohm: Localized } | null>(null);
  const [n, setN] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => { setI(0); setReply(null); }, [scene]);
  const beat = scene?.beats[i];
  const line: Line | null = !beat ? null : 'say' in beat ? { who: 'ohm', text: beat.say, mood: beat.mood } : reply ? { who: 'ohm', text: reply.ohm, mood: 'odd' } : null;
  const full = line ? L(line.text) : '';

  useEffect(() => {
    setN(0);
    if (!full || !scene) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setN(full.length); return; }
    const step = lang === 'en' ? 26 : 55;
    let k = 0;
    const id = setInterval(() => { k++; setN(k); if (k % (lang === 'en' ? 3 : 1) === 0 && /[\p{L}\p{N}]/u.test(full[k - 1] ?? '')) sfx.voice(full.charCodeAt(k - 1), scene.hear); if (k >= full.length) clearInterval(id); }, step);
    return () => clearInterval(id);
  }, [full, scene, lang]);
  // the last scene: he hears the test tune for the first time
  useEffect(() => { if (scene?.song && i === 1) return playTune(); }, [scene, i === 1]); // eslint-disable-line react-hooks/exhaustive-deps

  const advance = () => {
    if (!scene || !beat || (!line && 'ask' in beat)) return;
    if (n < full.length) { setN(full.length); return; }
    setReply(null);
    if (i + 1 < scene.beats.length) setI(i + 1); else next();
  };
  useEffect(() => {
    if (!scene) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopImmediatePropagation(); next(); }
      else if ((e.key === 'Enter' || e.key === ' ') && !(e.target as HTMLElement).closest?.('.ohm-scene button')) { e.preventDefault(); e.stopImmediatePropagation(); advance(); }
    };
    window.addEventListener('keydown', k, true);
    return () => window.removeEventListener('keydown', k, true);
  });
  useEffect(() => { if (scene) root.current?.focus(); }, [scene]);
  if (!scene || !beat) return null;
  const talking = n < full.length;
  return (
    <div className="ohm-scene on-die" ref={root} tabIndex={-1} role="dialog" aria-modal="true" aria-label={L(scene.title)} onClick={advance}>
      <button className="link boot-skip" onClick={(e) => { e.stopPropagation(); next(); }}>{t('story.skip')}</button>
      <OhmFace talking={talking} mood={line?.mood} hear={scene.hear} />
      {reply && <p className="you-said">{t('ohm.you')} {L(reply.you)}</p>}
      {line ? (
        <p className="ohm-line" aria-live="polite" aria-label={full}>{full.slice(0, n)}<span className="ghost" aria-hidden="true">{full.slice(n)}</span></p>
      ) : 'ask' in beat ? (
        <div className="ohm-ask">{beat.ask.map((a, k) => <button key={k} autoFocus={k === 0} onClick={(e) => { e.stopPropagation(); setReply(a); }}>{L(a.you)}</button>)}</div>
      ) : null}
      <span className={`ohm-more${line && !talking ? '' : ' off'}`}><Icon name="arrowRight" size={18} /></span>
    </div>
  );
}

function OhmFace({ talking, mood, hear }: { talking: boolean; mood?: string; hear: number }) {
  const happy = mood === 'happy', odd = mood === 'odd';
  return (
    <svg className={`ohm-face${talking ? ' talking' : ''}`} viewBox="0 0 240 230" aria-hidden="true">
      {/* the hearing aid: dark at first, brighter with every part of the chip */}
      <g opacity={0.25 + hear * 0.75}><path d="M203 92c26-6 34 26 16 40-9 7-9 16-14 24" fill="none" stroke="#5ee0d0" strokeWidth="7" strokeLinecap="round" /><circle cx="205" cy="158" r="8" fill="#5ee0d0" /></g>
      {hear > 0.8 && [0, 1, 2].map((k) => <path key={k} className="wave" style={{ animationDelay: `${k * 0.3}s` }} d={`M${224 + k * 5} ${84 - k * 5}q${9 + k * 3} ${22 + k * 5} 0 ${44 + k * 10}`} fill="none" stroke="#5ee0d0" strokeWidth="2.5" strokeLinecap="round" />)}
      <path d="M120 12v26" stroke="#f29058" strokeWidth="8" strokeLinecap="round" /><circle cx="120" cy="10" r="9" fill="#ffc66b" />
      <rect x="40" y="38" width="160" height="166" rx="46" fill="#122a2d" stroke="#f29058" strokeWidth="8" />
      {happy ? <><path d="M72 112q14-18 28 0M140 112q14-18 28 0" fill="none" stroke="#fff4dc" strokeWidth="8" strokeLinecap="round" /></>
        : <><g className="blink"><circle cx="86" cy="106" r={odd ? 9 : 12} fill="#fff4dc" /><circle cx="154" cy="106" r="12" fill="#fff4dc" /></g>{odd && <path d="M68 82l34 8" stroke="#fff4dc" strokeWidth="6" strokeLinecap="round" />}</>}
      <path className="mouth" d={odd ? 'M92 160q14-8 28 0t28 0' : 'M88 150q32 30 64 0'} fill="none" stroke="#fff4dc" strokeWidth="8" strokeLinecap="round" />
    </svg>
  );
}

/** Scenes already seen (or whose level is passed), to replay from the codex. */
export { SCENES } from '../game/ohm';
