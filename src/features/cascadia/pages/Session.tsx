import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { GameSessionTerminal } from '@/components/GameUI/GameSessionTerminal';
import { GameSessionRecovery, GameSessionReconnectState } from '@/components/GameUI/GameSessionRecovery';
import { getProfile } from '@/features/game-core/api/auth';
import { useGameLeave } from '@/features/game-core/hooks/useGameLeave';
import { useStartNextMatch } from '@/features/game-core/hooks/useStartNextMatch';
import { describeSessionConnectionFailure, describeSessionTargetFailure } from '@/features/game-core/model/sessionTarget';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { lookupCascadiaRoom } from '../api/room';
import { AppShell, Dialog, Loading } from '../components/Shell';
import { useCascadiaSession } from '../hooks/useCascadiaSession';
import { Play } from './Play';
import { Room } from './Room';
function Session({ roomID }: { roomID: string }) {
  const load = useCallback(async () => {
    const profile = await getProfile(); if (!roomID) return {profile, room:undefined, matchID:''};
    const room = await lookupCascadiaRoom(roomID); if (!room.currentMatchID) throw new Error('当前房间没有可连接的对局');
    return { profile, room, matchID: room.currentMatchID };
  }, [roomID]);
  const target = useAsyncResource(load); const next = useStartNextMatch('cascadia', roomID);
  const session = useCascadiaSession(roomID, next.matchID || target.data?.matchID || '', next.adoptMatch);
  const leave = useGameLeave(session.connection.close, '/game/cascadia');
  const snapshot = session.snapshot; const failure = describeSessionTargetFailure(target.failure, target.error);
  const connectionFailure = describeSessionConnectionFailure(session.connection.fatalCode, session.connection.fatal);
  if (session.connection.fatal) return <AppShell title={connectionFailure.title} inMatch hideHeader profile={target.data?.profile}><GameSessionTerminal title={connectionFailure.title} message={connectionFailure.message} onLeave={leave.confirm} /></AppShell>;
  if (target.loading && !target.data) return <Loading fullScreen />;
  if (!target.data) return <AppShell title={failure.title} inMatch hideHeader><GameSessionTerminal title={failure.title} message={failure.message} onLeave={leave.confirm} onRetry={failure.terminal ? undefined : target.retry} /></AppShell>;
  if (!roomID) return <AppShell title="对局链接无效" inMatch hideHeader profile={target.data.profile}><GameSessionTerminal title="对局链接无效" message="链接缺少房间号，请返回大厅重新进入。" onLeave={leave.confirm} /></AppShell>;
  if (!snapshot && session.connection.status === 'disconnected') return <AppShell title="连接暂时中断" inMatch hideHeader profile={target.data.profile}><GameSessionReconnectState onRetry={session.connection.retry} onLeave={leave.confirm} /></AppShell>;
  if (!snapshot) return <Loading fullScreen />;
  return <AppShell title={snapshot?.type === 'MATCH_SYNC' ? '旅程准备' : '山野之中'} inMatch hideHeader={snapshot?.type === 'ROOM_SYNC'} profile={target.data?.profile}>
    <GameSessionRecovery connection={session.connection} feedback={snapshot.type === 'MATCH_SYNC' ? session.feedback || next.error : next.error} />
    {snapshot && !session.connection.fatal && (snapshot.type === 'MATCH_SYNC' ? <Room data={snapshot} session={session} onLeave={leave.request} /> : snapshot.roomData.gameStatus === 'waiting' ? <Loading title="同行者正在进入山野。" /> : <Play data={snapshot} session={session} onLeave={leave.request} onRestart={() => void next.start()} restartPending={next.pending} restartError={next.error} />)}
    {leave.visible && <Dialog title="暂时离开这段旅程？" onClose={leave.cancel} footer={<><ActionButton onClick={leave.cancel}>继续留下</ActionButton><ActionButton variant="danger" onClick={leave.confirm}>离开旅程</ActionButton></>}><p>已确认的盘面保留在服务端，可通过原房间链接重连。进行中的合法行动超时后会自动完成。</p></Dialog>}
  </AppShell>;
}
export default function SessionPage() { const [params] = useSearchParams(); const id = params.get('roomID') ?? ''; return <Session key={id} roomID={id} />; }
