import { GameReplayFrame, GameReplayControls } from '@/components/GameUI/GameReplay';
import { useEffect, useState, type CSSProperties } from 'react';
import { Link, useParams } from 'react-router-dom';

import { ActionButton } from '@/components/GameUI/ActionButton';
import { GameMobileReplayHeading } from '@/components/GameUI/GameMobileTopbar';
import { Feedback } from '@/components/GameUI/Panel';
import type { CantStopSnapshot } from '@/features/game-core/model/history';
import { useProgressiveReplay } from '@/hooks/useProgressiveReplay';
import { AppShell, Bull, PlayerAvatar } from '../../components/AppShell';
import { CantStopLoading } from '../../components/LoadingState';
import {
  COLUMNS,
  actionSummary,
  columnHeight,
  ownerAt,
  playerColor,
  playerSymbol,
  progressAt,
  savedProgress,
  savedStepCount,
} from '../../model/board';
import { playerLabel, playerName } from '../../model/session';

function ReplayBoard({ snapshot }: { snapshot: CantStopSnapshot }) {
  const activeID = snapshot.roomData.currentPlayer || snapshot.roomData.playerOrder[0];
  const activeSeat = snapshot.roomData.players[activeID]?.seatIndex ?? 0;
  const activeSaved = savedProgress(snapshot.playersData[activeID]);
  return <section className="cs-route-board compact">
    <header><span>REPLAY TRAILS</span><span>服务端快照</span></header>
    <div className="cs-columns">{COLUMNS.map(column => {
      const owner = ownerAt(snapshot.roomData.claimedBy, column);
      const ownerSeat = snapshot.roomData.players[owner]?.seatIndex ?? activeSeat;
      const runner = progressAt(snapshot.roomData.runners, column);
      const style = {
        '--player': owner ? playerColor(ownerSeat) : playerColor(activeSeat),
      } as CSSProperties;
      return <div className={`cs-column ${runner ? 'active' : ''} ${owner ? 'closed' : ''}`}
        key={column} style={style}>
        <div className="cs-column-cells"><div className="cs-summit">
          {owner ? <Bull size={15} /> : <span />}
          {owner && <span>{playerSymbol(ownerSeat)}</span>}</div>
          {Array.from({ length: columnHeight(column) }, (_, index) =>
            columnHeight(column) - index).map(step => <div key={step}
            className={`cs-step ${runner && step <= runner && step > progressAt(activeSaved, column) ? 'temporary' : ''}`}>
            <span className="cs-saved-pins">{snapshot.roomData.playerOrder.map(playerID => {
              const seat = snapshot.roomData.players[playerID]?.seatIndex ?? 0;
              return progressAt(savedProgress(snapshot.playersData[playerID]), column) === step
                ? <i key={playerID} style={{ background: playerColor(seat) }}>
                  {playerSymbol(seat)}</i>
                : null;
            })}</span>
            {runner === step && <span className="cs-runner">▲</span>}
          </div>)}</div>
        <b>{column}</b><small>{owner ? '已占领' : `${columnHeight(column)} 阶`}</small>
      </div>;
    })}</div>
  </section>;
}

function ReplayContent({ gameID }: { gameID: number }) {
  const replay = useProgressiveReplay<CantStopSnapshot>(gameID, 'cantstop');
  const [, setPreviewIndex] = useState(0);
  const snapshot = replay.currentSnapshot;
  useEffect(() => {
    if (replay.pendingIndex == null) setPreviewIndex(replay.selectedIndex);
  }, [replay.pendingIndex, replay.selectedIndex]);
  const select = (index: number) => {
    setPreviewIndex(index);
    replay.selectIndex(index);
  };
  const event = snapshot?.currentEvent;
  const eventActor = event
    ? snapshot?.roomData.players[event.playerID]
      ? playerLabel(event.playerID, snapshot.roomData.players)
      : event.displayName || `玩家 ${event.playerID}`
    : '';

  return <AppShell inMatch hideHeader title="全知回放" profile={replay.profile}>
    <GameReplayFrame gameType="cantstop" heading={<GameMobileReplayHeading
        backTo="/game/cantstop/me"
        backLabel="返回我的牌局"
        kicker="OMNISCIENT REPLAY · 房间号"
        title={replay.detail?.game.roomID ?? '对局回放'}
      />} controls={<GameReplayControls index={replay.selectedIndex} total={replay.totalSnapshots} pending={replay.pendingIndex != null} onSelect={select} error={replay.progressError?.message} onRetry={replay.retryProgress} loading={replay.backgroundLoading} loaded={replay.loadedCount} />}><div className="cs-replay">


      {replay.initialLoading && <CantStopLoading title="正在重建这座山。"
        description="载入路线进度、骰子与回合记录" />}
      {replay.initialError && <Feedback error>{replay.initialError}
        <ActionButton onClick={replay.retryInitial}>重试</ActionButton></Feedback>}
      {snapshot && <><section className="cs-replay-meta">
        <span>回合 {snapshot.roomData.turnNumber}</span>
        <span>第 {snapshot.roomData.rollNumber} 掷</span>
        <span>{event ? `${eventActor} · ${event.cmdType}` : '初始状态'}</span>
        <span>阶段 {snapshot.roomData.gameStatus}</span></section>
        <div className="cs-replay-layout"><section className="cs-replay-main">
          <div className="cs-replay-players">{snapshot.roomData.playerOrder.map(id => {
            const player = snapshot.roomData.players[id];
            const state = snapshot.playersData[id];
            return <article key={id}>
              <PlayerAvatar name={playerName(id, snapshot.roomData.players)}
                avatar={player?.avatar} ai={player?.ai} size={36} />
              <div><b>{playerLabel(id, snapshot.roomData.players)}</b>
                <small>{state?.claimedColumns?.length ?? 0} 条路线 · {savedStepCount(state)} 步</small></div>
              <strong>{state?.claimedColumns?.join(' / ') || '—'}</strong>
            </article>;
          })}</div>
          <ReplayBoard snapshot={snapshot} />
        </section><aside className="cs-replay-side"><Bull size={28} />
          <h2>此刻的权威状态</h2>
          <p>回放直接读取服务端快照，不在浏览器重演骰子或路线推进。</p>
          <dl><dt>当前玩家</dt><dd>{playerLabel(snapshot.roomData.currentPlayer, snapshot.roomData.players)}</dd>
            <dt>当前序号</dt><dd>{snapshot.seq}</dd>
            <dt>总事件</dt><dd>{snapshot.totalEvents}</dd></dl>
          {snapshot.roomData.lastAction && <div className="cs-replay-resolution"><b>最近行动</b>
            <span>{actionSummary(snapshot.roomData.lastAction, id =>
              playerLabel(id, snapshot.roomData.players))}</span></div>}
        </aside></div>
        </>}
      {!replay.initialLoading && replay.detail && !replay.totalSnapshots && <Feedback>此对局暂无可用快照。</Feedback>}
    </div></GameReplayFrame>
  </AppShell>;
}

export default function Replay() {
  const { gameId } = useParams();
  const id = Number(gameId);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return <AppShell title="对局回放"><Feedback error>
      回放编号无效。<Link to="/game/cantstop/me">返回我的牌局</Link>
    </Feedback></AppShell>;
  }
  return <ReplayContent key={id} gameID={id} />;
}
