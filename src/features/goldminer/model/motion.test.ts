import {describe,it,expect} from 'vitest';
import type {GoldMinerRoomData} from '@/api/generated/game-platform';
import fixture from '@/features/dev-preview/goldminer-single-fixture.json';
import {MiningMotion} from './motion';
const base=Date.parse('2026-12-29T00:00:00Z');
function frame(at:number,length:number,phase='extend'){const d=structuredClone(fixture.view.goldminer.roomData) as unknown as GoldMinerRoomData;d.serverTime=new Date(base+at).toISOString();d.roundStart=new Date(base).toISOString();d.minerals=[];d.miners[d.playerOrder[0]].hook={phase,angle:0,length,speed:420,itemID:0,idleAt:'0'};return d;}
describe('buffered mining playback',()=>{
 it('keeps aim time current when a new round snapshot arrives one second late',()=>{
  const m=new MiningMotion();m.accept(frame(0,48,'swing'),0);
  for(let round=2;round<=8;round++){
   const now=(round-1)*10000+1000,d=frame((round-1)*10000,48,'swing');d.round=round;d.roundStart=d.serverTime;
   const before=m.time(now);m.accept(d,now);expect(m.time(now)).toBe(before);
   expect(base+now-m.time(now)).toBeLessThanOrEqual(500);
   expect(m.playbackTime()).toBe(m.time(now)-350);
  }
 });
 it('uses a fresher authoritative time when the next round advances the clock',()=>{
  const m=new MiningMotion();m.accept(frame(0,48,'swing'),0);const d=frame(5000,48,'swing');d.round=2;m.accept(d,1000);
  expect(m.time(1000)).toBe(base+5000);expect(m.time(1016)-m.time(1000)).toBe(16);
 });
 it('replays a missed drop without jumping to the first returning snapshot',()=>{const m=new MiningMotion(),idle=frame(0,48,'swing'),id=idle.playerOrder[0];m.accept(idle,0);m.advance(350);const before=m.render(id)!;const caught=frame(20,160,'return');caught.miners[id].hook.angle=.6;m.accept(caught,350);m.advance(370);const after=m.render(id)!;expect(after.length).toBe(before.length);expect(Math.hypot(after.x-before.x,after.y-before.y)).toBeLessThan(.01);m.advance(390);expect(m.render(id)!.length).toBe(48);m.advance(590);expect(m.render(id)!.length).toBeCloseTo(56.4)});
 it('continues moving between sparse event packets without reanchoring progress',()=>{const m=new MiningMotion(),d=frame(0,48),id=d.playerOrder[0];d.minerals=[];m.accept(d,0);m.advance(400);const a=m.render(id)!;m.advance(500);const b=m.render(id)!;expect(b.length-a.length).toBeCloseTo(42);const next=frame(100,500);next.minerals=[];m.accept(next,500);expect(m.render(id)!.length).toBe(b.length)});
 it('keeps its clock unchanged when a delayed snapshot arrives',()=>{const m=new MiningMotion();m.accept(frame(0,48),0);const before=m.time(400);m.accept(frame(200,132),400);expect(m.time(400)).toBe(before)});
 it('does not move at packet arrival after a buffer underrun',()=>{const m=new MiningMotion(),d=frame(0,48),id=d.playerOrder[0];m.accept(d,0);m.advance(400);const before=m.render(id)!;m.accept(frame(200,132),400);expect(m.render(id)).toEqual(before);m.advance(416);expect(m.render(id)!.length-before.length).toBeCloseTo(6.72)});
 it('does not jump from zero rope to idle hanging length',()=>{const m=new MiningMotion(),d=frame(0,0,'return'),id=d.playerOrder[0];m.accept(d,0);m.accept(frame(20,48,'swing'),20);m.advance(350);const a=m.render(id)!;m.advance(370);const b=m.render(id)!;expect(a.length).toBe(48);expect(b.length).toBeLessThanOrEqual(48);expect(Math.abs(a.x-b.x)).toBeLessThan(2)});
});
