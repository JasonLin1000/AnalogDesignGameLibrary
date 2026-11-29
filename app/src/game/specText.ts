// Everyday readings of spec targets for the mission card: "≥ 15 dB" → "about 5.6 times bigger",
// "1 mA" → "a thousandth of an amp". Returns null when there is nothing helpful to add.
import type { Localized } from '../i18n';
import type { LayoutSpec, Spec } from '../levels/types';

const L = (zh: string, en: string): Localized => ({ 'zh-TW': zh, en });

const PREFIX_WORDS: Record<string, Localized> = {
  G: L('十億', 'a billion'), M: L('百萬', 'a million'), k: L('一千', 'a thousand'),
  m: L('千分之一', 'a thousandth of'), 'µ': L('百萬分之一', 'a millionth of'), u: L('百萬分之一', 'a millionth of'),
  n: L('十億分之一', 'a billionth of'), p: L('一兆分之一', 'a trillionth of'), f: L('千兆分之一', 'a quadrillionth of'),
};
const UNIT_WORDS: Record<string, Localized> = {
  A: L('安培（電流）', 'amp (current)'), V: L('伏特（電壓）', 'volt (voltage)'), Hz: L('赫茲（每秒幾次）', 'hertz (times per second)'),
  s: L('秒', 'second'), F: L('法拉（電容）', 'farad (capacitance)'),
};

/** "1 m" + "A" → "1 mA = a thousandth of an amp" style note, from the formatted value's prefix. */
export function prefixNote(formatted: string, unit: string): Localized | null {
  const m = formatted.match(/^[-\d.]+ ([GMkmµunpf])(.+)$/);
  if (!m || m[2] !== unit) return null;
  const pw = PREFIX_WORDS[m[1]], uw = UNIT_WORDS[unit];
  if (!pw || !uw) return null;
  const big = 'GMk'.includes(m[1]);
  const zhUnit = uw['zh-TW'].replace(/（.*/, ''), enUnit = uw.en.replace(/ \(.*/, '');
  const article = /^[aeiou]/.test(enUnit) ? 'an' : 'a';
  return L(`${m[1]}${unit} = ${pw['zh-TW']}${big ? '' : '的'}${zhUnit}`, `${m[1]}${unit} = ${pw.en} ${big ? `${enUnit}${enUnit === 'hertz' ? '' : 's'}` : `${article} ${enUnit}`}`);
}

/** dB to a plain ratio: 20 dB → "10 times bigger", −20 dB → "shrunk to 1/10". */
export function dbNote(db: number): Localized {
  const r = 10 ** (db / 20);
  if (Math.abs(db) < 0.05) return L('大小不變', 'the same size');
  if (r >= 1) {
    const x = r >= 100 ? Math.round(r) : Number(r.toPrecision(2));
    return L(`約放大 ${x} 倍`, `about ${x} times bigger`);
  }
  const inv = 1 / r;
  const x = inv >= 100 ? Math.round(inv) : Number(inv.toPrecision(2));
  return db > -3.5 ? L(`剩下約 ${Math.round(r * 100)}%`, `about ${Math.round(r * 100)}% left`) : L(`縮小到約 1/${x}`, `shrunk to about 1/${x}`);
}

export function specNote(s: Spec | LayoutSpec, fmt: (v: number, u?: string) => string): Localized | null {
  const unit = s.unit ?? '';
  const v = s.min ?? s.max;
  if (v === undefined) {
    if ('kind' in s && s.kind === 'drc') return L('畫的形狀都符合工廠的規則（不會太窄、太近）', 'every shape follows the factory\'s rules (nothing too thin or too close)');
    if ('kind' in s && s.kind === 'lvs') return L('畫出來的和電路圖接法一模一樣', 'what you drew is wired exactly like the schematic');
    return null;
  }
  if (unit === 'dB') {
    if (s.min !== undefined && s.max !== undefined) return L(`${dbNote(s.min)['zh-TW']} 到 ${dbNote(s.max)['zh-TW']}`, `${dbNote(s.min).en} to ${dbNote(s.max).en}`);
    return dbNote(v);
  }
  if (unit === '°') return L('相位邊限越大，輸出越不會晃', 'the more phase margin, the less the output rings');
  if (unit === 'ppm/°C') return L('溫度每變 1 °C，電壓變不到百萬分之 ' + v, 'changes by less than ' + v + ' parts per million per °C');
  const notes = [...new Set([s.min, s.max].filter((x): x is number => x !== undefined).map((x) => fmt(x, unit).replace(/^[-\d.]+ /, '')))]
    .map((p) => prefixNote(`1 ${p}`, unit)).filter((x): x is Localized => !!x);
  if (!notes.length) return null;
  return L(notes.map((n) => n['zh-TW']).join('；'), notes.map((n) => n.en).join('; '));
}
