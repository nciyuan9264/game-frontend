import { AthletePortrait } from './Artwork';
import { athlete, athleteColor } from '../model/catalog';

export function AthleteDetails({ id }: { id: string }) {
  const a = athlete(id);
  if (!a) return null;
  return <article className="hn-athlete-details"><header style={{ background: athleteColor(id) }}>
    <AthletePortrait id={id} size={96} /><div><small>{a.english} · {a.kind}</small><h3>{a.power}</h3></div>
  </header><div><p>{a.ability}</p><p>{a.detail}</p></div></article>;
}
