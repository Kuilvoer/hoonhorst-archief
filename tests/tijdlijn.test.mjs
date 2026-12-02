import { describe, it, expect } from 'vitest';
import { tijdlijn } from '../src/lib/tijdlijn.mjs';

const items = [
  { id: 'a', jaar: 1964, mediatype: 'video', route: 'embedden', titel: 'Afbraak kerk' },
  { id: 'b', jaar: 1961, mediatype: 'foto', route: 'hosten', thumbnail: 'x.jpg', titel: 'Potstal' },
  { id: 'c', jaar: null, mediatype: 'foto', route: 'hosten', thumbnail: 'y.jpg', titel: 'Onbekend' },
  { id: 'd', jaar: 1832, mediatype: 'kaart', route: 'hosten', thumbnail: 'z.jpg', titel: 'Kadasterkaart' },
];
const gebouwen = [{ naam: 'Selhorst', bouwjaar: 1832 }, { naam: 'Lenthe', bouwjaar: 1928 }];
const koppen = [{ kop: 'Voetbal', datum: '1965-03-01' }, { kop: 'Kermis', datum: '1931-07-02' }];

describe('tijdlijn', () => {
  const t = tijdlijn({ items, gebouwen, koppen });
  it('maakt periodes van oud naar nieuw, alleen waar iets is', () => {
    expect(t.map((p) => p.sleutel)).toEqual(['1830', '1920', '1930', '1960']);
  });
  it('verzamelt per decennium films, foto\'s, gebouwen en koppen', () => {
    const zestig = t.find((p) => p.sleutel === '1960');
    expect(zestig.films.map((f) => f.id)).toEqual(['a']);
    expect(zestig.fotos.map((f) => f.id)).toEqual(['b']);
    expect(zestig.aantalKoppen).toBe(1);
    expect(t.find((p) => p.sleutel === '1830').gebouwen.map((g) => g.naam)).toEqual(['Selhorst']);
  });
  it('slaat items zonder jaar over', () => {
    expect(t.flatMap((p) => p.fotos).some((f) => f.id === 'c')).toBe(false);
  });
});

describe('tijdlijn met gebeurtenissen', () => {
  const gebeurtenissen = [
    { jaar: 1968, titel: 'TTV opgericht' },
    { jaar: 1382, titel: 'Eerste vermelding' },
    { jaar: 1964, titel: 'Kerk gesloopt' },
  ];
  const t = tijdlijn({ items, gebouwen, koppen, gebeurtenissen });
  it('maakt ook een periode voor een decennium met alleen een gebeurtenis', () => {
    expect(t[0].sleutel).toBe('1380');
    expect(t[0].gebeurtenissen.map((g) => g.titel)).toEqual(['Eerste vermelding']);
    expect(t[0].aantalItems).toBe(0);
  });
  it('sorteert gebeurtenissen binnen een decennium op jaar', () => {
    expect(t.find((p) => p.sleutel === '1960').gebeurtenissen.map((g) => g.jaar)).toEqual([1964, 1968]);
  });
  it('heeft zonder gebeurtenissen een lege lijst', () => {
    expect(tijdlijn({ items }).every((p) => Array.isArray(p.gebeurtenissen))).toBe(true);
  });
});
