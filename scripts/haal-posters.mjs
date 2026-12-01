// Haalt voorbeeldbeelden op voor afspeelbare items (alleen embeds van de rechthebbende zelf)
// en zet een eigen kopie in public/media/posters. Zo maakt een bezoeker pas verbinding met
// YouTube of Spotify als hij zelf op afspelen drukt. Gebruik: node scripts/haal-posters.mjs
import { readFile, readdir, writeFile, mkdir } from 'node:fs/promises';
import { parse } from 'yaml';
import { jpegMaat } from '../src/lib/beeldbank.mjs';

const UA = 'hoonhorst-archief/0.1 (hobby heritage website; harvest script)';
const MAP = 'public/media/posters';
const wacht = (ms) => new Promise((r) => setTimeout(r, ms));

const handmatig = parse(await readFile('src/data/handmatig.yaml', 'utf8'));
const films = await Promise.all((await readdir('src/content/beeldbank')).filter((f) => f.startsWith('bbd-film-'))
  .map(async (f) => ({ id: f.replace(/\.json$/, ''), ...JSON.parse(await readFile(`src/content/beeldbank/${f}`, 'utf8')) })));
const kandidaten = [...handmatig, ...films].filter((i) => i.route === 'embedden' && i.uploader_is_rechthebbende === true && i.embed);

async function binair(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(20000) });
  return res.ok ? Buffer.from(await res.arrayBuffer()) : null;
}

await mkdir(MAP, { recursive: true });
const uit = {};
for (const i of kandidaten) {
  let buf = null, bron = '';
  if (i.embed.type === 'youtube') {
    for (const maat of ['maxresdefault', 'sddefault', 'hqdefault']) {
      buf = await binair(`https://i.ytimg.com/vi/${i.embed.id}/${maat}.jpg`);
      // YouTube geeft bij een ontbrekend formaat soms een grijs plaatje van 120 px breed
      if (buf && (jpegMaat(buf)?.breedte ?? 0) > 200) break;
      buf = null;
    }
    bron = `Voorbeeldbeeld van het YouTube-kanaal ${i.kanaal}`;
  } else if (i.embed.type === 'spotify') {
    const o = await fetch(`https://open.spotify.com/oembed?url=https://open.spotify.com/episode/${i.embed.id}`, { headers: { 'User-Agent': UA } }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    if (o?.thumbnail_url) buf = await binair(o.thumbnail_url);
    bron = `Hoes van de podcast op Spotify (${i.kanaal})`;
  }
  if (!buf) { console.log(`  geen beeld: ${i.id}`); continue; }
  const pad = `${MAP}/${i.id}.jpg`;
  await writeFile(pad, buf);
  const maat = jpegMaat(buf);
  uit[i.id] = { poster: pad.replace(/^public\//, ''), poster_bron: bron, breedte: maat?.breedte, hoogte: maat?.hoogte };
  console.log(`  ${i.id}: ${maat?.breedte}x${maat?.hoogte}`);
  await wacht(400);
}
await writeFile('src/data/posters.json', JSON.stringify(uit, null, 2) + '\n');
console.log(`klaar: ${Object.keys(uit).length} van ${kandidaten.length} items hebben een voorbeeldbeeld`);
