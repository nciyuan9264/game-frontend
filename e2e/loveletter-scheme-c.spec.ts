import { expect, test, type Page } from '@playwright/test';
import { ai, gameSnapshot, human, letterSession } from './fixtures/loveletter-scheme-c';

const boxes = (page: Page) => page.evaluate(() => Object.fromEntries(
  ['[data-ll-board]', '[data-ll-table]', '[data-game-board-actions]', '[data-game-primary-action]'].map(selector => {
    const r = document.querySelector(selector)!.getBoundingClientRect();
    return [selector, { x: r.x, y: r.y, width: r.width, height: r.height }];
  }),
));
async function stable(page: Page, before: Awaited<ReturnType<typeof boxes>>) {
  const after = await boxes(page);
  for (const key of Object.keys(before)) for (const dimension of ['x', 'y', 'width', 'height'] as const)
    expect(Math.abs(before[key][dimension] - after[key][dimension]), `${key} ${dimension}`).toBeLessThanOrEqual(1);
}
async function viewport(page: Page) {
  const state = await page.evaluate(() => ({
    height: document.documentElement.scrollHeight, width: document.documentElement.scrollWidth,
    h: window.innerHeight, w: window.innerWidth,
  }));
  expect(state.height).toBeLessThanOrEqual(state.h);
  expect(state.width).toBeLessThanOrEqual(state.w);
  await expect(page.locator('[data-game-primary-action] button').last()).toBeInViewport();
  const button = await page.locator('[data-game-primary-action] button').last().boundingBox();
  expect(button!.height).toBeGreaterThanOrEqual(44);
  for (const selector of ['[data-ll-table]', '[data-ll-hand]', '[data-game-board-actions]']) {
    const r = await page.locator(selector).boundingBox();
    expect(r!.height).toBeGreaterThan(40);
    expect(r!.y + r!.height).toBeLessThanOrEqual(state.h);
  }
  for (const card of await page.locator('[data-ll-hand] [data-ll-card]').all()) {
    await expect(card).toBeInViewport({ ratio: 1 });
    const font = await card.locator('[data-ll-card-description]').evaluate(n => parseFloat(getComputedStyle(n).fontSize));
    expect(font).toBeGreaterThanOrEqual(12);
  }
}
const sizes = [[320,568],[333,720],[360,800],[390,844],[700,760],[767,761],[768,760],[1024,768],[1440,900],[1920,1080],[2560,1440],[390,640],[390,641]];
for (const [width,height] of sizes) test(`scheme C stable playable layout ${width}x${height}`, async ({ page }, info) => {
  await page.setViewportSize({width,height});
  await letterSession(page);
  await viewport(page);
  await expect(page.locator('[data-game-match-topbar]')).toHaveCount(1);
  await expect(page.locator('.ll-game-header,.ll-mobile-dock')).toHaveCount(0);
  if ([320,390,1440,2560].includes(width)) await page.screenshot({path:info.outputPath(`loveletter-${width}x${height}.png`)});
});

for (const width of [320,390,1440]) test(`guard choice, pending and next player keep geometry at ${width}`, async ({ page }) => {
  await page.setViewportSize({width,height:width === 320 ? 568 : 900});
  const initial = gameSnapshot(); const runtime = await letterSession(page,initial);
  const before = await boxes(page);
  await page.getByRole('button',{name:'选择卫兵',exact:true}).click();
  await expect(page.locator('[data-ll-hand] button[aria-pressed="true"]')).toHaveCount(1);
  await expect(page.getByRole('dialog')).toHaveCount(0); await stable(page,before);
  const metadata = structuredClone(initial); metadata.seq++; metadata.view.loveletter.roomData.players[ai.playerID].online = false;
  runtime.send(metadata); await expect(page.locator('[data-ll-hand] button[aria-pressed="true"]')).toHaveCount(1); await stable(page,before);
  if (width < 768) await page.getByRole('button',{name:'打出卫兵',exact:true}).click();
  const choices = width < 768 ? page.getByRole('dialog',{name:'写下你的选择'}) : page.locator('[data-game-board-actions]');
  await expect(choices.locator('.ll-action-title + h2 > small')).toHaveCSS('font-size','12px');
  await choices.getByRole('button',{name:/静候者/}).click();
  await choices.locator('.ll-guesses').getByRole('button',{name:/9\s*公主/}).click(); await stable(page,before);
  if (width < 768) await choices.getByRole('button',{name:'确认打出卫兵',exact:true}).click();
  else await page.getByRole('button',{name:'打出卫兵',exact:true}).click();
  await expect.poll(() => runtime.commands.filter(c=>c.includes('"game_play_card"')).length).toBe(1);
  expect(runtime.commands.find(c=>c.includes('"game_play_card"'))).toContain('"guessRank":9');
  await stable(page,before);
  const next = structuredClone(initial);next.seq+=2;
  next.view.loveletter.roomData.currentPlayer=ai.playerID;next.view.loveletter.roomData.gameStatus='draw';
  next.view.loveletter.privateData.hand=[{cardID:'princess-1',rank:9}];next.view.loveletter.privateData.legalCardIDs=[];
  next.view.loveletter.roomData.activityLog.push({id:2,roundNo:2,kind:'play',playerID:human.playerID,cardRank:1,automatic:false,private:false,summary:'卫兵猜测未命中。',...{targetPlayerID:ai.playerID,success:false}});
  runtime.send(next);
  await expect(page.getByRole('heading',{name:/静候者.*正在斟酌/}).first()).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0); await stable(page,before);
  await expect(page.getByRole('button',{name:/继续回合|交给.*|下一回合/})).toHaveCount(0);
  await expect.poll(()=>page.locator('[data-ll-flight="play"]').count()).toBe(1);
  await expect.poll(()=>page.locator('[data-ll-particles]').getAttribute('data-ll-particle-count')).not.toBe('0');
  await viewport(page);
});

test('six players remain accessible without compressing seats',async({page})=>{
  await page.setViewportSize({width:320,height:568});const initial=gameSnapshot();
  for(let index=2;index<6;index++){
    const id=`ai_${index}`;
    initial.view.loveletter.roomData.playerOrder.push(id);
    Object.assign(initial.view.loveletter.roomData.players,{[id]:{...ai,playerID:id,seatIndex:index,displayName:`来信者${index}`}});
    Object.assign(initial.view.loveletter.playerData,{[id]:{...initial.view.loveletter.playerData[ai.playerID],discards:[]}});
  }
  await letterSession(page,initial);await viewport(page);
  const rail=page.getByRole('region',{name:/对手席位/});await rail.focus();await rail.press('ArrowRight');
  await expect.poll(()=>rail.evaluate(n=>n.scrollLeft)).toBeGreaterThan(260);await rail.press('ArrowRight');
  await expect(page.locator('[data-ll-player="ai_5"]')).toBeInViewport();
  await page.locator('[data-ll-player="ai_5"]').click();await expect(page.getByRole('dialog',{name:/来信者5/})).toBeVisible();
});

test('private reveal survives opponents updates and closes without advancing the turn',async({page})=>{
  await page.setViewportSize({width:390,height:844});const initial=gameSnapshot();const runtime=await letterSession(page,initial);
  const next=structuredClone(initial);next.seq++;
  Object.assign(next.view.loveletter.privateData,{effect:{effectID:'priest-private',kind:'priest',targetPlayerID:ai.playerID,targetRank:4,summary:'秘密查看了目标手牌。'}});
  next.view.loveletter.roomData.currentPlayer=ai.playerID;runtime.send(next);
  const secret=page.getByRole('dialog',{name:'只给你看的秘密'});await expect(secret).toBeVisible();
  await expect(secret.locator('[data-ll-card]')).toHaveAttribute('aria-label','4 侍女');
  const metadata=structuredClone(next);metadata.seq++;runtime.send(metadata);await expect(secret).toBeVisible();
  await secret.getByRole('button',{name:/收起秘密/}).click();await expect(secret).toHaveCount(0);
  expect(runtime.commands.filter(c=>c.includes('game_'))).toHaveLength(0);
  await expect(page.getByRole('heading',{name:/静候者.*正在斟酌/}).first()).toBeVisible();
});

test('chancellor selection has a reachable fixed confirmation on compact phones',async({page})=>{
  await page.setViewportSize({width:320,height:568});const initial=gameSnapshot('chancellor');
  initial.view.loveletter.privateData.hand=[{cardID:'guard-1',rank:1},{cardID:'princess-1',rank:9},{cardID:'priest-1',rank:2}];
  const runtime=await letterSession(page,initial);const dialog=page.getByRole('dialog',{name:'大臣 · 留一封，其余沉底'});
  await expect(dialog).toBeVisible();await dialog.getByRole('button',{name:'保留公主',exact:true}).click();
  await dialog.getByRole('button',{name:'交换沉底顺序'}).click();
  const confirm=dialog.getByRole('button',{name:/保留所选，确认沉底/});await expect(confirm).toBeInViewport({ratio:1});await confirm.click();
  await expect.poll(()=>runtime.commands.some(c=>c.includes('"bottomCardIDs":["priest-1","guard-1"]'))).toBe(true);
});

test('reduced motion keeps immediate choices with no flight or particles',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});await page.setViewportSize({width:390,height:844});
  const initial=gameSnapshot(),runtime=await letterSession(page,initial);
  await page.getByRole('button',{name:'选择卫兵'}).click();await expect(page.locator('[data-ll-hand] button[aria-pressed="true"]')).toHaveCount(1);
  const next=structuredClone(initial);next.seq++;next.view.loveletter.roomData.activityLog.push({id:2,roundNo:2,kind:'play',playerID:ai.playerID,cardRank:4,automatic:false,private:false,summary:'侍女保护。'});runtime.send(next);
  await expect(page.locator('[data-ll-flight]')).toHaveCount(0);await expect(page.locator('[data-ll-particles]')).toHaveAttribute('data-ll-particle-count','0');await viewport(page);
});

test('information panel stays open on player change, keyboard can cancel choices',async({page})=>{
  await page.setViewportSize({width:390,height:844});const initial=gameSnapshot(),runtime=await letterSession(page,initial);
  await page.getByRole('button',{name:'公开记录',exact:true}).click();
  const next=structuredClone(initial);next.seq++;next.view.loveletter.roomData.currentPlayer=ai.playerID;runtime.send(next);
  await expect(page.getByRole('dialog',{name:/庭院动态/})).toBeVisible();await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);await expect(page.getByRole('button',{name:'公开记录',exact:true})).toBeFocused();
});

test('server favor changes launch bounded heart confetti and then stop',async({page})=>{
  await page.setViewportSize({width:390,height:844});const initial=gameSnapshot(),runtime=await letterSession(page,initial);
  await expect(page.locator('[data-ll-particles]')).toHaveAttribute('data-ll-particle-count','0');
  const next=structuredClone(initial);next.seq++;next.view.loveletter.playerData[human.playerID].favors=3;runtime.send(next);
  await expect(page.locator('[data-ll-hand] .ll-hearts')).toHaveAttribute('aria-label','3 / 6 枚好感');
  await expect.poll(async()=>Number(await page.locator('[data-ll-particles]').getAttribute('data-ll-particle-count'))).toBeGreaterThan(0);
  expect(Number(await page.locator('[data-ll-particles]').getAttribute('data-ll-particle-count'))).toBeLessThanOrEqual(96);
  expect(await page.locator('[data-ll-particles]').evaluate(n=>(n as HTMLCanvasElement).width/n.getBoundingClientRect().width)).toBeLessThanOrEqual(2.01);
  const metadata=structuredClone(next);metadata.seq++;runtime.send(metadata);
  await expect(page.locator('[data-ll-particles]')).toHaveAttribute('data-ll-particle-count','0',{timeout:3000});
  expect(runtime.commands.filter(c=>c.includes('game_'))).toHaveLength(0);
});

test('200 percent text keeps a reachable hand and confirmation without document scrolling',async({page})=>{
  await page.setViewportSize({width:320,height:568});await letterSession(page);
  await page.evaluate(()=>{
    const elements=[...document.querySelectorAll<HTMLElement>('body *')].filter(n=>!n.closest('[aria-hidden=true]')&&n.tagName!=='SVG');
    const sizes=elements.map(n=>({n,size:parseFloat(getComputedStyle(n).fontSize)}));
    for(const{n,size}of sizes)if(size>0)n.style.setProperty('font-size',`${size*2}px`,'important');
  });
  await expect(page.locator('[data-game-primary-action] button').last()).toBeInViewport({ratio:1});
  await page.getByRole('button',{name:'选择卫兵',exact:true}).click();
  await page.getByRole('button',{name:'打出卫兵',exact:true}).click();
  const dialog=page.getByRole('dialog',{name:'写下你的选择'});await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button',{name:'确认打出卫兵',exact:true})).toBeInViewport({ratio:1});
  expect(await page.evaluate(()=>document.documentElement.scrollHeight)).toBeLessThanOrEqual(568);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('C uses its actual garden illustrations for all ten roles',async({page},info)=>{
  await page.setViewportSize({width:390,height:844});
  const initial=gameSnapshot(),view=initial.view.loveletter;
  view.privateData.hand=[{cardID:'guard-1',rank:1},{cardID:'priest-2',rank:2}];
  view.privateData.legalCardIDs=['guard-1','priest-2'];
  Object.assign(view.privateData.legalTargets,{'priest-2':[ai.playerID]});
  view.roomData.roundNo=3;view.roomData.goal=5;view.roomData.deckCount=6;view.roomData.burnCards=[];
  view.roomData.playerOrder.push('ai_3');
  Object.assign(view.roomData.players,{[ai.playerID]:{...ai,displayName:'艾琳'},ai_3:{...ai,playerID:'ai_3',displayName:'奥利弗',seatIndex:2}});
  Object.assign(view.playerData,{ai_3:{...view.playerData[ai.playerID],discards:[]}});
  view.roomData.lastData={id:2,roundNo:3,kind:'draw',playerID:human.playerID,cardRank:2,automatic:false,private:false,summary:'艾琳的侍女保护已结束。'};
  await letterSession(page,initial);await viewport(page);
  await expect(page.locator('[data-ll-hand] [data-ll-art-source="garden-original"]')).toHaveCount(2);
  await expect(page.getByText('新来信',{exact:true})).toBeVisible();
  await page.screenshot({path:info.outputPath('c-three-player-mobile.png')});
  await page.getByRole('button',{name:'角色速查',exact:true}).click();
  const reference=page.getByRole('dialog');
  const portraits=reference.locator('[data-ll-art]');await expect(portraits).toHaveCount(10);
  for(const portrait of await portraits.all()){
    const rank=Number(await portrait.getAttribute('data-ll-art'));
    await expect(portrait).toHaveAttribute('data-ll-art-source',[1,2,9].includes(rank)?'garden-original':'garden-court');
    const src=await portrait.locator('> span').evaluate(n=>getComputedStyle(n).backgroundImage.match(/url\("?(.*?)"?\)/)?.[1]??'');
    expect(src).not.toContain('portraits.webp');expect((await page.request.get(src)).ok()).toBe(true);
  }
  await page.screenshot({path:info.outputPath('c-role-reference.png')});
});

test('C card follows a swipe and opens selection without playing prematurely',async({page})=>{
  await page.setViewportSize({width:390,height:844});const runtime=await letterSession(page);
  const card=page.getByRole('button',{name:'选择卫兵',exact:true}),before=await boxes(page);
  const rect=await card.boundingBox();const x=rect!.x+rect!.width/2,y=rect!.y+rect!.height/2;
  await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x,y-75,{steps:8});
  await expect.poll(async()=>Math.abs((await card.boundingBox())!.y-rect!.y)).toBeGreaterThan(2);
  await page.mouse.up();await expect(page.getByRole('dialog',{name:'写下你的选择'})).toBeVisible();
  expect(runtime.commands.filter(c=>c.includes('"game_play_card"'))).toHaveLength(0);
  await stable(page,before);
});
