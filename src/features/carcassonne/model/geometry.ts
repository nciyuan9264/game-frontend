import { TILES } from './catalog';
import type { Feature, Tile } from './types';

export interface Point { x: number; y: number }
export interface Shape { path: string; points: Point[]; rotation?: number; wall?: string; wallPoints?: Point[][] }
export interface FieldShape { zone: Shape; holes: Shape[] }
export interface TileGeometry { cities: Shape[]; roads: Shape[]; fields: FieldShape[]; obstacles: Shape[] }
export const ROAD_WIDTH = 12;
export const TILE_INSET = 1;
export const TILE_ART_SIZE = 70;
export const TILE_PITCH = 72;
const point = (x: number, y: number): Point => ({ x, y });
const square: Shape = { path: 'M0 0H100V100H0Z', wall: 'M6 6H94V94H6Z', points: [point(0, 0), point(100, 0), point(100, 100), point(0, 100)] };
function rect(x: number, y: number, width: number, height: number): Shape {
  return { path: `M${x} ${y}h${width}v${height}h${-width}Z`, points: [point(x, y), point(x + width, y), point(x + width, y + height), point(x, y + height)] };
}
function quadratic(a: Point, c: Point, b: Point): Point[] {
  return Array.from({ length: 33 }, (_, i) => { const t = i / 32, s = 1 - t; return point(s * s * a.x + 2 * s * t * c.x + t * t * b.x, s * s * a.y + 2 * s * t * c.y + t * t * b.y); });
}
export function rotatePoint(p: Point, turns: number): Point {
  let { x, y } = p;
  for (let r = 0; r < (turns % 4 + 4) % 4; r++) [x, y] = [100 - y, x];
  return point(x, y);
}
const cap: Shape = { path: 'M0 0H100L92 18Q50 43 8 18Z', wall: 'M7 19Q50 44 93 19', points: [point(0, 0), point(100, 0), ...quadratic(point(92, 18), point(50, 43), point(8, 18))] };
const corner: Shape = { path: 'M0 0H100V100L78 89Q69 35 10 24Z', wall: 'M9 24Q67 34 78 91', points: [point(0, 0), point(100, 0), point(100, 100), ...quadratic(point(78, 89), point(69, 35), point(10, 24))] };
const band: Shape = { path: 'M0 0H100L73 34V66L100 100H0L27 66V34Z', wall: 'M1 1L27 34V66L1 99M99 1L73 34V66L99 99', points: [point(0, 0), point(100, 0), point(73, 34), point(73, 66), point(100, 100), point(0, 100), point(27, 66), point(27, 34)] };
const triple: Shape = { path: 'M0 0H100V100H0Q52 50 0 0Z', wall: 'M1 1Q52 50 1 99', points: [point(0, 0), point(100, 0), point(100, 100), ...quadratic(point(0, 100), point(52, 50), point(0, 0))] };
const junction: Shape = { path: 'M60 50A10 10 0 1 1 40 50A10 10 0 1 1 60 50Z', points: Array.from({ length: 64 }, (_, i) => point(50 + 10 * Math.cos(i * Math.PI / 32), 50 + 10 * Math.sin(i * Math.PI / 32))) };
cap.wallPoints = [quadratic(point(7, 19), point(50, 44), point(93, 19))];
corner.wallPoints = [quadratic(point(9, 24), point(67, 34), point(78, 91))];
band.wallPoints = [[point(1, 1), point(27, 34), point(27, 66), point(1, 99)], [point(99, 1), point(73, 34), point(73, 66), point(99, 99)]];
triple.wallPoints = [quadratic(point(1, 1), point(52, 50), point(1, 99))];
const monastery: Shape = {
  path: 'M33 32H38.4L51 25L58 28.889V26H56L63 18L70 26H68V32H70V71H33Z',
  points: [point(33, 32), point(38.4, 32), point(51, 25), point(58, 28.889), point(58, 26), point(56, 26), point(63, 18), point(70, 26), point(68, 26), point(68, 32), point(70, 32), point(70, 71), point(33, 71)],
};
const edgePoints = [point(50, 0), point(100, 50), point(50, 100), point(0, 50)];
function curvedCorner(first: number, second: number, cornerPoint: Point): Shape {
  const a = edgePoints[first], b = edgePoints[second];
  return { path: `M${a.x} ${a.y}L${cornerPoint.x} ${cornerPoint.y}L${b.x} ${b.y}Q50 50 ${a.x} ${a.y}Z`, points: [a, cornerPoint, ...quadratic(b, point(50, 50), a)] };
}
const northEast = curvedCorner(0, 1, point(100, 0));
const southEast = curvedCorner(1, 2, point(100, 100));
const southWest = curvedCorner(2, 3, point(0, 100));
const full = (holes: Shape[] = []): FieldShape => ({ zone: square, holes });
const zone = (shape: Shape): FieldShape => ({ zone: shape, holes: [] });
const geometryCache = new Map<string, TileGeometry>();

/** The catalogue owns feature IDs; the artwork and selection share these exact boundaries. */
export function tileGeometry(type: string): TileGeometry {
  const cached = geometryCache.get(type); if (cached) return cached;
  const def = TILES[type];
  if (!def) throw new Error(`Unknown Carcassonne tile: ${type}`);
  const cities = def.cities.map(ports => ports.length === 1
    ? { ...cap, rotation: ports[0], points: cap.points.map(p => rotatePoint(p, ports[0])), wallPoints: cap.wallPoints?.map(points => points.map(p => rotatePoint(p, ports[0]))) }
    : ports.length === 4 ? square : ports.length === 3 ? triple : ports[1] - ports[0] === 2 ? band : corner);
  const roads = def.roads.map(ports => {
    const a = edgePoints[ports[0]];
    const b = ports.length === 2 ? edgePoints[ports[1]] : type === 'A' ? point(50, 71) : type === 'S' || type === 'T' ? point(26, 50) : point(50, 50);
    return { path: ports.length === 2 ? `M${a.x} ${a.y}Q50 50 ${b.x} ${b.y}` : `M${a.x} ${a.y}L${b.x} ${b.y}`, points: ports.length === 2 ? quadratic(a, point(50, 50), b) : [a, b] };
  });
  const east = rect(50, 0, 50, 100), west = rect(0, 0, 50, 100), north = rect(0, 0, 100, 50), south = rect(0, 50, 100, 50);
  const fields = type === 'C' ? []
    : type === 'D' ? [zone(north), zone(south)]
    : type === 'F' || type === 'G' ? [zone(east), zone(west)]
    : type === 'J' ? [full([southEast]), zone(southEast)]
    : type === 'K' || type === 'O' || type === 'P' ? [full([southWest]), zone(southWest)]
    : type === 'L' ? [zone(north), zone(rect(50, 50, 50, 50)), zone(rect(0, 50, 50, 50))]
    : type === 'S' || type === 'T' ? [zone(south), zone(north)]
    : type === 'U' ? [zone(west), zone(east)]
    : type === 'V' ? [zone(northEast), full([northEast])]
    : type === 'W' ? [zone(rect(50, 0, 50, 50)), zone(south), zone(rect(0, 0, 50, 50))]
    : type === 'X' ? [zone(rect(50, 0, 50, 50)), zone(rect(50, 50, 50, 50)), zone(rect(0, 50, 50, 50)), zone(rect(0, 0, 50, 50))]
    : def.fields.map(() => full());
  const obstacles = def.monastery ? [monastery] : def.roads.length > 1 ? [junction] : [];
  const geometry = { cities, roads, fields, obstacles };
  geometryCache.set(type, geometry); return geometry;
}
function inside(p: Point, shape: Shape): boolean {
  let result = false; const points = shape.points;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const a = points[i], b = points[j];
    if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) result = !result;
  }
  return result;
}
function nearLine(p: Point, points: Point[], radius: number): boolean {
  // SVG uses flat caps: the stroke does not extend past either open endpoint.
  const first = points[0], second = points[1], last = points[points.length - 1], previous = points[points.length - 2];
  if (!second || (p.x - first.x) * (second.x - first.x) + (p.y - first.y) * (second.y - first.y) < 0
    || (p.x - last.x) * (last.x - previous.x) + (p.y - last.y) * (last.y - previous.y) > 0) return false;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], dx = b.x - a.x, dy = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    if (Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy) < radius) return true;
  }
  return false;
}
const onRoad = (p: Point, road: Shape) => nearLine(p, road.points, ROAD_WIDTH / 2);
export function containsFeature(tile: Tile, feature: Pick<Feature, 'id' | 'kind'>, world: Point): boolean {
  const p = rotatePoint(world, -tile.rot), geometry = tileGeometry(tile.type), i = Number(feature.id.split(':')[1]);
  if (p.x <= 1 || p.y <= 1 || p.x >= 99 || p.y >= 99) return false;
  if (feature.kind === 'city') return !!geometry.cities[i] && inside(p, geometry.cities[i]);
  if (feature.kind === 'monastery') return !!geometry.obstacles[0] && inside(p, geometry.obstacles[0]);
  if (feature.kind === 'road') return !!geometry.roads[i] && onRoad(p, geometry.roads[i]) && !geometry.obstacles.some(shape => inside(p, shape)) && !geometry.cities.some(shape => inside(p, shape));
  const field = geometry.fields[i];
  return !!field && inside(p, field.zone) && !field.holes.some(shape => inside(p, shape))
    && !geometry.cities.some(shape => inside(p, shape) || shape.wallPoints?.some(points => nearLine(p, points, 4.3 / 2)))
    && !geometry.roads.some(road => onRoad(p, road)) && !geometry.obstacles.some(shape => inside(p, shape));
}

export interface MeeplePlacement extends Point { size: number; area: number }
const placementCache = new Map<string, MeeplePlacement>();
/** Find an interior square, rather than a centroid that can lie across a road or outside a concave field. */
export function meeplePlacement(tile: Tile, feature: Pick<Feature, 'id' | 'kind'>): MeeplePlacement {
  const key = `${tile.type}:${tile.rot}:${feature.id}`, cached = placementCache.get(key); if (cached) return cached;
  const step = 2, count = 50, row = new Uint8Array(count + 1);
  let largest = 0, x = 50, y = 50, area = 0;
  for (let j = 1; j <= count; j++) {
    let diagonal = 0;
    for (let i = 1; i <= count; i++) {
      const old = row[i], left = (i - 1) * step, top = (j - 1) * step;
      const valid = [point(left, top), point(left + step, top), point(left, top + step), point(left + step, top + step)].every(p => containsFeature(tile, feature, p));
      row[i] = valid ? Math.min(row[i], row[i - 1], diagonal) + 1 : 0; diagonal = old;
      if (!valid) continue; area += step * step;
      const side = row[i], cx = i * step - side * step / 2, cy = j * step - side * step / 2;
      if (side > largest || side === largest && Math.hypot(cx - 50, cy - 50) < Math.hypot(x - 50, y - 50)) { largest = side; x = cx; y = cy; }
    }
  }
  if (!largest) throw new Error(`No drawable interior for ${key}`);
  const placement = { x, y, size: Math.min(32, (largest * step - 1) * 44 / 49), area };
  placementCache.set(key, placement); return placement;
}

export function boardMeeplePlacement(tile: Tile, feature: Pick<Feature, 'id' | 'kind'>) {
  const placement = meeplePlacement(tile, feature);
  return { x: tile.x * TILE_PITCH + TILE_INSET + placement.x * TILE_ART_SIZE / 100,
    y: tile.y * TILE_PITCH + TILE_INSET + placement.y * TILE_ART_SIZE / 100,
    width: placement.size * TILE_ART_SIZE / 100, height: placement.size * TILE_ART_SIZE / 100 * 49 / 44 };
}
