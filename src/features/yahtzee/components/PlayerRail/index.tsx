import { GameHorizontalRail } from '@/components/GameUI/GameHorizontalRail';
import { PlayerAvatar } from '../AppShell';
import { ScoreNumber } from '../PlayEffects/ScoreNumber';
import type { ScoreEvent } from '../PlayEffects/events';

export interface YahtzeeRailPlayer {
  id: string;
  name: string;
  avatar?: string;
  ai?: boolean;
  total: number;
  filled: number;
}

export function PlayerRail({ players, ownID, currentID, density, reduced, onOpen, scoreEvent }: {
  players: readonly YahtzeeRailPlayer[];
  ownID: string;
  currentID: string;
  density: 'tall' | 'regular' | 'compact';
  reduced: boolean;
  onOpen: (id: string) => void;
  scoreEvent?: ScoreEvent;
}) {
  return <div className="yz-player-section" data-game-match-body data-yz-player-count={players.length}>
    <GameHorizontalRail name="yahtzee-players" label="玩家列表，可左右滑动" activeID={currentID}
      itemIDs={players.map(player => player.id)} itemAttribute="data-yz-player" reduced={reduced}
      className="yz-player-rail-wrap" railClassName="yz-players" fadeClassName="yz-player-fade"
      railAttributes={{ 'data-yz-player-rail': true, 'data-yz-player-count': players.length }} scrollableAttribute="data-yz-scrollable">
        {players.map(player => <button key={player.id} type="button" data-yz-player={player.id} data-yz-score-pulse={scoreEvent?.playerID === player.id ? scoreEvent.key : undefined} className={player.id === currentID ? 'yz-current' : ''}
          aria-current={player.id === currentID ? 'true' : undefined} aria-label={`查看玩家 ${player.name}`} onClick={() => onOpen(player.id)}>
          <span className="yz-player-top"><PlayerAvatar name={player.name} avatar={player.avatar} ai={player.ai} size={density === 'tall' ? 28 : 24} />
            <b title={player.name}>{player.name}</b>{player.id === ownID ? <em>你</em> : player.ai ? <em>AI</em> : null}</span>
          <span className="yz-player-bottom"><strong className="yz-player-score" aria-label={`${player.total}分`}><ScoreNumber value={player.total} event={scoreEvent?.playerID === player.id ? scoreEvent : undefined} reduced={reduced} /><small>分</small></strong>
            {player.id === currentID ? <small className="yz-player-acting">当前回合</small> : <small>{player.filled}/13 项</small>}</span>
          {players.length === 1 && <span className="yz-solo-mark">单人挑战</span>}
        </button>)}
    </GameHorizontalRail>
  </div>;
}
