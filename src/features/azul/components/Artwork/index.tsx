import { Check } from 'lucide-react';
import { memo } from 'react';
import hero from '../../assets/hero.webp';
import bird from '../../assets/bird.webp';
export { hero, bird };
export const Tile = memo(function Tile({ color = 0, ghost = false, blank = false, first = false, selected = false, label = false, recent = false, arriving = false }: { color?: number; ghost?: boolean; blank?: boolean; first?: boolean; selected?: boolean; label?: boolean; recent?: boolean; arriving?: boolean }) {
  return <span className={`az-tile az-tile-${color} ${ghost ? 'az-tile-ghost' : ''} ${blank ? 'az-tile-blank' : ''} ${first ? 'az-tile-first' : ''} ${recent ? 'az-tile-recent' : ''} ${arriving ? 'az-motion-arriving' : ''}`} aria-hidden="true">
    {blank ? <i /> : first ? <b>1</b> : <svg viewBox="0 0 40 40" fill="none"><rect x="3" y="3" width="34" height="34" rx="3" stroke="currentColor" opacity=".55" />
      {color === 0 ? <><path d="M20 7 24 16 33 20 24 24 20 33 16 24 7 20 16 16Z" stroke="currentColor" /><path d="M20 12 23 17 28 20 23 23 20 28 17 23 12 20 17 17Z" fill="currentColor" /></>
        : color === 1 ? <><path d="M20 9c-5-6-10 1-6 6-7-2-8 8-1 9-3 7 7 10 9 3 5 6 12-1 7-6 7-3 2-11-4-8 1-5-6-8-5-4Z" stroke="currentColor" strokeWidth="1.5" /><circle cx="20" cy="20" r="4" fill="currentColor" /></>
          : color === 2 ? <><path d="m20 7 13 13-13 13L7 20Z" stroke="currentColor" strokeWidth="1.5" /><path d="M20 13v14m-7-7h14" stroke="currentColor" strokeWidth="4" /></>
            : color === 3 ? <path d="m20 7 2.5 8.5 7.5-4.5-4.5 7.5L34 21l-8.5 2.5 4.5 7.5-7.5-4.5L20 35l-2.5-8.5-7.5 4.5 4.5-7.5L6 21l8.5-2.5-4.5-7.5 7.5 4.5Z" fill="currentColor" />
              : <><path d="M20 10c-7-9-17 1-10 10-7 9 3 19 10 10 7 9 17-1 10-10 7-9-3-19-10-10Z" stroke="currentColor" strokeWidth="1.5" /><path d="M13 20c0-5 7-5 7 0 0-5 7-5 7 0 0 5-7 5-7 0 0 5-7 5-7 0Z" fill="currentColor" /></>}
    </svg>}
    {label && !blank && !first && <small>{['蓝', '黄', '红', '黑', '白'][color]}</small>}{selected && <em><Check size={11} /></em>}
  </span>;
});
