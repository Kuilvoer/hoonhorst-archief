// Oogst vrij gelicenseerde bestanden over Hoonhorst van Wikimedia Commons.
// Resultaat: src/content/items/commons-*.json + afbeeldingen in public/media/commons/.
// Draai handmatig (npm run harvest:commons) en review de diff voor je commit.
import { mkdir, writeFile, access } from 'node:fs/promises';
import { licentieUitCommons, slug } from '../src/lib/licentie.mjs';

const API = 'https://commons.wikimedia.org/w/api.php';
const UA = 'hoonhorst-archief/0.1 (hobby heritage website; harvest script)';
const ITEMS = new URL('../src/content/items/', import.meta.url);
const MEDIA = new URL('../public/media/commons/', import.meta.url);
const START = ['Category:Hoonhorst'];
const ZOEK = ['Hoonhorst', 'Den Aalshorst', 'Havezate De Kuile', 'Molen Fakkert', 'Havezate Lenthe', 'Marshoek Dalfsen'];
const MAX_DIEPTE = 2;
const vandaag = new Date().toISOString().slice(0, 10);

async function api(params, poging = 1) {
  const url = `${API}?${new URLSearchParams({ format: 'json', formatversion: '2', maxlag: '5', ...params })}`;
  const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30000) });
  if ((res.status === 429 || res.status >= 500) && poging <= 5) {
    const na = Math.min(Number(res.headers.get('retry-after')) || 20 * poging, 120);
    console.log(`  API vraagt te wachten (${na}s)`);
    await new Promise((r) => setTimeout(r, na * 1000));
    return api(params, poging + 1);
  }
  if (!res.ok) throw new Error(`${res.status} bij ${url}`);
  const d = await res.json();
  if (d.error) {
    if (d.error.code === 'maxlag' && poging <= 5) {
      await new Promise((r) => setTimeout(r, (Number(res.headers.get('retry-after')) || 10) * 1000));
      return api(params, poging + 1);
    }
    throw new Error(`API-fout ${d.error.code}: ${d.error.info}`);
  }
  return d;
}

async function bestandenInCategorie(cat, diepte, gezien, uit) {
  if (gezien.has(cat) || diepte > MAX_DIEPTE) return;
  gezien.add(cat);
  let cont = {};
  do {
    const d = await api({ action: 'query', list: 'categorymembers', cmtitle: cat, cmlimit: '500', cmtype: 'file|subcat', ...cont });
    for (const m of d.query.categorymembers) {
      if (m.ns === 6) uit.add(m.title);
      if (m.ns === 14) await bestandenInCategorie(m.title, diepte + 1, gezien, uit);
    }
    cont = d.continue ?? null;
  } while (cont);
}

async function bestandenUitZoeken(term, uit) {
  let cont = {};
  do {
    const d = await api({ action: 'query', list: 'search', srsearch: `"${term}"`, srnamespace: '6', srlimit: '100', ...cont });
    for (const r of d.query.search) uit.add(r.title);
    cont = d.continue ?? null;
  } while (cont);
}

const tekst = (html = '') => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

function jaarUit(meta) {
  // Alleen de opnamedatum; DateTime is vaak de uploaddatum en zou oude foto's verkeerd dateren.
  const raw = tekst(meta.DateTimeOriginal?.value || '');
  const m = raw.match(/\b(1[5-9]\d\d|20\d\d)\b/);
  if (!m) return { jaar: null, precisie: 'onbekend' };
  const exact = /^\d{4}(-\d\d)?(-\d\d)?/.test(raw.trim());
  return { jaar: Number(m[1]), precisie: exact ? 'exact' : 'circa' };
}

async function bestaat(p) { try { await access(p); return true; } catch { return false; } }

const wacht = (ms) => new Promise((r) => setTimeout(r, ms));

// Bestanden die via de zoekfunctie meekomen maar niet over Hoonhorst (Dalfsen) gaan.
const UITSLUITEN = [/ - Voorst - /, / - Lattrop - /, / - Putten - /];

/** Thumbnail-URL in een standaardbreedte; het origineel als dat al smaller is. */
function thumbUrl(info, breedte) {
  const origineel = info.url.split('?')[0];
  if (info.width <= breedte) return origineel;
  const naam = origineel.split('/').pop();
  return `${origineel.replace('/wikipedia/commons/', '/wikipedia/commons/thumb/')}/${breedte}px-${naam}`;
}

async function download(url, pad, poging = 1) {
  if (await bestaat(pad)) return;
  await wacht(600);
  let res;
  try {
    res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30000) });
  } catch (e) {
    if (poging <= 3) return download(url, pad, poging + 1);
    throw e;
  }
  if (res.status === 429 && poging <= 4) {
    const na = Number(res.headers.get('retry-after')) || 5 * poging;
    if (na > 60) throw new Error(`Wikimedia vraagt ${na}s te wachten; volgende keer opnieuw`);
    console.log(`  even wachten (${na}s): ${url.split('/').pop()}`);
    await wacht(na * 1000);
    return download(url, pad, poging + 1);
  }
  if (!res.ok) throw new Error(`download ${res.status} ${url}`);
  await writeFile(pad, Buffer.from(await res.arrayBuffer()));
}

async function main() {
  await mkdir(ITEMS, { recursive: true });
  await mkdir(MEDIA, { recursive: true });
  const titels = new Set();
  const gezien = new Set();
  for (const c of START) await bestandenInCategorie(c, 0, gezien, titels);
  for (const z of ZOEK) await bestandenUitZoeken(z, titels);
  console.log(`${titels.size} bestanden gevonden in ${gezien.size} categorieën`);

  const lijst = [...titels];
  let opgeslagen = 0, overgeslagen = 0;
  const gezienIds = new Set();
  for (let i = 0; i < lijst.length; i += 40) {
    const d = await api({
      action: 'query', titles: lijst.slice(i, i + 40).join('|'), prop: 'imageinfo|coordinates|categories',
      iiprop: 'url|extmetadata|mime|size', iiurlwidth: '1280', cllimit: '50', clshow: '!hidden',
    });
    for (const p of d.query.pages) {
      const info = p.imageinfo?.[0];
      if (UITSLUITEN.some((r) => r.test(p.title))) { overgeslagen++; continue; }
      if (!info || !/^image\/(jpeg|png|webp|gif)$/.test(info.mime)) { overgeslagen++; continue; }
      const meta = info.extmetadata ?? {};
      const licentie = licentieUitCommons(meta.LicenseShortName?.value, meta.LicenseUrl?.value);
      if (!['publiek-domein', 'cc0', 'cc-by', 'cc-by-sa'].includes(licentie)) {
        console.log(`  overgeslagen (licentie ${licentie}): ${p.title}`); overgeslagen++; continue;
      }
      // Unieke id: lange titels worden ingekort, dan maakt het Commons-paginanummer ze uniek.
      const volledig = `commons-${slug(p.title.replace(/^File:/, '').replace(/\.[a-z]+$/i, ''))}`;
      const id = volledig.length > 90 ? `${volledig.slice(0, 78)}-${p.pageid}` : volledig;
      if (gezienIds.has(id)) { console.log(`  dubbele id overgeslagen: ${id}`); overgeslagen++; continue; }
      gezienIds.add(id);
      const ext = info.mime === 'image/png' ? 'png' : 'jpg';
      const groot = `${id}-1280.${ext}`;
      const klein = `${id}-500.${ext}`;
      try {
        await download(thumbUrl(info, 1280), new URL(groot, MEDIA));
        await download(thumbUrl(info, 500), new URL(klein, MEDIA));
      } catch (e) { console.log(`  download mislukt: ${p.title} (${e.message})`); overgeslagen++; continue; }
      const { jaar, precisie } = jaarUit(meta);
      const cats = (p.categories ?? []).map((c) => c.title.replace(/^Category:/, ''));
      const item = {
        titel: tekst(meta.ObjectName?.value) || p.title.replace(/^File:/, '').replace(/\.[a-z]+$/i, ''),
        beschrijving: tekst(meta.ImageDescription?.value).slice(0, 600),
        mediatype: /kaart|map|minuutplan/i.test(p.title) ? 'kaart' : 'foto',
        jaar, precisie,
        thema: [], plaats: ['Hoonhorst'],
        bron: 'Wikimedia Commons',
        bron_url: info.descriptionurl,
        maker: tekst(meta.Artist?.value) || 'onbekend',
        licentie,
        licentie_tekst: meta.LicenseShortName?.value ?? '',
        licentie_url: meta.LicenseUrl?.value || undefined,
        route: 'hosten',
        bestand: `media/commons/${groot}`,
        thumbnail: `media/commons/${klein}`,
        breedte: info.width, hoogte: info.height,
        coordinaten: p.coordinates?.[0] ? [p.coordinates[0].lat, p.coordinates[0].lon] : undefined,
        commons_categorieen: cats,
        gevoelig: false,
        gecontroleerd: 'automatisch',
        gecontroleerd_op: vandaag,
      };
      await writeFile(new URL(`${id}.json`, ITEMS), JSON.stringify(item, null, 2) + '\n');
      opgeslagen++;
      if (opgeslagen % 10 === 0) console.log(`  ${opgeslagen} opgeslagen`);
    }
  }
  console.log(`klaar: ${opgeslagen} opgeslagen, ${overgeslagen} overgeslagen`);
}

main().catch((e) => { console.error(e); process.exit(1); });
