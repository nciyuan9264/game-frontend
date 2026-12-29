import type { GoldMinerRoomData } from '@/api/generated/game-platform';
import { hookPose } from './hook';
export interface HookIntent { round:number; angle:number; aimAt:number; started:number; length:number; confirmed:boolean; last:number }
export interface HookController { drop:()=>{angle:number;aimAt:number}|undefined; cancel:()=>void }
/** Presentation only: a predicted tip stops at contact; ownership always comes from authority. */
export function predictedLength(data:GoldMinerRoomData,id:string,angle:number,length:number) {
 const p=data.miners[id],sx=Math.sin(angle),sy=Math.cos(angle);let limit=Math.min(650,(590-p.y)/sy,sx>0?(955-p.x)/sx:sx<0?(5-p.x)/sx:650);
 for(const m of data.minerals) {if(m.removed||m.owner)continue;const x=m.x-p.x,y=m.y-p.y,along=x*sx+y*sy,cross=x*sy-y*sx,r=m.radius+5;if(along>0&&Math.abs(cross)<r)limit=Math.min(limit,Math.max(48,along-Math.sqrt(r*r-cross*cross)));}
 return Math.min(length,limit);
}
export function predictedPose(data:GoldMinerRoomData,id:string,elapsed:number,now:number,intent:HookIntent) {
 const p=data.miners[id],authority=hookPose(data,id,elapsed);
 if(!intent.confirmed&&p.hook.phase==='swing') {
  intent.length=predictedLength(data,id,intent.angle,48+420*Math.max(0,now-intent.started)/1000);
 } else {
  intent.confirmed=true;
  const dt=Math.min(.05,Math.max(0,now-intent.last)/1000),delta=authority.length-intent.length;
  // Keep the authoritative velocity; spread progress error over several frames.
  const velocity=p.hook.phase==='extend'?p.hook.speed:p.hook.phase==='return'?-p.hook.speed*(p.hook.itemID>0&&p.buffs.strength?1.5:1):0;
  const previous=intent.length;
  intent.length=Math.max(0,previous+velocity*dt+Math.max(-100,Math.min(100,delta*6))*dt);
  if(p.hook.phase==='return')intent.length=Math.min(previous,intent.length);
  if(p.hook.phase==='extend')intent.length=Math.max(previous,intent.length);
 }
 if(intent.confirmed&&p.hook.phase==='extend')intent.length=predictedLength(data,id,authority.angle,intent.length);
 intent.last=now;
 const angle=intent.confirmed?authority.angle:intent.angle;
 return {x:p.x+Math.sin(angle)*intent.length,y:p.y+Math.cos(angle)*intent.length,length:intent.length,angle};
}
