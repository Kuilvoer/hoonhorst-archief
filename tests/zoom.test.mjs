import { describe, it, expect } from 'vitest';
import { zoomRond, begrens } from '../src/lib/zoom.mjs';

const vak = { w: 400, h: 300 };
const beeld = { w: 400, h: 300 }; // passend weergegeven bij schaal 1

describe('zoomRond', () => {
  it('houdt het punt onder de muis op zijn plek', () => {
    const t = zoomRond({ s: 1, x: 0, y: 0 }, 2, { x: 100, y: 50 }, vak, beeld);
    // beeldpunt dat onder (100,50) lag, ligt er nog steeds onder: x = 100 - 2·(100 - 0)
    expect(t.s).toBe(2);
    expect(t.x).toBeCloseTo(-100);
    expect(t.y).toBeCloseTo(-50);
  });
  it('blijft binnen 1x en 4x', () => {
    expect(zoomRond({ s: 3, x: 0, y: 0 }, 5, { x: 0, y: 0 }, vak, beeld).s).toBe(4);
    expect(zoomRond({ s: 1.2, x: 0, y: 0 }, 0.1, { x: 0, y: 0 }, vak, beeld)).toEqual({ s: 1, x: 0, y: 0 });
  });
});

describe('begrens', () => {
  it('laat geen lege rand zien bij schuiven', () => {
    expect(begrens({ s: 2, x: 500, y: -900 }, vak, beeld)).toEqual({ s: 2, x: 200, y: -150 });
  });
  it('centreert een beeld dat kleiner is dan het vak', () => {
    expect(begrens({ s: 1, x: 30, y: 10 }, vak, { w: 200, h: 300 })).toEqual({ s: 1, x: 0, y: 0 });
  });
});
