import {describe,it,expect} from 'vitest';
import type {GoldMinerRoomData} from '@/api/generated/game-platform';
import fixture from '@/features/dev-preview/goldminer-single-fixture.json';
import {MiningMotion} from './motion';
const base=Date.parse('2026-12-29T00:00:00Z');
function frame(at:number,length:number,phase='extend'){const d=structuredClone(fixture.view.goldminer.roomData) as unknown as GoldMinerRoomData;d.serverTime=new Date(base+at).toISOString();d.roundStart=new Date(base).toISOString();d.miners[d.playerOrder[0]].hook={phase,angle:0,length,speed:420,itemID:0,idleAt:'0'};return d;}
describe('buffered mining playback',()=>{
 it('keeps its clock unchanged when a delayed snapshot arrives',()=>{const m=new MiningMotion();m.accept(frame(0,48),0);const before=m.time(400);m.accept(frame(200,132),400);expect(m.time(400)).toBe(before)});
 it('does not move at packet arrival after a buffer underrun',()=>{const m=new MiningMotion(),d=frame(0,48),id=d.playerOrder[0];m.accept(d,0);m.advance(400);const before=m.render(id)!;m.accept(frame(200,132),400);expect(m.render(id)).toEqual(before);m.advance(416);expect(m.render(id)!.length-before.length).toBeCloseTo(6.72)});
 it('does not jump from zero rope to idle hanging length',()=>{const m=new MiningMotion(),d=frame(0,0,'return'),id=d.playerOrder[0];m.accept(d,0);m.accept(frame(20,48,'swing'),20);m.advance(350);const a=m.render(id)!;m.advance(370);const b=m.render(id)!;expect(a.length).toBe(48);expect(b.length).toBe(48);expect(Math.abs(a.x-b.x)).toBeLessThan(2)});
});
