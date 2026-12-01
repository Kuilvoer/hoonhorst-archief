// Zoekt coördinaten op voor de straten in de collectie via de PDOK Locatieserver (open data, Kadaster/BAG).
// Kiest per straat de treffer die het dichtst bij Hoonhorst ligt (max. 5 km). Resultaat: src/data/geocache.json
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { straatVan } from '../src/lib/classificeer.mjs';

const HOONHORST = [52.4856, 6.2272]; // Wikidata Q967280
const CACHE = new URL('../src/data/geocache.json', import.meta.url);
const MAP = new URL('../src/content/beeldbank/', import.meta.url);
const wacht = (ms) => new Promise((r) => setTimeout(r, ms));

function afstandKm([a, b], [c, d]) {
  const r = Math.PI / 180;
  const x = (d - b) * r * Math.cos(((a + c) / 2) * r), y = (c - a) * r;
  return Math.sqrt(x * x + y * y) * 6371;
}

const cache = JSON.parse(await readFile(CACHE, 'utf8').catch(() => '{}'));
const straten = new Set();
for (const f of await readdir(MAP)) {
  if (!f.endsWith('.json')) continue;
  const s = straatVan(JSON.parse(await readFile(new URL(f, MAP), 'utf8')).adres);
  if (s) straten.add(s);
}

let nieuw = 0;
for (const straat of straten) {
  if (cache[straat]) continue;
  await wacht(300);
  const params = new URLSearchParams({ q: straat, rows: '10' });
  params.append('fq', 'type:weg');
  params.append('fq', 'gemeentenaam:Dalfsen');
  const url = `https://api.pdok.nl/bzk/locatieserver/search/v3_1/free?${params}`;
  const d = await fetch(url, { signal: AbortSignal.timeout(20000) }).then((r) => r.json()).catch(() => null);
  const kandidaten = (d?.response?.docs ?? [])
    .map((x) => {
      const m = x.centroide_ll?.match(/POINT\(([\d.]+) ([\d.]+)\)/);
      return m ? { naam: x.weergavenaam, punt: [Number(m[2]), Number(m[1])] } : null;
    })
    .filter(Boolean)
    .map((k) => ({ ...k, km: afstandKm(HOONHORST, k.punt) }))
    .filter((k) => k.km <= 5)
    .sort((a, b) => a.km - b.km);
  cache[straat] = kandidaten[0] ? { punt: kandidaten[0].punt.map((n) => Math.round(n * 1e5) / 1e5), naam: kandidaten[0].naam } : null;
  nieuw++;
  console.log(`${straat}: ${cache[straat] ? `${cache[straat].naam} (${kandidaten[0].km.toFixed(1)} km)` : 'niet gevonden'}`);
}
await writeFile(CACHE, JSON.stringify(cache, null, 2) + '\n');
console.log(`klaar: ${nieuw} nieuw, ${Object.keys(cache).length} straten in de cache`);
