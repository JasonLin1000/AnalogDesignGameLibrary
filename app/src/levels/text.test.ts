// Keeps the writing short and human. Players told us the old text read like a textbook and like a machine wrote it.
import { describe, expect, it } from 'vitest';
import { LINES } from '../game/mentor';
import { GLOSSARY } from '../game/glossary';
import type { Localized } from '../i18n';
import { CHAPTERS, EVERY_LEVEL } from '.';
import { LESSONS } from './basics';
import { BETS } from './bets';
import { FORKS, sides } from './forks';
import { INTROS } from './intros';
import { MISSIONS } from './missions';

const all: [string, Localized, number][] = [
  ...EVERY_LEVEL.flatMap((l): [string, Localized, number][] => [[`${l.id} hook`, l.story, 52], [`${l.id} learned`, l.concept.body, 70], [`${l.id} ticket`, MISSIONS[l.id].goal, 40]]),
  ...Object.entries(BETS).flatMap(([id, b]): [string, Localized, number][] => [[`${id} bet`, b.say, 32], [`${id} why`, b.why, 44]]),
  ...Object.entries(INTROS).flatMap(([id, d]) => [...(d.play ? [[`${id} dare`, d.play.dare, 18] as [string, Localized, number]] : []), ...d.notes.flatMap((s): [string, Localized, number][] => [[`${id} card`, s.title, 16], [`${id} card text`, s.body!, 62]])]),
  ...Object.entries(FORKS).flatMap(([id, f]): [string, Localized, number][] => [[`${id} fork`, f.lead, 36], ...sides.flatMap((s): [string, Localized, number][] => [[`${id} door`, f[s].when, 20], [`${id} door why`, f[s].why, 26]])]),
  ...EVERY_LEVEL.flatMap((l) => (l.guide ?? []).map((g): [string, Localized, number] => [`${l.id} step ${g.key}`, g.text, 44])),
  ...LESSONS.flatMap((l) => l.slides.flatMap((s): [string, Localized, number][] => [[`${l.id} title`, s.title, 34], ...(s.body ? [[`${l.id} text`, s.body, 62] as [string, Localized, number]] : [])])),
  ...CHAPTERS.map((c): [string, Localized, number] => [`chapter ${c.id}`, c.intro, 40]),
  ...Object.values(LINES).flat().map((l): [string, Localized, number] => ['Ohm', l, 30]),
  ...GLOSSARY.map((g): [string, Localized, number] => [`word ${g.id}`, g.def, 40]),
];

describe('writing', () => {
  it('stays short', () => {
    const long = all.filter(([, t, n]) => t['zh-TW'].length > n || t.en.length > n * 3.4).map(([w, t, n]) => `${w} (${t['zh-TW'].length}/${n}, ${t.en.length}): ${t['zh-TW']}`);
    expect(long).toEqual([]);
  });
  it('avoids the phrases that made it sound like a lecture or a machine', () => {
    const zh = /——|想像|這就是|也就是說|值得注意|讓我們|總之|不僅|而是|換句話說|先看：|小測驗|動手玩/, en = /—|\bimagine\b|picture it|in other words|let's (explore|dive|learn)|not just|quick check|\bcrucial\b/i;
    expect(all.filter(([, t]) => zh.test(t['zh-TW']) || en.test(t.en)).map(([w, t]) => `${w}: ${t['zh-TW']} / ${t.en}`)).toEqual([]);
  });
  it('keeps every level to one toy and three cards', () => {
    for (const [id, d] of Object.entries(INTROS)) expect(d.notes.length, id).toBeLessThanOrEqual(3);
  });
});
