import {describe,it,expect} from 'vitest';
import type {GoldMinerRoomData} from '@/api/generated/game-platform';
import fixture from '@/features/dev-preview/goldminer-single-fixture.json';
import {predictedPose,type HookIntent} from './prediction';
const data=()=>structuredClone(fixture.view.goldminer.roomData) as unknown as GoldMinerRoomData;
describe('immediate hook prediction',()=>{
 it('keeps the visible rope below the winch while waiting for authoritative collection',()=>{
  const d=data(),id=d.playerOrder[0];d.miners[id].hook={phase:'return',angle:.6,length:10,speed:100,itemID:1,idleAt:'0'};
  const intent:HookIntent={round:d.round,angle:.6,aimAt:0,started:0,length:60,confirmed:true,last:0,returning:true,itemID:1};
  for(const time of [100,200,300,400])expect(predictedPose(d,id,0,time,intent).length).toBeGreaterThanOrEqual(48);
  expect(intent.phase).toBe('deposit');expect(intent.itemID).toBe(1);expect(intent.finished).not.toBe(true);
 });
 it('keeps extending around moving minerals across all rounds until authority returns',()=>{
  for(let round=1;round<=8;round++){
   const d=data(),id=d.playerOrder[0],p=d.miners[id];d.round=round;p.hook.phase='extend';
   d.minerals=[{id:1,kind:'mole',x:p.x,y:p.y+60,baseX:p.x,radius:20,value:100,speed:100,owner:'',removed:false}];
   const intent:HookIntent={round,angle:0,aimAt:0,started:0,length:48,confirmed:false,last:0};
   const first=predictedPose(d,id,0,16,intent),next=predictedPose(d,id,0,32,intent);
   expect(first.length).toBeGreaterThan(48);expect(next.length).toBeGreaterThan(first.length);expect(intent.phase).toBe('extend');expect(intent.returning).not.toBe(true);
   p.hook.phase='return';p.hook.itemID=1;p.hook.length=100;p.hook.speed=100;predictedPose(d,id,0,48,intent);expect(intent.phase).toBe('return');expect(intent.itemID).toBe(1);
  }
 });
 it('continues extending after another miner wins the predicted contact',()=>{
  const d=data(),id=d.playerOrder[0],p=d.miners[id];p.hook.phase='extend';d.minerals[0].owner='other';
  const intent:HookIntent={round:d.round,angle:0,aimAt:0,started:0,length:100,confirmed:true,last:0,returning:true,pickupCandidate:d.minerals[0].id};
  const pose=predictedPose(d,id,0,16,intent);expect(pose.length).toBeGreaterThan(100);expect(intent.phase).toBe('extend');expect(intent.pickupCandidate).toBeUndefined();
 });
 it('rejoins the normal swing immediately when a return finishes',()=>{
  const d=data(),id=d.playerOrder[0];d.miners[id].hook.phase='swing';d.roundStart=d.serverTime;
  const intent:HookIntent={round:d.round,angle:1,displayAngle:1,aimAt:0,started:0,length:0,confirmed:true,last:120,returning:true,releasedAt:0};
  const angles=[136,152,168,184].map(t=>predictedPose(d,id,0,t,intent,Date.parse(d.roundStart)).angle);
  for(let i=1;i<angles.length;i++)expect(angles[i]-angles[i-1]).toBeCloseTo(-.048,10);expect(intent.phase).toBe('swing');
  const finished=predictedPose(d,id,0,1000,intent,Date.parse(d.roundStart));expect(finished.angle).toBe(0);expect(intent.finished).toBe(true);
 });
 it('clears a predicted attachment when the authority awards the mineral to another miner',()=>{
  const d=data(),id=d.playerOrder[0];d.miners[id].hook.phase='extend';d.minerals[0].owner='other';
  const intent:HookIntent={round:d.round,angle:0,aimAt:0,started:0,length:100,confirmed:false,last:0,returning:true,pickupCandidate:d.minerals[0].id};
  predictedPose(d,id,0,16,intent);expect(intent.pickupCandidate).toBeUndefined();expect(intent.itemID).toBeUndefined();expect(d.minerals[0].owner).toBe('other');
 });
 it('clears both visual and confirmed attachments after an authoritative dynamite result',()=>{
  const d=data(),id=d.playerOrder[0];d.miners[id].hook={phase:'return',angle:0,length:100,speed:530,itemID:0,idleAt:'0'};
  const intent:HookIntent={round:d.round,angle:0,aimAt:0,started:0,length:100,confirmed:true,last:0,returning:true,pickupCandidate:1,itemID:1};
  predictedPose(d,id,0,16,intent);expect(intent.pickupCandidate).toBeUndefined();expect(intent.itemID).toBeUndefined();
 });
 it('marks a boundary stop separately from a mineral contact',()=>{const d=data(),id=d.playerOrder[0];d.minerals=[];d.miners[id].hook.phase='swing';const intent:HookIntent={round:d.round,angle:0,aimAt:0,started:0,length:48,confirmed:false,last:0};const pose=predictedPose(d,id,0,2000,intent);expect(pose.y).toBe(590);expect(intent.blocked).toBe(true);expect(intent.contactItem).toBeUndefined()});
 it('bounds the angular speed when haul meets an opposing idle angle',()=>{const d=data(),id=d.playerOrder[0];d.miners[id].hook={phase:'return',angle:-1,length:80,speed:530,itemID:0,idleAt:'0'};const intent:HookIntent={round:d.round,angle:-1,aimAt:0,started:0,length:80,confirmed:true,last:0,returning:true,returnAt:-200};const first=predictedPose(d,id,0,16,intent),second=predictedPose(d,id,0,32,intent);expect(Math.abs(second.angle-first.angle)).toBeLessThanOrEqual(.048+1e-9)});
 it('ignores authoritative progress corrections during a local extension',()=>{const d=data(),id=d.playerOrder[0];d.minerals=[];d.miners[id].hook={phase:'extend',angle:0,length:500,speed:420,itemID:0,idleAt:'0'};const intent:HookIntent={round:d.round,angle:0,aimAt:0,started:0,length:48,confirmed:false,last:0};expect(predictedPose(d,id,0,100,intent).length).toBe(90);d.miners[id].hook.length=49;expect(predictedPose(d,id,0,200,intent).length).toBe(132)});
 it('clears a collected item immediately and resumes swing without deposit or settle delay',()=>{const d=data(),id=d.playerOrder[0];d.miners[id].hook.phase='swing';d.minerals[0].removed=true;const intent:HookIntent={round:d.round,angle:.7,aimAt:0,started:0,length:20,confirmed:true,last:0,returning:true,itemID:d.minerals[0].id};const arrived=predictedPose(d,id,0,100,intent,Date.parse(d.roundStart));expect(arrived.length).toBe(48);expect(arrived.angle).toBe(.7);expect(intent.itemID).toBeUndefined();expect(intent.phase).toBe('swing');expect(intent.releasedAt).toBeDefined()});
 it('never reverses haul direction when an arriving snapshot is ahead of the displayed tip',()=>{const d=data(),id=d.playerOrder[0];d.miners[id].hook={phase:'return',angle:0,length:100,speed:30,itemID:0,idleAt:'0'};const intent:HookIntent={round:d.round,angle:0,aimAt:0,started:0,length:80,confirmed:true,last:0};expect(predictedPose(d,id,0,16,intent).length).toBeLessThanOrEqual(80)});
 it('moves before any authoritative response without taking ownership',()=>{const d=data(),id=d.playerOrder[0];d.miners[id].hook.phase='swing';d.minerals=[];const intent:HookIntent={round:d.round,angle:0,aimAt:0,started:0,length:48,confirmed:false,last:0};expect(predictedPose(d,id,0,16,intent).length).toBeGreaterThan(48);expect(intent.confirmed).toBe(false)});
 it('stops its unconfirmed tip at a mineral and never assigns its owner',()=>{const d=data(),id=d.playerOrder[0],p=d.miners[id];p.hook.phase='swing';d.minerals=[{id:1,kind:'small',x:p.x,y:p.y+100,baseX:p.x,radius:10,value:100,speed:100,owner:'',removed:false}];const intent:HookIntent={round:d.round,angle:0,aimAt:0,started:0,length:48,confirmed:false,last:0};expect(predictedPose(d,id,0,500,intent).length).toBe(85);expect(d.minerals[0].owner).toBe('');expect(intent.contactItem).toBe(1);expect(intent.blocked).toBe(true);const next=predictedPose(d,id,0,516,intent);expect(next.length).toBeLessThan(85)});
 it('does not teleport when a delayed authority confirms extension',()=>{const d=data(),id=d.playerOrder[0];d.miners[id].hook={phase:'extend',angle:0,length:48,speed:420,itemID:0,idleAt:'0'};const intent:HookIntent={round:d.round,angle:0,aimAt:0,started:0,length:150,confirmed:false,last:200};const pose=predictedPose(d,id,0,216,intent);expect(Math.abs(pose.length-150)).toBeLessThan(8);expect(intent.confirmed).toBe(true)});
});

describe('empty hook turnaround',()=>{it.each([1,6,8])('has no dock or turn delay in round %s',round=>{const d=data(),id=d.playerOrder[0];d.round=round;d.minerals=[];d.miners[id].hook={phase:'return',angle:1,length:50,speed:530,itemID:0,idleAt:'0'};const intent:HookIntent={round,angle:1,aimAt:0,started:0,length:50,confirmed:true,last:0,returning:true};const pose=predictedPose(d,id,0,16,intent,Date.parse(d.roundStart));expect(pose.length).toBe(48);expect(pose.angle).toBe(1);expect(intent.phase).toBe('swing');expect(intent.releasedAt).toBeDefined()});});
