import data from './catalog.json';
import type { Building, Wonder, ProgressToken } from './types';
export const buildings = data.cards as Record<string, Building>;
export const wonders = data.wonders as Record<string, Wonder>;
export const tokens = data.tokens as Record<string, ProgressToken>;
