import type { GoldMinerRoomData } from '@/api/generated/game-platform';
import { idleHookLength } from './hook';
export interface HookIntent { round:number; angle:number; aimAt:number; started:number; length:number; confirmed:boolean; last:number; returning?:boolean; returnAt?:number; haulSpeed?:number; displayAngle?:number; blocked?:boolean; contactItem?:number; contactLength?:number; finished?:boolean; itemID?:number; pickupCandidate?:number; initialIdleAt?:string; dockedAt?:number; releasedAt?:number; phase?:string }
export interface HookController { drop:()=>{angle:number;aimAt:number}|undefined; cancel:()=>void }
export function swingAngle(data:GoldMinerRoomData,id:string,at:number) {
 const start=Date.parse(data.roundStart);return Math.sin((at-(Number.isFinite(start)?start:at))/1000*1.45+(data.players[id]?.seatIndex??data.playerOrder.indexOf(id))*.37)*1.15;
}
function hookLimit(data:GoldMinerRoomData,id:string,angle:number) {
 const p=data.miners[id],sx=Math.sin(angle),sy=Math.cos(angle);let limit=Math.min(650,(590-p.y)/sy,sx>0?(955-p.x)/sx:sx<0?(5-p.x)/sx:650);
 let item=0;for(const m of data.minerals) {if(m.removed||m.owner||m.kind==='mole'||m.kind==='diamond-mole')continue;const x=m.x-p.x,y=m.y-p.y,along=x*sx+y*sy,cross=x*sy-y*sx,r=m.radius+5;if(along>0&&Math.abs(cross)<r){const at=Math.max(idleHookLength,along-Math.sqrt(r*r-cross*cross));if(at<limit){limit=at;item=m.id;}}}
 return {length:limit,item};
}
export function predictedLength(data:GoldMinerRoomData,id:string,angle:number,length:number){return Math.min(length,hookLimit(data,id,angle).length);}
/** A local shot owns its display trajectory. Snapshots confirm outcomes, never correct progress. */
export function predictedPose(data:GoldMinerRoomData,id:string,_elapsed:number,now:number,intent:HookIntent,serverNow=Date.parse(data.serverTime)) {
 const p=data.miners[id],dt=Math.max(0,now-intent.last)/1000;
 if(p.hook.phase!=='swing'||intent.initialIdleAt!==undefined&&String(p.hook.idleAt)!==intent.initialIdleAt)intent.confirmed=true;
 if(p.hook.itemID>0&&intent.itemID===undefined&&intent.releasedAt===undefined){intent.itemID=p.hook.itemID;intent.pickupCandidate=undefined;const caught=data.minerals.find(m=>m.id===p.hook.itemID);if(caught&&(caught.kind==='mole'||caught.kind==='diamond-mole'))intent.length=Math.max(idleHookLength,p.hook.length);if(intent.dockedAt!==undefined)intent.dockedAt=now;}
 const candidate=data.minerals.find(m=>m.id===intent.pickupCandidate);
 if(candidate&&(candidate.owner&&candidate.owner!==id||candidate.removed&&!intent.itemID)){
  intent.pickupCandidate=undefined;
  if(!intent.itemID&&(p.hook.phase==='extend'||!intent.confirmed&&p.hook.phase==='swing')){
   intent.returning=false;intent.returnAt=undefined;intent.haulSpeed=undefined;intent.dockedAt=undefined;intent.contactLength=undefined;
  }
 }
 if(p.hook.phase==='return'&&p.hook.itemID===0){intent.pickupCandidate=undefined;intent.itemID=undefined;}
 if(p.hook.phase==='return'||intent.confirmed&&p.hook.phase==='swing'){intent.returning=true;intent.returnAt??=now;}
 if(intent.returning) {
  intent.blocked=false;intent.contactItem=undefined;
  if(p.hook.phase==='return')intent.haulSpeed=p.hook.speed*(p.hook.itemID>0&&p.buffs.strength?1.5:1);
  intent.length=Math.max(idleHookLength,intent.length-(intent.haulSpeed??530)*dt);
 } else {
  const limit=hookLimit(data,id,intent.angle),requested=intent.length+420*dt;
  intent.length=Math.max(intent.length,Math.min(limit.length,requested));intent.blocked=intent.length>=limit.length-1e-6;
  intent.contactItem=intent.blocked&&limit.item>0?limit.item:undefined;
  // Start the visual haul on contact. Ownership and money still wait for the server.
  if(intent.blocked){intent.returning=true;intent.returnAt=now;intent.contactLength=intent.length;const item=data.minerals.find(m=>m.id===intent.contactItem);intent.pickupCandidate=item?.kind==='tnt'?undefined:item?.id;intent.haulSpeed=item?item.speed*(p.buffs.strength?1.5:1):530;}
 }
 const previousTime=intent.last;intent.last=now;intent.phase=intent.returning?'return':'extend';
 let length=intent.length,angle=intent.angle;
 if(intent.returning&&length===idleHookLength){
  intent.dockedAt??=now;intent.phase='deposit';
  const collected=p.hook.phase==='swing'&&intent.confirmed||!!intent.itemID&&data.minerals.find(m=>m.id===intent.itemID)?.removed;
  if(collected||!intent.itemID&&!intent.pickupCandidate){intent.releasedAt??=now;intent.itemID=undefined;intent.pickupCandidate=undefined;intent.phase='settle';}
 }
 if(intent.releasedAt!==undefined){
  length=idleHookLength;
  const idle=swingAngle(data,id,serverNow),previous=intent.displayAngle??intent.angle;
  const step=3*Math.max(0,now-Math.max(previousTime,intent.releasedAt))/1000;
  angle=previous+Math.max(-step,Math.min(step,idle-previous));
  intent.finished=Math.abs(angle-idle)<1e-6;intent.phase='swing';
 }

 intent.displayAngle=angle;
 return {x:p.x+Math.sin(angle)*length,y:p.y+Math.cos(angle)*length,length,angle};
}
