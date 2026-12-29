import {spawn,type ChildProcess} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {test,expect} from '@playwright/test';
import type {GoldMinerRoomView} from '../src/api/generated/game-platform';
test.setTimeout(180000);
let server:ChildProcess|undefined,buildDir='',engine='';
test.beforeAll(async()=>{buildDir=mkdtempSync(path.join(tmpdir(),'goldminer-live-'));const binary=path.join(buildDir,'engine');const env={...process.env,GOROOT:'/usr/local/go',GOCACHE:'/tmp/goldminer-go-cache',GOLDMINER_PREVIEW_ADDR:'127.0.0.1:0'};await new Promise<void>((resolve,reject)=>{const build=spawn('go',['build','-o',binary,'./cmd/goldminer-preview'],{cwd:'../game-platform',env});let output='';build.stderr.on('data',data=>output+=String(data));build.on('error',reject);build.on('exit',code=>code===0?resolve():reject(Error(output)))});server=spawn(binary,[],{env});engine=await new Promise<string>((resolve,reject)=>{server!.stdout!.on('data',data=>{const m=String(data).match(/GOLDMINER_PREVIEW_WS=(\S+)/);if(m)resolve(m[1])});server!.on('error',reject);server!.on('exit',code=>reject(Error(`engine exited ${code}`)))});});
test.afterAll(()=>{server?.kill();if(buildDir)rmSync(buildDir,{recursive:true,force:true})});
test('eight independent miners share one real engine, retain geometry and reconnect',async({browser})=>{
 const contexts=await Promise.all(Array.from({length:8},()=>browser.newContext({viewport:{width:390,height:844}})));const pages=await Promise.all(contexts.map(c=>c.newPage()));const views:GoldMinerRoomView[][]=pages.map(()=>[]);const matches:Record<string,unknown>[][]=pages.map(()=>[]);
 for(const [i,p]of pages.entries()){await p.addInitScript(()=>{const Native=window.WebSocket;window.WebSocket=class extends Native{constructor(url:string|URL){super(url);(window as unknown as {engineSocket:WebSocket}).engineSocket=this}}});p.on('websocket',s=>s.on('framereceived',ev=>{const m=JSON.parse(String(ev.payload));if(m.view?.goldminer)views[i].push(m.view.goldminer);if(m.type==='MATCH_SYNC')matches[i].push(m)}));const q=new URLSearchParams({__preview:'1',game:'goldminer',scene:'room-ready',controls:'0',roomID:'PREVIEW-GOLDMINER',engine,player:i===0?'preview-player':`miner-${i}`});await p.goto(`/game/goldminer/match?${q}`);}
 const send=async(i:number,type:string,payload:unknown)=>pages[i].evaluate(({type,payload})=>{(window as unknown as {engineSocket:WebSocket}).engineSocket.send(JSON.stringify({schemaVersion:2,commandID:crypto.randomUUID(),matchID:'preview-goldminer-r1',type,payload}))},{type,payload});
 await expect.poll(()=>Object.keys(matches[0].at(-1)?.players??{}).length).toBe(8);
 for(let i=1;i<8;i++)await send(i,'match_ready',{common:{matchReady:{ready:true}}});
 await pages[0].getByRole('combobox',{name:'采矿模式'}).click();await pages[0].getByRole('option',{name:'限时对抗'}).click();await expect.poll(()=>((matches[0].at(-1)?.setup as {goldminer?:{mode:string}})?.goldminer?.mode)).toBe('competitive');
 await send(0,'game_configure',{goldminer:{configure:{mode:'competitive',rules:{roundSeconds:10,shopSeconds:5,targets:[100000,200000,300000,400000,500000,600000,700000,800000],cooperativeTargets:[1,2,3,4,5,6,7,8]}}}});
 await pages[0].getByRole('button',{name:'开始采矿',exact:true}).click();await pages[0].getByRole('dialog').getByRole('button',{name:'确认开局',exact:true}).click();
 await expect.poll(()=>views[0].at(-1)?.roomData.gameStatus).toBe('play');
 const measure=()=>pages[0].evaluate(()=>['[data-game-board-area]','[data-game-board-actions]'].map(sel=>{const r=document.querySelector(sel)!.getBoundingClientRect();return [r.x,r.y,r.width,r.height]}));const before=await measure();await pages[0].getByRole('button',{name:'下钩',exact:true}).click();await expect.poll(()=>views[0].at(-1)?.roomData.miners['preview-player'].hook.phase).not.toBe('swing');const after=await measure();for(let i=0;i<2;i++)for(let j=0;j<4;j++)expect(Math.abs(before[i][j]-after[i][j])).toBeLessThanOrEqual(1);
 for(let i=1;i<8;i++)await send(i,'game_drop',{goldminer:{drop:{round:1}}});await expect.poll(()=>views[0].at(-1)?.roomData.activityLog.filter(e=>e.kind==='drop').length).toBe(8);
 const round=views[0].at(-1)!.roomData.round;await pages[7].reload();await expect.poll(()=>views[7].at(-1)?.roomData.round).toBe(round);await expect(pages[7].locator('canvas')).toBeVisible();
 await expect.poll(()=>views[0].at(-1)?.roomData.gameStatus,{timeout:20000}).toBe('end');await expect(pages[0].locator('[data-game-final-result]')).toBeVisible();expect(views[0].at(-1)!.roomData.playerOrder).toHaveLength(8);await pages[0].screenshot({path:'/tmp/goldminer-live-eight-result.png'});
 await Promise.all(contexts.map(c=>c.close()));
});
