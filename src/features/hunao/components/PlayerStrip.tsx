import { GameHorizontalRail } from '@/components/GameUI/GameHorizontalRail';
import { Avatar } from './Shell';
import { ScoreCount } from '../motion/Ceremony';
import { playerColor } from '../model/catalog';
import { playerName, type GameSnapshot } from '../model/session';
import type { HunaoRacer } from '@/api/generated/game-platform';

export function PlayerStrip({ data, racers, reduced, onOpen, presentation = 'cards' }: {
  data: GameSnapshot; racers: HunaoRacer[]; reduced: boolean; onOpen: (id: string) => void; presentation?: 'cards' | 'track';
}) {
  const d = data.roomData;
  return <GameHorizontalRail name="hunao-players" label={presentation === 'track' ? '编号与参赛者对应关系，可左右滑动' : '参赛者积分，可左右滑动'} activeID={d.currentPlayer}
    itemIDs={d.playerOrder} itemAttribute="data-hunao-player" reduced={reduced} className={`hn-player-rail${presentation === 'track' ? ' hn-track-player-rail' : ''}`} railClassName="hn-player-strip">
    {d.playerOrder.map((id, index) => {
      const shown = racers.find(r => r.player === index), latest = d.race?.racers.find(r => r.player === index);
      const score = Math.max(0, data.playerData[id].score - (latest?.points ?? 0) + (shown?.points ?? 0));
      const name = playerName(id, d.players), current = d.currentPlayer === id;
      return <button key={id} data-hunao-player={id} data-current={current || undefined} aria-current={current ? 'true' : undefined}
        aria-label={`查看${name}的选手`} onClick={() => onOpen(id)} style={{ borderLeftColor: playerColor(index) }}>
        <Avatar name={name} avatar={d.players[id].avatar} ai={d.players[id].ai} size={28} />
        {presentation === 'track' && <span className="hn-player-index" style={{ color: playerColor(index) }}>{index + 1}</span>}
        <span className="hn-player-identity"><span title={name}>{presentation === 'track' && id === data.playerId ? <><span className="hn-player-full-name">{name} · 你</span><span className="hn-player-short-name">你</span></> : <>{name}{presentation === 'cards' && id === data.playerId && ' · 你'}</>}</span>
          {presentation === 'cards' && <small>{d.gameStatus === 'race-result' ? `本场 +${data.playerData[id].roundScores.at(-1) ?? 0}` : current ? '正在行动' : `选手 ${index + 1}`}</small>}</span>
        {presentation === 'cards' && <b><ScoreCount value={score} reduced={reduced} /> 分</b>}
      </button>;
    })}
  </GameHorizontalRail>;
}
