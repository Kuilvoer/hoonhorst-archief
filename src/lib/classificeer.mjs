// Leidt thema's, plaatsen en periode af uit titel, beschrijving en categorieën.
// Handmatig opgegeven thema's/plaatsen gaan altijd voor.
import { namenUit } from './namen.mjs';

export const THEMAS = {
  molen: 'Molen De Fakkert',
  landgoed: 'Havezaten & landgoederen',
  boerderij: 'Boerderijen & landbouw',
  kerk: 'Kerk & geloof',
  oorlog: 'Oorlog 1940–1945',
  feest: 'Feesten & verenigingen',
  sport: 'Sport',
  dorp: 'Dorp & wonen',
  landschap: 'Kaarten & landschap',
  verhalen: 'Verhalen & dialect',
  school: 'School & onderwijs',
  mensen: 'Mensen & portretten',
};

// Rubrieken van de Beeldbank Dalfsen → onze thema's
const RUBRIEK_REGELS = [
  ['kerk', /kerk|kloost|begraafplaats|geloof|pastor|parochie|religie/i],
  ['landgoed', /kastel|havezate|landgoed|huize/i],
  ['boerderij', /landbouw|boerderij|veeteelt|erve|agrari|vee\b/i],
  ['oorlog', /wo ?ii|oorlog|bevrijding/i],
  ['sport', /sport/i],
  ['feest', /feest|festivit|vereniging|evenement|folklore|kermis|optocht|muziek|kunst en cultuur|recreatie/i],
  ['school', /onderwijs|school/i],
  ['mensen', /portret|person|familie|groep|mensen/i],
  ['molen', /molen(?!hoek)/i],
  ['dorp', /dorpsgezicht|winkel|bedrijf|horeca|woning|straat|middenstand|bibliotheek|verkeer/i],
  ['landschap', /luchtfoto|landschap|infrastructuur|kaart|natuur|water|vecht/i],
];

const REGELS = [
  ['molen', /molen(?!hoek)|fakkert|wiek|maalkoppel|roede|bovenas|bovenwiel|kruiwerk|\bbuil\b|\bbint|luitafel|molenstenen|stenenromp|vangketting|mengvoer|\bweeg\b/i],
  ['landgoed', /aalshorst|aalhorst|kuile|alerdinck|havezate|landhuis|bouwhuis|koetshuis|parkaanleg|tuinornament|toegangshek|toegangsbrug|secretarishuisje|steltenberg/i],
  ['boerderij', /boerderij|kapberg|veeschuur|\bstal\b|schuur|houtloods|loonbedrijf|koeien|landbouw|slendebroek|veldink|de hof\b|streekwinkel/i],
  ['kerk', /\bkerk|cyriacus|parochie|schuilkerk/i],
  ['oorlog', /oorlog|wo ?ii|bevrijding|vrijheid|(?<![-\w])v-?2(?:-raket)?\b|verzet|messerschmitt|\b194[0-5]\b(?!\d)/i],
  ['feest', /feest|\d{3} jaar|sproeifeest|kermis|koninklijk|brommer|concours/i],
  ['sport', /voetbal|\bsport|hooirox|v\.v\.|korfbal|tennis/i],
  ['dorp', /caf[eé]|kappers|straat|\bdorp\b|dorpsgezicht|woning|lubbers|duurzaam/i],
  ['school', /\bschool|onderwijs|kleuter/i],
  ['landschap', /kaart|minuutplan|kadast|panorama|langs water|luchtfoto|topotijdreis/i],
  ['verhalen', /dialect|verha|podcast|taal van|geluidsfragment|soundbite/i],
];

export const PLAATSEN = ['Hoonhorst', 'Den Aalshorst', 'De Kuile', 'Lenthe', 'Emmen', 'Marshoek', 'Millingen'];

const PLAATS_REGELS = [
  ['Den Aalshorst', /aalshorst|aalhorst/i],
  ['De Kuile', /kuile/i],
  ['Lenthe', /lenthe/i],
  ['Marshoek', /marshoek/i],
  ['Millingen', /milli?ngen/i],
];

export const PERIODES = [
  { id: 'voor-1800', label: 'Vóór 1800', tot: 1799 },
  { id: '1800-1900', label: '1800–1900', tot: 1899 },
  { id: '1900-1940', label: '1900–1940', tot: 1939 },
  { id: '1940-1945', label: '1940–1945', tot: 1945 },
  { id: '1945-1980', label: '1945–1980', tot: 1979 },
  { id: '1980-2000', label: '1980–2000', tot: 1999 },
  { id: '2000-nu', label: '2000–nu', tot: Infinity },
];

export function periodeVan(jaar) {
  if (jaar == null) return 'onbekend';
  return PERIODES.find((p) => jaar <= p.tot).id;
}

/** Generieke Beeldbank-titels ("Dorpsgezicht Hoonhorst") aanvullen met het adres. */
export function titelMetAdres(titel, adres) {
  if (!adres) return titel;
  const nette = adres.replace(/\s*&\s*/g, ' en ').trim();
  if (titel.toLowerCase().includes(nette.split(' ')[0].toLowerCase())) return titel;
  const m = titel.match(/^(Dorpsgezicht|Luchtfoto|Boerderij|Woonhuis|Pand|Gezicht op)\b/i);
  return m ? `${m[1]}: ${nette}` : titel;
}

/** "Kerkstraat 20&22" → "Kerkstraat" */
export function straatVan(adres) {
  if (!adres) return undefined;
  const s = adres.split(/[,(]/)[0].replace(/\s+\d.*$/, '').trim();
  return /^[A-Z][a-zà-ÿ'.-]+(?:\s[A-Za-zà-ÿ'.-]+){0,3}$/.test(s) && s.length > 3 ? s : undefined;
}

export function classificeer(item) {
  const tekst = [item.titel, item.beschrijving, item.rubriek, ...(item.commons_categorieen ?? [])].join(' ');
  const uitRubriek = item.rubriek ? RUBRIEK_REGELS.filter(([, r]) => r.test(item.rubriek)).map(([t]) => t) : [];
  let thema = item.thema?.length ? item.thema : [...new Set([...uitRubriek, ...REGELS.filter(([, r]) => r.test(tekst)).map(([t]) => t)])];
  // De molen van de Molenhoekweg staat sinds de verhuizing in Vilsteren: een andere molen dan De Fakkert.
  if (!item.thema?.length && /vilsteren/i.test(tekst) && !/fakkert/i.test(tekst)) thema = thema.filter((t) => t !== 'molen');
  let plaats = item.plaats?.length && !(item.plaats.length === 1 && item.plaats[0] === 'Hoonhorst' && item.bron === 'Wikimedia Commons')
    ? item.plaats
    : PLAATS_REGELS.filter(([, r]) => r.test(tekst)).map(([p]) => p);
  const buurt = { 'De Marshoek': 'Marshoek', Milligen: 'Millingen' }[item.buurtschap] ?? item.buurtschap;
  if (buurt && PLAATSEN.includes(buurt)) plaats = [buurt, ...plaats.filter((p) => p !== buurt && p !== 'Hoonhorst')];
  if (!plaats.length) plaats = ['Hoonhorst'];
  return { ...item, titel: titelMetAdres(item.titel, item.adres), straat: straatVan(item.adres), beschrijving: schoonBeschrijving(item.beschrijving), thema: thema.length ? thema : ['dorp'], plaats, periode: periodeVan(item.jaar),
    decennium: decenniumVan(item.jaar), personen: item.personen ?? namenUit(`${item.titel}. ${item.beschrijving ?? ''}`) };
}

/** Decennium voor de tijdbalk: '1960', 'voor-1900' (weinig materiaal, één staaf) of 'onbekend'. */
export function decenniumVan(jaar) {
  if (jaar == null) return 'onbekend';
  return jaar < 1900 ? 'voor-1900' : String(Math.floor(jaar / 10) * 10);
}

/** Maakt Commons-standaardteksten leesbaar in het Nederlands. */
export function schoonBeschrijving(b = '') {
  let s = b.replace(/Information from structured data:.*$/s, '').trim();
  s = s.replace(/^This is an image of rijksmonument number (\d+)/, 'Rijksmonument nummer $1.');
  s = s.replace(/^This is an image of rijksmonumentcomplex number\s*(\d*)/, (_, n) => (n ? `Onderdeel van rijksmonumentcomplex ${n}.` : 'Onderdeel van een rijksmonumentcomplex.'));
  s = s.replace(/^This is an image of a municipal monument in (\w+) with number\s*([\w-]*)/, (_, p, n) => `Gemeentelijk monument in ${p}${n ? ` (${n})` : ''}.`);
  return s.trim();
}
