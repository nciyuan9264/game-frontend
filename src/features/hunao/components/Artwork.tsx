import { useEffect, useRef, type CSSProperties } from 'react';
import { ArrowRight, Check, Info } from 'lucide-react';
import { athlete, athleteArt, athleteColor } from '../model/catalog';
import { useHunaoEffects } from '../motion/Effects';
export function AthletePortrait({ id, size = 40 }: { id: string; size?: number }) { return <img className="hn-athlete-portrait" src={athleteArt(id)} alt={athlete(id)?.name ?? id} width={size} height={size} />; }
export function AthleteCard({ id, selected, disabled, used, onSelect, onDetail, readonly = false, entranceIndex = 0 }: { id: string; selected?: boolean; disabled?: boolean; used?: boolean; onSelect?: () => void; onDetail?: () => void; readonly?: boolean; entranceIndex?: number }) {
  const a = athlete(id), ref = useRef<HTMLDivElement>(null), effects = useHunaoEffects();
  useEffect(() => { if (selected && ref.current) effects.burst({ element: ref.current, kind: 'select', color: '#a7bd48', count: 20 }); }, [selected, effects]);
  const content = <><div className="hn-athlete-art" ref={ref}><span className="hn-athlete-kind">{used ? '已出场' : a?.kind}</span><img src={athleteArt(id)} alt="" />{selected && <span className="hn-selected-check"><Check size={16} /></span>}</div><div className="hn-athlete-content"><span className="hn-athlete-english">{a?.english}</span><strong>{a?.name}</strong><p>{a?.ability}</p></div></>;
  return <article className="hn-athlete-card" style={{ '--athlete-color': athleteColor(id), '--athlete-enter-delay': `${Math.min(entranceIndex, 8) * 35}ms` } as CSSProperties} data-selected={selected || undefined} data-disabled={disabled || undefined}>
    {readonly ? <div className="hn-athlete-choice">{content}</div> : <button className="hn-athlete-choice" disabled={disabled || !onSelect} aria-pressed={!!selected} onClick={onSelect} aria-label={`选择${a?.name ?? id}`}>{content}</button>}
    {onDetail ? <button className="hn-card-detail" onClick={onDetail} aria-label={`查看${a?.name}能力`}><Info size={15} /><span>{a?.power}</span><ArrowRight size={15} /></button> : <div className="hn-card-detail"><Info size={15} /><span>{a?.power}</span></div>}
  </article>;
}
