// Oogst open gelicenseerde beelden over Hoonhorst via Europeana (RCE, De Hollandsche Molen,
// Nationaal Archief). Alleen publiek domein, CC0, CC BY en CC BY-SA; alleen beelden.
// Gebruik: node scripts/harvest-europeana.mjs   (EUROPEANA_KEY optioneel, anders de demosleutel)
import { mkdir, writeFile, rm } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { licentieUitCommons, slug } from '../src/lib/licentie.mjs';
import { jpegMaat } from '../src/lib/beeldbank.mjs';

const UA = 'hoonhorst-archief/0.1 (hobby heritage website; harvest script)';
const SLEUTEL = process.env.EUROPEANA_KEY || 'api2demo';
const ITEMS = new URL('../src/content/items/', import.meta.url);
const MEDIA = new URL('../public/media/europeana/', import.meta.url);
const ZOEK = ['hoonhorst', 'aalshorst', 'fakkert hoonhorst'];
// Naturalis (herbariumplanten) en verre archieven met naamgenoten horen er niet bij.
const AANBIEDERS = ['Cultural Heritage Agency of the Netherlands', 'Association De Hollandsche Molen', 'National Archives of the Netherlands'];
const OPEN = ['publiek-domein', 'cc0', 'cc-by', 'cc-by-sa'];
const vandaag = new Date().toISOString().slice(0, 10);
const wacht = (ms) => new Promise((r) => setTimeout(r, ms));
const eerste = (v) => (Array.isArray(v) ? v[0] : v) ?? '';
const taal = (o) => eerste(o?.nl ?? o?.def ?? o?.en ?? Object.values(o ?? {})[0]);

async function zoek(q) {
  const items = [];
  for (let cursor = '*'; cursor;) {
    const u = new URL('https://api.europeana.eu/record/v2/search.json');
    Object.entries({ wskey: SLEUTEL, query: q, rows: '100', profile: 'rich', reusability: 'open', media: 'true', cursor }).forEach(([k, v]) => u.searchParams.set(k, v));
    const d = await fetch(u, { headers: { 'User-Agent': UA } }).then((r) => r.json());
    items.push(...(d.items ?? []));
    cursor = d.nextCursor;
    await wacht(300);
  }
  return items;
}

await mkdir(MEDIA, { recursive: true });
const gezien = new Map();
for (const q of ZOEK) for (const i of await zoek(q)) gezien.set(i.id, i);
console.log(`${gezien.size} records gevonden`);

let opgeslagen = 0;
for (const r of gezien.values()) {
  const aanbieder = eerste(r.dataProvider);
  const licentie = licentieUitCommons('', eerste(r.rights));
  const beeld = eerste(r.edmIsShownBy);
  if (!AANBIEDERS.includes(aanbieder) || !OPEN.includes(licentie) || !beeld) { console.log(`  overgeslagen: ${aanbieder} | ${taal(r.dcTitleLangAware) || eerste(r.title)}`); continue; }
  // Naamgenoten: in Lattrop (Dinkelland) ligt een buurtschap/adres Hoonhorst met een eigen molen (Ten Bruggencate 02682).
  const alleLabels = (r.edmPlaceLabel ?? []).map((p) => p.def).join(' ');
  if (/lattrop|dinkelland|tubbergen|ootmarsum/i.test(alleLabels + JSON.stringify(r.dctermsSpatial ?? ''))) { console.log(`  naamgenoot overgeslagen: ${eerste(r.title)}`); continue; }
  const kaal = (taal(r.dcTitleLangAware) || eerste(r.title)).replace(/\s+/g, ' ').trim()
    .replace(/^Achtkantige stelling korenmolen de molen van Fakkert te Hoonhorst\.\s*/i, 'Molen van Fakkert: ');
  // RCE-titels zijn kaal ("voorgevel"); zet straat en plaats ervoor.
  const plekken = (r.edmPlaceLabel ?? []).map((p) => p.def).filter((p) => p && (/^(hoonhorst|dalfsen)$/i.test(p) || /(straat|weg|pad|steeg|allee|plein|dijk|laan)$/i.test(p)));
  const plek = [...new Set(plekken)].reverse().join(', ');
  const titel = kaal.length < 45 && plek && !kaal.toLowerCase().includes(plekken[0]?.toLowerCase())
    ? `${plek}: ${kaal}` : kaal;
  const id = `europeana-${slug(titel).slice(0, 60)}-${slug(r.id).slice(-12)}`;
  let buf;
  try {
    const res = await fetch(beeld, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30000) });
    if (!res.ok || !/image\/jpe?g/.test(res.headers.get('content-type') ?? '')) throw new Error(`${res.status} ${res.headers.get('content-type')}`);
    buf = Buffer.from(await res.arrayBuffer());
  } catch (e) { console.log(`  geen beeld: ${titel} (${e.message})`); continue; }
  const maat = jpegMaat(buf);
  if (!maat || maat.breedte < 380) { console.log(`  te klein: ${titel}`); continue; }
  // Verkleinen met Pillow: groot (max 1280 px) en klein (500 px) voor de tegels
  const bron = new URL(`${id}-bron.jpg`, MEDIA).pathname;
  await writeFile(bron, buf);
  const py = `import sys\nfrom PIL import Image\nim=Image.open(sys.argv[1]).convert('RGB')\nfor w,uit in ((1280,sys.argv[2]),(500,sys.argv[3])):\n  c=im.copy(); c.thumbnail((w,w)); c.save(uit,'JPEG',quality=82,optimize=True,progressive=True)\nprint(im.width,im.height)`;
  const groot = `${id}-1280.jpg`, klein = `${id}-500.jpg`;
  const res = spawnSync('python3', ['-I', '-c', py, bron, new URL(groot, MEDIA).pathname, new URL(klein, MEDIA).pathname], { encoding: 'utf8' });
  await rm(bron);
  if (res.status !== 0) { console.log(`  verkleinen mislukt: ${titel}`); continue; }
  const tijd = (r.edmTimespanLabel ?? []).map((t) => t.def).find((t) => /^\d{4}/.test(t));
  const jaar = Number(String(eerste(r.year) || tijd || '').match(/\d{4}/)?.[0]) || null;
  const maker = taal(r.dcCreatorLangAware) || eerste(r.dcCreator) || aanbieder;
  const item = {
    titel: titel.length > 120 ? titel.slice(0, 117) + '…' : titel,
    beschrijving: [taal(r.dcDescriptionLangAware), titel.length > 120 ? titel : ''].filter(Boolean).join(' ').slice(0, 600),
    mediatype: 'foto',
    jaar, precisie: jaar ? 'exact' : 'onbekend',
    thema: [], plaats: /aalshorst/i.test(titel + JSON.stringify(r.dctermsSpatial ?? '')) ? ['Den Aalshorst'] : ['Hoonhorst'],
    bron: `${{ 'Cultural Heritage Agency of the Netherlands': 'Rijksdienst voor het Cultureel Erfgoed', 'Association De Hollandsche Molen': 'De Hollandsche Molen', 'National Archives of the Netherlands': 'Nationaal Archief' }[aanbieder]} (via Europeana)`,
    bron_url: eerste(r.edmIsShownAt) || `https://www.europeana.eu/item${r.id}`,
    maker: String(maker).replace(/\s+/g, ' ').trim(),
    licentie,
    licentie_tekst: { 'publiek-domein': 'Publiek domein', cc0: 'CC0', 'cc-by': 'CC BY', 'cc-by-sa': 'CC BY-SA' }[licentie] + ` (${aanbieder === 'Association De Hollandsche Molen' ? 'De Hollandsche Molen' : aanbieder === 'National Archives of the Netherlands' ? 'Nationaal Archief' : 'RCE'})`,
    licentie_url: eerste(r.rights).replace(/^http:/, 'https:'),
    route: 'hosten',
    bestand: `media/europeana/${groot}`,
    thumbnail: `media/europeana/${klein}`,
    breedte: maat.breedte, hoogte: maat.hoogte,
    gevoelig: false,
    gecontroleerd: 'automatisch',
    gecontroleerd_op: vandaag,
  };
  await writeFile(new URL(`${id}.json`, ITEMS), JSON.stringify(item, null, 2) + '\n');
  opgeslagen++;
  console.log(`  ${id} ${maat.breedte}x${maat.hoogte} ${jaar ?? ''}`);
  await wacht(300);
}
console.log(`klaar: ${opgeslagen} opgeslagen`);
