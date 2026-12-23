import { describe, expect, it } from 'vitest';
import { GLOSSARY, termIndex } from '../game/glossary';
import { EVERY_LEVEL } from '.';
import { LESSONS } from './basics';
import { BETS } from './bets';
import { INTROS } from './intros';

describe('level openings', () => {
  it('every level has a deck and a bet', () => {
    for (const l of EVERY_LEVEL) { expect(INTROS[l.id], l.id).toBeDefined(); expect(BETS[l.id], l.id).toBeDefined(); }
  });
  it('Ohm is right about as often as he is wrong', () => {
    const right = Object.values(BETS).filter((b) => b.right).length, n = Object.keys(BETS).length;
    expect(right / n).toBeGreaterThan(0.35); expect(right / n).toBeLessThan(0.65);
  });
  it('cheat cards all show something', () => {
    for (const [id, d] of Object.entries(INTROS)) for (const s of d.notes) expect(s.fig, `${id}: ${s.title.en}`).toBeDefined();
  });
});

describe('boot camp', () => {
  it('every lesson starts with something to play and has one valid question; ids are unique', () => {
    const ids = new Set<string>();
    for (const l of LESSONS) {
      expect(ids.has(l.id)).toBe(false);
      ids.add(l.id);
      expect(INTROS[l.id]).toBeUndefined();
      expect(l.slides[0].fig && 'widget' in l.slides[0].fig, l.id).toBe(true);
      const quizzes = l.slides.filter((s) => s.quiz);
      expect(quizzes.length, l.id).toBe(1);
      for (const q of quizzes) expect(q.quiz!.answer).toBeLessThan(q.quiz!.options.length);
    }
  });
  it('glossary words are unique per language and lesson links exist', () => {
    for (const lang of ['zh-TW', 'en'] as const) {
      const words = termIndex(lang).map((x) => x.word.toLowerCase());
      expect(new Set(words).size).toBe(words.length);
    }
    for (const g of GLOSSARY) if (g.lesson) expect(LESSONS.some((l) => l.id === g.lesson), g.id).toBe(true);
  });
});
