/** Leesbare datering bij een item. */
export function jaarTekst(i) {
  if (i.jaar == null) return 'Datum onbekend';
  if (i.precisie === 'decennium') return `jaren ${Math.floor(i.jaar / 10) * 10}`;
  return i.precisie === 'circa' ? `ca. ${i.jaar}` : String(i.jaar);
}
