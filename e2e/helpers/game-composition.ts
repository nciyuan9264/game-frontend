import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
const fixtures = JSON.parse(readFileSync(new URL('../../src/features/dev-preview/game-ui-fixtures.json', import.meta.url), 'utf8')) as Record<string, { roomID: string; matchID: string; seq: number; view: Record<string, { playerId: string; playerID?: string; roomData: { players: Record<string, Record<string, unknown>>; playerOrder: string[] } }> }>;
export type CompositionSnapshot = (typeof fixtures)[string];
const ranked = new Set(['acquire','azul','catan','yahtzee','sevenwonders','carcassonne','tickettoride','splendor','loveletter','sixnimmt','forsale']);
export async function installCompositionGame(page: Page, game: string, { empty = false, loading = false, playSnapshot }: { empty?: boolean; loading?: boolean; playSnapshot?: CompositionSnapshot } = {}) {
  const play = structuredClone(playSnapshot ?? fixtures[game]);
  const view = Object.values(play.view)[0];
  const self = view.playerId || view.playerID || 'preview-player';
  const maxPlayers = game === 'acquire' ? 6 : game === 'yahtzee' ? 4 : 5;
  const players = [self, 'qa-peer'].map((id, seatIndex) => ({ userID:id, playerID:id, displayName:seatIndex ? '同桌玩家' : '测试玩家', avatar:'', seatIndex, online:true, ready:true, ai:false }));
  let room = { roomID:play.roomID, gameType:game, status:'match',visibility:'public', ownerUserID:self,ownerPlayerID:self,maxPlayers,playerCount:players.length,
    currentMatchID:play.matchID,currentMatchStatus:'preparing',nextRoundNo:1,createdAt:'2026-12-25T00:00:00Z',updatedAt:'2026-12-25T00:00:00Z',players,metrics:{} };
  let snapshot: unknown = {schemaVersion:2,type:'MATCH_SYNC',roomID:play.roomID,matchID:play.matchID,seq:1,phaseVersion:1,turnNumber:0,ownerID:self,playerID:self,visibility:'public',status:'match',maxPlayers,playerOrder:players.map(p=>p.playerID),players:Object.fromEntries(players.map(p=>[p.playerID,p]))};
  let releaseProfile: (() => void) | undefined;
  const profileReady = new Promise<void>(resolve => { releaseProfile = resolve; });
  if (!loading) releaseProfile?.();
  await page.route('**/pam-api/**',async route=>{
    const path=new URL(route.request().url()).pathname;let data: unknown = {};
    if(path.endsWith('/auth/profile')) { await profileReady; data={user_id:self,display_name:'测试玩家',email:'player@example.com',avatar:'',roles:['player']}; }
    else if(path.endsWith('/auth/acquisition-survey'))data={completed:true,options:[]};
    else if(path.endsWith('/rooms'))data={rooms:empty?[]:[room]};
    else if(path.includes('/rooms/'))data=room;
    else if(path.endsWith('/history/stats'))data={totalGames:21,wins:9,winRate:9/21,avgScore:35579,gamesByRole:{},winsByRole:{}};
    else if(path.endsWith('/rankings')) data={gameType:game,entries:Array.from({length:8},(_,i)=>({userID:i?`qa-${i}`:self,playerID:i?`qa-${i}`:self,displayName:i?`同桌玩家 ${i}`:'测试玩家',avatar:'',totalGames:21-i,metric:ranked.has(game)?{rank:{avgRank:1+i/10}}:{[game==='forsale'?'forSale':game]:{wins:9-i,winRate:.6-i/30}}}))};
    else if(path.endsWith('/history/games'))data={games:[],page:{limit:20,offset:0,total:0,hasMore:false,nextOffset:0}};
    await route.fulfill({json:{status_code:0,message:'ok',data}}).catch(()=>undefined);
  });
  await page.routeWebSocket('**', socket=>{ socket.send(JSON.stringify(snapshot)); socket.onMessage(()=>{}); });
  return {roomID:play.roomID,releaseLoading:()=>releaseProfile?.(),startPlay:()=>{
    const actual = (view.roomData.playerOrder ?? Object.keys(view.roomData.players)).map((id,seatIndex)=>({...view.roomData.players[id],userID:id,playerID:id,seatIndex,online:true,ready:true,ai:false}));
    room={...room,status:'playing',currentMatchStatus:'playing',players:actual as typeof players,playerCount:actual.length};snapshot=play;
  }};
}
