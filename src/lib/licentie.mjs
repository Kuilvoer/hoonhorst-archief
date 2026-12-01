// Gedeelde licentieregels: gebruikt door oogstscripts, schema en tests.

export const LICENTIES = [
  'publiek-domein', 'cc0', 'cc-by', 'cc-by-sa',
  'cc-by-nc', 'cc-by-nc-sa', 'cc-by-nd', 'cc-by-nc-nd',
  'alle-rechten', 'onbekend', 'toestemming',
];

/**
 * Deze site is en blijft niet-commercieel: geen advertenties, geen verkoop, geen betaalde toegang.
 * Daardoor mogen we NC-materiaal (zoals de Beeldbank Dalfsen, CC BY-NC-SA) zelf tonen.
 * Wordt de site ooit commercieel? Zet dit op false: de build weigert dan alle NC-kopieën.
 */
export const SITE_NIET_COMMERCIEEL = true;

/** Licenties waarbij we een kopie op onze eigen site mogen zetten (ND nooit: geen bewerkingen). */
export const HOSTBAAR = new Set([
  'publiek-domein', 'cc0', 'cc-by', 'cc-by-sa',
  ...(SITE_NIET_COMMERCIEEL ? ['cc-by-nc', 'cc-by-nc-sa'] : []),
  // Uitdrukkelijke toestemming van de rechthebbende(n); vastgelegd in het veld `toestemming`.
  'toestemming',
]);

export const LICENTIE_LABEL = {
  'publiek-domein': 'Publiek domein',
  cc0: 'CC0 (vrij)',
  'cc-by': 'CC BY (naamsvermelding)',
  'cc-by-sa': 'CC BY-SA (naamsvermelding, gelijk delen)',
  'cc-by-nc': 'CC BY-NC (niet-commercieel)',
  'cc-by-nc-sa': 'CC BY-NC-SA (niet-commercieel, gelijk delen)',
  'cc-by-nd': 'CC BY-ND (geen bewerkingen)',
  'cc-by-nc-nd': 'CC BY-NC-ND',
  'alle-rechten': 'Alle rechten voorbehouden',
  onbekend: 'Licentie onbekend',
  toestemming: 'Met toestemming van de rechthebbende',
};

/** Vertaal Commons' LicenseShortName/LicenseUrl naar onze keuzelijst. */
export function licentieUitCommons(kort = '', url = '') {
  const s = `${kort} ${url}`.toLowerCase();
  if (/public domain|publicdomain\/mark|\bpd\b|pd-/.test(s)) return 'publiek-domein';
  if (/cc0|publicdomain\/zero/.test(s)) return 'cc0';
  const nc = /\bnc\b|-nc/.test(s);
  const nd = /\bnd\b|-nd/.test(s);
  const sa = /\bsa\b|-sa/.test(s);
  if (/cc[ -]by|creativecommons\.org\/licenses\/by/.test(s)) {
    if (nc && nd) return 'cc-by-nc-nd';
    if (nc && sa) return 'cc-by-nc-sa';
    if (nc) return 'cc-by-nc';
    if (nd) return 'cc-by-nd';
    if (sa) return 'cc-by-sa';
    return 'cc-by';
  }
  return 'onbekend';
}

export function slug(s) {
  return s
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

/** Controleer de rechtenregels van één item. Geeft een lijst met fouten terug. */
export function rechtenFouten(item) {
  const f = [];
  if (!item.bron_url) f.push('bron_url ontbreekt');
  if (!item.licentie) f.push('licentie ontbreekt');
  if (item.route === 'hosten') {
    if (!HOSTBAAR.has(item.licentie)) f.push(`hosten niet toegestaan bij licentie ${item.licentie}`);
    if (!item.bestand) f.push('hosten zonder bestand');
    if (!item.maker) f.push('maker ontbreekt (naamsvermelding verplicht)');
    if (item.licentie === 'toestemming' && !(item.toestemming?.van && item.toestemming?.datum)) {
      f.push('toestemming zonder vastlegging (van wie en wanneer)');
    }
  }
  if (item.route !== 'hosten' && (item.bestand || item.thumbnail)) {
    f.push(`route ${item.route} mag geen lokaal bestand of thumbnail hebben`);
  }
  // Voorbeeldbeeld: alleen bij afspeelbare items van de rechthebbende zelf (eigen kopie, zodat
  // bezoekers geen verbinding met YouTube/Spotify maken voor ze op afspelen drukken).
  if (item.poster && !(item.route === 'embedden' && item.uploader_is_rechthebbende === true)) {
    f.push('poster alleen bij een embed van de rechthebbende');
  }
  if (item.route === 'embedden') {
    if (!item.embed) f.push('embedden zonder embed-gegevens');
    if (item.uploader_is_rechthebbende !== true) f.push('embed alleen als uploader de rechthebbende is');
  }
  return f;
}
