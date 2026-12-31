import { MiningMotion } from '../model/motion';
import { MineralMotion } from '../model/mineral-motion';
import { swingAngle, predictedPose, type HookIntent, type HookController } from '../model/prediction';
import { hookPose, idleHookLength } from '../model/hook';
import { useEffect, useLayoutEffect, useRef, useState, type MutableRefObject } from 'react';
import type { GoldMinerRoomData } from '@/api/generated/game-platform';
import clawLeft from '../assets/characters/claw-left.svg';
import clawRight from '../assets/characters/claw-right.svg';
import miner from '../assets/characters/miner.png';
import small from '../assets/game-icons/gold-small.png';
import medium from '../assets/game-icons/gold-medium.png';
import large from '../assets/game-icons/gold-large.png';
import diamond from '../assets/game-icons/diamond.png';
import rock from '../assets/game-icons/rock.png';
import bag from '../assets/game-icons/mystery-bag.png';
import mole from '../assets/game-icons/mole.png';
import diamondMole from '../assets/game-icons/mole-with-diamond.png';
import bone from '../assets/game-icons/bone.png';
import skull from '../assets/game-icons/skull.png';
import tnt from '../assets/game-icons/tnt-barrel.png';
import mine from '../assets/backgrounds/mine-day.png';
import { GameScrollRegion } from '@/components/GameUI/GameScrollRegion';
const sources: Record<string, string> = { clawLeft, clawRight, miner, small, medium, large, diamond, rock, boulder: rock, bag, mole, 'diamond-mole': diamondMole, bone, skull, tnt, mine };
const colors = ['#ffe333', '#5ad2ff', '#fc8d82', '#b0e482', '#d29cfa', '#ffb05d', '#83e2d0', '#eb9acb'];
export function Board({ data, self, readonly = false, controller, onPhase }: {
    data: GoldMinerRoomData;
    self: string;
    readonly?: boolean;
 controller?: MutableRefObject<HookController | undefined>;
 onPhase?:(phase:string)=>void;
}) {
    const stage = useRef<HTMLDivElement>(null);
    const hud = useRef<HTMLDivElement>(null), tools = useRef<HTMLDivElement>(null);
    const [fit, setFit] = useState({ width: 0, height: 0, scores: false });
    const canvas = useRef<HTMLCanvasElement>(null), host = useRef<HTMLDivElement>(null), images = useRef<Record<string, HTMLImageElement>>({});
    const intent=useRef<HookIntent>();
 const reportedPhase=useRef<string>();
 const held=useRef<Record<string,GoldMinerRoomData["minerals"][number]>>({});
 const minerals=useRef(new MineralMotion());
 const mineralRound=useRef(data.round);
 const grips=useRef<Record<string,{value:number;last:number}>>({});
 const motion=useRef(new MiningMotion());
    const [zoom, setZoom] = useState(1);
 const latest = useRef({ data, received: performance.now(), zoom, readonly, self, controller, onPhase });
    latest.current = { data, received: latest.current.data === data ? latest.current.received : performance.now(), zoom, readonly, self, controller, onPhase };
    motion.current.accept(data,performance.now());
    const [seconds,setSeconds]=useState(0);
    useEffect(()=>{const update=()=>{const current=latest.current;setSeconds(Math.max(0,Math.ceil((Date.parse(current.data.turnDeadline||current.data.serverTime)-Date.parse(current.data.serverTime)-(readonly?0:performance.now()-current.received))/1000)))};update();const timer=window.setInterval(update,250);return()=>window.clearInterval(timer)},[readonly]);
    const pan = useRef({ x: 480, y: 300 });
    const drag = useRef<{
        x: number;
        y: number;
        px: number;
        py: number;
    }>();
    const view = useRef({ scale: 1, width: 0, height: 0 });
    useEffect(() => { pan.current = { x: 480, y: 300 }; }, [self, data.round]);
    useLayoutEffect(() => {
        const node = stage.current;
        if (!node) return;
        const measure = () => {
            const chrome = (tools.current?.offsetHeight ?? 44) + 2;
            const available = Math.max(0, node.clientHeight - chrome);
            const width = Math.max(0, Math.min(node.clientWidth, 962, available * 1.6 + 2));
            const height = (width - 2) / 1.6 + chrome;
            setFit(previous => Math.abs(previous.width-width)<.5 && Math.abs(previous.height-height)<.5 && previous.scores===(data.playerOrder.length>1&&window.matchMedia('(max-width:767px)').matches&&node.clientHeight-height>=72) ? previous : {width,height,scores:data.playerOrder.length>1&&window.matchMedia('(max-width:767px)').matches&&node.clientHeight-height>=72});
        };
        const observer = new ResizeObserver(measure);
        observer.observe(node);
        
        if (tools.current) observer.observe(tools.current);
        measure();
        return () => observer.disconnect();
    }, [data.playerOrder.length]);
    useEffect(() => { for (const [key, src] of Object.entries(sources)) {
        const img = new Image();
        img.src = src;
        images.current[key] = img;
    } }, []);
    useEffect(() => {
        const el = canvas.current, node = host.current;
        const ctx = el?.getContext('2d');
        if (!el || !node || !ctx) return;
        // Keep layout reads outside the rendering loop.
        let width = node.clientWidth, height = node.clientHeight;
        const observer = new ResizeObserver(entries => {
            width = entries[0].contentRect.width;
            height = entries[0].contentRect.height;
        });
        observer.observe(node);
        let frame = 0;
        const draw = () => {
            const frameNow = performance.now();
            const current = latest.current, d = current.data;
            const { zoom, readonly, self, controller, onPhase } = current;
            const w = width, h = height;
            if (w === 0 || h === 0) {
                frame = requestAnimationFrame(draw);
                return;
            }
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) {
                el.width = Math.round(w * dpr);
                el.height = Math.round(h * dpr);
            }
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, w, h);
            ctx.fillStyle = '#33240d';
            ctx.fillRect(0, 0, w, h);
            if(mineralRound.current!==d.round){mineralRound.current=d.round;minerals.current=new MineralMotion();held.current={};}
            const dt = readonly || d.gameStatus !== 'play' ? 0 : Math.max(0, Math.min((frameNow - current.received) / 1000, (Date.parse(d.turnDeadline || d.serverTime) - Date.parse(d.serverTime)) / 1000));
            motion.current.advance(frameNow);
            const now = readonly?Date.parse(d.serverTime):motion.current.time(frameNow);
            const base = Math.min(w / 960, h / 600);
            const scale = base * zoom;
            view.current = { scale, width: w, height: h };
            const vw = w / scale, vh = h / scale;
            pan.current.x = Math.max(Math.min(vw / 2, 480), Math.min(960 - Math.min(vw / 2, 480), pan.current.x));
            pan.current.y = Math.max(Math.min(vh / 2, 300), Math.min(600 - Math.min(vh / 2, 300), pan.current.y));
            const ox = w / 2 - pan.current.x * scale, oy = h / 2 - pan.current.y * scale;
            ctx.save();
            ctx.translate(ox, oy);
            ctx.scale(scale, scale);
            const bg = images.current.mine;
            if (bg?.complete && bg.naturalWidth)
                ctx.drawImage(bg, 0, 136, 960, 464);
            else {
                ctx.fillStyle = '#bd892c';
                ctx.fillRect(0, 136, 960, 464);
            }
            ctx.fillStyle='#ffd535';ctx.fillRect(0,0,960,136);
            ctx.strokeStyle='#b98316';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,136);ctx.lineTo(960,136);ctx.stroke();
            const stageY=(y:number)=>136+(y-66)*464/534;
            const mineralByID = new Map(d.minerals.map(item => [item.id, item]));
            const hooks: Record<string, {
                x: number;
                y: number;
                length: number;
                angle: number;
                phase:string;
                grip:number;
                itemID?:number;
                confirmedItemID?:number;
            }> = {};
            for (const [index, id] of d.playerOrder.entries()) {
                const p = d.miners[id];
                if (!p || p.eliminated)
                    continue;
                let pose=readonly?hookPose(d,id,0):motion.current.render(id)??hookPose(d,id,0);
                if(id===self) {
                 const time=frameNow;
                 if(intent.current&&(readonly||intent.current.round!==d.round||d.gameStatus!=='play'||!intent.current.confirmed&&time-intent.current.started>12000||intent.current.finished&&p.hook.phase==='swing'))intent.current=undefined;
                 if(p.hook.phase==='return'&&!intent.current&&!readonly)pose=hookPose(d,id,dt);
                 if(p.hook.phase==='swing'&&!intent.current&&!readonly){const angle=swingAngle(d,id,now);pose={x:p.x+Math.sin(angle)*idleHookLength,y:p.y+Math.cos(angle)*idleHookLength,length:idleHookLength,angle};}
                 if(controller)controller.current={drop:()=>{
                  const current=latest.current,d=current.data,id=current.self,p=d.miners[id],time=performance.now(),aimAt=Math.round(motion.current.time(time));
                  if(intent.current?.round!==d.round||(intent.current?.finished||intent.current?.releasedAt!==undefined)&&p?.hook.phase==='swing')intent.current=undefined;
                  if(current.readonly||d.gameStatus!=='play'||!p||p.eliminated||p.hook.phase!=='swing'||intent.current||!d.rules.instantHooks||aimAt>=Date.parse(d.turnDeadline??''))return;
                  const angle=swingAngle(d,id,aimAt);intent.current={round:d.round,angle,aimAt,started:time,length:idleHookLength,confirmed:false,last:time,initialIdleAt:String(p.hook.idleAt)};
                  return {angle,aimAt};
                 },cancel:()=>{intent.current=undefined}};
                 if(intent.current){pose=predictedPose(d,id,dt,time,intent.current,now);if(intent.current.finished&&p.hook.phase==='swing')intent.current=undefined;}
                 el.dataset.hookPhase=intent.current&&!intent.current.confirmed?'predicted':intent.current?.phase??p.hook.phase;
                 el.dataset.hookLength=String(pose.length);
                }
                const {x,y,length,angle}=pose;
                const phase=id===self&&intent.current?(intent.current.phase??'extend'):('phase' in pose?String(pose.phase):p.hook.phase);
                const confirmedItemID=id===self?(intent.current?intent.current.itemID:p.hook.itemID||undefined):('itemID' in pose?Number(pose.itemID)||undefined:undefined);
                const candidate=id===self&&intent.current?intent.current.pickupCandidate:('pickupCandidate' in pose?Number(pose.pickupCandidate)||undefined:undefined);
                const candidateItem=(id===self?d:motion.current.snapshot()??d).minerals.find(m=>m.id===candidate);
                const itemID=confirmedItemID??(candidateItem&&!candidateItem.removed&&(!candidateItem.owner||candidateItem.owner===id)?candidate:undefined);
                if(itemID){const item=mineralByID.get(itemID)??motion.current.snapshot()?.minerals.find(m=>m.id===itemID);if(item)held.current[id]={...item};}
                const actionPhase=d.gameStatus==='play'&&now>=Date.parse(d.turnDeadline??'')?'round-pending':phase;
                if(id===self&&reportedPhase.current!==actionPhase){reportedPhase.current=actionPhase;onPhase?.(actionPhase);}
                const state=grips.current[id]??{value:0,last:frameNow};const closing=phase==='contact'||['return','deposit'].includes(phase)&&!!(itemID||id===self&&intent.current?.pickupCandidate);
                state.value=Math.max(0,Math.min(1,state.value+(closing?1:-1)*Math.max(0,frameNow-state.last)/(closing?80:160)));state.last=frameNow;grips.current[id]=state;
                hooks[id] = { x, y:stageY(y), length, angle, phase, grip:state.value, itemID, confirmedItemID };
                ctx.fillStyle = '#273d96';
                ctx.beginPath();
                ctx.arc(p.x, 136, Math.min(101, 960 / (d.playerOrder.length + 1) * .42), Math.PI, 0);
                ctx.closePath();ctx.fill();ctx.strokeStyle='#ffb61c';ctx.lineWidth=5;ctx.stroke();
                const img = images.current.miner;
                if (img?.complete && img.naturalWidth)
                    { const size = d.playerOrder.length===1?129:Math.min(70,720/d.playerOrder.length); ctx.drawImage(img, p.x - size * .34, 136-size, size, size); }
                ctx.font = `bold ${Math.max(15, 12 / scale)}px sans-serif`;
                ctx.textAlign = 'center';
                ctx.fillStyle = id === self ? '#fff' : '#ffe333';
                if(d.playerOrder.length>1){const label=id===self?'你':`${index+1}`;ctx.strokeStyle='#38230d';ctx.lineWidth=2/scale;ctx.strokeText(label,p.x,126);ctx.fillText(label,p.x,126);}
            }
            el.dataset.miningHooks=JSON.stringify(hooks);
            const renderedData=readonly?d:motion.current.snapshot()??d;
            const heldItems=Object.entries(hooks).flatMap(([id,hook])=>hook.itemID&&held.current[id]?[{...held.current[id],owner:id,removed:false}]:[]);
            const heldIDs = new Set(heldItems.map(item => item.id));
            const carriers = new Map<number, [string, typeof hooks[string]]>();
            for (const [id, hook] of Object.entries(hooks)) if (hook.itemID && !carriers.has(hook.itemID)) carriers.set(hook.itemID, [id, hook]);
            const visibleMinerals=[...renderedData.minerals.filter(m=>!heldIDs.has(m.id)),...heldItems];
            const mineralPositions:Record<number,{x:number;y:number;owner?:string}>={};
            for (const buffered of visibleMinerals) {
                const current=mineralByID.get(buffered.id);
                const m=heldIDs.has(buffered.id)?buffered:current?.owner===self||buffered.owner===self?current??buffered:buffered;
                // A grab packet can precede the buffered hook's contact. Keep the
                // mineral at its last painted position until that hook attaches it.
                if (m.removed || m.owner && !carriers.has(m.id) && !['extend', 'contact'].includes(hooks[m.owner]?.phase ?? ''))
                    continue;
                let x = m.x, y = stageY(m.y);
                if (!m.owner&&(m.kind === 'mole' || m.kind === 'diamond-mole'))
                    x = Math.max(25, Math.min(935, m.baseX + Math.sin(((readonly?now:motion.current.playbackTime()) - Date.parse(d.roundStart)) / 1000 * .9 + m.id) * 65));
                if(readonly&&m.owner&&hooks[m.owner]){
                    const raw=d.miners[m.owner].hook,extra=Math.max(0,hooks[m.owner].length-raw.length);
                    x+=Math.sin(raw.angle)*extra;y+=Math.cos(raw.angle)*extra*464/534;
                }
                const carrier=carriers.get(m.id);
                const ground=!readonly&&m.owner&&!carrier?minerals.current.position(m.id)??{x,y}:{x,y};
                if(!readonly)({x,y}=minerals.current.move(m.id,ground,carrier?{owner:carrier[0],x:carrier[1].x,y:carrier[1].y,confirmed:!!carrier[1].confirmedItemID&&(m.kind==='mole'||m.kind==='diamond-mole')}:undefined));
                mineralPositions[m.id]={x,y,owner:carrier?.[0]};
                const img = images.current[m.kind];
                if (img?.complete && img.naturalWidth)
                    ctx.drawImage(img, x - m.radius, y - m.radius * img.naturalHeight / img.naturalWidth, m.radius * 2, m.radius * 2 * img.naturalHeight / img.naturalWidth);
                else {
                    ctx.fillStyle = m.kind.includes('rock') ? '#777' : '#ffd832';
                    ctx.beginPath();
                    ctx.arc(x, y, m.radius, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
            el.dataset.miningMinerals=JSON.stringify(mineralPositions);
            // Draw ropes and claws above minerals so a catch cannot hide the hook.
            for(const [index,id] of d.playerOrder.entries()) {
                const hook=hooks[id], p=d.miners[id];if(!hook||!p)continue;
                const stroke=(color:string,width:number)=>{
                    ctx.strokeStyle=color;ctx.lineWidth=width/scale;ctx.lineCap='round';ctx.lineJoin='round';
                    ctx.beginPath();ctx.moveTo(p.x,stageY(p.y));ctx.lineTo(hook.x,hook.y);ctx.stroke();

                };
                stroke('#38230d',id===self?3:2);stroke(colors[index%8],id===self?1.5:1);
                const left=images.current.clawLeft,right=images.current.clawRight;if(left?.complete&&left.naturalWidth&&right?.complete&&right.naturalWidth){ctx.save();ctx.translate(hook.x,hook.y);ctx.rotate(-Math.atan2(Math.sin(hook.angle),Math.cos(hook.angle)*464/534));const width=Math.max(14/scale,40),hinge=-width*6.5/24;
                for(const [image,sign] of [[left,1],[right,-1]] as const){ctx.save();ctx.translate(0,hinge);ctx.rotate(sign*hook.grip*Math.PI/12);ctx.drawImage(image,-width/2,-width*7/24-hinge,width,width*14/24);ctx.restore();}ctx.restore();}
            }
            ctx.restore();
            frame = requestAnimationFrame(draw);
        };
        draw();
        return () => { cancelAnimationFrame(frame); observer.disconnect(); };
    }, []);
    const me = data.miners[self];
    const money = data.mode==='cooperative' ? Object.values(data.miners).reduce((sum,p)=>sum+p.money,0) : me?.money??0;
    return <div className="gm-board-stage" ref={stage}><section className="gm-board" data-mining-surface aria-label="共享矿场" style={{width:fit.width||'100%',height:fit.height||'auto'}}><div ref={host} className="gm-canvas-host"><canvas ref={canvas} role="img" aria-label={`第${data.round}回合共享矿场，${data.minerals.filter(m => !m.removed).length}件矿物；下钩和炸药使用下方按钮`} tabIndex={0} onKeyDown={e => { if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        e.preventDefault();
        pan.current.x += e.key === 'ArrowLeft' ? -50 : e.key === 'ArrowRight' ? 50 : 0;
        pan.current.y += e.key === 'ArrowUp' ? -50 : e.key === 'ArrowDown' ? 50 : 0;
    } }} onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, px: pan.current.x, py: pan.current.y }; }} onPointerMove={e => { if (drag.current)
        pan.current = { x: drag.current.px - (e.clientX - drag.current.x) / view.current.scale, y: drag.current.py - (e.clientY - drag.current.y) / view.current.scale }; }} onPointerUp={() => { drag.current = undefined; }} onPointerCancel={() => { drag.current = undefined; }}/><div ref={hud} className={`gm-classic-hud ${data.playerOrder.length===1?'gm-hud-single':'gm-hud-multi'}`}><div><span>{data.mode==='cooperative'?'团队':'现金'}</span><strong>${money}</strong></div><div><span>目标</span><strong>${data.target}</strong></div>{data.playerOrder.length>1&&<div><span>本人</span><strong>${me?.money??0}</strong></div>}{data.playerOrder.length===1&&<div className="gm-hud-time"><span>时间</span><strong>{seconds}</strong></div>}{data.playerOrder.length===1&&<div className="gm-hud-level"><span>回合</span><strong>{data.round} / {data.totalRounds}</strong></div>}</div></div><div ref={tools} className="gm-board-tools"><span>{zoom===1?'完整矿场 · 960 × 600':'已放大 · 拖动查看'}</span><div><button type="button" aria-label="缩小矿场" disabled={zoom <= 1} onClick={() => setZoom(z => Math.max(1, z - .5))}>−</button><button type="button" aria-label="定位我的钩子" onClick={() => { pan.current = { x: zoom > 1 ? data.miners[self]?.x ?? 480 : 480, y: 300 }; setZoom(1); }}>定位</button><button type="button" aria-label="放大矿场" disabled={zoom >= 3} onClick={() => setZoom(z => Math.min(3, z + .5))}>＋</button></div></div></section>{fit.scores&&<GameScrollRegion name="goldminer-miner-scores" aria-label="矿友现金" className="gm-compact-scores"><header>矿友现金 <span>{data.playerOrder.length} 人同图</span></header><div>{data.playerOrder.map((id,index)=><article key={id}><i style={{background:colors[index%8]}}/><span>{data.players[id]?.displayName??`矿友${index+1}`}{id===self?' · 你':''}<small>{data.miners[id].eliminated?'已出局':data.players[id]?.ai?'AI矿友':data.players[id]?.online?'在线':'离线'}</small></span><strong>${data.miners[id].money}</strong></article>)}</div></GameScrollRegion>}</div>;
}
