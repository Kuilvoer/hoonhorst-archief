/** Leesbare datering bij een item. */
export function jaarTekst(i) {
  if (i.jaar == null) return 'Datum onbekend';
  const t = i.precisie === 'decennium' ? `jaren ${Math.floor(i.jaar / 10) * 10}` : i.precisie === 'circa' ? `ca. ${i.jaar}` : String(i.jaar);
  return i.jaar_geschat ? `${t} (geschat)` : t;
}

/**
 * Vult een ontbrekend jaar aan uit src/data/jaar-aanvullingen.json. Een jaar van de bron gaat altijd voor.
 * De reden komt mee als jaar_reden, zodat de bezoeker kan zien waar het jaartal vandaan komt.
 */
export function vulJaarAan(item, aanvullingen) {
  const a = aanvullingen[item.id];
  if (!a || item.jaar != null) return item;
  return { ...item, jaar: a.jaar, precisie: a.precisie, jaar_reden: a.reden, jaar_geschat: Boolean(a.geschat) };
}
