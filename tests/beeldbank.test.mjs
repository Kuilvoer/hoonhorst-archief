import { describe, it, expect } from 'vitest';
import { parseBbdVelden, jaarUitDatering, jpegMaat, youtubeIds, licentieVanBbd, jsonVoorScript, parseKrantEditie } from '../src/lib/beeldbank.mjs';

describe('parseBbdVelden', () => {
  it('leest label/waarde-rijen', () => {
    const html = `<table><tr><th>Titel</th><td>:</td><td>Koelmansstraat, Tibbensteeg</td></tr>
      <tr><th>Datering</th><td>1985-05-31</td></tr><tr><td>Omschrijving</td><td>Vanuit het &eacute;&#233;n &amp; ander</td></tr></table>`;
    const v = parseBbdVelden(html);
    expect(v.Titel).toBe('Koelmansstraat, Tibbensteeg');
    expect(v.Datering).toBe('1985-05-31');
    expect(v.Omschrijving).toBe('Vanuit het één & ander');
  });
  it('label met of zonder dubbele punt geeft dezelfde sleutel', () => {
    const met = parseBbdVelden('<table><tr><td>Hier is/zijn te zien:</td><td>de kerk</td></tr></table>');
    const zonder = parseBbdVelden('<table><tr><td>Hier is/zijn te zien</td><td>de kerk</td></tr></table>');
    expect(met['Hier is/zijn te zien']).toBe('de kerk');
    expect(zonder['Hier is/zijn te zien']).toBe('de kerk');
  });
});

describe('jaarUitDatering', () => {
  it.each([
    ['1985-05-31', 1985, 'exact'],
    ['ca. 1950', 1950, 'circa'],
    ['1950-1960', 1955, 'circa'],
    ['193x', 1935, 'decennium'],
    ['', null, 'onbekend'],
    ['onbekend', null, 'onbekend'],
  ])('%s', (d, jaar, precisie) => expect(jaarUitDatering(d)).toEqual({ jaar, precisie }));
});

describe('jpegMaat', () => {
  it('leest de SOF0-header', () => {
    const buf = Buffer.from([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x01, 0xe0, 0x02, 0x80, 0, 0, 0, 0, 0, 0]);
    expect(jpegMaat(buf)).toEqual({ hoogte: 480, breedte: 640 });
  });
  it('geeft null bij geen JPEG', () => expect(jpegMaat(Buffer.from([1, 2, 3]))).toBeNull());
});

describe('youtubeIds', () => {
  it('vindt nocookie-embeds', () => {
    expect(youtubeIds('<iframe src="https://www.youtube-nocookie.com/embed/MAGYcHcmaB8?rel=0">')).toEqual(['MAGYcHcmaB8']);
  });
});

describe('review-fixes datering', () => {
  it('herkent 195? als decennium', () => {
    expect(jaarUitDatering('195?')).toEqual({ jaar: 1955, precisie: 'decennium' });
  });
});

describe('licentieVanBbd', () => {
  it('CC BY-NC-SA wordt gehost', () => {
    expect(licentieVanBbd('CC:BY-NC-SA')).toEqual({ licentie: 'cc-by-nc-sa', route: 'hosten' });
  });
  it('geen licentieveld (bijv. collectie van een fotograaf) wordt alleen een link', () => {
    expect(licentieVanBbd(undefined)).toEqual({ licentie: 'onbekend', route: 'linken' });
    expect(licentieVanBbd('Google Map')).toEqual({ licentie: 'onbekend', route: 'linken' });
  });
});

describe('jsonVoorScript', () => {
  it('voorkomt dat een titel uit het script-blok breekt', () => {
    const s = jsonVoorScript({ titel: 'x</script><script>alert(1)</script>' });
    expect(s).not.toContain('</script>');
    expect(JSON.parse(s).titel).toBe('x</script><script>alert(1)</script>');
  });
});

describe('licentieVanBbd met toestemming', () => {
  const t = { van: 'Historische Kring Dalfsen en de fotograaf', datum: '2026-12-01' };
  it('zonder licentieveld maar met toestemming wordt het gehost', () => {
    expect(licentieVanBbd(undefined, t)).toEqual({ licentie: 'toestemming', route: 'hosten', toestemming: t });
  });
  it('een CC-licentie blijft voorgaan', () => {
    expect(licentieVanBbd('CC:BY-NC-SA', t)).toEqual({ licentie: 'cc-by-nc-sa', route: 'hosten' });
  });
});

describe('parseKrantEditie', () => {
  it('leest datum, editie en de Hoonhorst-regels uit een editie', async () => {
    const { readFileSync } = await import('node:fs');
    const html = readFileSync('tests/fixtures-krant-00958.html', 'utf8');
    const e = parseKrantEditie(html);
    expect(e.datum).toBe('1898');
    expect(e.editie).toMatch(/Editie 29/);
    expect(e.regels).toEqual(['Veiling landgoed ‘De Hoonhorst’']);
  });
  it('zet een volledige datum om naar ISO', () => {
    const html = '<th>Datum van dit blad:</th><th> : </th><td>10 augustus 1945 &nbsp; ( Datum beginpagina:: 17 augustus 1945)</td>';
    expect(parseKrantEditie(html).datum).toBe('1945-08-10');
  });
});
