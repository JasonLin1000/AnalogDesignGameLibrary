import { describe, expect, it } from 'vitest';
import { dbNote, prefixNote } from './specText';

describe('plain spec readings', () => {
  it('turns dB into a ratio', () => {
    expect(dbNote(20).en).toBe('about 10 times bigger');
    expect(dbNote(15)['zh-TW']).toBe('約放大 5.6 倍');
    expect(dbNote(-20).en).toBe('shrunk to about 1/10');
    expect(dbNote(-3).en).toBe('about 71% left');
  });
  it('explains unit prefixes', () => {
    expect(prefixNote('1 mA', 'A')?.en).toBe('mA = a thousandth of an amp');
    expect(prefixNote('20 µA', 'A')?.['zh-TW']).toBe('µA = 百萬分之一的安培');
    expect(prefixNote('10 kHz', 'Hz')?.en).toBe('kHz = a thousand hertz');
    expect(prefixNote('1.2 V', 'V')).toBeNull();
  });
});
