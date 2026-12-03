// Rekenwerk voor het zoomvenster. Een stand is { s, x, y }: schaal en verschuiving (px) vanaf het midden van het vak.
// 'beeld' is de passende maat van de foto bij schaal 1, 'vak' de maat van het venster; punten zijn t.o.v. het midden.
export const MIN = 1;
export const MAX = 4;

/** Houdt de verschuiving zo dat er geen lege rand naast de foto verschijnt. */
export function begrens(t, vak, beeld) {
  const mx = Math.max(0, (beeld.w * t.s - vak.w) / 2);
  const my = Math.max(0, (beeld.h * t.s - vak.h) / 2);
  const klem = (v, m) => Math.min(m, Math.max(-m, v)) + 0; // +0: geen -0
  return { s: t.s, x: klem(t.x, mx), y: klem(t.y, my) };
}

/** Zoomt met factor rond punt p, zodat wat onder p lag daar blijft liggen. */
export function zoomRond(t, factor, p, vak, beeld) {
  const s = Math.min(MAX, Math.max(MIN, t.s * factor));
  if (s === MIN) return { s, x: 0, y: 0 };
  const k = s / t.s;
  return begrens({ s, x: p.x - k * (p.x - t.x), y: p.y - k * (p.y - t.y) }, vak, beeld);
}
