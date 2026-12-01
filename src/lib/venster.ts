import { MEDIATYPE_ENKEL, jaarTekst, url, kaartUrl, type Item } from './items';
import { THEMAS } from './classificeer.mjs';
import { LICENTIE_LABEL } from './licentie.mjs';

/** Gegevens voor het venster (lightbox), los opgehaald zodat de galerijpagina licht blijft. */
export function vensterData(items: Item[]) {
  return Object.fromEntries(items.filter((i) => i.route !== 'linken').map((i) => [i.id, {
    titel: i.titel,
    beschrijving: i.beschrijving,
    soort: MEDIATYPE_ENKEL[i.mediatype],
    route: i.route,
    embed: i.embed,
    beeld: i.bestand ? url(i.bestand) : null,
    poster: i.poster ? url(i.poster) : null,
    poster_bron: i.poster_bron,
    maker: i.maker,
    bron: i.bron,
    bron_url: i.bron_url,
    licentie: i.licentie_tekst || LICENTIE_LABEL[i.licentie],
    licentie_url: i.licentie_url,
    datum: i.datering && i.precisie !== 'exact' ? i.datering : jaarTekst(i),
    adres: [i.adres?.replace(/\s*&\s*/g, ' en '), i.buurtschap].filter(Boolean).join(', '),
    thema: i.thema.map((t: string) => (THEMAS as Record<string, string>)[t]).join(', '),
    plaats: i.plaats.join(', '),
    personen: i.personen,
    detail: url(`item/${i.id}/`),
    kaart: kaartUrl(i.coordinaten),
    kaart_tekst: i.locatie_bij_benadering ? `${i.straat} op de kaart` : 'Bekijk op de kaart',
  }]));
}
