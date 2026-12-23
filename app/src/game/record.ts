// Records a few seconds from the microphone for "talk to your chip". The sound stays in memory on this device.
export const SECONDS = 4;

/** Scale to full range and fade the ends, so it loops without clicks. Returns null for silence. */
export function tidy(x: Float32Array, rate: number): Float32Array | null {
  let top = 0;
  for (const v of x) top = Math.max(top, Math.abs(v));
  if (top < 0.003) return null;
  const n = x.length, fade = Math.min(Math.floor(rate * 0.03), n >> 2);
  return x.map((v, i) => (v / top) * Math.min(1, i / fade, (n - 1 - i) / fade));
}

export async function recordVoice(ctx: AudioContext): Promise<AudioBuffer | null> {
  // no processing: the point is to hear what the chip does, not what the browser does
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
  try {
    const rec = new MediaRecorder(stream), parts: Blob[] = [];
    rec.ondataavailable = (e) => parts.push(e.data);
    const stopped = new Promise((r) => { rec.onstop = r; });
    rec.start();
    await new Promise((r) => setTimeout(r, SECONDS * 1000));
    rec.stop();
    await stopped;
    const raw = await ctx.decodeAudioData(await new Blob(parts, { type: rec.mimeType }).arrayBuffer());
    const x = tidy(raw.getChannelData(0), raw.sampleRate);
    if (!x) return null;
    const buf = ctx.createBuffer(1, x.length, raw.sampleRate);
    buf.copyToChannel(x, 0);
    return buf;
  } finally { stream.getTracks().forEach((t) => t.stop()); }
}
