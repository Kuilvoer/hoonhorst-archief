import { describe, it, expect } from 'vitest';
import { jaarTekst } from '../src/lib/jaartekst.mjs';

describe('jaarTekst', () => {
  it.each([
    [{ jaar: 1955, precisie: 'decennium' }, 'jaren 1950'],
    [{ jaar: 1950, precisie: 'circa' }, 'ca. 1950'],
    [{ jaar: 1985, precisie: 'exact' }, '1985'],
    [{ jaar: null, precisie: 'onbekend' }, 'Datum onbekend'],
  ])('%o -> %s', (i, t) => expect(jaarTekst(i)).toBe(t));
});
