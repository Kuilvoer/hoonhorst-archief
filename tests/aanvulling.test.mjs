import { describe, it, expect } from 'vitest';
import { vulJaarAan } from '../src/lib/jaartekst.mjs';
import { jaarTekst } from '../src/lib/jaartekst.mjs';

describe('vulJaarAan', () => {
  const extra = { a: { jaar: 1951, precisie: 'exact', reden: 'In de beschrijving: genomen eind 1951' },
    b: { jaar: 1960, precisie: 'decennium', geschat: true, reden: 'Op het oog' } };
  it('vult een ontbrekend jaar aan', () => {
    expect(vulJaarAan({ id: 'a', jaar: null }, extra)).toMatchObject({ jaar: 1951, precisie: 'exact', jaar_reden: 'In de beschrijving: genomen eind 1951' });
  });
  it('overschrijft nooit een jaar van de bron', () => {
    expect(vulJaarAan({ id: 'a', jaar: 1940, precisie: 'circa' }, extra)).toMatchObject({ jaar: 1940, precisie: 'circa' });
  });
  it('laat items zonder aanvulling ongemoeid', () => {
    const i = { id: 'x', jaar: null };
    expect(vulJaarAan(i, extra)).toBe(i);
  });
  it('markeert een schatting', () => {
    const i = vulJaarAan({ id: 'b', jaar: null }, extra);
    expect(i.jaar_geschat).toBe(true);
    expect(jaarTekst(i)).toBe('jaren 1960 (geschat)');
  });
});
