import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { TOURS } from './tours';
import { placeBubble } from '../ui/Tour';

const src = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
  d.isDirectory() ? src(join(dir, d.name)) : d.name.endsWith('.tsx') ? [readFileSync(join(dir, d.name), 'utf8')] : []);

describe('tours', () => {
  const code = src(join(__dirname, '..')).join('\n');
  it('every step points at a data-tour target that exists in the UI', () => {
    for (const [id, steps] of Object.entries(TOURS))
      for (const s of steps) if (s.target) expect(code.includes(`data-tour="${s.target}"`), `${id}: ${s.target}`).toBe(true);
  });
  it('every step is written in both languages', () => {
    for (const steps of Object.values(TOURS)) for (const s of steps) expect(s.text['zh-TW'] && s.text.en).toBeTruthy();
  });
  it('puts the bubble below, above or beside the target, inside the screen', () => {
    expect(placeBubble({ x: 100, y: 50, w: 200, h: 40 }, 300, 120, 1200, 800)).toEqual({ x: 50, y: 102 });
    expect(placeBubble({ x: 100, y: 700, w: 200, h: 40 }, 300, 120, 1200, 800).y).toBe(568);
    const side = placeBubble({ x: 0, y: 0, w: 300, h: 800 }, 300, 120, 1200, 800);
    expect(side.x).toBe(312);
    expect(placeBubble(null, 300, 120, 1200, 800)).toEqual({ x: 450, y: 340 });
  });
});
