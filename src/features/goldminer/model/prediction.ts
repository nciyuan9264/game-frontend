import type { GoldMinerRoomData } from '@/api/generated/game-platform';
export interface HookIntent { round:number; angle:number; aimAt:number; started:number; length:number; confirmed:boolean; last:number; returning?:boolean; returnAt?:number; haulSpeed?:number; displayAngle?:number; blocked?:boolean; contactItem?:number; finished?:boolean }
export interface HookController { drop:()=>{angle:number;aimAt:number}|undefined; cancel:()=>void }
export function swingAngle(data:GoldMinerRoomData,id:string,at:number) {
 const start=Date.parse(data.roundStart);return Math.sin((at-(Number.isFinite(start)?start:at))/1000*1.45+(data.players[id]?.seatIndex??data.playerOrder.indexOf(id))*.37)*1.15;
}
function hookLimit(data:GoldMinerRoomData,id:string,angle:number) {
 const p=data.miners[id],sx=Math.sin(angle),sy=Math.cos(angle);let limit=Math.min(650,(590-p.y)/sy,sx>0?(955-p.x)/sx:sx<0?(5-p.x)/sx:650);
 let item=0;for(const m of data.minerals) {if(m.removed||m.owner)continue;const x=m.x-p.x,y=m.y-p.y,along=x*sx+y*sy,cross=x*sy-y*sx,r=m.radius+5;if(along>0&&Math.abs(cross)<r){const at=Math.max(48,along-Math.sqrt(r*r-cross*cross));if(at<limit){limit=at;item=m.id;}}}
 return {length:limit,item};
}
export function predictedLength(data:GoldMinerRoomData,id:string,angle:number,length:number){return Math.min(length,hookLimit(data,id,angle).length);}
/** A local shot owns its display trajectory. Snapshots confirm outcomes, never correct progress. */
export function predictedPose(data:GoldMinerRoomData,id:string,_elapsed:number,now:number,intent:HookIntent,serverNow=Date.parse(data.serverTime)) {
 const p=data.miners[id],dt=Math.max(0,now-intent.last)/1000;
 if(p.hook.phase!=='swing')intent.confirmed=true;
 if(p.hook.phase==='return'||intent.confirmed&&p.hook.phase==='swing'){intent.returning=true;intent.returnAt??=now;}
 if(intent.returning) {
  intent.blocked=false;intent.contactItem=undefined;
  if(p.hook.phase==='return')intent.haulSpeed=p.hook.speed*(p.hook.itemID>0&&p.buffs.strength?1.5:1);
  const speed=intent.haulSpeed??530;
  intent.length=Math.max(48,intent.length-speed*dt);
 } else {const limit=hookLimit(data,id,intent.angle);intent.length=Math.max(intent.length,Math.min(limit.length,intent.length+420*dt));intent.blocked=intent.length>=limit.length-1e-6;intent.contactItem=intent.blocked&&limit.item>0?limit.item:undefined;}
 intent.last=now;
 // Rotate into the idle swing while reaching the visible winch stop, before phase changes.
 const blend=intent.returning?Math.max(0,Math.min(1,(100-intent.length)/52,Math.max(0,now-(intent.returnAt??now))/150)):0;
 const idle=swingAngle(data,id,serverNow),desired=intent.angle+(idle-intent.angle)*blend;
 const previous=intent.displayAngle??intent.angle;
 const angle=intent.returning?previous+Math.max(-3*dt,Math.min(3*dt,desired-previous)):intent.angle;
 intent.displayAngle=angle;
 intent.finished=intent.returning&&intent.length===48&&blend===1&&Math.abs(angle-idle)<1e-6;
 return {x:p.x+Math.sin(angle)*intent.length,y:p.y+Math.cos(angle)*intent.length,length:intent.length,angle};
}
