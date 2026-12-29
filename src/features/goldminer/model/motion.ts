import type {GoldMinerRoomData} from '@/api/generated/game-platform';
import {swingAngle} from './prediction';
function pose(data:GoldMinerRoomData,id:string) {
 const p=data.miners[id],h=p.hook,at=Date.parse(data.serverTime),length=Math.max(48,h.length);
 const blend=h.phase==='return'?Math.max(0,Math.min(1,(100-length)/52)):0;
 const angle=h.phase==='swing'?swingAngle(data,id,at):h.angle+(swingAngle(data,id,at)-h.angle)*blend;
 return {length,angle};
}
/** Buffered remote playback only advances through known snapshots; late packets cannot rewind it. */
export class MiningMotion {
 private frames:GoldMinerRoomData[]=[];
 private round=-1;private last=0;private anchor=0;private anchorLocal=0;private playhead=0;
 accept(data:GoldMinerRoomData,now:number) {
  const at=Date.parse(data.serverTime);if(!Number.isFinite(at))return;
  if(this.round!==data.round){this.round=data.round;this.frames=[];this.anchor=at;this.anchorLocal=now;this.playhead=at-350;this.last=now;}
  const previous=this.frames.at(-1);if(previous&&at<=Date.parse(previous.serverTime))return;
  this.frames.push(data);
  // Retain the interpolation bracket, including during a network stall.
  while(this.frames.length>2&&Date.parse(this.frames[1].serverTime)<this.playhead)this.frames.shift();
 }
 time(now:number){return this.anchor+now-this.anchorLocal;}
 advance(now:number){const newest=this.frames.at(-1);if(newest)this.playhead=Math.min(Date.parse(newest.serverTime),this.playhead+Math.max(0,now-this.last));this.last=now;}
 playbackTime(){return this.playhead;}
 snapshot(){let selected=this.frames[0];for(const frame of this.frames){if(Date.parse(frame.serverTime)>this.playhead)break;selected=frame;}return selected;}
 render(id:string) {
  if(!this.frames.length)return;
  let left=this.frames[0],right=left;
  for(const frame of this.frames){if(Date.parse(frame.serverTime)<=this.playhead)left=frame;else{right=frame;break;}right=left;}
  if(!left.miners[id]||!right.miners[id])return;
  const a=pose(left,id),b=pose(right,id),start=Date.parse(left.serverTime),end=Date.parse(right.serverTime),t=end>start?Math.max(0,Math.min(1,(this.playhead-start)/(end-start))):0;
  const length=a.length+(b.length-a.length)*t,angle=a.angle+(b.angle-a.angle)*t,p=left.miners[id];
  return {x:p.x+Math.sin(angle)*length,y:p.y+Math.cos(angle)*length,length,angle};
 }
}
