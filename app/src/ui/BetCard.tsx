// Bet with Ohm: he makes a claim about the circuit the player just finished; call it right or wrong. Asked once per level.
import { useState } from 'react';
import { sfx } from '../game/sfx';
import { useQuiz } from '../game/xp';
import { useT } from '../i18n';
import { BETS } from '../levels/bets';
import { Mentor } from './Icon';

export function BetCard({ id }: { id: string }) {
  const { t, L } = useT();
  const bet = BETS[id], key = `${id}:bet`;
  const [before] = useState(() => key in useQuiz.getState().answers);
  const [call, setCall] = useState<boolean | null>(null);
  if (!bet || before) return null;
  const pick = (c: boolean) => { setCall(c); const won = c === bet.right; useQuiz.getState().answer(key, won); if (won) sfx.ding(3); else sfx.fail(); };
  const won = call === bet.right;
  return (
    <section className={`bet${call === null ? '' : won ? ' won' : ' lost'}`} aria-label={t('bet.title')}>
      <span className="avatar"><Mentor size={34} /></span>
      <div>
        <small>{t('bet.title')}</small>
        <p className="bet-say">{L(bet.say)}</p>
        {call === null
          ? <div className="bet-calls"><button onClick={() => pick(true)}>{t('bet.right')}</button><button onClick={() => pick(false)}>{t('bet.wrong')}</button></div>
          : <p role="status"><b>{t(won ? 'bet.won' : 'bet.lost')}</b> {L(bet.why)}</p>}
      </div>
    </section>
  );
}
