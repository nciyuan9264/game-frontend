import { GameReplayFrame, GameReplayControls } from '@/components/GameUI/GameReplay';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import { ActionButton } from '@/components/GameUI/ActionButton';
import { GameMobileReplayHeading } from '@/components/GameUI/GameMobileTopbar';
import { Feedback } from '@/components/GameUI/Panel';
import type { ForSaleReplaySnapshot } from '@/api/generated/game-platform';
import { useProgressiveReplay } from '@/hooks/useProgressiveReplay';
import { AppShell } from '../components/AppShell';
import {
  Cheque,
  PlayerAvatar,
  PropertyCard,
} from '../components/GamePieces';
import { ForSaleLoading } from '../components/LoadingState';
import { playerLabel, playerName } from '../model/session';
import { chequeMoney } from '../model/types';

const ReplayContent = ({ gameID }: { gameID: number }) => {
  const replay = useProgressiveReplay<ForSaleReplaySnapshot>(gameID, 'forsale');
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
  return <AppShell inMatch hideHeader title="成交回放" profile={replay.profile}>
    <GameReplayFrame gameType="forsale" heading={<GameMobileReplayHeading
        backTo="/game/forsale/me"
        backLabel="返回我的对局"
        kicker="DEAL REPLAY · 房间号"
        title={replay.detail?.game.roomID ?? '对局回放'}
      />} controls={<GameReplayControls index={replay.selectedIndex} total={replay.totalSnapshots} pending={replay.pendingIndex != null} onSelect={select} error={replay.progressError?.message} onRetry={replay.retryProgress} loading={replay.backgroundLoading} loaded={replay.loadedCount} />}><div className="fs-replay">


      {replay.initialLoading && <ForSaleLoading title="正在重建这张拍卖桌。"
        description="载入资产、成交与公开记录" />}
      {replay.initialError && <Feedback error>{replay.initialError}
        <ActionButton onClick={replay.retryInitial}>重试</ActionButton></Feedback>}
      {snapshot && <><section className="fs-replay-meta">
        <span>第 {snapshot.roomData.round} / {snapshot.roomData.totalRounds} 轮</span>
        <span>{event
          ? `${eventActor} · ${event.cmdType}`
          : '初始状态'}</span><span>阶段 {snapshot.roomData.gameStatus}</span>
      </section><div className="fs-replay-layout"><section>
        <div className="fs-replay-market">{snapshot.roomData.propertyMarket.map(value =>
          <PropertyCard key={value} value={value} compact />)}
          {snapshot.roomData.chequeMarket.map((value, index) =>
            <Cheque key={`${value}-${index}`} value={value} />)}</div>
        <div className="fs-replay-players">{snapshot.roomData.playerOrder.map(id => {
          const player = snapshot.roomData.players[id];
          const state = snapshot.playersData[id];
          return <article key={id}><PlayerAvatar
            name={playerName(id, snapshot.roomData.players)} avatar={player?.avatar}
            ai={player?.ai} size={37} /><div><b>{playerLabel(id, snapshot.roomData.players)}</b>
              <small>{state?.coins ?? 0} 枚金币 · {
                chequeMoney((state?.cheques ?? []).reduce(
                  (sum, value) => sum + value, 0,
                ))}</small></div>
            <span>{(state?.properties ?? []).map(value =>
              <i key={value}>{value}</i>)}</span></article>;
        })}</div></section><aside><h2>此刻的全部信息</h2>
          <p>回放展示每一步的权威资产与公开成交；尚未揭晓的暗选仍保持隐藏。</p>
          <dl><dt>当前最高价</dt><dd>{snapshot.roomData.highestBid} 枚</dd>
            <dt>已完成买房</dt><dd>{snapshot.roomData.purchases.length} 轮</dd>
            <dt>已完成卖房</dt><dd>{snapshot.roomData.sales.length} 轮</dd></dl>
        </aside></div></>}
    </div></GameReplayFrame>
  </AppShell>;
};

export default function Replay() {
  const { gameId } = useParams();
  const id = Number(gameId);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return <AppShell title="对局回放"><Feedback error>
      回放编号无效。<Link to="/game/forsale/me">返回我的对局</Link>
    </Feedback></AppShell>;
  }
  return <ReplayContent key={id} gameID={id} />;
}
