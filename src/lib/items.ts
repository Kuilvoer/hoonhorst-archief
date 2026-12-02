import { getCollection } from 'astro:content';
import { classificeer } from './classificeer.mjs';
import { rechtenFouten } from './licentie.mjs';
import geocache from '../data/geocache.json';
import posters from '../data/posters.json';
import aanvullingen from '../data/jaar-aanvullingen.json';
import { vulJaarAan } from './jaartekst.mjs';

export type Item = Awaited<ReturnType<typeof alleItems>>[number];

const VOLGORDE = { video: 0, audio: 1, foto: 2, kaart: 3, artikel: 4, collectie: 5 } as const;

/** Alle items, verrijkt met thema/plaats/periode. Bouwt niet als een item de rechtenregels breekt. */
export async function alleItems() {
  const ruw = [...(await getCollection('handmatig')), ...(await getCollection('beeldbank')), ...(await getCollection('commons'))];
  const cache = geocache as Record<string, { punt: [number, number] } | null>;
  const items = ruw.map((e) => {
    const i = classificeer(vulJaarAan({ id: e.id, ...e.data }, aanvullingen.aanvullingen as Record<string, { jaar: number; precisie: string; reden: string; geschat?: boolean }>));
    const viaStraat = !i.coordinaten && i.straat ? cache[i.straat]?.punt : undefined;
    const p = (posters as Record<string, { poster: string; poster_bron: string; breedte?: number; hoogte?: number }>)[e.id];
    return { id: e.id, ...i, ...(p && { poster: p.poster, poster_bron: p.poster_bron, poster_ratio: p.breedte && p.hoogte ? p.breedte / p.hoogte : undefined }),
      coordinaten: i.coordinaten ?? viaStraat, locatie_bij_benadering: Boolean(viaStraat) };
  });
  const fouten = items.flatMap((i) => rechtenFouten(i).map((f) => `${i.id}: ${f}`));
  if (fouten.length) throw new Error(`Rechtenregels geschonden:\n${fouten.join('\n')}`);
  const beeld = (i: { mediatype: string }) => (i.mediatype === 'foto' || i.mediatype === 'kaart' ? 2 : VOLGORDE[i.mediatype as keyof typeof VOLGORDE]);
  return items.sort((a, b) =>
    Number(b.uitgelicht) - Number(a.uitgelicht) ||
    beeld(a) - beeld(b) ||
    (a.jaar ?? 9999) - (b.jaar ?? 9999) ||
    a.titel.localeCompare(b.titel, 'nl'));
}

export const MEDIATYPE_LABEL = {
  foto: "Foto's", video: "Video's", audio: 'Geluid', kaart: 'Kaarten', artikel: 'Verhalen', collectie: 'Collecties',
} as const;

export const MEDIATYPE_ENKEL = {
  foto: 'Foto', video: 'Video', audio: 'Geluid', kaart: 'Kaart', artikel: 'Verhaal', collectie: 'Collectie',
} as const;

export { jaarTekst } from './jaartekst.mjs';

export function url(pad = '') {
  return `${import.meta.env.BASE_URL.replace(/\/$/, '')}/${pad.replace(/^\//, '')}`;
}

export function kaartUrl(c?: [number, number]) {
  return c ? `https://www.openstreetmap.org/?mlat=${c[0]}&mlon=${c[1]}#map=17/${c[0]}/${c[1]}` : undefined;
}
