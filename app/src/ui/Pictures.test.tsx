import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { PICTURES } from './Pictures';

describe('pictures', () => {
  it('every picture renders without crashing', () => {
    for (const [name, P] of Object.entries(PICTURES)) {
      const html = renderToString(createElement(P));
      expect(html.length, name).toBeGreaterThan(100);
    }
  });
});
