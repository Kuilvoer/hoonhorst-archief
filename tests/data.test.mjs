// Controleert alle items op schijf tegen de rechtenregels, zonder Astro te bouwen.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { parse } from 'yaml';
import { rechtenFouten, LICENTIES } from '../src/lib/licentie.mjs';

const handmatig = parse(readFileSync('src/data/handmatig.yaml', 'utf8'));
const lees = (map) => existsSync(map)
  ? readdirSync(map).filter((f) => f.endsWith('.json')).map((f) => ({ id: f, ...JSON.parse(readFileSync(`${map}/${f}`, 'utf8')) }))
  : [];
const alle = [...handmatig, ...lees('src/content/items'), ...lees('src/content/beeldbank')];

describe('collectie', () => {
  it('heeft unieke ids in handmatig.yaml', () => {
    const ids = handmatig.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(alle.map((i) => [i.id, i]))('%s volgt de rechtenregels', (_id, item) => {
    expect(LICENTIES).toContain(item.licentie);
    expect(rechtenFouten(item)).toEqual([]);
  });

  it('gehoste bestanden bestaan echt', () => {
    const ontbrekend = alle
      .filter((i) => i.route === 'hosten')
      .flatMap((i) => [i.bestand, i.thumbnail].filter(Boolean))
      .filter((p) => !existsSync(`public/${p}`));
    expect(ontbrekend).toEqual([]);
  });

  it('bevat minstens 4 mediatypen', () => {
    expect(new Set(alle.map((i) => i.mediatype)).size).toBeGreaterThanOrEqual(4);
  });
});

describe('geen beelden van niet-gehoste items in public/', () => {
  it('elk bestand in public/media/beeldbank hoort bij een gehost item', async () => {
    const { readdirSync, readFileSync } = await import('node:fs');
    const gehost = new Set();
    for (const f of readdirSync('src/content/beeldbank')) {
      const d = JSON.parse(readFileSync(`src/content/beeldbank/${f}`, 'utf8'));
      if (d.route === 'hosten') for (const k of ['bestand', 'thumbnail']) if (d[k]) gehost.add(d[k].split('/').pop());
    }
    const wees = readdirSync('public/media/beeldbank').filter((b) => !gehost.has(b));
    expect(wees).toEqual([]);
  });
});

describe('veilige links en embeds', () => {
  const kranten = JSON.parse(readFileSync('src/data/kranten.json', 'utf8')).artikelen;
  it('alle bron-, archief- en licentielinks zijn http(s)', () => {
    const fout = alle.flatMap((i) => [i.bron_url, i.archief_url, i.licentie_url].filter(Boolean).filter((u) => !/^https?:\/\//i.test(u)));
    expect(fout).toEqual([]);
  });
  it('alle krantenlinks zijn https', () => {
    expect(kranten.filter((a) => !/^https:\/\//i.test(a.url))).toEqual([]);
  });
  it('embed-ids hebben het juiste formaat', () => {
    const fout = alle.filter((i) => i.embed).filter((i) =>
      !(i.embed.type === 'youtube' ? /^[A-Za-z0-9_-]{11}$/ : /^[A-Za-z0-9]{22}$/).test(i.embed.id));
    expect(fout.map((i) => i.id)).toEqual([]);
  });
});

describe('voorbeeldbeelden', () => {
  const posters = JSON.parse(readFileSync('src/data/posters.json', 'utf8'));
  it.each(Object.entries(posters))('%s mag een voorbeeldbeeld hebben en het bestand bestaat', (id, p) => {
    const item = alle.find((i) => i.id === id || i.id === `${id}.json`);
    expect(item).toBeDefined();
    expect(rechtenFouten({ ...item, poster: p.poster })).toEqual([]);
    expect(existsSync(`public/${p.poster}`)).toBe(true);
  });
});

describe('gebeurtenissen in de tijdlijn', () => {
  const g = JSON.parse(readFileSync('src/data/gebeurtenissen.json', 'utf8'));
  it.each(g.gebeurtenissen.map((e) => [e.jaar, e.titel, e]))('%s %s heeft een bestaande bron', (_j, _t, e) => {
    expect(Number.isInteger(e.jaar)).toBe(true);
    expect(g.bronnen[e.bron]?.url).toMatch(/^https:\/\//);
    expect(e.tekst.length).toBeGreaterThan(10);
  });
});

describe('geen naamgenoten', () => {
  it('geen items over Hoonhorst in Lattrop (Dinkelland)', () => {
    const fout = alle.filter((i) => /lattrop|dinkelland/i.test(`${i.titel} ${i.beschrijving ?? ''}`));
    expect(fout.map((i) => i.id)).toEqual([]);
  });
});

describe('jaar-aanvullingen', () => {
  const { aanvullingen } = JSON.parse(readFileSync('src/data/jaar-aanvullingen.json', 'utf8'));
  const perId = new Map(alle.map((i) => [i.id.replace(/\.json$/, ''), i]));
  it.each(Object.entries(aanvullingen))('%s is geldig en vult alleen een ontbrekend jaar aan', (id, a) => {
    expect(perId.has(id)).toBe(true);
    expect(perId.get(id).jaar ?? null).toBeNull();
    expect(Number.isInteger(a.jaar) && a.jaar > 1300 && a.jaar <= new Date().getFullYear()).toBe(true);
    expect(['exact', 'circa', 'decennium']).toContain(a.precisie);
    expect(a.reden.length).toBeGreaterThan(15);
  });
});

describe('gebeurtenissen en gebouwen', () => {
  const { gebeurtenissen } = JSON.parse(readFileSync('src/data/gebeurtenissen.json', 'utf8'));
  const { gebouwen } = JSON.parse(readFileSync('src/data/dorpsgebouwen.json', 'utf8'));
  it('heeft per jaar één gebeurtenis (het jaar is het anker op de tijdlijn)', () => {
    const jaren = gebeurtenissen.map((e) => e.jaar);
    expect(new Set(jaren).size).toBe(jaren.length);
  });
  it('koppelt alleen aan bestaande dorpsgebouwen', () => {
    const ids = new Set(gebouwen.map((g) => g.id));
    expect(gebeurtenissen.filter((e) => e.gebouw && !ids.has(e.gebouw)).map((e) => e.jaar)).toEqual([]);
  });
  it('heeft geldige zoekpatronen', () => {
    for (const g of gebouwen) { expect(() => new RegExp(g.zoek, 'i')).not.toThrow(); if (g.niet) new RegExp(g.niet, 'i'); }
  });
});
