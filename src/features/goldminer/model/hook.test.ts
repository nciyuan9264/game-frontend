import {describe,it,expect} from 'vitest';
import type {GoldMinerRoomData} from '@/api/generated/game-platform';
import fixture from '@/features/dev-preview/goldminer-single-fixture.json';
import {hookPose} from './hook';
const data=()=>structuredClone(fixture.view.goldminer.roomData) as unknown as GoldMinerRoomData;
describe('visible authoritative mining hooks',()=>{
 it('renders a hanging, swinging hook even for a legacy zero-length idle state',()=>{const d=data(),id=d.playerOrder[0];d.miners[id].hook.phase='swing';d.miners[id].hook.length=0;d.serverTime='2026-12-29T00:00:00Z';d.roundStart=d.serverTime;const first=hookPose(d,id,0),next=hookPose(d,id,.8);expect(Math.hypot(first.x-d.miners[id].x,first.y-d.miners[id].y)).toBeGreaterThan(30);expect(Math.abs(next.x-first.x)).toBeGreaterThan(10)});
 it('keeps the hook finite during the initial countdown without a round timestamp',()=>{const d=data(),id=d.playerOrder[0];d.roundStart='';d.miners[id].hook.phase='swing';expect(Number.isFinite(hookPose(d,id,0).y)).toBe(true)});
 it('uses authoritative velocity for extension and haul without a negative rope',()=>{const d=data(),id=d.playerOrder[0],h=d.miners[id].hook;h.phase='extend';h.length=48;h.speed=420;expect(hookPose(d,id,.5).length).toBe(258);h.phase='return';h.length=10;expect(hookPose(d,id,1).length).toBe(48)});
});
