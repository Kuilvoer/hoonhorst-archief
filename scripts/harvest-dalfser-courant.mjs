// Edities van de Dalfser Courant (1891-1945) op de Beeldbank Dalfsen waarin Hoonhorst voorkomt.
// Neemt alleen datum, editie en de inhoudsregels over Hoonhorst over, plus een link; geen scans of artikeltekst.
// Hervatbaar: al opgehaalde edities worden overgeslagen. Gebruik: node scripts/harvest-dalfser-courant.mjs
import { readFile, writeFile } from 'node:fs/promises';
import { parseKrantEditie } from '../src/lib/beeldbank.mjs';

const UA = 'hoonhorst-archief/0.1 (hobby heritage website; harvest script)';
const BASIS = 'https://www.beeldbankdalfsen.nl/cgi-bin/kranten.pl';
const UIT = 'src/data/dalfser-courant.json';
const wacht = (ms) => new Promise((r) => setTimeout(r, ms));

async function haal(url, poging = 1) {
  try {
    const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30000) });
    if (!res.ok) throw new Error(String(res.status));
    return new TextDecoder('windows-1252').decode(await res.arrayBuffer());
  } catch (e) {
    if (poging >= 3) throw e;
    await wacht(5000 * poging);
    return haal(url, poging + 1);
  }
}

const zoek = await haal(`${BASIS}?search=Hoonhorst&veld=all&inword=1&display=list&ocr=1`);
const ids = zoek.match(/zcbs_kranten = "([^"]+)"/)[1].split(' ').filter((i) => i !== '0000');
console.log(`${ids.length} edities noemen Hoonhorst`);

const oud = await readFile(UIT, 'utf8').then(JSON.parse).catch(() => ({ edities: [] }));
const klaar = new Map(oud.edities.map((e) => [e.ident, e]));
let n = 0;
for (const ident of ids) {
  if (klaar.has(ident)) continue;
  await wacht(800);
  const e = parseKrantEditie(await haal(`${BASIS}?ident=${ident}`));
  klaar.set(ident, { ident, ...e, url: `${BASIS}?ident=${ident}` });
  if (++n % 25 === 0) {
    console.log(`  ${klaar.size}/${ids.length}`);
    await writeFile(UIT, JSON.stringify({ opgehaald: new Date().toISOString().slice(0, 10), edities: [...klaar.values()] }, null, 1) + '\n');
  }
}
const edities = [...klaar.values()].sort((a, b) => a.datum.localeCompare(b.datum));
await writeFile(UIT, JSON.stringify({ opgehaald: new Date().toISOString().slice(0, 10), edities }, null, 1) + '\n');
console.log(`klaar: ${edities.length} edities, ${edities.filter((e) => e.regels.length).length} met een kop over Hoonhorst`);
