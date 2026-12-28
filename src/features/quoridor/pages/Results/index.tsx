import { Flag, Check } from 'lucide-react';
import {
  GameFinalResult,
  GameFinalResultActions,
  GameFinalResultHero,
  GameFinalResultStandings,
  GameFinalResultStats,
} from '@/components/GameUI/GameFinalResult';
import { ResultShareAction } from '@/features/game-core/result-share/ResultShareAction';
import { PlayerAvatar } from '../../components/AppShell';
import { JourneyResultArtwork } from '../../components/Artwork/JourneyResultArtwork';
import { colorName, sideName } from '../../model/board';
import { playerName, type GameSnapshot } from '../../model/session';
import { playerForSide } from '../../model/selectors';
import type { Side } from '../../model/types';
import styles from './index.module.less';

export function Results({
  data,
  onViewBoard,
  onLeave,
  onRestart,
  restarting = false,
  readOnly = false,
}: {
  data: GameSnapshot;
  onViewBoard: () => void;
  onLeave?: () => void;
  onRestart?: () => Promise<boolean>;
  restarting?: boolean;
  readOnly?: boolean;
}) {
  const winnerSide = data.result?.winnerSide
    ?? data.playerData[data.result?.winnerID ?? '']?.side
    ?? 'south';
  const winnerID = data.result?.winnerID ?? playerForSide(data, winnerSide);
  const resigned = data.result?.reason.includes('认输') ?? false;
  const players = (['south', 'north'] as Side[]).map(side => {
    const id = playerForSide(data, side);
    const player = data.roomData.players[id];
    const name = playerName(id, data.roomData.players);
    return {
      id,
      name,
      avatar: <PlayerAvatar name={name} avatar={player?.avatar} ai={player?.ai} size={37} />,
      badge: player?.ai ? 'AI' : undefined,
      self: id === data.playerId,
      rank: id === winnerID ? 1 : 2,
      winner: id === winnerID,
      value: id === winnerID ? '胜' : '负',
      detail: <><i className={side === 'south' ? styles.south : styles.north} aria-hidden="true" />
        {colorName(side)} · {sideName(side)}</>,
    };
  }).sort((a, b) => Number(b.winner) - Number(a.winner));
  const stats = [
    { value: data.result?.turnCount ?? data.roomData.moveLog.length, label: '行动回合' },
    { value: data.result?.placedWallCount ?? data.roomData.walls.length, label: '盘上围墙' },
    { value: data.roomData.wallStock[winnerSide], label: '胜方余墙' },
  ];

  return <GameFinalResult
    presentation="standard"
    variant="quiet"
    className={styles.theme}
    testId="result-page"
    mobileInset="self"
    heading="对局结算"
    headerActions={!readOnly && <ResultShareAction
      gameType="quoridor" matchID={data.matchID} presentation="icon" />}
    hero={<GameFinalResultHero kicker="THE END OF A JOURNEY"
      title={<>这一程，<br />落定于此<span>。</span></>}
      description="胜负有时，棋路未完。" />}
    heroDecoration={<JourneyResultArtwork />}
    standings={<GameFinalResultStandings variant="quiet" title="本局结果" players={players} status={<>
      {resigned ? <Flag size={13} aria-hidden="true" /> : <Check size={13} aria-hidden="true" />}
      {resigned ? '认输结束' : '抵达目标行'}
    </>} />}
    summary={<GameFinalResultStats items={stats}
      note="胜负取决于抵达顺序，不取决于余墙数量。" />}
    actions={readOnly
      ? <GameFinalResultActions variant="quiet" mode="replay"
          onViewBoard={onViewBoard} viewBoardLabel="回到回放棋盘" />
      : <GameFinalResultActions variant="quiet" mode="live"
          share={{ gameType: 'quoridor', matchID: data.matchID }}
          onViewBoard={onViewBoard} viewBoardLabel="回看棋盘"
          onLeave={onLeave ?? onViewBoard}
          canRestart={data.ownerID === data.playerId} onRestart={onRestart}
          restartPending={restarting} />}
  />;
}
