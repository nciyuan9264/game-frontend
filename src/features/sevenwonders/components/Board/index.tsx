import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { SevenWondersSlot } from '@/api/generated/game-platform';
import { buildings } from '../../model/catalog';
import type { MoveOption } from '../../model/types';
import { BuildingCard } from '../Artwork';
const CARD_WIDTH = 94;
const CARD_HEIGHT = CARD_WIDTH / .7;
const ROW_STEP = 38;
const PLOT_HEIGHT = CARD_HEIGHT + ROW_STEP * 6;
export function Board({ slots, age, selected, onSelect, fit = false, zoomed = false, moves = [] }: {
 slots: SevenWondersSlot[]; age: number; selected?: string; onSelect?: (id: string) => void; fit?: boolean; zoomed?: boolean; moves?: MoveOption[];
}) {
 const host = useRef<HTMLDivElement>(null);
 const [size, setSize] = useState({ width: 0, height: 0 });
 useLayoutEffect(() => {
  const node = host.current;
  if (!node) return;
  const measure = () => { const rect = node.getBoundingClientRect(); setSize(old => Math.abs(old.width - rect.width) < .1 && Math.abs(old.height - rect.height) < .1 ? old : { width: rect.width, height: rect.height }); };
  measure();
  const observer = new ResizeObserver(measure); observer.observe(node);
  return () => observer.disconnect();
 }, []);
 const width = Math.max(0, Math.min(size.width || 600, ((size.height || 370) - 8) * 600 / PLOT_HEIGHT + 8, 720));
 const canvasWidth = zoomed ? Math.min(960, Math.max(448, width * 1.5)) : width;
 const scale = Math.max(0, canvasWidth - 8) / 600;
 const cardWidth = CARD_WIDTH * scale;
 const cardHeight = CARD_HEIGHT * scale;
 const canvasHeight = PLOT_HEIGHT * scale + 8;
 const available = slots.filter(slot => !slot.removed && slot.faceUp && slot.covers.every(index => slots[index]?.removed));
 const availableIDs = new Set(available.map(slot => slot.cardID));
 const rows = age === 3 ? 7 : 5;
 return <div ref={host} className={`sw-board ${fit ? 'sw-board-fit' : ''} ${zoomed ? 'sw-board-zoomed' : ''} ${cardWidth < 68 ? 'sw-board-small' : ''} ${cardWidth < 45 ? 'sw-board-tiny' : ''}`} aria-label={`时代 ${age} 公共牌阵`} tabIndex={0} data-sw-board
  onKeyDown={event => { const delta = { ArrowLeft: [-80, 0], ArrowRight: [80, 0], ArrowUp: [0, -80], ArrowDown: [0, 80] }[event.key]; if (zoomed && delta) { event.preventDefault(); host.current?.scrollBy(delta[0], delta[1]); } }}>
  <div className="sw-board-canvas" style={{ width: canvasWidth, height: canvasHeight } as CSSProperties}>
   {slots.filter(slot => !slot.removed).map(slot => {
    const card = buildings[slot.cardID]; const accessible = availableIDs.has(slot.cardID);
    return <button type="button" key={slot.index} className={`sw-slot ${accessible ? 'sw-accessible' : 'sw-covered'} ${selected === slot.cardID ? 'sw-selected' : ''}`} style={{ left: 4 + scale * (slot.x * 50 + 3), top: 4 + scale * ((7 - rows) * ROW_STEP / 2 + slot.row * ROW_STEP), width: cardWidth, height: cardHeight, zIndex: slot.row + 1 } as CSSProperties}
     disabled={!slot.faceUp || !onSelect} aria-label={slot.faceUp ? `${accessible ? '选择' : '查看'}${card?.name ?? '建筑'}` : `未翻面的时代 ${age} 建筑`} onClick={() => onSelect?.(slot.cardID)}>
     <BuildingCard card={card} age={age} back={!slot.faceUp} chainFree={accessible && moves.some(move => move.cardID === slot.cardID && move.mode === 'build' && move.quote.chain)} />
    </button>;
   })}
  </div>
 </div>;
}
