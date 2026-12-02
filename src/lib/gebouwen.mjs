// Koppelt foto's uit de galerij aan gebouwen uit het gebouwenregister.
import { PLAATSEN } from './classificeer.mjs';

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Namen van een gebouw: "Streijhof ook: Strohof en Grij(s)hof" -> Streijhof, Strohof, Grijshof, Grijhof. */
function namen(naam) {
  return naam.split(/,|\book:|\ben\b/).map((n) => n.trim()).filter(Boolean)
    .flatMap((n) => (/\((\w+)\)/.test(n) ? [n.replace(/\((\w+)\)/, '$1'), n.replace(/\(\w+\)/, '')] : [n]))
    .filter((n) => n.length >= 5 && !PLAATSEN.some((p) => p.toLowerCase() === n.toLowerCase()));
}

export function hoortBijGebouw(gebouw, item) {
  // Adres: dezelfde straat en hetzelfde huisnummer (ook in "3 & 4" of "3-5")
  const m = gebouw.adres.match(/^(.*?)\s+(\d+\w?)$/);
  if (m && item.adres) {
    const re = new RegExp(`^${escape(m[1])}\\s+(?:[\\d\\w]+\\s*[&,-]\\s*)*${escape(m[2])}(?!\\d)`, 'i');
    if (re.test(item.adres.trim())) return true;
  }
  const tekst = `${item.titel} ${item.beschrijving ?? ''}`;
  return namen(gebouw.naam).some((n) => new RegExp(`\\b${escape(n)}\\b`, 'i').test(tekst));
}

/**
 * Een gebouw in de dorpskern (src/data/dorpsgebouwen.json) met de foto's die erbij horen
 * (zoekwoord in de titel; de beschrijving noemt gebouwen vaak terloops; oud naar nieuw) en zijn eigen gebeurtenissen uit de tijdlijn.
 */
export function dorpsgebouw(gebouw, items, gebeurtenissen) {
  const zoek = new RegExp(gebouw.zoek, 'i');
  const niet = gebouw.niet ? new RegExp(gebouw.niet, 'i') : null;
  const fotos = items
    .filter((i) => i.route !== 'linken')
    .filter((i) => zoek.test(i.titel) && !(niet && niet.test(i.titel)))
    .sort((a, b) => (a.jaar ?? 9999) - (b.jaar ?? 9999));
  const geschiedenis = gebeurtenissen.filter((e) => e.gebouw === gebouw.id).sort((a, b) => a.jaar - b.jaar);
  return { ...gebouw, fotos, geschiedenis };
}
