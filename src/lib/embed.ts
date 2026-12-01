// Ingesloten spelers worden pas geladen na een klik: vóór die klik gaat er niets naar YouTube of Spotify.

export type Embed = { type: 'youtube' | 'spotify'; id: string };

const DIENST = { youtube: 'YouTube', spotify: 'Spotify' } as const;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function embedSrc(e: Embed) {
  if (e.type === 'youtube') return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(e.id)}?autoplay=1&rel=0`;
  return `https://open.spotify.com/embed/episode/${encodeURIComponent(e.id)}`;
}

export function embedHtml(e: Embed, titel: string) {
  const cls = e.type === 'spotify' ? ' class="spotify"' : '';
  return `<iframe${cls} src="${embedSrc(e)}" title="${esc(titel)}" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
}

export function toestemmingHtml(it: { embed: Embed; titel: string; bron: string; poster?: string | null; poster_bron?: string }) {
  const dienst = DIENST[it.embed.type];
  const wat = it.embed.type === 'youtube' ? 'Video afspelen' : 'Luisteren';
  const beeld = it.poster ? `<img class="toestemming__beeld" src="${esc(it.poster)}" alt="" title="${esc(it.poster_bron ?? '')}">` : '';
  return `<div class="toestemming${it.poster ? ' toestemming--beeld' : ''}">${beeld}
    <button type="button" class="knop">${wat}</button>
    <p>Dit speelt af via ${dienst}, zoals ${esc(it.bron)} het zelf online zette. Pas als je op de knop drukt, maakt je browser verbinding met ${dienst}.</p>
  </div>`;
}
