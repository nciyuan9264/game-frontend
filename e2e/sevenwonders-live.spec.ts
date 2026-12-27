import { test, expect } from '@playwright/test';
const engine = process.env.SEVENWONDERS_ENGINE_URL || 'ws://127.0.0.1:18411/ws';
for (const [width,height] of [[1440,900],[390,844],[320,568]]) test(`Seven Wonders real engine: ${width} draft and human/AI actions`,async({page})=>{
 await page.setViewportSize({width,height});
 let state: {playerId:string;roomData:{gameStatus:string;currentPlayer:string;turnNumber:number;activityLog:{playerID:string}[]}}|undefined;
 page.on('websocket',socket=>socket.on('framereceived',event=>{try{const data=JSON.parse(String(event.payload));if(data.view?.sevenwonders)state=data.view.sevenwonders;}catch{}}));
 await page.goto(`/game/sevenwonders/match?__preview=1&game=sevenwonders&scene=play&roomID=PREVIEW-SEVENWONDERS&controls=0&engine=${encodeURIComponent(engine)}`);
 await expect(page.locator('.sw-draft-grid')).toBeVisible();
 for(let index=0;index<4;index++){
  await expect.poll(()=>!!state&&state.roomData.currentPlayer===state.playerId&&state.roomData.gameStatus==='draft_wonders').toBe(true);
  await page.locator('.sw-draft-grid>button').first().click();
  await page.getByRole('button',{name:/确认选择/}).click();
 }
 await expect(page.locator('[data-sw-board]')).toBeVisible();
 for(let index=0;index<3;index++){
  await expect.poll(()=>!!state&&state.roomData.currentPlayer===state.playerId&&state.roomData.gameStatus==='playing').toBe(true);
  const turn=state!.roomData.turnNumber;
  await page.locator('[data-game-action-body] .sw-candidate-row>button').first().click();
  const scope=width<768?page.getByRole('dialog'):page.locator('[data-game-board-actions]');
  await scope.getByRole('tab',{name:'弃牌换币',exact:true}).click();
  await scope.getByRole('button',{name:/确认弃牌/}).click();
  await expect.poll(()=>state?.roomData.turnNumber).toBeGreaterThan(turn);
 }
 await expect.poll(()=>!!state&&state.roomData.currentPlayer===state.playerId).toBe(true);
 expect(state!.roomData.activityLog.some(action=>action.playerID.startsWith('ai_'))).toBe(true);
 await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight)).toBe(true);
 await page.screenshot({path:`../.artifacts/sevenwonders/ui-fixes/real-engine-${width}.png`});
});
