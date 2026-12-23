// "Hear your circuit": plays a tune through the simulated frequency response, with an instant before / after switch
// and a live spectrum. For noise results it plays the amplifier's own hiss instead.
import { useEffect, useRef, useState } from 'react';
import { audioContext, useSound } from '../game/sfx';
import { useT } from '../i18n';
import { plotFor, type SimResult } from '../sim/measure';
import { gainAt, impulse, noiseResponse, peakGain, responseOf, tooHighToHear, tune, type Response } from '../sim/listen';
import { SECONDS, recordVoice } from '../game/record';
import { Icon } from './Icon';

interface Rig { stop: () => void; setAfter: (b: boolean) => void; load: (r: Response, shift: number, source: Source) => void; before: AnalyserNode; after: AnalyserNode }
type Source = 'tune' | 'noise' | 'voice';
let tuneBuf: AudioBuffer | null = null;
let voiceBuf: AudioBuffer | null = null; // the player's last recording, for every listening bar until the page closes
const FLOOR = 40, CEIL = 16000;

/** Input level: loud enough to hear, low enough that the output stays under full scale. */
export const inputLevel = (peak: number) => Math.min(0.32, 0.5 / Math.max(peak, 1e-6));

function rig(after: boolean): Rig | null {
  const a = audioContext();
  if (!a) return null;
  if (!tuneBuf) { const x = tune(a.sampleRate); tuneBuf = a.createBuffer(1, x.length, a.sampleRate); tuneBuf.copyToChannel(x, 0); }
  const input = a.createGain(), dry = a.createGain(), wet = a.createGain(), out = a.createGain();
  const mk = () => { const n = a.createAnalyser(); n.fftSize = 4096; n.smoothingTimeConstant = 0.72; n.minDecibels = -100; n.maxDecibels = -20; return n; };
  const before = mk(), aft = mk();
  let conv: ConvolverNode | null = null, src: AudioBufferSourceNode | null = null, was: AudioBuffer | Source | null = null;
  const play = (source: Source) => {
    const now = source === 'voice' ? voiceBuf : source;
    if (was === now) return;
    was = now;
    src?.stop(); src?.disconnect();
    src = a.createBufferSource(); src.loop = true;
    if (source === 'noise') {
      const b = a.createBuffer(1, a.sampleRate * 3, a.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.6;
      src.buffer = b;
    } else src.buffer = source === 'voice' ? voiceBuf : tuneBuf;
    src.connect(input); src.start();
  };
  input.connect(before); input.connect(dry).connect(out);
  const lim = a.createDynamicsCompressor(); lim.threshold.value = -3; lim.ratio.value = 20; // safety only
  out.connect(lim).connect(a.destination);
  out.gain.setValueAtTime(0, a.currentTime); out.gain.linearRampToValueAtTime(1, a.currentTime + 0.08);
  // `wet` feeds the analyser all the time; `sw` decides whether it is heard
  const sw = a.createGain();
  wet.connect(aft); wet.connect(sw).connect(out);
  const setAfter = (b: boolean) => { for (const [g, on] of [[dry, !b], [sw, b]] as const) g.gain.setTargetAtTime(on ? 1 : 0, a.currentTime, 0.015); };
  setAfter(after);
  return {
    before, after: aft, setAfter,
    load(r, shift, source) {
      play(source);
      const h = impulse(r, a.sampleRate, 8192, shift), buf = a.createBuffer(1, h.length, a.sampleRate);
      buf.copyToChannel(h, 0);
      const next = a.createConvolver(); next.normalize = false; next.buffer = buf; // our gains are real: no auto-levelling
      input.gain.setTargetAtTime(source === 'noise' ? 0.3 : inputLevel(peakGain(r, shift)), a.currentTime, 0.02);
      input.connect(next); next.connect(wet);
      const old = conv; conv = next;
      if (old) { input.disconnect(old); old.disconnect(); }
    },
    stop() { out.gain.setTargetAtTime(0, a.currentTime, 0.03); setTimeout(() => { src?.stop(); lim.disconnect(); }, 160); },
  };
}

export function ListenBar({ res, node }: { res: SimResult; node?: string }) {
  const { t } = useT();
  const muted = useSound((s) => s.muted);
  const ac = plotFor(res, 'ac'), noise = plotFor(res, 'noise');
  const [mode, setMode] = useState<Source>('tune');
  const [rec, setRec] = useState<'idle' | 'on' | 'denied' | 'silent'>('idle');
  const [take, setTake] = useState(0);
  const [on, setOn] = useState(false);
  const [after, setAfter] = useState(true);
  const [pick, setPick] = useState<number | null>(null); // null = decide from the response
  const live = useRef<Rig | null>(null);
  const cv = useRef<HTMLCanvasElement>(null);

  const isNoise = mode === 'noise' && !!noise;
  let r: Response | null = null;
  try { r = isNoise ? noiseResponse(noise!) : ac && node ? responseOf(ac, node) : null; } catch { /* node not in this result */ }
  const shift = isNoise ? 1 : pick ?? (r && tooHighToHear(r) ? 10 : 1);
  const peak = r ? peakGain(r, shift) : 0;
  const cut = 20 * Math.log10(1 / inputLevel(peak));

  // a new simulation while playing: the sound changes under the player's hands
  useEffect(() => { if (on && r) live.current?.load(r, isNoise ? 1 : shift, isNoise ? 'noise' : mode === 'voice' && voiceBuf ? 'voice' : 'tune'); }, [res, node, shift, isNoise, mode, take, on]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { live.current?.setAfter(after || isNoise); }, [after, isNoise]);
  useEffect(() => () => { live.current?.stop(); live.current = null; }, []);
  useEffect(() => { if (muted && on) toggle(); }, [muted]); // eslint-disable-line react-hooks/exhaustive-deps

  const record = async () => {
    if (on) toggle();
    if (muted) useSound.getState().toggle();
    const a = audioContext();
    if (!a) return;
    setRec('on');
    try {
      const b = await recordVoice(a);
      if (!b) { setRec('silent'); return; }
      voiceBuf = b; setTake((n) => n + 1); setMode('voice'); setRec('idle');
      live.current?.stop(); live.current = rig(true); setAfter(true);
      if (live.current) setOn(true);
    } catch { setRec('denied'); }
  };

  const toggle = () => {
    if (on) { live.current?.stop(); live.current = null; setOn(false); return; }
    if (muted) useSound.getState().toggle();
    live.current = rig(after || isNoise);
    if (live.current) setOn(true);
  };

  useEffect(() => {
    const c = cv.current;
    if (!c || !r) return;
    let raf = 0;
    const g = c.getContext('2d')!;
    const css = getComputedStyle(c), ink = (v: string) => css.getPropertyValue(v).trim();
    const wet = ink('--tr1'), dry = ink('--listen-dry'), line = ink('--live');
    const paint = () => {
      const w = c.clientWidth, h = c.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
      if (c.width !== Math.round(w * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
      const N = Math.max(24, Math.floor(w / 9)), rigNow = live.current;
      const f = (i: number) => FLOOR * (CEIL / FLOOR) ** (i / N);
      const read = (n: AnalyserNode) => { const d = new Uint8Array(n.frequencyBinCount); n.getByteFrequencyData(d); const bin = n.context.sampleRate / n.fftSize; return (i: number) => { let m = 0; for (let k = Math.floor(f(i) / bin); k <= Math.ceil(f(i + 1) / bin); k++) m = Math.max(m, d[k] ?? 0); return m / 255; }; };
      if (rigNow) {
        const b = read(rigNow.before), a = read(rigNow.after), bw = w / N;
        for (let i = 0; i < N; i++) {
          if (!isNoise) { g.fillStyle = dry; const y = b(i) * (h - 4); g.fillRect(i * bw + 1, h - y, bw - 2, y); }
          g.fillStyle = wet; g.globalAlpha = after || isNoise ? 1 : 0.3; const y = a(i) * (h - 4); g.fillRect(i * bw + 1, h - y, bw - 2, y); g.globalAlpha = 1;
        }
      }
      // the circuit's own response, so the ear and the Bode plot can be matched up
      g.strokeStyle = line; g.lineWidth = 2; g.beginPath();
      const y0 = h * 0.3;
      for (let i = 0; i <= N; i++) { const db = 20 * Math.log10(Math.max(gainAt(r!, f(i), isNoise ? 1 : shift) / (peak || 1), 1e-4)); const y = y0 - (db / 60) * (h - y0); if (i) g.lineTo((i / N) * w, y); else g.moveTo(0, y); }
      g.stroke();
      if (rigNow) raf = requestAnimationFrame(paint);
    };
    paint();
    return () => cancelAnimationFrame(raf);
  });

  if (!r) return null;
  return (
    <div className={`listen${on ? ' on' : ''}`}>
      <button className="listen-play" onClick={toggle} aria-pressed={on}><Icon name={on ? 'close' : 'sound'} size={18} /> {t(on ? 'listen.stop' : 'listen.play')}</button>
      <canvas ref={cv} aria-hidden="true" />
      <div className="listen-opts">
        {((noise && ac && node) || voiceBuf) && (
          <span className="seg" role="group">
            {ac && node && <button className={mode === 'tune' ? 'on' : ''} aria-pressed={mode === 'tune'} onClick={() => setMode('tune')}>{t('listen.tune')}</button>}
            {voiceBuf && ac && node && <button className={mode === 'voice' ? 'on' : ''} aria-pressed={mode === 'voice'} onClick={() => setMode('voice')}>{t('listen.voice')}</button>}
            {noise && <button className={isNoise ? 'on' : ''} aria-pressed={isNoise} onClick={() => setMode('noise')}>{t('listen.noise')}</button>}
          </span>
        )}
        {ac && node && !!navigator.mediaDevices?.getUserMedia && <button className={`rec${rec === 'on' ? ' live' : ''}`} disabled={rec === 'on'} onClick={() => void record()}><i aria-hidden="true" /> {t(rec === 'on' ? 'listen.recording' : voiceBuf ? 'listen.recAgain' : 'listen.rec', { s: SECONDS })}</button>}
        {!isNoise && (
          <>
            <span className="seg" role="group"><button className={after ? '' : 'on'} aria-pressed={!after} onClick={() => setAfter(false)}>{t('listen.before')}</button><button className={after ? 'on' : ''} aria-pressed={after} onClick={() => setAfter(true)}>{t('listen.after')}</button></span>
            <label className="check small" title={t('listen.shiftHint')}><input type="checkbox" checked={shift === 10} onChange={(e) => setPick(e.target.checked ? 10 : 1)} /> {t('listen.shift')}</label>
          </>
        )}
        {(rec === 'denied' || rec === 'silent') && <span className="listen-note" role="alert">{t(rec === 'denied' ? 'listen.denied' : 'listen.silent')}</span>}
        <span className="listen-note">{isNoise ? t('listen.noiseNote') : peak > 1.6 ? t('listen.level', { db: Math.round(cut) }) : shift > 1 ? t('listen.shifted') : t('listen.real')}</span>
      </div>
    </div>
  );
}
