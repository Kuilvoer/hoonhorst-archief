import { describe, it, expect } from 'vitest';
import { parseBbdVelden, jaarUitDatering, jpegMaat, youtubeIds, licentieVanBbd, jsonVoorScript } from '../src/lib/beeldbank.mjs';

describe('parseBbdVelden', () => {
  it('leest label/waarde-rijen', () => {
    const html = `<table><tr><th>Titel</th><td>:</td><td>Koelmansstraat, Tibbensteeg</td></tr>
      <tr><th>Datering</th><td>1985-05-31</td></tr><tr><td>Omschrijving</td><td>Vanuit het &eacute;&#233;n &amp; ander</td></tr></table>`;
    const v = parseBbdVelden(html);
    expect(v.Titel).toBe('Koelmansstraat, Tibbensteeg');
    expect(v.Datering).toBe('1985-05-31');
    expect(v.Omschrijving).toBe('Vanuit het één & ander');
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
