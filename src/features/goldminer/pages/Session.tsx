import { GameSessionRecovery, GameSessionReconnectState } from '@/components/GameUI/GameSessionRecovery';
import { GameSessionTerminal } from '@/components/GameUI/GameSessionTerminal';
import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getProfile } from '@/features/game-core/api/auth';
import { lookupGameRoom } from '@/features/game-core/api/room';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useStartNextMatch } from '@/features/game-core/hooks/useStartNextMatch';
import { useGameLeave } from '@/features/game-core/hooks/useGameLeave';
import { describeSessionConnectionFailure, describeSessionTargetFailure } from '@/features/game-core/model/sessionTarget';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { Feedback } from '@/components/GameUI/Panel';
import { Shell, Loading, Dialog } from '../components/Shell';
import { useGoldMinerSession } from '../hooks/session';
import { Room } from './Room';
import { Play } from './Play';
function Session({ roomID }: {
    roomID: string;
}) { const load = useCallback(async () => { const profile = await getProfile(); if (!roomID)
    return {profile, matchID: ''}; const room = await lookupGameRoom('goldminer', roomID); if (!room.currentMatchID)
    throw Error('当前房间没有可连接的对局'); return { profile, matchID: room.currentMatchID }; }, [roomID]); const target = useAsyncResource(load); const next = useStartNextMatch('goldminer', roomID); const session = useGoldMinerSession(roomID, next.matchID || target.data?.matchID || '', next.adoptMatch); const leave = useGameLeave(session.connection.close, '/game/goldminer'); const data = session.snapshot; const targetFailure = describeSessionTargetFailure(target.failure, target.error), connectionFailure = describeSessionConnectionFailure(session.connection.fatalCode, session.connection.fatal); if (session.connection.fatal) return <Shell title={connectionFailure.title} inMatch hideHeader profile={target.data?.profile}><GameSessionTerminal title={connectionFailure.title} message={connectionFailure.message} onLeave={leave.confirm}/></Shell>;
 if (target.data && !roomID) return <Shell title="对局链接无效" inMatch hideHeader profile={target.data.profile}><GameSessionTerminal title="对局链接无效" message="链接缺少房间号，请返回大厅重新进入。" onLeave={leave.confirm}/></Shell>;
 if (!target.loading && !target.data) return <Shell title={targetFailure.title} inMatch hideHeader><GameSessionTerminal title={targetFailure.title} message={targetFailure.message} onLeave={leave.confirm} onRetry={targetFailure.terminal ? undefined : target.retry}/></Shell>;
 if (target.data && !data && session.connection.status === 'disconnected') return <Shell title="连接暂时中断" inMatch hideHeader profile={target.data.profile}><GameSessionReconnectState onRetry={session.connection.retry} onLeave={leave.confirm}/></Shell>;
 return <Shell title="矿场房间" inMatch hideHeader profile={target.data?.profile}>{target.loading && !target.data ? <Loading /> : !target.data ? <Feedback error>{targetFailure.message}<ActionButton onClick={target.retry}>重试</ActionButton><ActionButton onClick={leave.confirm}>返回大厅</ActionButton></Feedback> : session.connection.fatal ? <Feedback error>{connectionFailure.message}<ActionButton onClick={leave.confirm}>返回大厅</ActionButton></Feedback> : <>{!data && <Loading />}{data?.type === 'MATCH_SYNC' && <Room data={data} session={session} onLeave={leave.request}/>} {data?.type === 'ROOM_SYNC' && <Play data={data} session={session} onLeave={leave.request} onRestart={() => void next.start()} restartPending={next.pending}/>} {data && <GameSessionRecovery connection={session.connection} feedback={data.type === 'MATCH_SYNC' ? session.feedback || next.error : next.error} />}</>}{leave.visible && <Dialog title="离开矿场？" onClose={leave.cancel} footer={<><ActionButton onClick={leave.cancel}>继续采矿</ActionButton><ActionButton variant="danger" onClick={leave.confirm}>确认离开</ActionButton></>}><p>对局中离开后可通过原房间链接重连；计时继续，你的钩子会完成当前运动。准备房中离开会释放非房主席位。</p></Dialog>}</Shell>; }
export default function SessionPage() { const [p] = useSearchParams(); const id = p.get('roomID') || ''; return <Session key={id} roomID={id}/>; }
