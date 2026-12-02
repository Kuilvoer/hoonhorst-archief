import { describe, it, expect } from 'vitest';
import { namenUit, sorteerNaam, letterVan } from '../src/lib/namen.mjs';

describe('namenUit: herkent personen', () => {
  it.each([
    ['Judith van der Kamp', ['Judith van der Kamp']],
    ['Tafeltennis Hoonhorst: Judith van der Kamp.', ['Judith van der Kamp']],
    ['Afscheid van onderwijzeres mej. A.J. Nijentap', ['A.J. Nijentap']],
    ['Bouw door aannemer J. Goos en H.J. Goos', ['J. Goos', 'H.J. Goos']],
    ['Woning van G. van der Vechte', ['G. van der Vechte']],
    ['Piet Geurts en Marjo Pazie winnen het toernooi', ['Piet Geurts', 'Marjo Pazie']],
    ['Bezoek van Ruud Lubbers', ['Ruud Lubbers']],
    ['Installatie Pastoor Wiegerinck', ['pastoor Wiegerinck']],
    ['Y.A. van Dedem, eigenaar van Den Aalshorst', ['Y.A. van Dedem']],
    ['Hermien de Ruiter, Karin Cobben en Ans Niens', ['Hermien de Ruiter', 'Karin Cobben', 'Ans Niens']],
    ['zweefvliegtuig van vlieger dhr. W. Ten Napel', ['W. Ten Napel']],
    ['aan wethouder sportzaken Jan van Lenteren', ['Jan van Lenteren']],
    ['Kampioenen: Mariette Broekhart en Mariet de Ruiter', ['Mariette Broekhart', 'Mariet de Ruiter']],
    ['Hendrika Sterenbosch, René Eijkelkamp en Ingrid Diepman', ['Hendrika Sterenbosch', 'René Eijkelkamp', 'Ingrid Diepman']],
    ['boerderij Oude Vechtsteeg 2: Janna Jolink. Louise Lokman', ['Janna Jolink', 'Louise Lokman']],
    ['Familie Melenhorst voor de boerderij', ['familie Melenhorst']],
    ['Gezusters de Ruiter', ['gezusters de Ruiter']],
    ['De pastoor in Hoonhorst speldt het op bij heer van der Ham, in het midden Mevr. van der Ham.', ['heer van der Ham', 'mevr. van der Ham']],
  ])('%s', (tekst, verwacht) => {
    expect(namenUit(tekst)).toEqual(verwacht);
  });
});

describe('namenUit: geen ruis', () => {
  it.each([
    'Dorpsgezicht Hoonhorst',
    'R.K. Kerk St. Cyriacus Hoonhorst',
    'R.K.Kerk en R.K. Lagere School',
    'T.T.V. Hoonhorst kampioen',
    'Huize Den Aalshorst en Huize de Horte',
    'Rooms Katholieke Lager School',
    'Boerderij Damman aan de Oude Vechtsteeg',
    'Molen van Fakkert',
    'Gemeente Dalfsen',
    'Festiviteiten Oranjevereniging',
    'Kerkstraat Hoonhorst',
    'Café Kappers',
    'Afbraak RK-kerk I. Beeld uit de film',
    'Afbraak RK-kerk V. Beeld uit de film',
    'de drift maakt zich van hem meester. Bij hem domineren vier thema s',
  ])('%s', (tekst) => {
    expect(namenUit(tekst)).toEqual([]);
  });

  it('geeft elke naam maar één keer', () => {
    expect(namenUit('Piet Geurts. Later nog eens Piet Geurts.')).toEqual(['Piet Geurts']);
  });
});

describe('register', () => {
  it('sorteert op achternaam zonder tussenvoegsel', () => {
    expect(sorteerNaam('G. van der Vechte')).toBe('vechte g. van der');
    expect(sorteerNaam('Piet Geurts')).toBe('geurts piet');
    expect(sorteerNaam('pastoor Wiegerinck')).toBe('wiegerinck pastoor');
  });
  it('geeft de beginletter van de achternaam', () => {
    expect(letterVan('Judith van der Kamp')).toBe('K');
    expect(letterVan('A.J. Nijentap')).toBe('N');
  });
});

import { register } from '../src/lib/namen.mjs';

describe('register', () => {
  const items = [{ id: 'a', personen: ['Piet Geurts', 'Ans de Ruiter'] }, { id: 'b', personen: ['Piet Geurts'] }];
  const gebeurtenissen = [{ jaar: 1968, personen: ['Piet Geurts'] }, { jaar: 1860, personen: ['Albert Fakkert'] }, { jaar: 1937 }];
  const r = register(items, gebeurtenissen);
  it('voegt namen uit items en tijdlijn samen', () => {
    expect([...r.keys()].sort()).toEqual(['Albert Fakkert', 'Ans de Ruiter', 'Piet Geurts']);
  });
  it('houdt per naam items en gebeurtenissen bij', () => {
    expect(r.get('Piet Geurts').items.map((i) => i.id)).toEqual(['a', 'b']);
    expect(r.get('Piet Geurts').gebeurtenissen.map((e) => e.jaar)).toEqual([1968]);
    expect(r.get('Albert Fakkert').items).toEqual([]);
  });
});
