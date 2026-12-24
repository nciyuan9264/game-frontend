import { describe, it, expect } from 'vitest';
import fixtures from '@/features/dev-preview/sevenwonders-fixtures.json';
import { parseServerMessage } from './session';
import { createClientCommand } from '@/features/game-core/model/realtime';
const envelope = (view: unknown) => JSON.stringify({ schemaVersion:2,type:'ROOM_SYNC',roomID:'PREVIEW-SEVENWONDERS',matchID:'preview-sevenwonders-r1',seq:'2',view:{sevenwonders:view} });
describe('7 Wonders Duel session boundary',()=>{
 it('accepts real engine fixtures and numeric sequence',()=>{for(const view of Object.values(fixtures)){const data=parseServerMessage(envelope(view));expect(data?.type).toBe('ROOM_SYNC');expect(data?.seq).toBe(2)}});
 it('rejects unsupported phases, broken boards and negative coins',()=>{const data=structuredClone(fixtures.play);data.roomData.gameStatus='unknown';expect(parseServerMessage(envelope(data))).toBeUndefined();const invalid=structuredClone(fixtures.play);invalid.playerData['preview-player'].coins=-1;expect(parseServerMessage(envelope(invalid))).toBeUndefined();const broken=structuredClone(fixtures.play);broken.roomData.military=10;expect(parseServerMessage(envelope(broken))).toBeUndefined()});
 it('uses the generated command union with decision version',()=>{expect(createClientCommand('sevenwonders','m','c','game_play_building',{turnNumber:17,cardID:'theater',mode:'build'}).payload).toEqual({sevenwonders:{playBuilding:{turnNumber:17,cardID:'theater',mode:'build'}}})});
});
