import type { CSSProperties } from 'react';
import { Flag, Star } from 'lucide-react';
import type { HunaoRace } from '@/api/generated/game-platform';
import { athlete, athleteArt, wildTiles } from '../model/catalog';
import hero from '../assets/hero.webp';
function placement(index: number): CSSProperties {
  let column: number, row: number;
  if (index < 9) { column = index + 1; row = 1; }
  else if (index < 15) { column = 9; row = index - 7; }
  else if (index < 24) { column = 24 - index; row = 8; }
  else { column = 1; row = 31 - index; }
  const snakeRow = Math.floor(index / 6), snakeColumn = snakeRow % 2 ? 6 - index % 6 : index % 6 + 1;
  return { '--ring-column': column, '--ring-row': row, '--snake-column': snakeColumn, '--snake-row': snakeRow + 1 } as CSSProperties;
}
export function Track({ race, onTile }: { race: HunaoRace; onTile?: (position: number) => void }) {
  return <section className="hn-track" aria-label="完整竞速赛道" data-hunao-track>
    <header><button onClick={() => onTile?.(0)} disabled={!onTile}><Flag size={16} />起点 · {race.racers.filter(r => r.pos === 0 && !r.eliminated).length} 名选手</button><span>{race.wild ? '狂野赛道' : '温和赛道'} · 终点 30</span></header>
    <div className="hn-track-grid">
      <div className="hn-track-center"><img src={hero} alt="" /><p>怪队友俱乐部</p><span>WEIRD TEAM, GREAT RACE</span></div>
      {Array.from({ length: 30 }, (_, index) => { const position = index + 1, tile = race.wild ? wildTiles[position] : undefined, racers = race.racers.filter(r => r.pos === position && !r.eliminated); return <button className="hn-track-tile" key={position} style={placement(index)} data-kind={tile?.kind} data-position={position} aria-label={`${position === 30 ? '终点' : `${position} 格`}${tile ? ` · ${tile.kind === 'star' ? '星格' : tile.kind === 'trip' ? '绊倒' : `移动 ${tile.value} 格`}` : ''} · ${racers.length} 名选手`} disabled={!onTile} onClick={() => onTile?.(position)}><span className="hn-tile-number">{position === 30 ? <Flag size={14} /> : position}</span>{tile && <span className="hn-tile-effect">{tile.kind === 'star' ? <Star size={12} /> : tile.kind === 'trip' ? '倒' : `${tile.value > 0 ? '+' : ''}${tile.value}`}</span>}<span className="hn-tile-racers">{racers.slice(0, 2).map(r => <img key={r.player} src={athleteArt(r.id)} alt={athlete(r.id)?.name} data-tripped={r.tripped || undefined} />)}{racers.length > 1 && <b title={`同格 ${racers.length} 名选手`}>{racers.length}</b>}</span></button>; })}
    </div>
  </section>;
}
