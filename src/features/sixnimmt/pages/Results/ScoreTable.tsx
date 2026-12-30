import { PlayerAvatar } from '../../components/AppShell';
import '../../styles/score-table.css';

export interface ScoreTablePlayer {
  id: string; rank: number; name: string; avatar?: string; ai?: boolean;
  roundPenalty: number; totalPenalty: number; self?: boolean; detail?: string;
}

export function ScoreTable({ players, label, variant = 'round' }: { players: ScoreTablePlayer[]; label: string; variant?: 'round' | 'final' }) {
  return <div className="sn-score-table sn-round-scores" role="table" aria-label={label} data-score-table-variant={variant}>
    <div role="row" className="sn-round-score-head">
      <span role="columnheader" aria-colspan={2}>排名 / 玩家</span><span role="columnheader">本局</span><span role="columnheader">累计</span>
    </div>
    {players.map(player => <div role="row" className="sn-round-score-row" key={player.id} data-self={player.self || undefined}>
      <span role="cell" className="sn-round-rank">#{player.rank}</span>
      <span role="cell" className="sn-score-identity">
        <PlayerAvatar name={player.name} avatar={player.avatar} ai={player.ai} size={32} />
        <span className="sn-score-name"><span className="sn-round-player"><b title={player.name}>{player.name}</b>{player.ai && <small className="sn-score-ai">AI</small>}{player.self && <small>你</small>}</span>
          {(player.detail || variant === 'final') && <small className="sn-score-detail" title={player.detail} aria-hidden={!player.detail || undefined}>{player.detail}</small>}
        </span>
      </span>
      <span role="cell" className="sn-round-penalty">+{player.roundPenalty}</span>
      <strong role="cell" className="sn-round-total">{player.totalPenalty}</strong>
    </div>)}
  </div>;
}
