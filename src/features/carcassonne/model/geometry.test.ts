import { describe, expect, it } from 'vitest';
import { tileFeatures, TILES } from './catalog';
import { boardMeeplePlacement, containsFeature, meeplePlacement, rotatePoint } from './geometry';

const ports = [{ x: 25, y: 2 }, { x: 75, y: 2 }, { x: 98, y: 25 }, { x: 98, y: 75 }, { x: 75, y: 98 }, { x: 25, y: 98 }, { x: 2, y: 75 }, { x: 2, y: 25 }];
describe('Carcassonne catalogue geometry', () => {
  for (const type of Object.keys(TILES)) for (let rot = 0; rot < 4; rot++) {
    it(`${type}/${rot}: every legal feature has an interior marker and owns its field ports`, () => {
      const tile = { type, rot, x: 0, y: 0 }, features = tileFeatures(tile);
      for (const feature of features) {
        const p = meeplePlacement(tile, feature);
        expect(containsFeature(tile, feature, p), feature.id).toBe(true);
        expect(p.size, feature.id).toBeGreaterThan(0);
        const half = p.size * 49 / 44 / 2;
        for (const dx of [-half, 0, half]) for (const dy of [-half, 0, half]) expect(containsFeature(tile, feature, { x: p.x + dx, y: p.y + dy }), `${feature.id}: marker footprint`).toBe(true);
        if (feature.kind === 'field') for (const port of feature.ports) {
          const owners = features.filter(f => f.kind === 'field' && containsFeature(tile, f, ports[port]));
          expect(owners.map(f => f.id), `field half-edge ${port}`).toEqual([feature.id]);
        }
      }
    });
  }
  it('fills both ends of the rotated city-side farm and keeps its marker between the road and city', () => {
    const tile = { type: 'L', rot: 1, x: 2, y: 0 }, feature = { id: 'field:0', kind: 'field' };
    for (const p of [{ x: 20, y: 38 }, { x: 50, y: 38 }, { x: 80, y: 38 }]) expect(containsFeature(tile, feature, rotatePoint(p, tile.rot))).toBe(true);
    const small = meeplePlacement(tile, feature), large = meeplePlacement(tile, { id: 'field:1', kind: 'field' });
    expect(small.x).toBeGreaterThan(55); expect(small.x).toBeLessThan(80);
    expect(small.size).toBeLessThan(large.size);
    const board = boardMeeplePlacement(tile, feature);
    expect(board.x).toBeCloseTo(tile.x * 72 + 1 + small.x * .7);
    expect(board.y).toBeCloseTo(tile.y * 72 + 1 + small.y * .7);
  });
  it('paints the whole junction farm and uses the catalogue field order for a through-city tile', () => {
    const junction = { type: 'W', rot: 0, x: 0, y: 0 };
    for (const x of [10, 50, 90]) expect(containsFeature(junction, { id: 'field:1', kind: 'field' }, { x, y: 80 })).toBe(true);
    const band = { type: 'F', rot: 0, x: 0, y: 0 };
    expect(containsFeature(band, { id: 'field:0', kind: 'field' }, { x: 90, y: 50 })).toBe(true);
    expect(containsFeature(band, { id: 'field:1', kind: 'field' }, { x: 10, y: 50 })).toBe(true);
  });
  it('does not extend a city wall past its SVG flat endpoint into the farm', () => {
    expect(containsFeature({ type: 'M', rot: 2, x: 0, y: 0 }, { id: 'field:0', kind: 'field' }, { x: 91.5, y: 75.5 })).toBe(true);
  });
});
