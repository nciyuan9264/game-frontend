import { athlete, athleteArt } from '../model/catalog';
export function AthletePortrait({ id, size = 40 }: { id: string; size?: number }) { return <img className="hn-athlete-portrait" src={athleteArt(id)} alt={athlete(id)?.name ?? id} width={size} height={size} />; }
export function AthleteCard({ id, selected, disabled, onSelect, onDetail }: { id: string; selected?: boolean; disabled?: boolean; onSelect?: () => void; onDetail?: () => void }) {
  const a = athlete(id);
  return <article className="hn-athlete-card" data-selected={selected || undefined} data-disabled={disabled || undefined}>
    <button className="hn-athlete-choice" disabled={disabled || !onSelect} aria-pressed={selected} onClick={onSelect} aria-label={`选择${a?.name ?? id}`}><AthletePortrait id={id} size={72} /><strong>{a?.name}</strong><span>{a?.power}</span></button>
    <button className="hn-card-detail" onClick={onDetail} aria-label={`查看${a?.name}能力`}>查看能力</button>
  </article>;
}
