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
