// Haalt krantenartikelen met Hoonhorst in de kop op uit Delpher (Koninklijke Bibliotheek) via de SRU-API.
// Alleen metadata (kop, datum, krant) + link naar Delpher; de artikelen zelf blijven bij de KB.
// Resultaat: src/data/kranten.json
import { writeFile } from 'node:fs/promises';
import { ontsnap } from '../src/lib/beeldbank.mjs';

const SRU = 'https://jsru.kb.nl/sru/sru';
const ZOEK = ['Hoonhorst', 'Hogenhorst'];
const KOP = /hoonhorst|hogenhorst/i;
const UIT = new URL('../src/data/kranten.json', import.meta.url);

const wacht = (ms) => new Promise((r) => setTimeout(r, ms));
const veld = (r, naam) => { const m = r.match(new RegExp(`<${naam}>([\\s\\S]*?)</${naam}>`)); return m ? ontsnap(m[1]).trim() : ''; };

async function pagina(term, start) {
  const params = new URLSearchParams({
    version: '1.2', operation: 'searchRetrieve', 'x-collection': 'DDD_artikel',
    query: term, maximumRecords: '1000', startRecord: String(start), recordSchema: 'ddd',
  });
  for (let poging = 1; poging <= 4; poging++) {
    try {
      const res = await fetch(`${SRU}?${params}`, { signal: AbortSignal.timeout(60000) });
      if (res.ok) return res.text();
    } catch {}
    await wacht(3000 * poging);
  }
  throw new Error(`SRU faalt voor ${term} vanaf ${start}`);
}

const artikelen = new Map();
for (const term of ZOEK) {
  for (let start = 1; ; start += 1000) {
    await wacht(1000);
    const xml = await pagina(term, start);
    const totaal = Number(xml.match(/<srw:numberOfRecords>(\d+)/)?.[1] ?? 0);
    const recs = [...xml.matchAll(/<srw:recordData>([\s\S]*?)<\/srw:recordData>/g)].map((m) => m[1]);
    for (const r of recs) {
      const kop = veld(r, 'dc:title');
      const sleutel = veld(r, 'ddd:metadataKey');
      if (!KOP.test(kop) || !sleutel || artikelen.has(sleutel)) continue;
      const datum = veld(r, 'dc:date').slice(0, 10).replaceAll('/', '-');
      artikelen.set(sleutel, {
        kop: kop.replace(/\s+/g, ' '),
        datum,
        krant: veld(r, 'ddd:papertitle'),
        url: `https://www.delpher.nl/nl/kranten/view?identifier=${encodeURIComponent(sleutel)}&coll=ddd`,
      });
    }
    console.log(`${term}: ${Math.min(start + 999, totaal)}/${totaal} bekeken, ${artikelen.size} met Hoonhorst in de kop`);
    if (start + 1000 > totaal || recs.length === 0) break;
  }
}

const lijst = [...artikelen.values()].sort((a, b) => a.datum.localeCompare(b.datum));
await writeFile(UIT, JSON.stringify({ opgehaald: new Date().toISOString().slice(0, 10), artikelen: lijst }) + '\n');
console.log(`klaar: ${lijst.length} artikelen`);
