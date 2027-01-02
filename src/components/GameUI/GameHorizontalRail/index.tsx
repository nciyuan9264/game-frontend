import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { GameScrollRegion } from '../GameScrollRegion';
import styles from './index.module.less';

type DataAttributes = Record<`data-${string}`, string | number | boolean | undefined>;
function scrollTo(rail: HTMLElement, left: number, reduced: boolean) {
  if (typeof rail.scrollTo === 'function') rail.scrollTo({ left, behavior: reduced ? 'auto' : 'smooth' });
  else rail.scrollLeft = left;
}
export function GameHorizontalRail({ name, label, activeID, itemIDs, itemAttribute = 'data-game-rail-item', reduced = false,
  children, className = '', railClassName = '', fadeClassName = '', railAttributes, scrollableAttribute, followKey }: {
  name: string; label: string; activeID: string; itemIDs: readonly string[]; itemAttribute?: `data-${string}`;
  reduced?: boolean; children: ReactNode; className?: string; railClassName?: string; fadeClassName?: string;
  railAttributes?: DataAttributes; scrollableAttribute?: `data-${string}`;
  /** Recenter for a new activity even when it belongs to the same item. */
  followKey?: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const drag = useRef({ down: false, start: 0, left: 0, moved: false });
  const [position, setPosition] = useState({ previous: false, next: false });
  const ids = itemIDs.join(':');
  const getRail = useCallback(() => root.current?.querySelector<HTMLElement>('[data-game-horizontal-rail-scroll]'), []);
  const update = useCallback(() => {
    const rail = getRail(); if (!rail) return;
    const next = { previous: rail.scrollLeft > 3, next: rail.scrollWidth - rail.clientWidth - rail.scrollLeft > 3 };
    setPosition(old => old.previous === next.previous && old.next === next.next ? old : next);
  }, [getRail]);
  useEffect(() => {
    const rail = getRail(); if (!rail) return;
    update(); const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(update);
    observer?.observe(rail);
    if (!observer) window.addEventListener('resize', update);
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
      const next = Math.max(0, Math.min(rail.scrollWidth - rail.clientWidth, rail.scrollLeft + event.deltaY));
      if (Math.abs(next - rail.scrollLeft) > 1) { event.preventDefault(); rail.scrollLeft = next; }
    };
    rail.addEventListener('wheel', wheel, { passive: false });
    return () => { observer?.disconnect(); window.removeEventListener('resize', update); rail.removeEventListener('wheel', wheel); };
  }, [getRail, ids, update]);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const rail = getRail();
      const card = rail && [...rail.querySelectorAll<HTMLElement>(`[${itemAttribute}]`)].find(node => node.getAttribute(itemAttribute) === activeID);
      if (!rail || !card) return;
      const bounds = rail.getBoundingClientRect(), rect = card.getBoundingClientRect();
      const target = rail.scrollLeft + rect.left - bounds.left - (bounds.width - rect.width) / 2;
      scrollTo(rail, Math.max(0, Math.min(target, rail.scrollWidth - rail.clientWidth)), reduced);
      update();
    });
    return () => cancelAnimationFrame(frame);
  }, [activeID, followKey, getRail, ids, itemAttribute, reduced, update]);
  const move = (direction: number) => {
    const rail = getRail(); if (!rail) return;
    const maximum = rail.scrollWidth - rail.clientWidth;
    let next = Math.max(0, Math.min(maximum, rail.scrollLeft + direction * rail.clientWidth));
    if (next < 24) next = 0; if (maximum - next < 24) next = maximum;
    scrollTo(rail, next, reduced);
  };
  const browsable = position.previous || position.next;
  return <div ref={root} className={`${styles.root} ${className}`} data-game-horizontal-rail>
    <GameScrollRegion {...railAttributes} {...scrollableAttribute ? { [scrollableAttribute]: browsable } : {}}
      name={name} axis="x" className={`${styles.rail} ${railClassName}`} data-game-horizontal-rail-scroll data-game-rail-scrollable={browsable}
      aria-label={label} onScroll={update}
      onKeyDown={event => { if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); move(event.key === 'ArrowLeft' ? -1 : 1); } }}
      onPointerDown={event => { if (event.pointerType === 'mouse' && event.button === 0) drag.current = { down: true, start: event.clientX, left: event.currentTarget.scrollLeft, moved: false }; }}
      onPointerMove={event => {
        if (!drag.current.down || !browsable) return;
        const distance = event.clientX - drag.current.start;
        if (Math.abs(distance) > 5) { drag.current.moved = true; event.currentTarget.setPointerCapture(event.pointerId); event.currentTarget.scrollLeft = drag.current.left - distance; event.preventDefault(); }
      }}
      onPointerUp={event => { drag.current.down = false; if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); }}
      onPointerCancel={() => { drag.current.down = false; drag.current.moved = false; }}
      onClickCapture={event => { if (drag.current.moved) { event.preventDefault(); event.stopPropagation(); drag.current.moved = false; } }}>
      {children}
    </GameScrollRegion>
    {position.next && <span className={`${styles.fade} ${fadeClassName}`} aria-hidden="true" />}
  </div>;
}
