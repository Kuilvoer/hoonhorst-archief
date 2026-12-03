// Herkent namen van personen in titels en omschrijvingen (vooral van de Beeldbank).
// Drie vormen: voorletters + achternaam ("H.J. Goos"), bekende voornaam + achternaam
// ("Piet Geurts"), en aanspreekvorm + achternaam ("pastoor Wiegerinck").

const VOORNAMEN = new Set(`
Aaltje Adri Adriaan Agnes Albert Alex Alexander Alfons Alie Alois Ank Anita Anja Anke Anna Anne Anneke Annemarie Annie Ans Anton Antoon Arie Arjan
Arnold Bart Bas Bea Bennie Ben Bep Bernard Bert Berta Betsie Bettie Bram Bernadette Bets Carla Carin Caroline Cees Christa Clemens Coby Cor Corrie Daan
Dennis Diana Dick Dina Dirk Dora Edwin Elly Els Emmy Erik Ernst Evert Femke Frank Frans Freek Frits Gait Gea Geert Gerard Gerben Gerda Gerdien Gerrit Gert
Gerhard Gijs Grada Greet Han Hanna Hannie Hans Harm Harrie Harry Hein Hendrik Henk Henny Herman Hermien Hennie Hilde Hubert Ida Ilse Ina Ineke Inge Irene
Jaap Jacob Jacques Jan Janneke Jannie Jannes Jans Jeroen Joke Jolanda Joop Joost Jos Josje Johan Johanna Johannes Jopie Judith Jule Karel Karin Kees Klaas
Koos Lambert Leo Leonie Lies Lisa Lucas Lucie Ludo Maarten Marco Marga Margriet Maria Marian Marianne Marie Marieke Marijke Marinus Marjan Marjo Marjolein
Mark Martin Martijn Mathijs Mien Miep Mieke Monique Nel Nelly Niek Nico Nienke Paul Peter Petra Piet Pieter Riek Rik Rina Rita Rob Robert Roel Ron Ronald
Rudi Ruud Sander Sandra Sanne Sjaak Sjef Stefan Stijn Suze Theo Thea Tiny Tom Ton Toon Truus Trees Tonnie Wendy Wil Wilma Willem Wim Wout Yvonne
Mariette Mariet Hendrika Hendrikus René Renée Ingrid Majo Louise Janna Jan-Willem Gerritje Geertruida Gradus Hermanus Antonius Bernardus Johanna Wilhelmina Theodorus
Antonia Bernadine Dinie Fenna Gerdie Hennie Herma Jet Jetty Lida Lineke Marlies Mirjam Nicole Rianne Rieks Riet Ronnie Sonja Thijs Tineke Wilco Wilfried Wiebe
`.trim().split(/\s+/));

const AANSPREEK = /^(mej|mevr|mevrouw|dhr|heer|de heer|pastoor|kapelaan|pater|broeder|zuster|meester|juffrouw|juf|burgemeester|wethouder|dokter|notaris|onderwijzer|onderwijzeres|hoofdmeester)\.?$/i;
const TUSSEN = "(?:(?:[Vv]an|[Dd]e|[Dd]er|[Dd]en|[Tt]er|[Tt]en|[Tt]e|[Hh]et|'t|[Oo]p|in 't)\\s)";
const ACHTER = "[A-Z][a-zà-ÿ']+(?:-[A-Z][a-zà-ÿ']+)?";

// Woorden die nooit een achternaam zijn: plaatsen, gebouwen, verenigingen, rubrieken.
const GEEN_ACHTERNAAM = new Set(`
Hoonhorst Hoonmhorst Dalfsen Lenthe Emmen Marshoek Millingen Milligen Aalshorst Kuile Horte Heino Zwolle Raalte Lemelerveld Nieuwleusen Overijssel Nederland
Kerk Kerken Kerkstraat School Lagere Lager Basisschool Katholieke Katolieke Cyriacus Cyriacusschool Huize Huis Boerderij Molen Café Zaal Gemeente Vereniging
Oranjevereniging Festiviteiten Dorpsgezicht Tafeltennis Carnaval Voetbal Sproeifeest Monument Monumenten Kruidenierswinkel Centrum Toneelvereniging
Hoonhorster Weg Steeg Straat Allee Es Dijk Vecht Vechtsteeg Beeld Foto Film
`.trim().split(/\s+/));

const VOORLETTERS = new RegExp(`(?<![A-Za-z.])((?:[A-Z]\\.\\s?){1,5})\\s?(${TUSSEN}*)(${ACHTER})`, 'g');
const VOORNAAM = new RegExp(`(?<![A-Za-z.])([A-Z][a-zà-ÿ]+)\\s(${TUSSEN}*)(${ACHTER})`, 'g');
const TITELS = ['familie', 'fam', 'gezusters', 'gebroeders', 'mej', 'mevr', 'mevrouw', 'mw', 'dhr', 'heer', 'pastoor', 'kapelaan', 'pater', 'broeder', 'zuster', 'meester', 'juffrouw', 'burgemeester', 'wethouder', 'dokter', 'notaris', 'hoofdmeester'];
// Hoofdletter alleen aan het begin van de titel toegestaan; de achternaam moet echt met een hoofdletter beginnen.
// Alleen afkortingen mogen een punt hebben; "meester. Bij hem" is een zinseinde, geen naam.
const AFKORTING = ['mej', 'mevr', 'mw', 'dhr', 'fam'];
const titelPatroon = (t) => `[${t[0]}${t[0].toUpperCase()}]${t.slice(1)}${AFKORTING.includes(t) ? '\\.?' : ''}`;
const MET_AANSPREEK = new RegExp(`(?<![A-Za-z])(${TITELS.map(titelPatroon).join('|')})\\s(${TUSSEN}*)(${ACHTER})`, 'g');

const netjes = (s) => s.replace(/\s+/g, ' ').trim();

// Binnen een namenlijst ("v.l.n.r. ...", "staand: ...", "1. ...; 2. ...") is elk stuk tussen komma's of
// puntkomma's een persoon. Daar zijn ook onbekende voornamen en "mevr. Pazie" betrouwbaar genoeg.
const LIJST_START = /(?:\bv\.?\s?l\.?\s?n\.?\s?r\.?|\bvan links naar rechts:?|\bstaand|\bzittend|\bgehurkt|\bop de voorgrond|\b(?:voorste|achterste|middelste|bovenste|onderste) rij:?)\s*/gi;
const LIJST_PREFIX = /^\s*(?:(?:\d+[.)]|v\.?\s?l\.?\s?n\.?\s?r\.?|van links naar rechts:?|(?:staand|zittend|gehurkt|op de voorgrond|trainer|coach|leider|en)\b)\s*)*/i;
const LIJST_TITELS = ['mej', 'mevr', 'mevrouw', 'mw', 'dhr', 'heer', 'pastoor', 'kapelaan', 'pater', 'broeder', 'zuster', 'meester', 'juffrouw', 'juf',
  'burgemeester', 'burg', 'wethouder', 'dokter', 'notaris', 'bakker', 'familie', 'fam', 'gebroeders', 'gezusters'];
const ZWAK = /^(mej|mevr|mevrouw|mw|dhr|heer)$/;
const LIJSTNAAM = new RegExp(
  `^(?:(${LIJST_TITELS.map((t) => `[${t[0]}${t[0].toUpperCase()}]${t.slice(1)}`).join('|')})\\.?\\s+)?` +
  `(?:((?:[A-Z]\\.\\s?){1,5})\\s?|([A-Z][a-zà-ÿ]+(?:-[A-Z][a-zà-ÿ]+)?)\\s+)?` +
  `(${TUSSEN}*)(${ACHTER}(?:-${TUSSEN}*${ACHTER})?)(?=\\s*(?:\\(|-\\s|$|\\.(?:\\s|$)))`);

function lijstNamen(tekst) {
  const uit = [];
  const starts = [...tekst.matchAll(LIJST_START)].map((m) => m.index + m[0].length);
  if (/(?:^|[\s;:])2[.)]\s/.test(tekst)) for (const m of tekst.matchAll(/(?:^|[\s;:])(?=1[.)]\s)/g)) starts.push(m.index + m[0].length);
  for (const start of starts) {
    let pos = start;
    while (pos < tekst.length) {
      const sep = /[;,]|\s+en\s+/g;
      sep.lastIndex = pos;
      const s = sep.exec(tekst);
      const eind = s ? s.index : tekst.length;
      const pre = tekst.slice(pos, eind).match(LIJST_PREFIX)?.[0] ?? '';
      const begin = pos + pre.length;
      const stuk = tekst.slice(begin, eind);
      const m = stuk.match(LIJSTNAAM);
      if (!m) break;
      let [heel, titelRuw, letters, voor, tussen, achter] = m;
      // "mevr. De Ruiter": "De" is een tussenvoegsel, geen voornaam.
      if (voor && /^(Van|De|Der|Den|Ter|Ten|Te|Het|Op)$/.test(voor)) { tussen = `${voor} ${tussen}`; voor = undefined; }
      const titel = titelRuw?.toLowerCase().replace(/^fam$/, 'familie').replace(/^burg$/, 'burgemeester');
      if (!titel && !letters && !voor) break;
      if (GEEN_ACHTERNAAM.has(achter) || (voor && GEEN_ACHTERNAAM.has(voor))) break;
      const naamDeel = `${letters ? `${letters.replace(/\s/g, '')} ` : voor ? `${voor} ` : ''}${tussen}${achter}`;
      const toonTitel = titel && !((letters || voor) && ZWAK.test(titel));
      const naam = toonTitel ? `${titel}${/^(mej|mevr|mw|dhr)$/.test(titel) ? '.' : ''} ${naamDeel}` : naamDeel;
      uit.push([begin, begin + heel.length, naam]);
      if (/^\s*\.\s+\S/.test(stuk.slice(heel.length))) break; // de zin loopt door: einde van de lijst
      pos = s ? s.index + s[0].length : tekst.length;
    }
  }
  return uit;
}

// Bekende niet-voorletters: R.K., T.T.V., St.
const GEEN_VOORLETTERS = /^(R\.\s?K\.|T\.\s?T\.\s?V\.|S\.\s?V\.|V\.\s?V\.|S\.|N\.\s?V\.|B\.\s?V\.)\s?$/;

/** Alle herkende persoonsnamen in een tekst, in volgorde van voorkomen, zonder dubbelen. */
export function namenUit(tekst = '') {
  const gevonden = []; // [positie, naam]
  const bezet = [];
  const voegToe = (start, eind, naam) => {
    if (bezet.some(([a, b]) => start < b && eind > a)) return;
    bezet.push([start, eind]);
    gevonden.push([start, netjes(naam)]);
  };

  for (const [start, eind, naam] of lijstNamen(tekst)) voegToe(start, eind, naam);

  for (const m of tekst.matchAll(VOORLETTERS)) {
    const [heel, letters, tussen, achter] = m;
    if (GEEN_VOORLETTERS.test(letters) || GEEN_ACHTERNAAM.has(achter)) continue;
    voegToe(m.index, m.index + heel.length, `${letters.replace(/\s/g, '')} ${tussen}${achter}`);
  }
  // Overlappend zoeken: "Bezoek van Ruud Lubbers" mag "Ruud" niet opslokken.
  const VOORNAAM_HIER = new RegExp(VOORNAAM.source, 'y');
  for (const pos of [...tekst.matchAll(/(?<![A-Za-zà-ÿ.])[A-Z]/g)].map((x) => x.index)) {
    VOORNAAM_HIER.lastIndex = pos;
    const m = VOORNAAM_HIER.exec(tekst);
    if (!m) continue;
    m.index = pos;
    const [heel, voor, tussen, achter] = m;
    if (!VOORNAMEN.has(voor) || GEEN_ACHTERNAAM.has(achter)) continue;
    voegToe(m.index, m.index + heel.length, `${voor} ${tussen}${achter}`);
  }
  for (const m of tekst.matchAll(MET_AANSPREEK)) {
    const [heel, titel, tussen, achter] = m;
    if (GEEN_ACHTERNAAM.has(achter)) continue;
    // "mej. A.J. Nijentap" is al via de voorletters gevonden (overlap wordt overgeslagen).
    const t = titel.toLowerCase().replace(/\.$/, '').replace(/^fam$/, 'familie');
    // "mevr. Jansen" zonder tussenvoegsel is te vaag om op te nemen; "mevr. van der Ham" wel.
    if (/^(mej|mevr|mevrouw|mw|dhr|heer)$/.test(t) && !tussen) continue;
    voegToe(m.index, m.index + heel.length, `${t}${/^(mej|mevr|mw|dhr)$/.test(t) ? '.' : ''} ${tussen}${achter}`);
  }

  const uniek = [];
  for (const [, naam] of gevonden.sort((a, b) => a[0] - b[0])) if (!uniek.includes(naam)) uniek.push(naam);
  return uniek;
}

function delen(naam) {
  const m = naam.match(new RegExp(`^(.*?)\\s?(${TUSSEN}*)(${ACHTER})$`));
  return m ? { voor: m[1].trim(), tussen: m[2].trim(), achter: m[3] } : { voor: '', tussen: '', achter: naam };
}

/** Sorteersleutel zoals in een register: achternaam, dan voornaam/voorletters en tussenvoegsel. */
export function sorteerNaam(naam) {
  const { voor, tussen, achter } = delen(naam);
  return netjes(`${achter} ${voor} ${tussen}`).toLowerCase();
}

/** Beginletter van de achternaam, voor het register. */
export function letterVan(naam) {
  return delen(naam).achter[0].toUpperCase();
}

export { AANSPREEK };

/** Alle namen uit items (veld personen) en uit de tijdlijn (veld personen bij een gebeurtenis). */
export function register(items, gebeurtenissen = []) {
  const r = new Map();
  const bij = (naam) => { if (!r.has(naam)) r.set(naam, { items: [], gebeurtenissen: [] }); return r.get(naam); };
  for (const i of items) for (const p of i.personen ?? []) bij(p).items.push(i);
  for (const e of gebeurtenissen) for (const p of e.personen ?? []) bij(p).gebeurtenissen.push(e);
  return r;
}
