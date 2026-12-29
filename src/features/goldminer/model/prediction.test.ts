import {describe,it,expect} from 'vitest';
import type {GoldMinerRoomData} from '@/api/generated/game-platform';
import fixture from '@/features/dev-preview/goldminer-single-fixture.json';
import {predictedPose,type HookIntent} from './prediction';
const data=()=>structuredClone(fixture.view.goldminer.roomData) as unknown as GoldMinerRoomData;
describe('immediate hook prediction',()=>{
 it('never reverses haul direction when an arriving snapshot is ahead of the displayed tip',()=>{const d=data(),id=d.playerOrder[0];d.miners[id].hook={phase:'return',angle:0,length:100,speed:30,itemID:0,idleAt:'0'};const intent:HookIntent={round:d.round,angle:0,aimAt:0,started:0,length:30,confirmed:true,last:0};expect(predictedPose(d,id,0,16,intent).length).toBeLessThanOrEqual(30)});
 it('moves before any authoritative response without taking ownership',()=>{const d=data(),id=d.playerOrder[0];d.miners[id].hook.phase='swing';d.minerals=[];const intent:HookIntent={round:d.round,angle:0,aimAt:0,started:0,length:48,confirmed:false,last:0};expect(predictedPose(d,id,0,16,intent).length).toBeGreaterThan(48);expect(intent.confirmed).toBe(false)});
 it('stops its unconfirmed tip at a mineral and never assigns its owner',()=>{const d=data(),id=d.playerOrder[0],p=d.miners[id];p.hook.phase='swing';d.minerals=[{id:1,kind:'small',x:p.x,y:p.y+100,baseX:p.x,radius:10,value:100,speed:100,owner:'',removed:false}];const intent:HookIntent={round:d.round,angle:0,aimAt:0,started:0,length:48,confirmed:false,last:0};expect(predictedPose(d,id,0,500,intent).length).toBe(85);expect(d.minerals[0].owner).toBe('')});
 it('does not teleport when a delayed authority confirms extension',()=>{const d=data(),id=d.playerOrder[0];d.miners[id].hook={phase:'extend',angle:0,length:48,speed:420,itemID:0,idleAt:'0'};const intent:HookIntent={round:d.round,angle:0,aimAt:0,started:0,length:150,confirmed:false,last:200};const pose=predictedPose(d,id,0,216,intent);expect(Math.abs(pose.length-150)).toBeLessThan(8);expect(intent.confirmed).toBe(true)});
});
