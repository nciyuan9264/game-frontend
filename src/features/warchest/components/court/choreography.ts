import { UNIT_IDS } from '../../model';
import type { Effect, Kind } from './model';
export type AttackProfile = { title: string; en: string; hit: number; stop: number; end: number; pull: number; reach: number; weight: number };
const charge = {title:'铁骑冲阵',en:'CAVALRY · CHARGE',hit:430,stop:85,end:1840,pull:10,reach:37,weight:1};
const thrust = {title:'长枪突刺',en:'PIKEMAN · THRUST',hit:500,stop:75,end:1940,pull:7,reach:29,weight:.84};
const steel = {title:'盾锋重斩',en:'SHIELD & STEEL',hit:560,stop:110,end:2110,pull:6,reach:22,weight:1.2};
const arrow = {title:'金弦一矢',en:'GOLDEN ARROW',hit:640,stop:55,end:2050,pull:5,reach:0,weight:.65};
export const ATTACK_PROFILES = Object.fromEntries([...UNIT_IDS,'royal'].map(kind => [kind,
  ['archer','crossbow'].includes(kind) ? arrow : ['cavalry','light','lancer'].includes(kind) ? charge
    : kind==='pike' ? thrust : steel])) as Record<Kind,AttackProfile>;
export type CeremonyKind = 'deploy' | 'bolster' | 'control' | 'recruit' | 'round' | 'victory';
export const CEREMONIES: Record<CeremonyKind,{title:string;en:string;duration:number;impact:number}> = {
  deploy:{title:'援军入阵',en:'REINFORCEMENTS',duration:1650,impact:490},
  bolster:{title:'军阵加固',en:'RANKS REINFORCED',duration:1710,impact:560},
  control:{title:'战旗升起',en:'STANDARD RAISED',duration:2060,impact:460},
  recruit:{title:'新兵应召',en:'ANSWER THE CALL',duration:1740,impact:530},
  round:{title:'军令已至',en:'ORDERS FROM THE CROWN',duration:1970,impact:430},
  victory:{title:'王庭加冕',en:'THE FIELD IS YOURS',duration:3200,impact:680},
};
export const isCeremony = (kind:string): kind is CeremonyKind => kind in CEREMONIES;
export function effectDuration(effect:Effect, reduced=false) {
  if (reduced) return 160;
  if (effect.kind==='attack') return ATTACK_PROFILES[effect.attack?.attacker.kind || 'sword'].end;
  if (isCeremony(effect.kind)) return CEREMONIES[effect.kind].duration;
  return effect.kind==='move' ? 650 : 450;
}
