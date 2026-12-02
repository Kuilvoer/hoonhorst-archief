import { describe, it, expect } from 'vitest';
import { hoortBijGebouw } from '../src/lib/gebouwen.mjs';

const selhorst = { naam: 'Selhorst', adres: 'Marshoekersteeg 7' };
const stripert = { naam: 'Stripert', adres: 'Oude Vechtsteeg 3' };
const lenthe = { naam: 'Lenthe', adres: 'Moezenbeltweg 1' };
const streijhof = { naam: 'Streijhof ook: Strohof en Grij(s)hof', adres: 'Heinoseweg 14' };

describe('hoortBijGebouw', () => {
  it('koppelt op exact adres', () => {
    expect(hoortBijGebouw(stripert, { titel: 'Boerderij', adres: 'Oude Vechtsteeg 3' })).toBe(true);
    expect(hoortBijGebouw(stripert, { titel: 'Boerderij', adres: 'Oude Vechtsteeg 3 & 4' })).toBe(true);
  });
  it('niet op een ander huisnummer', () => {
    expect(hoortBijGebouw(stripert, { titel: 'Boerderij', adres: 'Oude Vechtsteeg 31' })).toBe(false);
    expect(hoortBijGebouw(stripert, { titel: 'Boerderij', adres: 'Oude Vechtsteeg 1' })).toBe(false);
  });
  it('koppelt op een opvallende naam in titel of beschrijving', () => {
    expect(hoortBijGebouw(selhorst, { titel: 'Boerderij Selhorst', beschrijving: '' })).toBe(true);
    expect(hoortBijGebouw(streijhof, { titel: 'Erve Strohof', beschrijving: '' })).toBe(true);
  });
  it('niet op een naam die ook een buurtschap is', () => {
    expect(hoortBijGebouw(lenthe, { titel: 'Havezate Lenthe', beschrijving: '' })).toBe(false);
  });
});

import { dorpsgebouw } from '../src/lib/gebouwen.mjs';

describe('dorpsgebouw', () => {
  const kerk = { id: 'kerk', naam: 'Sint-Cyriacuskerk', zoek: '\\bkerk\\b', niet: 'emmen|lenthe' };
  const items = [
    { id: 'a', titel: 'R.K. Kerk Hoonhorst', beschrijving: '', jaar: 1950, route: 'hosten' },
    { id: 'b', titel: 'Woning Kerkstraat 4', beschrijving: '', jaar: 1930, route: 'hosten' },
    { id: 'c', titel: 'Oude kerk', beschrijving: '', jaar: 1900, route: 'hosten' },
    { id: 'd', titel: 'Kerk in Emmen', beschrijving: '', jaar: 1920, route: 'hosten' },
    { id: 'e', titel: 'Kerk, link', beschrijving: '', jaar: 1960, route: 'linken' },
    { id: 'f', titel: 'Sneeuwruimen', beschrijving: 'Voor de kerk', jaar: 1979, route: 'hosten' },
  ];
  const gebeurtenissen = [
    { jaar: 1964, titel: 'Sloop', gebouw: 'kerk' },
    { jaar: 1858, titel: 'Open', gebouw: 'kerk' },
    { jaar: 1948, titel: 'VV', gebouw: 'sportpark' },
  ];
  const g = dorpsgebouw(kerk, items, gebeurtenissen);
  it('vindt foto\'s op het zoekwoord, niet in straatnamen of uitgesloten plaatsen, en geen links', () => {
    expect(g.fotos.map((f) => f.id)).toEqual(['c', 'a']);
  });
  it('neemt de eigen gebeurtenissen op, op jaar', () => {
    expect(g.geschiedenis.map((e) => e.jaar)).toEqual([1858, 1964]);
  });
});
