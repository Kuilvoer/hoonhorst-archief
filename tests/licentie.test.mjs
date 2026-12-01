import { describe, it, expect } from 'vitest';
import { licentieUitCommons, rechtenFouten, SITE_NIET_COMMERCIEEL, LICENTIE_LABEL } from '../src/lib/licentie.mjs';

describe('licentieUitCommons', () => {
  it.each([
    ['CC BY-SA 4.0', '', 'cc-by-sa'],
    ['CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0', 'cc-by'],
    ['Public domain', '', 'publiek-domein'],
    ['CC0', '', 'cc0'],
    ['CC BY-NC-SA 2.0', '', 'cc-by-nc-sa'],
    ['CC BY-ND 3.0', '', 'cc-by-nd'],
    ['', '', 'onbekend'],
    ['GFDL', '', 'onbekend'],
  ])('%s -> %s', (kort, url, verwacht) => {
    expect(licentieUitCommons(kort, url)).toBe(verwacht);
  });
});

const basis = { bron_url: 'https://x', maker: 'iemand' };

describe('rechtenFouten', () => {
  it('staat hosten toe bij CC BY met bestand', () => {
    expect(rechtenFouten({ ...basis, licentie: 'cc-by', route: 'hosten', bestand: 'a.jpg' })).toEqual([]);
  });
  it('staat hosten bij NC toe omdat de site niet-commercieel is', () => {
    expect(SITE_NIET_COMMERCIEEL).toBe(true);
    for (const licentie of ['cc-by-nc', 'cc-by-nc-sa']) {
      expect(rechtenFouten({ ...basis, licentie, route: 'hosten', bestand: 'a.jpg' })).toEqual([]);
    }
  });
  it('weigert hosten bij ND, alle-rechten en onbekend', () => {
    for (const licentie of ['cc-by-nd', 'cc-by-nc-nd', 'alle-rechten', 'onbekend']) {
      expect(rechtenFouten({ ...basis, licentie, route: 'hosten', bestand: 'a.jpg' })).not.toEqual([]);
    }
  });
  it('weigert lokale thumbnail bij linken', () => {
    expect(rechtenFouten({ ...basis, licentie: 'alle-rechten', route: 'linken', thumbnail: 't.jpg' })).not.toEqual([]);
  });
  it('weigert embed als uploader niet de rechthebbende is', () => {
    const item = { ...basis, licentie: 'alle-rechten', route: 'embedden', embed: { type: 'youtube', id: 'x' } };
    expect(rechtenFouten(item)).not.toEqual([]);
    expect(rechtenFouten({ ...item, uploader_is_rechthebbende: true })).toEqual([]);
  });
  it('eist een bron-url', () => {
    expect(rechtenFouten({ licentie: 'cc0', route: 'linken' })).toContain('bron_url ontbreekt');
  });
});

describe('toestemming van de rechthebbende', () => {
  const basis = { bron_url: 'https://www.beeldbankdalfsen.nl/x', route: 'hosten', bestand: 'media/a.jpg', thumbnail: 'media/a-k.jpg', maker: 'Wim van Lenthe' };
  it('mag gehost worden als vastligt wie toestemming gaf en wanneer', () => {
    expect(rechtenFouten({ ...basis, licentie: 'toestemming', toestemming: { van: 'Historische Kring Dalfsen', datum: '2026-12-01' } })).toEqual([]);
  });
  it('weigert toestemming zonder vastlegging', () => {
    expect(rechtenFouten({ ...basis, licentie: 'toestemming' })).not.toEqual([]);
  });
  it('heeft een leesbaar label', () => {
    expect(LICENTIE_LABEL.toestemming).toMatch(/toestemming/i);
  });
});

describe('poster (voorbeeldbeeld) bij afspeelbare items', () => {
  const embed = { bron_url: 'https://www.youtube.com/watch?v=abc', licentie: 'alle-rechten', route: 'embedden', embed: { type: 'youtube', id: 'MUTSFCCAV9s' }, uploader_is_rechthebbende: true };
  it('mag bij een embed van de rechthebbende', () => {
    expect(rechtenFouten({ ...embed, poster: 'media/posters/yt-x.jpg' })).toEqual([]);
  });
  it('niet als de uploader niet de rechthebbende is', () => {
    expect(rechtenFouten({ ...embed, uploader_is_rechthebbende: false, poster: 'media/posters/yt-x.jpg' })).not.toEqual([]);
  });
  it('niet bij een link', () => {
    expect(rechtenFouten({ bron_url: 'https://x.nl', licentie: 'alle-rechten', route: 'linken', poster: 'media/posters/x.jpg' })).not.toEqual([]);
  });
});
