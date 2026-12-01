# Plan: Hoonhorst Archief (website)

Status: CONCEPT, wacht op akkoord. Gebaseerd op `bronnen/Flow.md`.

## Doel
Een publieke, toegankelijke website ("voor iedereen") die beeld, video, geluid,
kaarten en documenten over Hoonhorst en de buurtschappen (Lenthe, Emmen, Marshoek,
Milligen, Den Aalshorst, De Kuile) bundelt, filterbaar en met bronvermelding.

### Klaar (fase 1) =
- Collectiepagina met filters: mediatype, periode, thema, plaats, bron.
- Detailpagina per item met bron, maker, datum, licentie en link naar het origineel.
- Elk item heeft een **ontsluitingsroute**: `hosten` | `embedden` | `linken`
  (automatisch getest: geen item zonder bron + licentie + route).
- Startcollectie: ≥ 40 items, minstens 4 mediatypen, elk met de hand geopend en
  gecontroleerd (`gecontroleerd_op`). Geen opvulling met materiaal van buiten Hoonhorst
  (historische Hoonhorst-audio bestaat volgens Flow.md nauwelijks: dat is prima).
- Werkt op mobiel en desktop; Lighthouse ≥ 90 op toegankelijkheid en performance.
- Pagina's "Over de bronnen" en "Rechten & privacy".

## Belangrijke keuze: statisch i.p.v. Omeka S (nu)
Flow.md adviseert Omeka S (PHP + MySQL-server, modules, onderhoud). Voor één
beheerder zonder server is dat zwaar. Voorstel:
- **Nu:** statische site (Astro). Gratis hosting, geen server, geen beveiligingsupdates.
- **Wel** het datamodel van Flow.md volgen (Schema.org-velden, EDTF-datums,
  Wikidata-URI's, licentie per item), zodat migratie naar Omeka S / NDE
  Datasetregister later mogelijk blijft.
- Omeka S pas als de Historische Werkgroep mee gaat beheren of inzenden.

## Rechtenregels (uit Flow.md, hard ingebouwd)
| Soort bron | Route | Voorbeelden |
|---|---|---|
| Publiek domein, CC BY / CC BY-SA, eigen materiaal met toestemming | hosten (met naamsvermelding) | Wikimedia Commons, RCE (CC BY 4.0) |
| Rechtmatig online video/audio van derden | embedden via officiële speler, klik-om-te-laden | RTV Oost, RTV Vechtdal, podcasts |
| CC BY-NC(-SA), zolang de site niet-commercieel is (`SITE_NIET_COMMERCIEEL`) | hosten (met naamsvermelding + licentie) | beeldbankdalfsen.nl (CC BY-NC-SA) – besluit 2026-12-01 |
| Uitdrukkelijke toestemming van de rechthebbende(n), vastgelegd (`toestemming: {van, datum}`) | hosten (met naamsvermelding) | Beeldbank-foto's zonder licentieveld, o.a. collectie Wim van Lenthe: toestemming HKD + fotograaf, 2026-12-01 (`src/data/toestemming-beeldbank.json`; bewijs buiten de repo) |
| Beschermd / alle rechten, archieven | linken: metadatakaart + deeplink, geen kopie/thumbnail | Delpher (koppen op /kranten), Collectie Overijssel, DalfsenNet |

- Geen thumbnails van beschermd materiaal (citaatrecht is te riskant volgens Flow.md).
- Licentie per bestand overnemen (ook bij RCE/Commons), niet per bron aannemen.
- Embedden alleen als de uploader de rechthebbende is (omroep/maker zelf), niet bij
  her-uploads door derden. Veld `kanaal` + `uploader_is_rechthebbende`.
- De vuistregel "anonieme prentbriefkaarten vóór 1950" uit Flow.md gebruiken we níet.
- YouTube via `youtube-nocookie` en pas laden na klik (AVG: geen tracking zonder actie).
- Beeldbank Dalfsen: zelf tonen onder CC BY-NC-SA (besluit gebruiker 2026-12-01); films via YouTube-speler van de HKD. Aanrader: HKD hierover informeren.

## Privacy & AVG (fase 0, niet later)
- Pagina "Rechten & privacy" met contactadres voor verwijder-/correctieverzoeken en
  reactietermijn; verzoek = item direct offline, daarna beoordelen.
- Veld `gevoelig` (herkenbare personen, oorlogsslachtoffers, bidprentjes) → extra
  zorgvuldigheid in beschrijving, geen onnodige persoonsgegevens.
- Eigen/ingezonden materiaal alleen met toestemmingsformulier (bewaard buiten de repo).
- Geen analytics, geen externe fonts of CDN's: alles zelf hosten.

## Datamodel (één bestand per item, YAML/JSON)
Minimaal gehouden; vaste keuzelijsten in plaats van vrije tekst.
`id, titel, beschrijving, mediatype (foto|kaart|video|audio|document|krant),
jaar + precisie (exact|circa|decennium|onbekend), periode (afgeleid), thema[], plaats[],
bron (naam), bron_url, archief_url? (Wayback), maker,
licentie (keuzelijst: publiek-domein | cc0 | cc-by | cc-by-sa | cc-by-nc* | cc-by-nd* | alle-rechten | onbekend),
route (hosten|embedden|linken), kanaal?, uploader_is_rechthebbende?, embed_url?, bestand?,
gevoelig (ja/nee), gecontroleerd_op (datum), coördinaten?, transcriptie?, wikidata?`

Exportbaar naar Schema.org later; volledige EDTF/NDE-termen pas als het nodig is.

Categorieën (voorstel, aanpasbaar):
- **Thema's:** Kerk & geloof (St. Cyriacus, schuilkerk) · Boerderijen & landbouw ·
  Havezaten & landgoederen (De Kuile, Den Aalshorst, De Alerdinck) · Molen van Fakkert ·
  Oorlog 1940-45 · Feesten & verenigingen (sproeifeest, Hooirox) · School & onderwijs ·
  Dialect & verhalen · Dorp & wonen · Kaarten & landschap.
- **Periodes:** vóór 1800 · 1800-1900 · 1900-1940 · 1940-1945 · 1945-1980 · 1980-2000 · 2000-nu.

## Fases
**Fase 0 – fundament** (stack opzetten, datamodel, validatietest)
**Fase 1 – MVP-site** met handmatig samengestelde startcollectie uit Flow.md
**Fase 2 – oogsten, alleen Wikimedia Commons** (betrouwbare licentie per bestand).
  Script draait handmatig, resultaat wordt als bestanden gecommit (reviewbaar,
  build reproduceerbaar). Nieuwe items eerst als "concept". Delpher, Oorlogsbronnen,
  Collectie Overijssel: met de hand als link toevoegen; API's pas na een werkende test.
**Fase 3 – kaart & tijdlijn:** pas als er genoeg items met coördinaten zijn.
  Leaflet + PDOK/Topotijdreis.
**Fase 4 – later / buiten code:** oral history met Historische Werkgroep Hoonhorst,
  audiospeler met meelopende transcriptie, eventueel Omeka S / NDE-aanmelding.

## Stack
- Astro (content collections met schema = automatische validatie), TypeScript
- Pagefind (zoeken, statisch), Leaflet (fase 3)
- Vitest (datatests), Playwright (screenshots mobiel/desktop)
- Ontwerp met skills `frontend-design` + `ui-ux-pro-max`; Context7 voor Astro-API
- Hosting: nog te kiezen (GitHub Pages / Netlify)

## Verificatie
- `npm test` (datatests): elk item geldig; `hosten` geweigerd bij NC/ND/alle-rechten/onbekend;
  items met `linken`/`embedden` hebben geen `bestand` of thumbnail; embed vereist
  `uploader_is_rechthebbende: ja`.
- `npm run build` zonder fouten.
- Playwright: screenshots mobiel/desktop; vóór klik géén verzoeken naar YouTube of
  andere derden; licentie + naamsvermelding zichtbaar op detailpagina.
- Linkcheck apart en periodiek (rapport, blokkeert de build niet). Lighthouse.

## Aandachtspunten bij Flow.md
Flow.md is een (AI-ondersteund) onderzoeksrapport; claims eerst controleren:
- Wikidata-ID verschilt binnen het document (Q96728026 vs Q967280).
- Enkele bronnen gaan niet over Hoonhorst (Boh Foi Toch = Achterhoek,
  Oudheidkunde Lichtenvoorde, Grokipedia).
- Endpoints (Atlantis-IIIF/OAI van Collectie Overijssel) komen uit leveranciersmarketing:
  eerst testen voor we erop bouwen.
- Zeer recente claims (Atlantis-migratie nov 2026, ECLI:NL:GHAMS:2026:2977) en aantallen
  ("84 bestanden", "7 films") zijn momentopnames; naamvarianten "Mataram", "De Horte"
  niet onderbouwd.

## Buiten de code (aanrader)
Vroeg contact met Historische Kring Dalfsen / Werkgroep Hoonhorst: hun toestemming
bepaalt of Beeldbank-materiaal meer dan een link kan worden, en voorkomt een
"concurrerende" site.

## Wat ik níet zonder akkoord doe
- npm-packages installeren (Astro e.d.) – vraag ik vooraf.
- Iets downloaden of hosten waarvan de licentie onduidelijk is.
- Publiceren/online zetten.
