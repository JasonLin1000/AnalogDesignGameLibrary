// "Chip portrait": the player's die, as lit as they have made it, saved as a picture. Nothing is uploaded.
import { useEffect, useRef, useState } from 'react';
import { CELLS } from '../die/floorplan';
import { DieRenderer, WHOLE } from '../die/renderer';
import { useAchv } from '../game/achievements';
import { passed, useProgress } from '../game/progress';
import { experience, useQuiz } from '../game/xp';
import { useT } from '../i18n';
import { Modal } from './Dialogs';
import { Icon } from './Icon';

const W = 1600, H = 900;

export function ChipPhoto({ onClose }: { onClose: () => void }) {
  const { t, L } = useT();
  const stars = useProgress((p) => p.stars);
  const answers = useQuiz((q) => q.answers);
  const nAchv = useAchv((a) => Object.keys(a.unlocked).length);
  const [name, setName] = useState('');
  const out = useRef<HTMLCanvasElement>(null);
  const shot = useRef<HTMLCanvasElement | null>(null);
  const lit = CELLS.filter((c) => passed(stars, c.id)).length;
  const rank = experience(stars, answers, nAchv).rank;

  useEffect(() => {
    if (!shot.current) {
      const gl = document.createElement('canvas'), sparks = document.createElement('canvas'), both = document.createElement('canvas');
      const d = new DieRenderer(gl, sparks);
      d.setSize(W, H);
      d.setPower(new Set(CELLS.filter((c) => passed(stars, c.id)).map((c) => c.id)));
      d.insets = { l: 0, r: 0, t: 0, b: 120 };
      d.jumpTo(WHOLE, 1.05);
      d.setPointer({ x: W * 0.42, y: H * 0.34 });
      for (let i = 0; i < 60; i++) d.step(0.05);
      d.draw();
      both.width = W; both.height = H;
      const b = both.getContext('2d')!;
      b.drawImage(gl, 0, 0); b.drawImage(sparks, 0, 0);
      d.dispose();
      shot.current = both;
    }
    const g = out.current!.getContext('2d')!;
    const font = '"Bahnschrift", "DIN Alternate", "Noto Sans TC", "Microsoft JhengHei UI", "PingFang TC", sans-serif';
    g.drawImage(shot.current, 0, 0);
    const sh = g.createLinearGradient(0, H - 230, 0, H); sh.addColorStop(0, 'rgba(6,16,18,0)'); sh.addColorStop(0.55, 'rgba(6,16,18,.94)'); sh.addColorStop(1, 'rgba(6,16,18,1)');
    g.fillStyle = sh; g.fillRect(0, H - 230, W, 230);
    g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    g.fillStyle = '#fff4dc'; g.font = `700 50px ${font}`;
    g.fillText(name.trim() ? t('photo.by', { name: name.trim() }) : t('photo.mine'), 56, H - 74);
    g.fillStyle = '#9fbdb9'; g.font = `400 25px ${font}`;
    g.fillText(`${t('app.name')} · SKY130 · ${new Date().toLocaleDateString()}`, 56, H - 34);
    g.textAlign = 'right';
    g.fillStyle = '#ffc66b'; g.font = `700 50px ${font}`; g.fillText(`${lit} / ${CELLS.length}`, W - 56, H - 74);
    g.fillStyle = '#9fbdb9'; g.font = `400 25px ${font}`; g.fillText(`${t('photo.lit')} · ${L(rank.title)}`, W - 56, H - 34);
  }, [name, lit]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = () => out.current!.toBlob((b) => {
    if (!b) return;
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'my-chip.png'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }, 'image/png');
  return (
    <Modal title={t('photo.open')} onClose={onClose}>
      <div className="chip-photo">
        <canvas ref={out} width={W} height={H} role="img" aria-label={t('photo.aria', { n: lit, of: CELLS.length })} />
        <label><span>{t('photo.name')}</span><input value={name} maxLength={24} onChange={(e) => setName(e.target.value)} /></label>
        <p className="note">{t('photo.note')}</p>
        <div className="actions"><button onClick={onClose}>{t('photo.close')}</button><button className="primary" onClick={save}><Icon name="save" size={15} /> {t('photo.save')}</button></div>
      </div>
    </Modal>
  );
}
