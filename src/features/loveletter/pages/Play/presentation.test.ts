import { describe, expect, it } from 'vitest';
import fixtures from '../../../dev-preview/game-ui-fixtures.json';
import { parseServerMessage, type GameSnapshot } from '../../model/session';
import { letterMotions } from './presentation';

function snapshot() { return parseServerMessage(JSON.stringify(fixtures.loveletter)) as GameSnapshot; }
describe('authoritative letter presentation', () => {
  it('does not replay duplicate snapshots, another match, or a new round', () => {
    const before = snapshot(), next = snapshot();
    expect(letterMotions(before, next)).toEqual([]);
    next.seq++; next.matchID = 'different'; expect(letterMotions(before, next)).toEqual([]);
    next.matchID = before.matchID; next.roomData.roundNo++; expect(letterMotions(before, next)).toEqual([]);
  });
  it('shows public guard success and elimination without using secret hand ranks', () => {
    const before = snapshot(), next = snapshot();next.seq++;
    next.roomData.activityLog.push({id:2,roundNo:1,kind:'play',playerID:'ai_001',targetPlayerID:'ai_002',cardRank:1,success:true,automatic:false});
    next.playerData.ai_002.alive=false;
    next.privateData.effect={effectID:'private',kind:'priest',targetRank:9};
    const motions=letterMotions(before,next);
    expect(motions.map(item=>item.kind)).toEqual(['play','hit','out']);
    expect(motions.filter(item=>item.rank!=null).map(item=>item.rank)).toEqual([1]);
  });
  it('celebrates the actual favor delta, including spy rewards, without awarding points', () => {
    const before=snapshot(),next=snapshot();next.seq++;next.playerData['preview-player'].favors=2;
    expect(letterMotions(before,next)).toEqual([{id:'3:preview-player:favor',kind:'favor',actor:'preview-player',amount:2}]);
    expect(before.playerData['preview-player'].favors).toBe(0);
    expect(next.playerData['preview-player'].favors).toBe(2);
  });
  it('leaves presence updates quiet and animates a new draw once', () => {
    const before=snapshot(),next=snapshot();next.seq++;next.roomData.players.ai_001.online=false;
    expect(letterMotions(before,next)).toEqual([]);
    next.roomData.activityLog.push({id:2,roundNo:1,kind:'draw',playerID:'ai_001',automatic:false});
    expect(letterMotions(before,next).map(item=>item.kind)).toEqual(['draw']);
    expect(letterMotions(next,{...next,seq:next.seq+1})).toEqual([]);
  });
});
