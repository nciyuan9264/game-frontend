import { GameHorizontalRail } from '@/components/GameUI/GameHorizontalRail';
import { PlayerAvatar } from '../AppShell';
import { MotionNumber } from '../PlayMotion';
import { playerName, type GameSnapshot } from '../../model/session';
import { playerRoundScore, signedScore } from '../../model/roundScore';

export function PlayerStrip({ data, compact, reduced, onOpen, activePlayer }: { data: GameSnapshot; compact: boolean; reduced: boolean; onOpen: (id: string) => void; activePlayer?: string }) {
  const d = data.roomData;
  const currentPlayer = activePlayer ?? d.currentPlayer;
  return <div className={`az-player-rail ${compact ? 'az-player-rail-compact' : ''}`} data-game-match-peer>
    <GameHorizontalRail name="azul-players" label="玩家列表，可左右滑动" activeID={currentPlayer}
      itemIDs={d.playerOrder} itemAttribute="data-azul-player" reduced={reduced} railClassName="az-player-strip">
      {d.playerOrder.map(id => {
        const name = playerName(id, d.players), score = playerRoundScore(d, id);
        return <button key={id} type="button" data-azul-player={id} className={id === currentPlayer ? 'az-current' : ''}
          aria-current={id === currentPlayer ? 'true' : undefined} aria-label={`查看${name}的墙面`} onClick={() => onOpen(id)}>
          <PlayerAvatar name={name} avatar={d.players[id]?.avatar} ai={d.players[id]?.ai} size={compact ? 24 : 28} />
          <span className="az-player-identity" title={`${name}${id === data.playerId ? ' · 你' : ''}`}>{name}{id === data.playerId && ' · 你'}
            <small>{score ? `${score.estimated ? '预计' : '本轮'} ${signedScore(score.delta)}` : id === d.currentPlayer ? '正在选砖' : '同桌工匠'}</small>
          </span>
          <b className="az-player-score" data-azul-score-player={id}><MotionNumber value={data.playerData[id]?.score ?? 0} identity={id} /> 分</b>
        </button>;
      })}
    </GameHorizontalRail>
  </div>;
}
