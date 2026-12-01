// Tijdlijn per decennium, opgebouwd uit wat er al in het archief zit (geen losse beweringen).

const decVan = (jaar) => String(Math.floor(jaar / 10) * 10);

export function tijdlijn({ items, gebouwen = [], koppen = [] }) {
  const p = new Map();
  const periode = (sleutel) => {
    if (!p.has(sleutel)) p.set(sleutel, { sleutel, films: [], fotos: [], gebouwen: [], koppen: [], aantalKoppen: 0, aantalItems: 0 });
    return p.get(sleutel);
  };
  for (const i of items) {
    if (i.jaar == null) continue;
    const d = periode(decVan(i.jaar));
    d.aantalItems++;
    if (i.mediatype === 'video' || i.mediatype === 'audio') d.films.push(i);
    else if (i.route === 'hosten' && i.thumbnail) d.fotos.push(i);
  }
  for (const g of gebouwen) if (g.bouwjaar) periode(decVan(g.bouwjaar)).gebouwen.push(g);
  for (const k of koppen) {
    const jaar = Number(k.datum?.slice(0, 4));
    if (!jaar) continue;
    const d = periode(decVan(jaar));
    d.aantalKoppen++;
    d.koppen.push(k);
  }
  return [...p.values()].sort((a, b) => Number(a.sleutel) - Number(b.sleutel));
}
