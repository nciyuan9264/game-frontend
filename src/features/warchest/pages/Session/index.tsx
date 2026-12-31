import { GameSessionRecovery, GameSessionReconnectState } from '@/components/GameUI/GameSessionRecovery';
import { GameSessionTerminal } from '@/components/GameUI/GameSessionTerminal';
import { useCallback } from 'react';
import { Swords } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { getProfile } from '@/features/game-core/api/auth';
import { useStartNextMatch } from '@/features/game-core/hooks/useStartNextMatch';
import {
  describeSessionConnectionFailure,
  describeSessionTargetFailure,
} from '@/features/game-core/model/sessionTarget';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { lookupWarChestRoom } from '../../api/room';
import { Shell, Loading } from '../../components/Shell';
import { useWarChestLeave } from '../../hooks/useWarChestLeave';
import { useWarChestSession } from '../../hooks/useWarChestSession';
import { toBattleGame } from '../../selectors';
import { Modal } from '../../visuals';
import { Battle } from '../Battle';
import { Room } from '../Room';

function ExitState({
  title,
  message,
  onLeave,
  onRetry,
}: {
  title: string;
  message: string;
  onLeave: () => void;
  onRetry?: () => void;
}) {
  return <GameSessionTerminal title={title} message={message} onLeave={onLeave} onRetry={onRetry} icon={Swords} />;
}

function Session({ roomID }: { roomID: string }) {
  const loadTarget = useCallback(async () => {
    const profile = await getProfile();
    if (!roomID) return { profile, room: undefined, matchID: '' };
    const room = await lookupWarChestRoom(roomID);
    if (!room.currentMatchID) throw new Error('当前房间没有可连接的对局');
    return { profile, room, matchID: room.currentMatchID };
  }, [roomID]);
  const target = useAsyncResource(loadTarget);
  const targetFailure = describeSessionTargetFailure(target.failure, target.error);
  const nextMatch = useStartNextMatch('warchest', roomID);
  const matchID = nextMatch.matchID || target.data?.matchID || '';
  const session = useWarChestSession(roomID, matchID, nextMatch.adoptMatch);
  const leave = useWarChestLeave(session.connection.close);
  const { connection, snapshot } = session;
  const connectionFailure = describeSessionConnectionFailure(connection.fatalCode, connection.fatal);
  const profile = target.data?.profile;
  const initialLoading = target.loading && !target.data
    || !!roomID && !!matchID && !snapshot
      && (connection.status === 'connecting' || connection.status === 'reconnecting');

  if (connection.fatal) return <Shell inMatch title={connectionFailure.title} profile={profile}><ExitState title={connectionFailure.title} message={connectionFailure.message} onLeave={leave.confirm} /></Shell>;
  if (target.data && !snapshot && connection.status === 'disconnected') return <Shell inMatch title="连接暂时中断" profile={profile}><GameSessionReconnectState onRetry={connection.retry} onLeave={leave.confirm} /></Shell>;
  if (initialLoading) return <div className="warchest-root">
    <Loading text="正在进入战争之匣。" />
  </div>;
  if (!target.data) return <Shell inMatch title="对局验证失败" profile={profile}>
    <ExitState title={targetFailure.title}
      message={targetFailure.message}
      onRetry={targetFailure.terminal ? undefined : target.retry}
      onLeave={leave.confirm} />
  </Shell>;
  if (!roomID) return <Shell inMatch title="对局链接无效" profile={profile}>
    <ExitState title="对局链接无效" message="链接缺少房间号，请返回大厅重新进入。"
      onLeave={leave.confirm} />
  </Shell>;


  const connectionNotice = connection.status !== 'connected'
    ? connection.status === 'reconnecting'
      ? `正在恢复连接（${connection.attempt} / 5），当前战场保持只读`
      : '连接暂时中断，当前战场保持只读'
    : session.feedback || nextMatch.error || undefined;

  return <>
    {snapshot?.type === 'MATCH_SYNC' && <Shell inMatch title="备战房间" profile={profile}>
      <GameSessionRecovery connection={connection} feedback={session.feedback || nextMatch.error} />
      <Room session={session} data={snapshot}
        onLeave={leave.request} />
    </Shell>}
    {snapshot?.type === 'ROOM_SYNC' && <Battle
      game={toBattleGame(snapshot)} matchID={snapshot.matchID} roomID={roomID}
      roomName={roomID}
      interactive
      commandPending={!!session.pending}
      connectionNotice={connectionNotice}
      recovery={<GameSessionRecovery connection={connection} feedback={session.feedback || nextMatch.error} />}
      onAction={actionID => session.submit('game_play_action', { actionID })}
      onResign={() => session.submit('game_resign')}
      onLeave={leave.request}
      canRematch={snapshot.ownerID === snapshot.playerId}
      onRematch={() => { void nextMatch.start(); }}
      rematchPending={nextMatch.pending} rematchDisabled={connection.status !== 'connected'} />}
    {!connection.fatal && leave.visible && <div className="warchest-root warchest-modal-root"><Modal
      title={snapshot?.type === 'ROOM_SYNC' ? '暂时收起战旗？' : '离开当前房间？'}
      eyebrow="LEAVE THE FIELD" onClose={leave.cancel}
      footer={<><button className="button secondary" type="button" onClick={leave.cancel}>继续留下</button>
        <button className="button primary" type="button" onClick={leave.confirm}>确认离开</button></>}>
      <p>{snapshot?.type === 'ROOM_SYNC' && snapshot.roomData.gameStatus !== 'end'
        ? '离开后会标记为离线；仍可使用原房间链接重连并恢复服务端最新局面。'
        : '离开后将返回大厅；准备阶段的真人席位会被释放。'}</p>
    </Modal></div>}
  </>;
}

export default function WarChestSessionPage() {
  const [params] = useSearchParams();
  const roomID = params.get('roomID') ?? '';
  return <Session key={roomID} roomID={roomID} />;
}
