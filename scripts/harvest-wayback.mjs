// Haalt foto's uit oude, verdwenen websites uit het dorp via het Internet Archive
// (hoonhorst.nl 2002-2014, sproeifeest.nl 2003-2014, ttvhoonhorst.nl 2004-2006, en websites van verenigingen).
// Met toestemming (src/data/toestemming-dorp.json). Per album hooguit MAX_PER_ALBUM foto's,
// verspreid over het album; dubbele bestanden worden overgeslagen.
// Gebruik: node scripts/harvest-wayback.mjs
import { mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { jpegMaat } from '../src/lib/beeldbank.mjs';
import { slug } from '../src/lib/licentie.mjs';

const UA = 'hoonhorst-archief/0.1 (hobby heritage website; harvest script)';
const ITEMS = new URL('../src/content/items/', import.meta.url);
const MEDIA = new URL('../public/media/wayback/', import.meta.url);
const MAX_PER_ALBUM = 25;
const toestemming = JSON.parse(await readFile('src/data/toestemming-dorp.json', 'utf8'));
const vandaag = new Date().toISOString().slice(0, 10);
const wacht = (ms) => new Promise((r) => setTimeout(r, ms));

// [patroon op het pad, albumnaam, thema, jaar (null = jaar van archivering, circa)]
const ALBUMS = [
  [/Algemeen\/Foto\/carnaval-optocht/i, 'Carnavalsoptocht', ['feest'], null],
  [/Algemeen\/Foto\/carnaval-kbo/i, 'Carnaval bij de KBO', ['feest'], null],
  [/Algemeen\/Foto\/carnaval-bij-robos/i, 'Carnaval bij Robos', ['feest'], null],
  [/Algemeen\/Foto\/carnaval-basisschool/i, 'Carnaval op de basisschool', ['feest', 'school'], null],
  [/Algemeen\/Foto\/nieuwjaars-feest/i, 'Nieuwjaarsfeest', ['feest'], null],
  [/Algemeen\/Foto\/sinterklaas-intocht/i, 'Intocht van Sinterklaas', ['feest'], null],
  [/Algemeen\/Foto\/opening-dorpsplein/i, 'Opening van het dorpsplein', ['dorp'], null],
  [/Algemeen\/Foto\/carbid-schieten/i, 'Carbidschieten', ['feest'], null],
  [/Algemeen\/Foto\/bouw-kinderboerderij/i, 'Bouw van de kinderboerderij', ['dorp'], null],
  [/Algemeen\/Foto\/dorpskern-vernieuwing/i, 'Vernieuwing van de dorpskern', ['dorp'], null],
  [/Algemeen\/Foto\/stormschade/i, 'Stormschade', ['dorp'], null],
  [/Algemeen\/Foto\/paasvuur/i, 'Paasvuur', ['feest'], null],
  [/Algemeen\/Foto\/(levend-ganzebord|kinderspelen)-koninginnedag/i, 'Koninginnedag', ['feest'], null],
  [/hoonhorst\/carnavaljeugdsoos\/imm/i, 'Carnaval bij de Jeugdsoos', ['feest'], 2002],
  [/hoonhorst\/Fotos\/paasvuur/i, 'Paasvuur', ['feest'], 2002],
  [/Hoonhorst\/foto\/sloopmolen\//i, 'Sloopwerk bij de molen', ['dorp'], null],
  [/Hoonhorst\/foto\/basketball\/basketbal(3|bord\.|bord2)/i, 'Basketbalveld', ['sport'], null],
  [/Hoonhorst\/foto\/jeugdzeskamp/i, 'Jeugdzeskamp', ['feest'], null],
  [/fotos2003\/ballon/i, 'Ballonvaart op het Sproeifeest', ['feest'], 2003],
  [/fotos2003\/opbouw/i, 'Opbouw van het Sproeifeest', ['feest'], 2003],
  [/fotos2004\/vrijdaginternet\/\d/i, 'Sproeifeest, vrijdag', ['feest'], 2004],
  [/fotos2004\/zaterdaginternet\/\d/i, 'Sproeifeest, zaterdag', ['feest'], 2004],
  [/fotos2004\/zondagmiddag\/\d/i, 'Sproeifeest, zondagmiddag', ['feest'], 2004],
  [/sproeifeest\.nl\/images\/Large_/i, 'Sproeifeest', ['feest'], null],
  [/hoonhakkers\.nl(:80)?\/images\/Carnaval2022/i, 'Carnaval bij de Hoonhakkers', ['feest'], 2022],
  [/hoonhakkers\.nl(:80)?\/images\/jeugdprinsen2016/i, 'Jeugdprinsen van de Hoonhakkers', ['feest'], 2016],
  [/hoonhakkers\.nl(:80)?\/images\/Foto2016\/Verbouwing/i, 'Verbouwing van de residentie van de Hoonhakkers', ['feest'], 2016],
  [/hoonhakkers\.nl(:80)?\/images\/Foto2016\/image/i, 'Carnaval bij de Hoonhakkers', ['feest'], 2016],
  [/hoonhakkers\.nl(:80)?\/images\/IMG_8282/i, 'Carnaval bij de Hoonhakkers', ['feest'], 2018],
  [/hoonhakkers\.nl(:80)?\/images\/stories\/(foto\/)?img_/i, 'Carnaval bij de Hoonhakkers', ['feest'], null],
  [/kachelfm\.nl(:80)?\/Buitenbar/i, 'Kachel FM', ['feest'], 2013],
  [/kachelfm\.nl(:80)?\/kachelcountdown\/images\/HvE-2016/i, 'Kachel FM', ['feest'], 2016],
  [/kachelfm\.nl(:80)?\/wp-content\/uploads\/2018\/09\/(IMG_4924|cropped-foto3)/i, 'Kachel FM', ['feest'], 2018],
  [/kachelfm\.nl(:80)?\/wp-content\/uploads\/2021\/06\/kfm20-eindfoto/i, 'Kachel FM', ['feest'], 2021],
  [/kachelfm\.nl(:80)?\/wp-content\/uploads\/2022\/0[89]\/DSC\d+(-scaled)?\.jpg/i, 'Kachel FM', ['feest'], 2022],
  [/kachelfm\.nl(:80)?\/wp-content\/uploads\/2023\/08\/DSC00028_2048px\.jpg/i, 'Kachel FM', ['feest'], 2023],
  [/kachelfm\.nl(:80)?\/wp-content\/uploads\/2023\/09\/.*Still/i, 'Kachel FM', ['feest'], 2023],
  [/debergruiters\.nl(:80)?\/.*lemelerveld(%20| )1957/i, 'De Bergruiters in Lemelerveld', ['sport'], 1957],
  [/debergruiters\.nl(:80)?\/.*21(%20| )okt(%20| )1985/i, 'De Bergruiters', ['sport'], 1985],
  [/debergruiters\.nl(:80)?\/.*aug(%20| )1995/i, 'De Bergruiters', ['sport'], 1995],
  [/debergruiters\.nl(:80)?\/.*intocht(%20| )pastoor/i, 'De Bergruiters bij de intocht van de pastoor', ['sport'], null],
  [/debergruiters\.nl(:80)?\/.*parade(%20| )in(%20| )Hoonhorst/i, 'Parade van De Bergruiters in Hoonhorst', ['sport'], null],
  [/debergruiters\.nl(:80)?\/.*Bathmen(%20| )2008/i, 'Jan Diepman van De Bergruiters in Bathmen', ['sport'], 2008],
  [/debergruiters\.nl(:80)?\/.*Feestavond(%20| )2012/i, 'Feestavond van De Bergruiters', ['sport'], 2012],
  [/molenvanfakkert\.nl(:80)?\/images\/Large_7_(93|115)_L_/i, 'Molen van Fakkert', ['dorp'], null],
  [/melkhuussie\.nl(:80)?\/wp-content\/uploads\/20\d\d\/\d\d\/IMG_2019\d{4}_(?!.*-\d+x\d+\.)/i, "Tennisvereniging 't Melkhuussie", ['sport'], 2019],
  [/melkhuussie\.nl(:80)?\/wp-content\/uploads\/2022\/10\/(?!.*-\d+x\d+\.)/i, "Tennisvereniging 't Melkhuussie", ['sport'], 2022],
  [/melkhuussie\.nl(:80)?\/wp-content\/uploads\/2024\/(05|11)\/(?!.*-\d+x\d+\.)/i, "Tennisvereniging 't Melkhuussie", ['sport'], 2024],
  [/oranjeverenigingHoonhorst\.nl(:80)?\/wp-content\/uploads\/2017\/04\/Koningsspelen/i, 'Koningsspelen en ontbijt', ['feest', 'school'], 2017],
  [/ttvhoonhorst\.nl(:80)?\/(Afbeeldingen\/)?(\d{3}-\d{4}_IMG|DSC\d+|heren1)\.JPG/i, 'TTV Hoonhorst', ['sport'], null],
];
// Na controle met het oog uitgesloten (begin van de sha1): ansichtkaart uit Einbeck, flyers en posters,
// sponsorshirt, een tekening en twee bosfoto's zonder duidelijke relatie met het album.
const UITSLUITEN = ['4f90c64c', 'f929720d', '299b6ee1', '2f00e109','30ffe566','684561b3','01fb1d2f','6312d0e8',
  // verenigingssites: schilderijen van een expositie in de molen, cheques, flyers, spandoeken, dubbele knipsels
  'a95fd276','1ad79194','4b0b8a93','14258f80','22e08625','40db93ab','587713c6','5bbddc2b','70f2b184','7462c5e6','9ae48b69','bdc6053b','d760aa2f','4110a52b','49179c9c','4bb4d91a','5408a6b5','80badbf4','88cd5693','89546409','9b60a85a','c38f0d93','f40ae019'];
// Bij deze sites alleen de oude versies (tot 2016); de nieuwere staan nog online.
const OUDE_SITES = ['hoonhorst.nl', 'sproeifeest.nl', 'ttvhoonhorst.nl'];
const SITES = process.env.SITES ? process.env.SITES.split(',') : ['hoonhorst.nl', 'sproeifeest.nl', 'ttvhoonhorst.nl'];

async function cdx(site) {
  const u = `https://web.archive.org/cdx/search/cdx?url=${site}*&collapse=urlkey&fl=timestamp,original,length&filter=mimetype:image/jpeg&filter=statuscode:200&limit=5000${OUDE_SITES.includes(site) ? '&to=2016' : ''}`;
  for (let poging = 1; poging <= 4; poging++) {
    try {
      const t = await fetch(u, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(240000) }).then((r) => r.text());
      return t.trim().split('\n').filter(Boolean).map((r) => { const [ts, url, len] = r.split(' '); return { ts, url, len: Number(len) }; });
    } catch { await wacht(15000 * poging); }
  }
  throw new Error(`CDX mislukt voor ${site}`);
}

async function download(ts, url) {
  for (let poging = 1; poging <= 4; poging++) {
    try {
      const res = await fetch(`https://web.archive.org/web/${ts}id_/${url}`, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(90000) });
      if (res.ok) return Buffer.from(await res.arrayBuffer());
      if (res.status === 404) return null;
    } catch { /* opnieuw */ }
    await wacht(8000 * poging);
  }
  return null;
}

function verklein(bron, groot, klein) {
  const py = `import sys\nfrom PIL import Image\nim=Image.open(sys.argv[1]).convert('RGB')\nfor w,uit in ((1280,sys.argv[2]),(500,sys.argv[3])):\n  c=im.copy(); c.thumbnail((w,w)); c.save(uit,'JPEG',quality=82,optimize=True,progressive=True)`;
  return spawnSync('python3', ['-I', '-c', py, bron, groot, klein]).status === 0;
}

await mkdir(MEDIA, { recursive: true });
const perAlbum = new Map();
for (const site of SITES) {
  const rijen = await cdx(site);
  console.log(`${site}: ${rijen.length} beelden in het archief`);
  for (const r of rijen) {
    if (r.len < 20000 || /thumb/i.test(r.url)) continue;
    const a = ALBUMS.find(([re]) => re.test(r.url));
    if (!a) continue;
    const sleutel = `${site}|${a[1]}|${a[3] ?? r.ts.slice(0, 4)}`;
    if (!perAlbum.has(sleutel)) perAlbum.set(sleutel, { site, naam: a[1], thema: a[2], jaar: a[3], rijen: [] });
    perAlbum.get(sleutel).rijen.push(r);
  }
  await wacht(5000);
}

const gezien = new Set();
let totaal = 0;
for (const album of perAlbum.values()) {
  const rijen = album.rijen.sort((a, b) => a.url.localeCompare(b.url));
  const n = Math.min(MAX_PER_ALBUM, rijen.length);
  const gekozen = Array.from({ length: n }, (_, i) => rijen[Math.floor((i + 0.5) * (rijen.length / n))]);
  let nr = 0;
  for (const r of gekozen) {
    const buf = await download(r.ts, r.url);
    await wacht(1500);
    if (!buf) { console.log(`  niet te halen: ${r.url}`); continue; }
    const hash = createHash('sha1').update(buf).digest('hex');
    if (gezien.has(hash) || !jpegMaat(buf) || UITSLUITEN.includes(hash.slice(0, 8))) continue;
    gezien.add(hash);
    nr++;
    const jaar = album.jaar ?? Number(r.ts.slice(0, 4));
    const id = `wayback-${slug(album.site.replace('.nl', ''))}-${slug(album.naam)}-${jaar}-${hash.slice(0, 8)}`;
    const bron = new URL(`${id}-bron.jpg`, MEDIA).pathname;
    await writeFile(bron, buf);
    const groot = `${id}-1280.jpg`, klein = `${id}-500.jpg`;
    const ok = verklein(bron, new URL(groot, MEDIA).pathname, new URL(klein, MEDIA).pathname);
    await rm(bron);
    if (!ok) continue;
    const maat = jpegMaat(await readFile(new URL(groot, MEDIA)));
    const van = toestemming.van[album.site];
    const item = {
      titel: `${album.naam} (${nr})`,
      beschrijving: `${album.naam}${album.jaar ? `, ${album.jaar}` : `, uiterlijk ${jaar}`}. Foto van de oude website ${album.site}, bewaard door het Internet Archive.`,
      mediatype: 'foto',
      jaar, precisie: album.jaar ? 'exact' : 'circa',
      thema: album.thema, plaats: ['Hoonhorst'],
      bron: `Oude website ${album.site} (Internet Archive)`,
      bron_url: `https://web.archive.org/web/${r.ts}/${r.url}`,
      maker: van,
      licentie: 'toestemming',
      licentie_tekst: `Met toestemming van ${van}`,
      toestemming: { van, datum: toestemming.datum },
      route: 'hosten',
      bestand: `media/wayback/${groot}`,
      thumbnail: `media/wayback/${klein}`,
      breedte: maat?.breedte, hoogte: maat?.hoogte,
      gevoelig: false,
      gecontroleerd: 'automatisch',
      gecontroleerd_op: vandaag,
    };
    await writeFile(new URL(`${id}.json`, ITEMS), JSON.stringify(item, null, 2) + '\n');
    totaal++;
  }
  console.log(`  ${album.naam} (${album.site}, ${album.jaar ?? 'circa'}): ${nr} van ${rijen.length}`);
}
console.log(`klaar: ${totaal} foto's uit het Internet Archive`);
