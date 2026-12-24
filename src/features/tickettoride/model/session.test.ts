import { describe, expect, it } from 'vitest';
import fixtures from '@/features/dev-preview/tickettoride-fixtures.json';
import { parseServerMessage, type GameSnapshot, type PendingCommand } from './session';
import { confirmsCommand } from './selectors';
import { createClientCommand } from '@/features/game-core/model/realtime';
const envelope = (view: unknown) => JSON.stringify({schemaVersion:2,type:'ROOM_SYNC',roomID:'PREVIEW-TICKETTORIDE',matchID:'r1',seq:2,view:{tickettoride:view}});
describe('Ticket to Ride authoritative sessions', () => {
 it('accepts real engine fixtures across mandatory phases and final scoring', () => { for (const view of Object.values(fixtures)) { const parsed = parseServerMessage(envelope(view)); expect(parsed?.type).toBe('ROOM_SYNC'); expect(parsed?.roomID).toBe('PREVIEW-TICKETTORIDE'); expect(parsed?.matchID).toBe('r1'); } });
 it('rejects invalid card values and unknown railroad claims', () => { const view=structuredClone(fixtures.play); view.self!.hand[0]=-1; expect(parseServerMessage(envelope(view))).toBeUndefined(); const bad=structuredClone(fixtures.play); (bad.roomData.claims as Record<string,string>)['unknown']='preview-player'; expect(parseServerMessage(envelope(bad))).toBeUndefined(); });
 it('uses a typed action union with the turn and phase fences intact', () => { const cmd=createClientCommand('tickettoride','r1','c1','game_draw_train',{turnNumber:7,phaseVersion:9,index:0,color:'red'}); expect(cmd.payload).toEqual({tickettoride:{drawTrain:{turnNumber:7,phaseVersion:9,index:0,color:'red'}}}); });
 it('does not treat another player action as confirmation of this draw', () => { const before=parseServerMessage(envelope(fixtures.play)) as GameSnapshot; const command={type:'game_draw_train',before,payload:{}} as PendingCommand; const next=structuredClone(before);next.seq++;const id=(before.roomData.activityLog.at(-1)?.id??0)+1; next.roomData.activityLog.push({id,turnNumber:before.roomData.turnNumber,playerID:'other',kind:'game_draw_train',routeID:'',message:'抽牌'});expect(confirmsCommand(command,next)).toBe(false);next.roomData.activityLog.at(-1)!.playerID=next.playerId;expect(confirmsCommand(command,next)).toBe(true); });
});
