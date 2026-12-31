import { GameSessionRecovery, GameSessionReconnectState } from '@/components/GameUI/GameSessionRecovery';
import { GameSessionTerminal } from '@/components/GameUI/GameSessionTerminal';
import { describeSessionTargetFailure, describeSessionConnectionFailure } from '@/features/game-core/model/sessionTarget';
import { useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { ResponsiveDialog } from '@/components/GameUI/ResponsiveDialog';
import { GameResourceState } from '@/components/GameUI/GameResourceState';
import { getProfile } from '@/features/game-core/api/auth';
import { useStartNextMatch } from '@/features/game-core/hooks/useStartNextMatch';
import { useGameLeave } from '@/features/game-core/hooks/useGameLeave';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { lookupHunaoRoom } from '../../api/room';
import { Loading, Shell } from '../../components/Shell';
import { useHunaoSession } from '../../hooks/useHunaoSession';
import { Play } from '../Play';
import { Room } from '../Room';
function Session({ roomID }: { roomID: string }) {
  const loadTarget = useCallback(async () => { const profile = await getProfile(); const room = await lookupHunaoRoom(roomID); if (!room.currentMatchID) throw new Error('房间暂时没有可连接的对局'); return { profile, matchID: room.currentMatchID }; }, [roomID]);
  const target = useAsyncResource(loadTarget), next = useStartNextMatch('hunao', roomID);
  const session = useHunaoSession(roomID, next.matchID || target.data?.matchID || '', next.adoptMatch), leave = useGameLeave(session.connection.close, '/game/hunao');
  const data = session.snapshot;
  const targetFailure = describeSessionTargetFailure(target.failure, target.error), connectionFailure = describeSessionConnectionFailure(session.connection.fatalCode, session.connection.fatal);
  if (session.connection.fatal) return <Shell title={connectionFailure.title} inMatch profile={target.data?.profile}><GameSessionTerminal title={connectionFailure.title} message={connectionFailure.message} onLeave={leave.confirm} /></Shell>;
  if (!target.loading && !target.data) return <Shell title={targetFailure.title} inMatch><GameSessionTerminal title={targetFailure.title} message={targetFailure.message} onLeave={leave.confirm} onRetry={targetFailure.terminal ? undefined : target.retry} /></Shell>;
  if (target.data && !data && session.connection.status === 'disconnected') return <Shell title="连接暂时中断" inMatch profile={target.data.profile}><GameSessionReconnectState onRetry={session.connection.retry} onLeave={leave.confirm} /></Shell>;
  if (target.loading && !target.data || target.data && !data && !session.connection.fatal) return <Loading fullScreen />;
  return <Shell title="胡闹运动会" inMatch profile={target.data?.profile}>
    {(!target.data || session.connection.fatal) && <GameResourceState kind="error" title="暂时无法进入房间" description="请重新连接，或返回大厅进入其他房间。" actionLabel="重新连接" onAction={target.retry} detail={<ActionButton onClick={leave.confirm}>返回大厅</ActionButton>} />}
    {data && <GameSessionRecovery connection={session.connection} feedback={data.type === 'MATCH_SYNC' ? session.feedback || next.error : next.error} />}
    {data?.type === 'MATCH_SYNC' && <Room data={data} session={session} onLeave={leave.request} />}
    {data?.type === 'ROOM_SYNC' && <Play data={data} session={{ ...session, feedback: session.feedback || next.error }} onLeave={leave.request} onNextMatch={() => void next.start()} nextPending={next.pending} />}
    {leave.visible && <ResponsiveDialog themeClassName="hunao-root" title="暂时离开运动会？" onClose={leave.cancel} footer={<><ActionButton onClick={leave.cancel}>继续比赛</ActionButton><ActionButton variant="danger" onClick={leave.confirm}>确认离开</ActionButton></>}><p>{data?.type === 'ROOM_SYNC' ? '你可以从原房间重新连接。离线期间，超时决策会按合法规则继续处理。' : '离开后返回大厅，准备阶段的非房主席位会释放。'}</p></ResponsiveDialog>}
  </Shell>;
}
export default function SessionPage() { const [params] = useSearchParams(), navigate = useNavigate(); const roomID = params.get('roomID') ?? ''; return roomID ? <Session key={roomID} roomID={roomID} /> : <Shell title="对局链接无效" inMatch><GameSessionTerminal title="对局链接无效" message="缺少房间号，请从运动会大厅重新进入。" onLeave={() => navigate('/game/hunao')} /></Shell>; }
