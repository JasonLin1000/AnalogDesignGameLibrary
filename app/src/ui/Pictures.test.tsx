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

import { BandgapConcept, DbConcept, DiffPairConcept, DividerConcept, MirrorConcept, PmConcept } from './Concepts2';
import { DiodeConcept, OhmConcept, RcConcept, SquareConcept } from './Concepts';
import { CentroidConcept, ContactsConcept, LayersConcept, WireConcept, WpeConcept, YieldConcept } from './Concepts3';

describe('concept stories', () => {
  it('every concept story renders', () => {
    for (const C of [OhmConcept, RcConcept, DiodeConcept, SquareConcept, DbConcept, DividerConcept, MirrorConcept, DiffPairConcept, PmConcept, BandgapConcept, LayersConcept, ContactsConcept, CentroidConcept, WpeConcept, WireConcept, YieldConcept])
      expect(renderToString(createElement(C)).length).toBeGreaterThan(200);
  });
});
