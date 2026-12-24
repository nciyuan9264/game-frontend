import { Building2, Layers3, Mountain, Route, Shield, Ship, Trees, Wheat } from 'lucide-react';
import heroImage from '../../assets/hero.webp';
import { resourceBackgrounds, resourceColors, resources } from '../../model/types';
export const hero = heroImage;
export const bird = heroImage;
export function ResourceIcon({ resource, size = 20 }: { resource: number; size?: number }) {
  if (resource === 0) return <Trees size={size} />;
  if (resource === 3) return <Wheat size={size} />;
  if (resource === 4) return <Mountain size={size} />;
  if (resource === 1) return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true"><path d="m3 7 9-4 9 4v6l-9 4-9-4V7Zm0 0 9 4 9-4M12 11v6M3 13v5l9 3 9-3v-5M12 17v4" /></svg>;
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><path d="M5 16a3 3 0 0 1-1-5 3 3 0 0 1 4-3 3 3 0 0 1 5 0 3 3 0 0 1 4 3c3 0 4 2 4 4s-1 3-3 3h-3a4 4 0 0 1-3 1H8a4 4 0 0 1-3-3ZM7 19v3m7-3v3m4-8h.01" /></svg>;
}
export function ResourcePill({ resource, count }: { resource: number; count?: number }) { return <span className="ct-resource-pill" style={{ color: resourceColors[resource], background: resourceBackgrounds[resource] }}><ResourceIcon resource={resource} size={16} />{resources[resource]}{count != null && <b>×{count}</b>}</span>; }
export function Tile({ color, label }: { color: number; label?: boolean }) { return label ? <ResourcePill resource={color} /> : <ResourceIcon resource={color} />; }
export function Cost({ value }: { value: readonly number[] }) { return <span className="ct-cost">{value.map((count, resource) => count > 0 && <span key={resource} style={{ color: resourceColors[resource] }}><ResourceIcon resource={resource} size={15} /><b>{count}</b></span>)}</span>; }
export function PieceIcon({ kind, size = 20 }: { kind: string; size?: number }) { return kind === 'road' ? <Route size={size} /> : kind === 'city' ? <Building2 size={size} /> : kind === 'knight' ? <Shield size={size} /> : kind === 'development' ? <Layers3 size={size} /> : <Ship size={size} />; }
