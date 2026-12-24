import { describe, expect, it } from 'vitest';
import fixtures from '../../dev-preview/carcassonne-fixtures.json';
import { parseServerMessage } from './session';
import { createClientCommand } from '../../game-core/model/realtime';
const envelope = () => ({ schemaVersion: 2, type: 'ROOM_SYNC', roomID: 'room', matchID: 'match', seq: 4, view: { carcassonne: structuredClone(fixtures.play) } });
describe('Carcassonne authority protocol', () => {
 it('keeps envelope identity and validates a genuine engine view', () => { const value = parseServerMessage(JSON.stringify(envelope())); expect(value?.type).toBe('ROOM_SYNC'); if(value?.type==='ROOM_SYNC'){expect(value.roomID).toBe('room');expect(value.matchID).toBe('match');expect(value.roomData.playerOrder).toHaveLength(5);expect(value.roomData.legalMoves.length).toBeGreaterThan(0);} });
 it('rejects malformed coordinates, tile types, meeple stocks and phases', () => { for(const mutate of [(value: ReturnType<typeof envelope>)=>{value.view.carcassonne.roomData.board[0].rot=9;},(value:ReturnType<typeof envelope>)=>{value.view.carcassonne.roomData.board[0].type='unknown';},(value:ReturnType<typeof envelope>)=>{value.view.carcassonne.playerData['preview-player'].supply=-1;},(value:ReturnType<typeof envelope>)=>{value.view.carcassonne.roomData.gameStatus='drafting';}]){const value=envelope();mutate(value);expect(parseServerMessage(JSON.stringify(value))).toBeUndefined();} });
 it('encodes placement, claim and next turn into generated variants', () => { for(const [kind,variant,payload] of [['game_place_tile','placeTile',{x:1,y:0,rot:2,turnNumber:26}],['game_place_meeple','placeMeeple',{feature:'field:0',turnNumber:26}],['game_next_turn','nextTurn',{turnNumber:26}]] as const){const command=createClientCommand('carcassonne','match','command',kind,payload);expect(command.payload).toEqual({carcassonne:{[variant]:payload}});} });
});
