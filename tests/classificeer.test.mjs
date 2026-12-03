import { describe, it, expect } from 'vitest';
import { classificeer, periodeVan, schoonBeschrijving, titelMetAdres, straatVan } from '../src/lib/classificeer.mjs';

describe('classificeer', () => {
  it('herkent de molen', () => {
    expect(classificeer({ titel: 'Molen Fakkert, Hoonhorst kap bovenwiel' }).thema).toContain('molen');
  });
  it('Molenhoekweg en de molen in Vilsteren zijn niet Molen De Fakkert', () => {
    expect(classificeer({ titel: 'Boerderij Lankhorst', beschrijving: 'Boerderij van Lankhorst gelegen aan de Molenhoekweg.' }).thema).not.toContain('molen');
    expect(classificeer({ titel: 'Stellingmolen Vilsteren', beschrijving: 'Molen afkomstig van de Molenhoekweg van Hoonhorst.', rubriek: 'Monumenten' }).thema).not.toContain('molen');
    expect(classificeer({ titel: 'Optocht', beschrijving: 'Carnaval met o.a. molen Fakkert en zaal Kappers.' }).thema).toContain('molen');
  });
  it('herkent Den Aalshorst als landgoed én plaats', () => {
    const r = classificeer({ titel: 'Dalfsen, Den Aalshorst hoofdgebouw RM528701', plaats: ['Hoonhorst'], bron: 'Wikimedia Commons' });
    expect(r.thema).toContain('landgoed');
    expect(r.plaats).toEqual(['Den Aalshorst']);
  });
  it('laat handmatige thema en plaats staan', () => {
    const r = classificeer({ titel: 'Molen', thema: ['oorlog'], plaats: ['Lenthe'], bron: 'Handmatig' });
    expect(r.thema).toEqual(['oorlog']);
    expect(r.plaats).toEqual(['Lenthe']);
  });
  it('valt terug op dorp en Hoonhorst', () => {
    const r = classificeer({ titel: 'Iets zonder trefwoorden' });
    expect(r.thema).toEqual(['dorp']);
    expect(r.plaats).toEqual(['Hoonhorst']);
  });
});

describe('periodeVan', () => {
  it.each([[1775, 'voor-1800'], [1832, '1800-1900'], [1923, '1900-1940'], [1944, '1940-1945'], [1987, '1980-2000'], [2026, '2000-nu'], [null, 'onbekend']])(
    '%s -> %s', (j, p) => expect(periodeVan(j)).toBe(p));
});

describe('schoonBeschrijving', () => {
  it('vertaalt rijksmonument-tekst en knipt structured data weg', () => {
    expect(schoonBeschrijving('This is an image of rijksmonument number 528702Information from structured data: location')).toBe('Rijksmonument nummer 528702.');
  });
  it('vertaalt gemeentelijk monument', () => {
    expect(schoonBeschrijving('This is an image of a municipal monument in Dalfsen with number GM0148WN004')).toBe('Gemeentelijk monument in Dalfsen (GM0148WN004).');
  });
  it('laat gewone tekst staan', () => {
    expect(schoonBeschrijving('Molen Fakkert, Hoonhorst, buil')).toBe('Molen Fakkert, Hoonhorst, buil');
  });
});

describe('Beeldbank-verrijking', () => {
  it('vult generieke titel aan met adres', () => {
    expect(titelMetAdres('Dorpsgezicht Hoonhorst', 'Kerkstraat 20&22')).toBe('Dorpsgezicht: Kerkstraat 20 en 22');
    expect(titelMetAdres('Koelmansstraat, Oude Vechtsteeg', 'Koelmansstraat')).toBe('Koelmansstraat, Oude Vechtsteeg');
  });
  it('haalt de straat uit het adres', () => {
    expect(straatVan('Kerkstraat 20&22')).toBe('Kerkstraat');
    expect(straatVan('Oude Vechtsteeg')).toBe('Oude Vechtsteeg');
    expect(straatVan(undefined)).toBeUndefined();
  });
  it('gebruikt de rubriek voor thema', () => {
    const r = classificeer({ titel: 'Foto', rubriek: 'Kerken en Kloosters / RK kerk', bron: 'Beeldbank' });
    expect(r.thema[0]).toBe('kerk');
    expect(classificeer({ titel: 'Luchtfoto', rubriek: 'Infrastructuur / Luchtfoto' }).thema).toContain('landschap');
  });
});

describe('buurtschappen en sport', () => {
  it('gebruikt de buurtschap van de Beeldbank', () => {
    expect(classificeer({ titel: 'Boerderij', buurtschap: 'De Marshoek' }).plaats).toEqual(['Marshoek']);
    expect(classificeer({ titel: 'Erve', buurtschap: 'Millingen' }).plaats).toEqual(['Millingen']);
  });
  it('zet sportfoto\'s onder sport', () => {
    expect(classificeer({ titel: 'Elftal', rubriek: 'Sport en Sportpark / Voetbal' }).thema[0]).toBe('sport');
  });
});

describe('review-fixes classificatie', () => {
  it('geeft geen oorlogsthema op losse cijfers in RCE-nummers', () => {
    expect(classificeer({ titel: 'Overzicht van de molen - Dalfsen - 20419450 - RCE' }).thema).not.toContain('oorlog');
    expect(classificeer({ titel: 'scan-v2' }).thema).not.toContain('oorlog');
    expect(classificeer({ titel: 'Bevrijding 1945' }).thema).toContain('oorlog');
  });
});

describe('decennium en personen', () => {
  it('rekent het decennium uit', () => {
    expect(classificeer({ titel: 'x', jaar: 1967 }).decennium).toBe('1960');
    expect(classificeer({ titel: 'x', jaar: null }).decennium).toBe('onbekend');
    expect(classificeer({ titel: 'x', jaar: 1832 }).decennium).toBe('voor-1900');
  });
  it('neemt herkende namen over', () => {
    expect(classificeer({ titel: 'Judith van der Kamp', beschrijving: 'Tafeltennis' }).personen).toEqual(['Judith van der Kamp']);
  });
});
