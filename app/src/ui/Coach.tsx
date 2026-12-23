// The coach's note: a ring around the thing to use and one sentence at the foot of the canvas. It never blocks the
// screen, because the player has to do the thing for real.
import { useEffect, useState } from 'react';
import { useCoach } from '../game/coach';
import { sfx } from '../game/sfx';
import { useT } from '../i18n';
import type { GuideStep } from '../levels/types';
import { TaskNote } from './Tour';

/** "[W]" in a step is a key cap. */
export function Keys({ text }: { text: string }) {
  return <>{text.split(/(\[[^\]]+\])/).map((s, i) => (/^\[.+\]$/.test(s) ? <kbd key={i}>{s.slice(1, -1)}</kbd> : s))}</>;
}

export function Coach({ steps, paused }: { steps: GuideStep[]; paused: boolean }) {
  const { t, L } = useT();
  const { on, done, stop } = useCoach();
  const [at, setAt] = useState(0);
  const finished = steps.every((s) => done.has(s.key));
  const cheer = on && !!steps[at] && done.has(steps[at].key);
  useEffect(() => { if (!on) setAt(0); }, [on]);
  useEffect(() => {
    if (!cheer) return;
    sfx.check();
    const id = setTimeout(() => {
      const next = steps.findIndex((s) => !done.has(s.key));
      if (next < 0) stop(); else setAt(next);
    }, finished ? 2200 : 750);
    return () => clearTimeout(id);
  }, [cheer, finished, at]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!on || paused || !steps[at]) return null;
  return (
    <TaskNote below target={steps[at].target ?? 'canvas'} cheer={cheer} count={`${at + 1} / ${steps.length}`} skipLabel={t('coach.skip')} onSkip={stop}>
      {cheer ? t(finished ? 'coach.done' : 'coach.nice') : <Keys text={L(steps[at].text)} />}
    </TaskNote>
  );
}
