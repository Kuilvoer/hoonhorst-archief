// Neemt een selectie foto's over uit de clubalbums van VV Hoonhorst op Flickr
// (met toestemming; zie src/data/toestemming-vvhoonhorst.json). Per album ongeveer
// PER_ALBUM foto's, verspreid over het hele album, plus een link naar het album zelf.
// Gebruik: node scripts/harvest-vvhoonhorst.mjs
import { mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { jpegMaat } from '../src/lib/beeldbank.mjs';

const UA = 'Mozilla/5.0 (X11; Linux x86_64) hoonhorst-archief/0.1 (hobby heritage website)';
const GEBRUIKER = '146377281@N02';
const ITEMS = new URL('../src/content/items/', import.meta.url);
const MEDIA = new URL('../public/media/vvhoonhorst/', import.meta.url);
const PER_ALBUM = 20;
// Alleen clubzaken; de crossloop- en crosscircuitalbums (deelnemers uit de hele regio) niet.
const ALBUMS = [
  // [album-id, naam op de site, datum, verwachte Flickr-titel ter controle]
  ['72177720322982187', 'Nieuwjaarstoernooi VV Hoonhorst', '2025-01-05', '20250105 Nieuwjaarstoernooi'],
  ['72177720324812243', '7x7-toernooi VV Hoonhorst', '2025-03-28', '20250328 7 x 7 toernooi'],
  ['72177720327398654', 'Training door PEC Zwolle bij VV Hoonhorst', '2025-06-23', '2025-06-23 Training PEC Zwolle'],
  ['72177720330888911', '7x7-toernooi VV Hoonhorst', '2025-12-12', '20251212 7 x 7 toernooi'],
];
const toestemming = JSON.parse(await readFile('src/data/toestemming-vvhoonhorst.json', 'utf8'));
const vandaag = new Date().toISOString().slice(0, 10);
const wacht = (ms) => new Promise((r) => setTimeout(r, ms));

async function pagina(album, n) {
  const url = `https://www.flickr.com/photos/${GEBRUIKER}/albums/${album}${n > 1 ? `/page${n}` : ''}`;
  const s = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30000) }).then((r) => r.text());
  const fotos = [...new Set([...s.matchAll(/live\.staticflickr\.com\\?\/(\d+)\\?\/(\d+)_([0-9a-f]+)_b\.jpg/g)].map((m) => `${m[1]}/${m[2]}_${m[3]}`))];
  if (process.env.DEBUG) console.log(`    pagina ${n}: ${fotos.length} foto's, ${s.length} tekens`);
  const aantal = Number(s.match(/"photoCount":(\d+)/)?.[1] ?? 0);
  const titel = s.match(/<title>([^<|]*)/)?.[1].trim() ?? '';
  return { fotos, aantal, titel };
}

function verklein(bron, groot, klein) {
  const py = `import sys\nfrom PIL import Image\nim=Image.open(sys.argv[1]).convert('RGB')\nfor w,uit in ((1280,sys.argv[2]),(500,sys.argv[3])):\n  c=im.copy(); c.thumbnail((w,w)); c.save(uit,'JPEG',quality=82,optimize=True,progressive=True)`;
  return spawnSync('python3', ['-I', '-c', py, bron, groot, klein]).status === 0;
}

await mkdir(MEDIA, { recursive: true });
let totaal = 0;
for (const [album, naam, datum, verwacht] of ALBUMS) {
  const eerste = await pagina(album, 1);
  if (eerste.titel !== verwacht) throw new Error(`album ${album} heet "${eerste.titel}", verwacht "${verwacht}"`);
  const paginas = Math.max(1, Math.ceil(eerste.aantal / 25));
  // Zonder inloggen geeft Flickr na een paar pagina's weer pagina 1; stop zodra dat gebeurt.
  // De eerste foto op elke pagina is de albumomslag en telt niet mee.
  const omslag = eerste.fotos[0];
  const alle = eerste.fotos.slice(1);
  for (let n = 2; n <= paginas; n++) {
    const { fotos, titel } = await pagina(album, n);
    if (titel !== verwacht) break;
    const nieuw = fotos.slice(1).filter((f) => !alle.includes(f) && f !== omslag);
    if (!nieuw.length) break;
    alle.push(...nieuw);
    await wacht(500);
  }
  const stap = alle.length / Math.min(PER_ALBUM, alle.length);
  const gekozen = Array.from({ length: Math.min(PER_ALBUM, alle.length) }, (_, i) => alle[Math.floor((i + 0.5) * stap)]);
  console.log(`${naam} (${datum}): ${eerste.aantal} foto's, ${alle.length} bekeken, ${gekozen.length} gekozen`);
  for (const [nr, f] of gekozen.entries()) {
    const fotoId = f.split('/')[1].split('_')[0];
    const id = `vvhoonhorst-${datum}-${fotoId}`;
    const res = await fetch(`https://live.staticflickr.com/${f}_b.jpg`, { headers: { 'User-Agent': UA } });
    if (!res.ok) { console.log(`  mislukt: ${f}`); continue; }
    const bron = new URL(`${id}-bron.jpg`, MEDIA).pathname;
    await writeFile(bron, Buffer.from(await res.arrayBuffer()));
    const groot = `${id}-1280.jpg`, klein = `${id}-500.jpg`;
    const ok = verklein(bron, new URL(groot, MEDIA).pathname, new URL(klein, MEDIA).pathname);
    await rm(bron);
    if (!ok) continue;
    const maat = jpegMaat(await readFile(new URL(groot, MEDIA)));
    const item = {
      titel: `${naam} (${nr + 1})`,
      beschrijving: `${naam}, ${new Date(datum).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' })}. Een selectie uit het fotoalbum van de club; het hele album staat op Flickr.`,
      mediatype: 'foto',
      jaar: Number(datum.slice(0, 4)), precisie: 'exact', datering: datum,
      thema: ['sport'], plaats: ['Hoonhorst'],
      adres: 'Sportpark De Potkamp',
      bron: 'VV Hoonhorst (Flickr)',
      bron_url: `https://www.flickr.com/photos/${GEBRUIKER}/${fotoId}/in/album-${album}/`,
      archief_url: `https://www.flickr.com/photos/${GEBRUIKER}/albums/${album}`,
      maker: 'VV Hoonhorst',
      licentie: 'toestemming',
      licentie_tekst: 'Met toestemming van VV Hoonhorst',
      toestemming: { van: toestemming.van, datum: toestemming.datum },
      route: 'hosten',
      bestand: `media/vvhoonhorst/${groot}`,
      thumbnail: `media/vvhoonhorst/${klein}`,
      breedte: maat?.breedte, hoogte: maat?.hoogte,
      gevoelig: false,
      gecontroleerd: 'automatisch',
      gecontroleerd_op: vandaag,
    };
    await writeFile(new URL(`${id}.json`, ITEMS), JSON.stringify(item, null, 2) + '\n');
    totaal++;
    await wacht(300);
  }
}
console.log(`klaar: ${totaal} foto's van VV Hoonhorst`);
