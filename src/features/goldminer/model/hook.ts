import type {GoldMinerRoomData} from '@/api/generated/game-platform';
export const idleHookLength = 48;
/** Presentation follows the authority's angle/velocity; idle hooks hang below the winch. */
export function hookPose(data: GoldMinerRoomData, id: string, elapsedSeconds: number) {
 const miner=data.miners[id], hook=miner.hook;
 const elapsed=Math.max(0,elapsedSeconds);
 let angle=hook.angle, length=hook.length;
 if(hook.phase==='swing') {
  const timestamp=Date.parse(data.serverTime), start=Date.parse(data.roundStart);
  const seconds=(timestamp-(Number.isFinite(start)?start:timestamp))/1000+elapsed;
  angle=Math.sin(seconds*1.45+(data.players[id]?.seatIndex??data.playerOrder.indexOf(id))*.37)*1.15;
  length=Math.max(idleHookLength,length);
 } else if(hook.phase==='extend') length=Math.min(650,Math.max(idleHookLength,length+hook.speed*elapsed));
 else length=Math.max(idleHookLength,length-hook.speed*elapsed*(hook.itemID>0&&miner.buffs.strength?1.5:1));
 return {x:miner.x+Math.sin(angle)*length,y:miner.y+Math.cos(angle)*length,angle,length};
}
