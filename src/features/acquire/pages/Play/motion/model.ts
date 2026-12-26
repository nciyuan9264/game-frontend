import type { GameSnapshot } from '../../../model/session';
import { companyKeys, type Company } from '../../../model/types';

export type MotionKind = 'select' | 'place' | 'found' | 'expand' | 'merge' | 'settle' | 'buy' | 'payout' | 'turn' | 'finish';
export interface MotionFrame {
  identity: string; signature: string; status: string; actor: string; turn: number;
  tiles: Record<string, string>; companies: Record<Company, { size:number; price:number }>;
  money: number; stocks: Record<Company, number>; hand: string[];
  merging: Company[]; survivor?: Company; lastTile?: string;
}
export interface MotionScene {
  id: string; kind: MotionKind; tile?: string; company?: Company;
  cells: string[]; sources: string[]; drawn: string[];
  cash: number; stocks: Partial<Record<Company, number>>;
  actor: string; duration: number; impact: number;
}

export function motionFrame(data: GameSnapshot): MotionFrame {
  const frame = {
    identity: `${data.roomID}:${data.matchID ?? ''}:${data.playerId}`,
    status: data.roomData.gameStatus, actor: data.roomData.currentPlayer, turn: data.turnNumber ?? 0,
    tiles: Object.fromEntries(Object.entries(data.roomData.tiles).map(([key,tile])=>[key,tile.belong])),
    companies: Object.fromEntries(companyKeys.map(key=>[key,{size:data.roomData.companyInfo[key].tiles,price:data.roomData.companyInfo[key].stockPrice}])) as MotionFrame['companies'],
    money: data.playerData.money, stocks: {...data.playerData.stocks} as Record<Company,number>, hand:[...(data.playerData.tiles ?? [])],
    merging: [...(data.tempData.merge_selection_temp?.mainCompany ?? []),...(data.tempData.merge_selection_temp?.otherCompany ?? [])] as Company[],
    survivor: data.tempData.merge_main_company_temp as Company || undefined, lastTile:data.tempData.last_tile_key,
  };
  return {...frame,signature:JSON.stringify(frame)};
}

export function sceneFromFrames(previous: MotionFrame, next: MotionFrame): MotionScene | undefined {
  if(previous.identity!==next.identity||previous.signature===next.signature)return;
  const common={id:next.signature,actor:previous.actor,cells:[] as string[],sources:[] as string[],drawn:[] as string[],cash:0,stocks:{} as MotionScene['stocks'],duration:1300,impact:420};
  if(next.status==='end')return previous.status!=='end'?{...common,kind:'finish',duration:1500,impact:80}:undefined;
  if(previous.status==='end')return;
  if(previous.status==='waiting')return next.status!=='waiting'?{...common,kind:'turn',duration:900,impact:80}:undefined;
  const added=Object.keys(next.tiles).filter(key=>!previous.tiles[key]&&!!next.tiles[key]);
  const changed=Object.keys(next.tiles).filter(key=>previous.tiles[key]&&next.tiles[key]!==previous.tiles[key]);
  const born=companyKeys.filter(key=>!previous.companies[key].size&&next.companies[key].size>0);
  const lost=companyKeys.filter(key=>previous.companies[key].size>0&&!next.companies[key].size);
  const expanded=companyKeys.filter(key=>previous.companies[key].size>0&&next.companies[key].size>previous.companies[key].size);
  const stocks=Object.fromEntries(companyKeys.map(key=>[key,(next.stocks[key]??0)-(previous.stocks[key]??0)]).filter(([,value])=>value!==0)) as MotionScene['stocks'];
  const cash=next.money-previous.money;
  const drawn=next.hand.filter(key=>!previous.hand.includes(key));
  const enteringMerge=next.status.startsWith('merging')&&!previous.status.startsWith('merging');
  const company=born[0]??(lost.length?expanded[0]??next.survivor:undefined)??expanded[0]??companyKeys.find(key=>(stocks[key]??0)>0);
  const companyCells=company?Object.keys(next.tiles).filter(key=>next.tiles[key]===company):[];
  const sources=Object.keys(previous.tiles).filter(key=>lost.includes(previous.tiles[key] as Company)||enteringMerge&&next.merging.includes(previous.tiles[key] as Company));
  const base={...common,tile:next.lastTile&&added.includes(next.lastTile)?next.lastTile:added[0],company,cash,stocks,drawn,cells:companyCells.length?companyCells:added,sources};
  if(lost.length||enteringMerge)return {...base,kind:'merge',duration:1650,impact:added.length?420:180};
  if(born.length)return {...base,kind:'found',duration:1550,impact:180};
  if(added.length)return {...base,kind:expanded.length?'expand':'place'};
  if(Object.keys(stocks).length)return {...base,kind:previous.status==='mergingSettle'?'settle':'buy',duration:1250,impact:160};
  if(cash)return {...base,kind:cash>0?'payout':'buy',duration:1250,impact:120};
  if(drawn.length||next.actor!==previous.actor||next.turn!==previous.turn)return {...base,kind:'turn',duration:950,impact:80};
  if(changed.length||expanded.length)return {...base,kind:'expand',duration:1100,impact:120};
}
