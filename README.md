# Hoonhorst Archief

Publieke galerij met foto's, video, geluid, kaarten en verhalen over Hoonhorst (gemeente Dalfsen).
Statische site (Astro), gehost op GitHub Pages.

## Werken aan de site

```bash
npm install
npm run dev              # lokaal bekijken op http://localhost:4321/hoonhorst-archief/
npm test                 # rechtenregels en classificatie controleren
npm run build            # site bouwen naar dist/
npm run harvest:commons  # nieuwe vrije foto's van Wikimedia Commons ophalen (diff reviewen!)
```

## Waar staat wat

- `src/data/handmatig.yaml` – handmatig toegevoegde items (video, geluid, links). Voeg hier nieuwe items toe.
- `src/content/items/` – automatisch opgehaalde Commons-items (niet met de hand bewerken, wel verwijderen mag).
- `public/media/commons/` – bijbehorende afbeeldingen.
- `src/lib/licentie.mjs` – de rechtenregels (wat mag hosten, embedden of alleen linken).
- `src/lib/classificeer.mjs` – thema's, plaatsen en periodes.
- `bronnen/` – onderzoek en bronmateriaal (Flow.md), niet gepubliceerd.
- `PLAN.md` – het plan en de afspraken.

## Rechtenregels in het kort

- **hosten**: alleen publiek domein, CC0, CC BY, CC BY-SA, met maker en licentie.
- **embedden**: alleen via de officiële speler, alleen als de uploader de rechthebbende is, pas laden na een klik.
- **linken**: al het andere; geen kopie en geen thumbnail.

De build en `npm test` falen als een item deze regels breekt.
