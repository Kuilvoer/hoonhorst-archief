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
