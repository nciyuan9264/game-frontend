import type {GoldMinerRoomData} from '@/api/generated/game-platform';
import {predictedPose,swingAngle,type HookIntent} from './prediction';
import {idleHookLength} from './hook';
type Pose={x:number;y:number;length:number;angle:number;phase:string;itemID?:number;pickupCandidate?:number};
type Track={key:string;intent:HookIntent;fromAngle:number;pendingContact?:number};
/** Buffer authoritative phase events and replay continuous shots, including skipped drop packets. */
export class MiningMotion {
 private frames:GoldMinerRoomData[]=[];
 private hooks=new Map<string,Track>();private displayed=new Map<string,Pose>();
 private round=-1;private last=0;private anchor=0;private anchorLocal=0;private playhead=0;
 accept(data:GoldMinerRoomData,now:number) {
  const at=Date.parse(data.serverTime);if(!Number.isFinite(at))return;
  if(this.round!==data.round){
   // A delayed round-start packet must not rewind the aim clock used by commands.
   const clock=this.round<0?at:Math.max(at,this.time(now));
   this.round=data.round;this.frames=[];this.hooks.clear();this.displayed.clear();this.anchor=clock;this.anchorLocal=now;this.playhead=clock-350;this.last=now;
  }
  const previous=this.frames.at(-1);if(previous&&at<=Date.parse(previous.serverTime))return;
  this.frames.push(data);
  while(this.frames.length>2&&Date.parse(this.frames[1].serverTime)<this.playhead)this.frames.shift();
 }
 time(now:number){return this.anchor+now-this.anchorLocal;}
 advance(now:number){this.playhead+=Math.max(0,now-this.last);this.last=now;}
 playbackTime(){return this.playhead;}
 snapshot(){let selected=this.frames[0];for(const frame of this.frames){if(Date.parse(frame.serverTime)>this.playhead)break;selected=frame;}return selected;}
 capturePoint(id:string){const t=this.hooks.get(id),p=this.snapshot()?.miners[id];if(!t||!p||t.pendingContact===undefined||t.intent.returning)return;return {x:p.x+Math.sin(t.intent.angle)*t.pendingContact,y:p.y+Math.cos(t.intent.angle)*t.pendingContact};}
 render(id:string):Pose|undefined {
  const data=this.snapshot(),p=data?.miners[id];if(!data||!p)return;
  const h=p.hook,key=`${data.round}:${h.idleAt}`;let track=this.hooks.get(id);const previous=this.displayed.get(id);
  if(track?.intent.finished&&(h.phase==='swing'||track.key!==key)){this.hooks.delete(id);track=undefined;}
  if(!track&&h.phase!=='swing'){
   const length=previous?.length??Math.max(idleHookLength,h.length);
   track={key,fromAngle:previous?.angle??h.angle,pendingContact:h.phase==='return'?Math.max(length,h.length):undefined,intent:{round:data.round,angle:h.angle,aimAt:this.playhead,started:this.playhead,length,confirmed:true,last:this.playhead}};this.hooks.set(id,track);
  }
  let result:Pose;
  if(track){
   const delta=Math.abs(track.fromAngle-track.intent.angle),turnDuration=Math.max(16,delta/3*1000),turnEnd=track.intent.started+turnDuration;
   const progress=Math.min(1,Math.max(0,this.playhead-track.intent.started)/turnDuration);
   if(h.phase==='return'&&!track.intent.returning&&track.pendingContact===undefined&&track.intent.length<h.length)track.pendingContact=h.length;
   if(delta>.01&&progress<1){track.intent.last=this.playhead;result={x:0,y:0,length:track.intent.length,angle:track.intent.angle,phase:'extend'};}else {
   if(delta>.01)track.intent.last=Math.max(track.intent.last,turnEnd);
   if(track.pendingContact!==undefined&&(track.intent.length<track.pendingContact)){
    track.intent.length=Math.min(track.pendingContact,track.intent.length+420*Math.max(0,this.playhead-track.intent.last)/1000);track.intent.last=this.playhead;
    result={x:0,y:0,length:track.intent.length,angle:track.intent.angle,phase:'extend'};
   }else {track.pendingContact=undefined;result={...predictedPose(data,id,0,this.playhead,track.intent,this.playhead),phase:track.intent.phase??'extend',itemID:track.intent.itemID,pickupCandidate:track.intent.pickupCandidate};}
   }
   result.angle=track.fromAngle+(result.angle-track.fromAngle)*progress;
   result.x=p.x+Math.sin(result.angle)*result.length;result.y=p.y+Math.cos(result.angle)*result.length;
  }else {const angle=swingAngle(data,id,this.playhead);result={x:p.x+Math.sin(angle)*idleHookLength,y:p.y+Math.cos(angle)*idleHookLength,length:idleHookLength,angle,phase:'swing'};}
  this.displayed.set(id,result);return result;
 }
}
