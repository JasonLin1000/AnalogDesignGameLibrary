import { describe, expect, it } from 'vitest';
import { GLOSSARY, termIndex } from '../game/glossary';
import { LESSONS } from './basics';
import { INTROS } from './intros';

describe('tutorial cards', () => {
  it('a level\'s quick check comes last, after its try-it widget', () => {
    for (const [id, deck] of Object.entries(INTROS)) {
      const q = deck.findIndex((s) => s.quiz);
      if (q < 0) continue;
      expect(deck.slice(q).every((s) => s.quiz), id).toBe(true);
    }
  });
  it('every schematic level from chapter 2 on has an interactive or quiz card', () => {
    for (const id of ['2-1', '2-2', '2-3', '2-4', '3-1', '3-2', '3-3', '4-1', '4-2', '4-3', '5-1', '5-2', '6-1', '6-2', '7-1', '7-2', '7-3', '8-1', '8-2', '9-1', '9-2', '10-1'])
      expect(INTROS[id]?.some((s) => s.quiz), id).toBe(true);
  });
});

describe('boot camp', () => {
  it('every lesson has slides, one quiz with a valid answer, and a unique id that is not a level id', () => {
    const ids = new Set<string>();
    for (const l of LESSONS) {
      expect(ids.has(l.id)).toBe(false);
      ids.add(l.id);
      expect(INTROS[l.id]).toBeUndefined();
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

describe('concept stories', () => {
  it('open the decks of the levels they teach, before any formula card', () => {
    for (const [id, w] of [['0-1', 'concept-ohm'], ['1-2', 'concept-rc'], ['2-1', 'concept-diode'], ['2-3', 'concept-square'], ['1-1', 'concept-divider'], ['1-3', 'concept-db'], ['3-1', 'concept-mirror'], ['4-1', 'concept-diffpair'], ['5-1b', 'concept-pm'], ['6-1a', 'concept-bandgap'], ['7-1', 'concept-layers'], ['7-2', 'concept-contacts'], ['8-1', 'concept-centroid'], ['8-2', 'concept-wpe'], ['9-1', 'concept-wire'], ['10-1', 'concept-yield']]) {
      const first = INTROS[id]?.[0];
      expect(first?.fig && 'widget' in first.fig ? first.fig.widget : null, id).toBe(w);
    }
  });
});

describe('every card shows something', () => {
  it('each non-quiz card in every deck and lesson has a picture, widget or game', () => {
    const decks = [...Object.entries(INTROS), ...LESSONS.map((l) => [l.id, l.slides] as const)];
    for (const [id, deck] of decks) deck.forEach((s, i) => { if (!s.quiz) expect(s.fig, `${id} card ${i + 1}: ${s.title.en}`).toBeDefined(); });
  });
});
