// Alle krantenkoppen: Delpher (landelijke en regionale kranten) en de Dalfser Courant (Beeldbank).
import delpher from '../data/kranten.json';

export type Kop = { kop: string; datum: string; krant: string; url: string };

const dalfser = import.meta.glob('../data/dalfser-courant.json', { eager: true, import: 'default' }) as Record<string, { edities: { datum: string; regels: string[]; url: string; editie: string }[] }>;

export function alleKoppen(): Kop[] {
  const dc = Object.values(dalfser)[0]?.edities ?? [];
  // Alleen edities met een eigen kop over Hoonhorst; de rest telt mee in dalfserPerDecennium().
  const uitDc = dc.filter((e) => /^\d{4}/.test(e.datum)).flatMap((e) =>
    e.regels.map((r) => ({ kop: r, datum: e.datum, krant: 'Dalfser Courant', url: e.url })));
  return [...(delpher.artikelen as Kop[]), ...uitDc]
    .filter((k) => /^\d{4}/.test(k.datum) && /^https:\/\//i.test(k.url))
    .sort((a, b) => a.datum.localeCompare(b.datum));
}

/** Zoekresultaten "Hoonhorst" in de Dalfser Courant op de Beeldbank (volledige tekst). */
export const DALFSER_ZOEK = 'https://www.beeldbankdalfsen.nl/cgi-bin/kranten.pl?search=Hoonhorst&veld=all&inword=1&display=list&ocr=1';

/** Aantal edities van de Dalfser Courant per decennium waarin Hoonhorst voorkomt. */
export function dalfserPerDecennium(): Map<string, number> {
  const m = new Map<string, number>();
  for (const e of Object.values(dalfser)[0]?.edities ?? []) {
    if (!/^\d{4}/.test(e.datum)) continue;
    const d = `${e.datum.slice(0, 3)}0`;
    m.set(d, (m.get(d) ?? 0) + 1);
  }
  return m;
}
