import { ArrowLeft, ArrowRight, Clock3, Eye } from 'lucide-react';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { GameFinalResult, GameFinalResultHero } from '@/components/GameUI/GameFinalResult';
import { Bull, PlayerAvatar } from '../../components/AppShell';
import { playerName, type GameSnapshot } from '../../model/session';
import '../../styles/round-summary.css';

export function RoundSummary({ data, countdown, enabled, onExit, onReview, onNextRound }: {
  data: GameSnapshot; countdown: string; enabled: boolean;
  onExit: () => void; onReview: () => void; onNextRound: () => void;
}) {
  const round = data.roomData.roundResult;
  const total = (id: string) => round?.totalPenalties[id] ?? data.playerData[id]?.totalPenalty ?? 0;
  const penalty = (id: string) => round?.roundPenalties[id] ?? data.playerData[id]?.roundPenalty ?? 0;
  const ranked = [...data.roomData.playerOrder].sort((a, b) => total(a) - total(b)
    || (data.roomData.players[a]?.seatIndex ?? 0) - (data.roomData.players[b]?.seatIndex ?? 0));
  const rank = (id: string) => 1 + ranked.filter(other => total(other) < total(id)).length;
  const owner = data.ownerID === data.playerId;

  return <div className="sn-results sn-round-summary" data-testid="sixnimmt-round-summary">
    <GameFinalResult presentation="standard" mobileInset="self"
      hero={<>
        <GameFinalResultHero mark={<Bull size={32} />} kicker="10 轮已完成" title={'第 ' + data.roomData.roundNo + ' 局小结'} />
        <dl className="sn-round-self" aria-label="你的本局数据">
          <div><dt>本局牛头</dt><dd>+{penalty(data.playerId)}</dd></div>
          <div><dt>累计牛头</dt><dd>{total(data.playerId)}</dd></div>
          <div><dt>当前排名</dt><dd>#{rank(data.playerId)}</dd></div>
        </dl>
      </>}
      standings={<>
        <header className="sn-round-board-heading"><h2>累计记分板</h2><span><Bull size={12} />越少越好</span></header>
        <div className="sn-round-scores" role="table" aria-label="本局计分表">
          <div role="row" className="sn-round-score-head"><span role="columnheader">排名 / 玩家</span><span role="columnheader">本局</span><span role="columnheader">累计</span></div>
          {ranked.map(id => {
            const player = data.roomData.players[id], name = playerName(id, data.roomData.players);
            return <div role="row" className="sn-round-score-row" key={id} data-self={id === data.playerId || undefined}>
              <span role="cell" className="sn-round-rank">#{rank(id)}</span>
              <span role="cell"><PlayerAvatar name={name} avatar={player?.avatar} ai={player?.ai} size={32} /></span>
              <span role="cell" className="sn-round-player"><b title={name}>{name}</b>{id === data.playerId && <small>你</small>}</span>
              <span role="cell" className="sn-round-penalty">+{penalty(id)}</span>
              <strong role="cell" className="sn-round-total">{total(id)}</strong>
            </div>;
          })}
        </div>
      </>}
      actions={<div className="sn-round-footer">
        <p className="sn-round-countdown"><Clock3 size={16} /><span>{countdown ? <><b>{countdown}</b> 后自动进入下一局</> : '即将进入下一局'}</span></p>
        {owner && <ActionButton variant="primary" disabled={!enabled} onClick={onNextRound}>继续下一局<ArrowRight size={16} /></ActionButton>}
        <div className="sn-round-secondary"><ActionButton onClick={onReview}><Eye size={16} />查看本局牌桌</ActionButton><ActionButton onClick={onExit}><ArrowLeft size={16} />回到大厅</ActionButton></div>
      </div>} />
  </div>;
}
