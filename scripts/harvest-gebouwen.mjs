// Haalt het gebouwenregister van de Beeldbank Dalfsen op en houdt de gebouwen rond Hoonhorst over.
// Feiten (naam, adres, bouwjaar, soort) plus een link naar het register; geen teksten of beelden overgenomen.
// Gebruik: node scripts/harvest-gebouwen.mjs
import { writeFile } from 'node:fs/promises';
import { parseBbdVelden } from '../src/lib/beeldbank.mjs';

const UA = 'hoonhorst-archief/0.1 (hobby heritage website; harvest script)';
const BASIS = 'https://www.beeldbankdalfsen.nl';
const HOONHORST = [52.4856, 6.2272];
const MAX_KM = 2.9; // Kerkplein en Julianastraat (centrum Dalfsen) liggen op ~3 km
const wacht = (ms) => new Promise((r) => setTimeout(r, ms));

const km = ([a, b], [c, d]) => {
  const r = Math.PI / 180, x = (d - b) * r * Math.cos(((a + c) / 2) * r), y = (c - a) * r;
  return Math.sqrt(x * x + y * y) * 6371;
};

async function haal(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`${res.status} bij ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const utf = buf.toString('utf8');
  return utf.includes('�') ? buf.toString('latin1') : utf;
}

async function punt(adres) {
  const q = new URLSearchParams({ q: `${adres} Dalfsen`, fq: 'type:adres', rows: '1' });
  const d = await fetch(`https://api.pdok.nl/bzk/locatieserver/search/v3_1/free?${q}`, { headers: { 'User-Agent': UA } }).then((r) => r.json());
  const p = d.response?.docs?.[0]?.centroide_ll?.match(/POINT\(([\d.]+) ([\d.]+)\)/);
  return p ? [Number(p[2]), Number(p[1])] : null;
}

const lijst = await haal(`${BASIS}/cgi-bin/gebouwen.pl?veld=all&inword=1&bool=and&display=list`);
const ids = [...new Set(lijst.match(/gebouwen\.pl\?ident=\w+/g).map((s) => s.split('=')[1]))];
console.log(`${ids.length} gebouwen in het register`);

const gebouwen = [];
for (const id of ids) {
  await wacht(800);
  const v = parseBbdVelden(await haal(`${BASIS}/cgi-bin/gebouwen.pl?ident=${id}`));
  const adres = v['Huidig adres']?.trim();
  if (!adres) continue;
  const p = await punt(adres);
  const afstand = p ? km(p, HOONHORST) : Infinity;
  console.log(`  ${id} ${adres}: ${p ? afstand.toFixed(1) + ' km' : 'geen locatie'}`);
  if (afstand > MAX_KM) continue;
  const jaar = Number(v['Bouwjaar']?.match(/\d{4}/)?.[0]) || null;
  gebouwen.push({
    id, naam: v['Specifieke omschrijving']?.trim() || adres, adres,
    straat: adres.replace(/\s+\d.*$/, ''), soort: v['Soort gebouw']?.trim() || null, bouwjaar: jaar,
    punt: p, afstand_km: Number(afstand.toFixed(1)),
    bron_url: `${BASIS}/cgi-bin/gebouwen.pl?ident=${id}`,
  });
}
gebouwen.sort((a, b) => (a.bouwjaar ?? 9999) - (b.bouwjaar ?? 9999));
await writeFile('src/data/gebouwen.json', JSON.stringify({ opgehaald: new Date().toISOString().slice(0, 10), gebouwen }, null, 2) + '\n');
console.log(`klaar: ${gebouwen.length} gebouwen binnen ${MAX_KM} km van Hoonhorst`);
