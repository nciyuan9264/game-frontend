import type { CSSProperties } from 'react';
import type { SevenWondersSlot } from '@/api/generated/game-platform';
import { buildings } from '../../model/catalog';
import { BuildingCard } from '../Artwork';
export function Board({ slots, age, selected, onSelect }: { slots: SevenWondersSlot[]; age: number; selected?: string; onSelect?: (id: string) => void }) {
 const rows = age === 3 ? 7 : 5; const total = (rows - 1) * 52 + 154;
 return <div className="sw-board" style={{ aspectRatio: `600 / ${total}` }} aria-label={`时代 ${age} 公共牌阵`}>{slots.filter(s => !s.removed).map(slot => {
  const card = buildings[slot.cardID]; const available = slot.covers.every(index => slots[index]?.removed);
  return <button type="button" key={slot.index} className={`sw-slot ${available ? 'sw-accessible' : 'sw-covered'} ${selected === slot.cardID && 'sw-selected'}`} style={{ left: `${slot.x / 12 * 100}%`, top: `${slot.row * 52 / total * 100}%`, zIndex: slot.row + 1 } as CSSProperties} disabled={!slot.faceUp || !onSelect} aria-label={slot.faceUp ? `${available ? '选择' : '查看'}${card?.name ?? '建筑'}` : `未翻面的时代 ${age} 建筑`} onClick={() => onSelect?.(slot.cardID)}><BuildingCard card={card} age={age} back={!slot.faceUp} /></button>;
 })}</div>;
}
