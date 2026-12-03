// Haalt foto's en films over Hoonhorst op van de Beeldbank Dalfsen (Historische Kring Dalfsen).
// Licentie: "Al ons beeldmateriaal valt onder CC BY-NC-SA" (vermeld op beeldbankdalfsen.nl, ook per foto).
// Rustig: één verzoek per ~0,8 s. Hervatbaar: wat al binnen is, wordt overgeslagen.
// Gebruik: node scripts/harvest-beeldbank.mjs [fotos|films|alles]
import { mkdir, writeFile, readFile, access } from 'node:fs/promises';
import { unlink } from 'node:fs/promises';
const { van, datum } = JSON.parse(await readFile(new URL('../src/data/toestemming-beeldbank.json', import.meta.url), 'utf8'));
const TOESTEMMING = { van, datum };
import { parseBbdVelden, jaarUitDatering, jpegMaat, youtubeIds, licentieVanBbd } from '../src/lib/beeldbank.mjs';

const BASIS = 'https://www.beeldbankdalfsen.nl';
const UA = 'hoonhorst-archief/0.1 (hobby heritage website; harvest script)';
const ITEMS = new URL('../src/content/beeldbank/', import.meta.url);
const MEDIA = new URL('../public/media/beeldbank/', import.meta.url);
const vandaag = new Date().toISOString().slice(0, 10);
const wat = process.argv[2] ?? 'alles';

const wacht = (ms) => new Promise((r) => setTimeout(r, ms));
const bestaat = async (p) => { try { await access(p); return true; } catch { return false; } };

async function haal(url, { binair = false, poging = 1 } = {}) {
  await wacht(800);
  try {
    const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30000) });
    if (res.status === 429 || res.status >= 500) throw new Error(`status ${res.status}`);
    if (!res.ok) return null;
    if (binair) return Buffer.from(await res.arrayBuffer());
    // De site is in ISO-8859-1 of UTF-8; probeer UTF-8, val terug op latin1.
    const buf = Buffer.from(await res.arrayBuffer());
    const utf = buf.toString('utf8');
    return utf.includes('�') ? buf.toString('latin1') : utf;
  } catch (e) {
    if (poging >= 4) { console.log(`  mislukt: ${url} (${e.message})`); return null; }
    await wacht(3000 * poging);
    return haal(url, { binair, poging: poging + 1 });
  }
}

function itemJson(item) { return JSON.stringify(item, null, 2) + '\n'; }

// ---------------- Foto's ----------------
async function fotoIdents() {
  const ids = new Set();
  for (let start = 1; ; start += 30) {
    const html = await haal(`${BASIS}/cgi-bin/fotos.pl?veld=all&inword=1&bool=and&display=list&sub=2&sort=02&istart=${start}`);
    if (!html) break;
    const nieuw = [...html.matchAll(/fotos\.pl\?ident=(\d+)/g)].map((m) => m[1]);
    const voor = ids.size;
    nieuw.forEach((n) => ids.add(n));
    console.log(`  lijst vanaf ${start}: ${ids.size} foto's`);
    if (ids.size === voor || start > 5000) break;
  }
  // Ook foto's die elders staan (bijv. 'Dalfsen') maar Hoonhorst noemen: paasvoetbal, derby's, TTV,
  // ruilverkaveling. Wat alleen een persoon uit Hoonhorst noemt, staat in beeldbank-uitsluiten.json.
  const { uitsluiten } = JSON.parse(await readFile(new URL('../src/data/beeldbank-uitsluiten.json', import.meta.url), 'utf8'));
  const voorZoeken = ids.size;
  const gezien = new Set();
  for (let start = 1; start <= 5000; start += 30) {
    const html = await haal(`${BASIS}/cgi-bin/fotos.pl?search=hoonhorst&veld=all&inword=1&bool=and&display=list&istart=${start}`);
    if (!html) break;
    const voor = gezien.size;
    for (const [, n] of html.matchAll(/fotos\.pl\?ident=(\d+)/g)) gezien.add(n);
    if (gezien.size === voor) break; // voorbij de laatste pagina
  }
  for (const n of gezien) if (!(n in uitsluiten)) ids.add(n);
  console.log(`  zoeken op 'hoonhorst': ${ids.size - voorZoeken} extra`);
  return [...ids];
}

async function fotos() {
  await mkdir(ITEMS, { recursive: true });
  await mkdir(MEDIA, { recursive: true });
  const ids = await fotoIdents();
  let nieuw = 0;
  for (const [n, id] of ids.entries()) {
    const json = new URL(`bbd-${id}.json`, ITEMS);
    const klein = new URL(`bbd-${id}-klein.jpg`, MEDIA);
    const groot = new URL(`bbd-${id}-groot.jpg`, MEDIA);
    if (await bestaat(json)) {
      const oud = JSON.parse(await readFile(json, 'utf8'));
      const vast = oud.route === 'hosten' || oud.licentie === 'onbekend' && !TOESTEMMING;
      if (vast && (oud.route !== 'hosten' || (await bestaat(klein) && await bestaat(groot)))) continue;
    }

    const html = await haal(`${BASIS}/cgi-bin/fotos.pl?ident=${id}`);
    if (!html) continue;
    const v = parseBbdVelden(html);
    // Licentie eerst: alleen bij een expliciete CC BY-NC-SA halen we het beeld binnen.
    const { licentie, route, toestemming } = licentieVanBbd(v['Gebruikslicentie'], TOESTEMMING);
    let maat = { breedte: 4, hoogte: 3 };
    if (route === 'hosten') {
      for (const [m, pad] of [['small', klein], ['large', groot]]) {
        if (await bestaat(pad)) continue;
        const buf = await haal(`${BASIS}/fotos/${m}/nl-dshkd_${id}.jpg`, { binair: true });
        if (buf) await writeFile(pad, buf);
      }
      if (!(await bestaat(groot))) { console.log(`  geen beeld voor ${id}, overgeslagen`); continue; }
      maat = jpegMaat(await readFile(groot)) ?? maat;
    } else {
      for (const pad of [klein, groot]) if (await bestaat(pad)) await unlink(pad);
    }
    const { jaar, precisie } = jaarUitDatering(v['Datering'] ?? v['Periode/jaar'] ?? '');
    const item = {
      titel: v['Titel'] || `Foto ${id}`,
      beschrijving: v['Omschrijving'] ?? '',
      mediatype: /kaart/i.test(`${v['Subrubriek']} ${v['Categorie']}`) ? 'kaart' : 'foto',
      jaar, precisie,
      datering: v['Datering'] ?? undefined,
      thema: [], plaats: [],
      buurtschap: v['Buurtschap/Wijk'] || undefined,
      adres: v['Adres (of locatie)'] || undefined,
      rubriek: [v['Rubriek'], v['Subrubriek']].filter(Boolean).join(' / ') || undefined,
      categorie: v['Categorie'] || undefined,
      bron: 'Beeldbank Dalfsen (Historische Kring Dalfsen)',
      bron_url: `${BASIS}/cgi-bin/fotos.pl?ident=${id}`,
      maker: v['Fotograaf'] || v['Maker'] || 'Historische Kring Dalfsen',
      collectie: v['Collectie'] || undefined,
      licentie,
      licentie_tekst: licentie === 'cc-by-nc-sa' ? 'CC BY-NC-SA 4.0 (Historische Kring Dalfsen)'
        : licentie === 'toestemming' ? `Met toestemming van de ${toestemming.van}`
        : `Geen licentie vermeld${v['Collectie'] ? ` (collectie ${v['Collectie']})` : ''}`,
      licentie_url: licentie === 'cc-by-nc-sa' ? 'https://creativecommons.org/licenses/by-nc-sa/4.0/deed.nl' : undefined,
      toestemming,
      route,
      bestand: `media/beeldbank/bbd-${id}-groot.jpg`,
      thumbnail: `media/beeldbank/bbd-${id}-klein.jpg`,
      breedte: maat.breedte, hoogte: maat.hoogte,
      fotonummer: v['Fotonummer'] || `NL-DsHKD_${id}`,
      gevoelig: false,
      gecontroleerd: 'automatisch',
      gecontroleerd_op: vandaag,
    };
    if (item.route === 'linken') { delete item.bestand; delete item.thumbnail; }
    await writeFile(json, itemJson(item));
    nieuw++;
    if (nieuw % 25 === 0) console.log(`  ${n + 1}/${ids.length} verwerkt`);
  }
  console.log(`foto's klaar: ${nieuw} nieuw, ${ids.length} in totaal`);
}

// ---------------- Films ----------------
const FILMLIJSTEN = [
  '/cgi-bin/films.pl?misc=12&a8a0=VELD%20fromtype&a8a1=Hoonhorst&display=gallery&inword=2&sub=1&sort=0805',
  '/cgi-bin/films.pl?search=hoonhorst&veld=all&display=list',
];

async function films() {
  await mkdir(ITEMS, { recursive: true });
  const ids = new Set();
  for (const pad of FILMLIJSTEN) {
    const html = await haal(BASIS + pad);
    if (html) for (const m of html.matchAll(/films\.pl\?ident=(\d+)/g)) ids.add(m[1]);
  }
  console.log(`${ids.size} films gevonden`);
  for (const id of ids) {
    const html = await haal(`${BASIS}/cgi-bin/films.pl?ident=${id}`);
    if (!html) continue;
    const v = parseBbdVelden(html);
    const yt = youtubeIds(html);
    let kanaal, embed;
    if (yt.length) {
      let o = null;
      for (let poging = 1; poging <= 3 && !o; poging++) {
        o = await fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${yt[0]}&format=json`, {
          headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(20000),
        }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
        if (!o) await wacht(3000 * poging);
      }
      if (!o) {
        // Niet stilletjes terugzetten naar een link: bestaand item laten staan.
        console.log(`  film ${id}: YouTube niet bereikbaar, bestaand item blijft ongewijzigd`);
        continue;
      }
      kanaal = o.author_name; embed = { type: 'youtube', id: yt[0] };
    }
    const { jaar, precisie } = jaarUitDatering(v['Jaartal'] ?? '');
    const teZien = v['Hier is/zijn te zien'];
    if (!embed && /screenshot/i.test(v['Subbeeldbank'] ?? '') && teZien) {
      // Still uit een oude film: als foto tonen (zelfde CC BY-NC-SA-licentie).
      await mkdir(MEDIA, { recursive: true });
      const klein = new URL(`bbd-still-${id}-klein.jpg`, MEDIA);
      const groot = new URL(`bbd-still-${id}-groot.jpg`, MEDIA);
      for (const [maat, pad] of [['small', klein], ['large', groot]]) {
        if (await bestaat(pad)) continue;
        const buf = await haal(`${BASIS}/films/${maat}/s${id}.jpg`, { binair: true });
        if (buf) await writeFile(pad, buf);
      }
      if (!(await bestaat(groot))) continue;
      if (!(await bestaat(klein))) await writeFile(klein, await readFile(groot));
      const m = jpegMaat(await readFile(groot)) ?? { breedte: 4, hoogte: 3 };
      const film = v['Bronmateriaal'] ? `de film '${v['Bronmateriaal']}'` : 'een oude film';
      const still = {
        titel: /^\.{3,}|^…/.test(teZien) ? 'Straatbeeld (straat onbekend)' : teZien,
        beschrijving: `Beeld uit ${film}, reeks '${v['Rubriek'] ?? 'Hoonhorst'}' (fragment ${v['Titel']}).`,
        mediatype: 'foto', jaar, precisie, thema: [], plaats: [],
        rubriek: v['Rubriek'] || undefined,
        bron: 'Beeldbank Dalfsen (Historische Kring Dalfsen)',
        bron_url: `${BASIS}/cgi-bin/films.pl?ident=${id}`,
        maker: 'Historische Kring Dalfsen',
        licentie: 'cc-by-nc-sa',
        licentie_tekst: 'CC BY-NC-SA 4.0 (Historische Kring Dalfsen)',
        licentie_url: 'https://creativecommons.org/licenses/by-nc-sa/4.0/deed.nl',
        route: 'hosten',
        bestand: `media/beeldbank/bbd-still-${id}-groot.jpg`,
        thumbnail: `media/beeldbank/bbd-still-${id}-klein.jpg`,
        breedte: m.breedte, hoogte: m.hoogte,
        gevoelig: false, gecontroleerd: 'automatisch', gecontroleerd_op: vandaag,
      };
      await writeFile(new URL(`bbd-film-${id}.json`, ITEMS), itemJson(still));
      console.log(`  still ${id}: ${still.titel}`);
      continue;
    }
    const titel = (v['Titel'] || `Film ${id}`).replace(/-{2,}|~{2,}/g, ' – ').replace(/^\s*–\s*|\s*–\s*$/g, '').replace(/(\s*–\s*)+/g, ' – ').trim();
    const item = {
      titel,
      beschrijving: [v['Omschrijving'], v['Duur (uu:mm:ss)'] ? `Duur ${v['Duur (uu:mm:ss)'].replace(/^00:/, '')}.` : ''].filter(Boolean).join(' '),
      mediatype: 'video',
      jaar, precisie,
      thema: [], plaats: [],
      rubriek: v['Rubriek'] || undefined,
      bron: 'Beeldbank Dalfsen (Historische Kring Dalfsen)',
      bron_url: `${BASIS}/cgi-bin/films.pl?ident=${id}`,
      maker: v['Filmer'] || 'Historische Kring Dalfsen',
      kanaal,
      // De Kring publiceert deze films zelf openbaar onder CC BY-NC-SA en sluit ze zelf in via YouTube.
      uploader_is_rechthebbende: embed ? true : undefined,
      licentie: 'cc-by-nc-sa',
      licentie_tekst: 'CC BY-NC-SA 4.0 (Historische Kring Dalfsen)',
      licentie_url: 'https://creativecommons.org/licenses/by-nc-sa/4.0/deed.nl',
      route: embed ? 'embedden' : 'linken',
      embed,
      gevoelig: false,
      gecontroleerd: 'automatisch',
      gecontroleerd_op: vandaag,
    };
    await writeFile(new URL(`bbd-film-${id}.json`, ITEMS), itemJson(item));
    console.log(`  film ${id}: ${item.titel} (${item.route}${kanaal ? `, kanaal ${kanaal}` : ''})`);
  }
}

if (wat === 'films' || wat === 'alles') await films();
if (wat === 'fotos' || wat === 'alles') await fotos();
