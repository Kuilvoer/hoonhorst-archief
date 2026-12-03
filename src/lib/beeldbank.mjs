// Hulpfuncties voor het lezen van Beeldbank Dalfsen-pagina's (ZCBS) en afbeeldingen.

const ENTITEITEN = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '…', ndash: '–', mdash: '—', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“' };
const ACCENTEN = { acute: '\u0301', grave: '\u0300', uml: '\u0308', circ: '\u0302', tilde: '\u0303', cedil: '\u0327' };
export function ontsnap(s) {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-zA-Z])(acute|grave|uml|circ|tilde|cedil);/g, (_, l, a) => (l + ACCENTEN[a]).normalize('NFC'))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITEITEN[n.toLowerCase()] ?? m);
}

const tekst = (html) => ontsnap(html.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();

/** Leest de label/waarde-rijen van een detailpagina: { Titel: '…', Datering: '…', … } */
export function parseBbdVelden(html) {
  const schoon = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, '');
  const velden = {};
  for (const [, rij] of schoon.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const cellen = [...rij.matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((m) => tekst(m[1])).filter((c) => c && c !== ':');
    const label = (cellen[0] ?? '').replace(/\s*:\s*$/, ''); // de Beeldbank schrijft labels soms met, soms zonder ':'
    if (cellen.length >= 2 && cellen.length <= 3 && label && label.length < 40 && !(label in velden)) {
      const waarde = cellen.slice(1).join(' ').trim();
      if (waarde && waarde.length < 2000) velden[label] = waarde;
    }
  }
  return velden;
}

/** "1985-05-31" → 1985 exact; "ca. 1950" → circa; "1950-1960" → circa (midden); "195x" → decennium. */
export function jaarUitDatering(d = '') {
  const s = String(d).trim();
  if (!s) return { jaar: null, precisie: 'onbekend' };
  const bereik = s.match(/\b(1[5-9]\d\d|20\d\d)\s*[-–]\s*(1[5-9]\d\d|20\d\d)\b/);
  if (bereik && !/^\d{4}-\d{2}-\d{2}/.test(s)) {
    const [a, b] = [Number(bereik[1]), Number(bereik[2])];
    return { jaar: Math.round((a + b) / 2), precisie: 'circa' };
  }
  const dec = s.match(/\b(1[5-9]\d|20\d)(?:[xX]\b|\?)/);
  if (dec) return { jaar: Number(dec[1]) * 10 + 5, precisie: 'decennium' };
  const j = s.match(/\b(1[5-9]\d\d|20\d\d)\b/);
  if (!j) return { jaar: null, precisie: 'onbekend' };
  return { jaar: Number(j[1]), precisie: /ca\.?|circa|\?|±|omstreeks/i.test(s) ? 'circa' : 'exact' };
}

/** Breedte en hoogte uit een JPEG-header, zonder extra pakketten. */
export function jpegMaat(buf) {
  if (buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let i = 2;
  while (i < buf.length - 9) {
    if (buf[i] !== 0xff) { i++; continue; }
    const marker = buf[i + 1];
    if (marker === 0xff) { i++; continue; } // opvulbytes
    const lengte = buf.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { hoogte: buf.readUInt16BE(i + 5), breedte: buf.readUInt16BE(i + 7) };
    }
    i += 2 + lengte;
  }
  return null;
}

export function youtubeIds(html) {
  return [...new Set([...html.matchAll(/youtube(?:-nocookie)?\.com\/embed\/([A-Za-z0-9_-]{11})/g)].map((m) => m[1]))];
}

/** Licentie en route voor een Beeldbank-foto. Alleen een expliciete CC BY-NC-SA mag hier zelf staan. */
export function licentieVanBbd(gebruikslicentie, toestemming) {
  if (/BY-NC-SA/i.test(gebruikslicentie ?? '')) return { licentie: 'cc-by-nc-sa', route: 'hosten' };
  if (toestemming?.van && toestemming?.datum) return { licentie: 'toestemming', route: 'hosten', toestemming };
  return { licentie: 'onbekend', route: 'linken' };
}

/** JSON veilig binnen een <script type="application/json">-blok. */
export function jsonVoorScript(data) {
  return JSON.stringify(data).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}

const MAANDEN = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];

/** Eén editie van de Dalfser Courant: datum, editie en de inhoudsregels die over Hoonhorst gaan. */
export function parseKrantEditie(html) {
  const veld = (naam) => {
    const m = html.match(new RegExp(`${naam}[^<]*</th>\\s*<th[^>]*>[^<]*</th>\\s*<td[^>]*>([\\s\\S]*?)</td>`, 'i'));
    return m ? ontsnap(m[1].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim() : '';
  };
  const ruw = veld('Datum van dit blad');
  const d = ruw.match(/(\d{1,2})\s+([a-z]+)\s+(\d{4})/i);
  const maand = d ? MAANDEN.indexOf(d[2].toLowerCase()) + 1 : 0;
  const datum = d && maand ? `${d[3]}-${String(maand).padStart(2, '0')}-${d[1].padStart(2, '0')}` : (ruw.match(/\d{4}/)?.[0] ?? '');
  const tekst = ontsnap(html.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ' '));
  const regels = [...new Set(tekst.split('\n')
    .map((r) => r.replace(/\s+/g, ' ').trim().match(/^\d+\.\s+(.+)$/)?.[1])
    .filter((r) => r && /hoonhorst|hogenhorst/i.test(r)))];
  return { datum, editie: veld("Editie/pagina's"), regels };
}
