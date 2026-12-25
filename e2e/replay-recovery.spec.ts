import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { TicketToRideRoomView } from '../src/api/generated/game-platform';
const fixtures = JSON.parse(readFileSync(new URL('../src/features/dev-preview/tickettoride-fixtures.json', import.meta.url), 'utf8')) as Record<string, TicketToRideRoomView>;
const profile={user_id:'preview-player',display_name:'回归玩家',email:'qa@gamebus.invalid',roles:['player'],avatar:''};
const players=fixtures.play.roomData.playerOrder.map((id,seatIndex)=>({id:String(seatIndex+1),gameID:'1',userID:id,playerID:id,displayName:id==='preview-player'?'回归玩家':'AI旅人',seatIndex,isAI:id!=='preview-player',finalStocks:0,isWinner:false,createdAt:'2026-12-24T12:00:00Z'}));
const game={id:'1',gameType:'tickettoride',roomID:'REPLAY-REG',maxPlayers:5,startedAt:'2026-12-24T12:00:00Z',endedAt:'2026-12-24T12:05:00Z',durationSeconds:300,endReason:'aborted',createdAt:'2026-12-24T12:00:00Z',updatedAt:'2026-12-24T12:05:00Z',players};
for(const width of [1440,390,320])test(`Ticket to Ride ${width}: failed replay page retries and advances`,async({page})=>{
 await page.setViewportSize({width,height:width===320?568:width===390?844:900});let allow=false;let failures=0;
 await page.route('**/pam-api/platform/**',async route=>{const u=new URL(route.request().url()),path=u.pathname.replace('/pam-api','');let data:unknown={};
 if(path.endsWith('/auth/profile'))data=profile;
 else if(path.endsWith('/auth/acquisition-survey'))data={completed:true,options:[]};
 else if(path.endsWith('/snapshots')){const offset=Number(u.searchParams.get('offset')??0);if(offset===20&&!allow){failures++;await route.fulfill({status:503,json:{status_code:503,message:'回放分页暂时不可用'}});return;}const count=Math.min(20,41-offset);data={snapshots:Array.from({length:count},(_,i)=>({tickettoride:{seq:offset+i-1,totalEvents:40,roomData:{...fixtures.play.roomData,turnNumber:offset+i+1},playersData:fixtures.play.playerData}})),totalSnapshots:41,totalEvents:40,page:{limit:20,offset,hasMore:offset+count<41,nextOffset:offset+count,total:41}};}
 else if(path.includes('/history/games/'))data={game,players,events:[]};
 await route.fulfill({json:{status_code:0,message:'ok',data}});});
 await page.goto('/game/tickettoride/replay/1');await expect(page.getByLabel('北美 36 座城市铁路地图')).toBeVisible();await expect(page.getByRole('button',{name:'继续加载',exact:true})).toBeVisible();expect(failures).toBeGreaterThan(0);expect(await page.getByLabel('回放进度').getAttribute('max')).toBe('40');
 await page.getByLabel('回放进度').evaluate((n:HTMLInputElement)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(n,'20');n.dispatchEvent(new Event('input',{bubbles:true}));});
 await expect(page.getByRole('button',{name:'下一手',exact:true})).toBeDisabled();allow=true;await page.getByRole('button',{name:'继续加载',exact:true}).click();await expect.poll(()=>page.getByLabel('回放进度').inputValue()).toBe('20');await expect(page.getByRole('button',{name:'继续加载',exact:true})).toHaveCount(0);await expect(page.getByRole('button',{name:'下一手',exact:true})).toBeEnabled();await page.getByRole('button',{name:'下一手',exact:true}).click();await expect.poll(()=>page.getByLabel('回放进度').inputValue()).toBe('21');
});
