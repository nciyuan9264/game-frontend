import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import {Plus,Minus,Maximize2,MousePointer2,Ticket as TicketIcon,X,Map as MapIcon} from 'lucide-react';
import {CITIES,CITY,ROUTES,Route,COLOR_INFO,PLAYER_COLORS,Ticket} from '../../model/catalog';
import { planTicket } from '../../model/planning';
export type MapGame = { claims: Record<string, number>; players: { name: string; colorIndex: number }[]; legal: string[] };
import { useMobileViewport } from '@/features/game-core/hooks/useMobileViewport';
function geometry(r:Route){const a=CITY[r.a],b=CITY[r.b],dx=b.x-a.x,dy=b.y-a.y,dist=Math.hypot(dx,dy),nx=-dy/dist,ny=dx/dist;return {a:{x:a.x+nx*r.offset,y:a.y+ny*r.offset},b:{x:b.x+nx*r.offset,y:b.y+ny*r.offset},cx:(a.x+b.x)/2+nx*(r.bend*2+r.offset),cy:(a.y+b.y)/2+ny*(r.bend*2+r.offset),dist};}
function routePoint(r:Route,t:number){const g=geometry(r);return {x:(1-t)**2*g.a.x+2*(1-t)*t*g.cx+t*t*g.b.x,y:(1-t)**2*g.a.y+2*(1-t)*t*g.cy+t*t*g.b.y,angle:Math.atan2(2*(1-t)*(g.cy-g.a.y)+2*t*(g.b.y-g.cy),2*(1-t)*(g.cx-g.a.x)+2*t*(g.b.x-g.cx))*180/Math.PI};}
function ClaimedCar({width,color,symbol,ink}:{width:number,color:string,symbol:string,ink:string}){
  return <g data-ttr-claimed-car aria-hidden="true">
    <path d={`M ${-width/2-1.5} 0 H ${width/2+1.5}`} stroke="#102d30" strokeWidth={2}/>
    <rect data-ttr-car-body x={-width/2} y={-5} width={width} height={9} rx={1.6} fill={color} stroke="#102d30" strokeWidth={2}/>
    <rect x={-width/2+1.8} y={-3.2} width={width-3.6} height={5.4} rx={.7} fill="none" stroke="#f3e8cd" strokeWidth={.9}/>
    {[-1,1].map(side=><circle key={side} cx={side*width*.27} cy={4.1} r={1.4} fill="#102d30" stroke="#f3e8cd" strokeWidth={.6}/>)}
    <text data-ttr-owner-symbol y={-.4} textAnchor="middle" dominantBaseline="central" fontSize={7.2} fontWeight={700} fill={ink}>{symbol}</text>
  </g>;
}
function Track({route:r,game,selected,highlight,onSelect,interactive,filter}:{route:Route,game?:MapGame,selected?:string,highlight:Set<string>,onSelect?:(r:Route)=>void,interactive:boolean,filter?:string|null}){
  const g=geometry(r),owner=game?.claims[r.id],claimed=owner!==undefined;const blocked=game?game.claims[r.id]!==undefined:false;
  const ownerPlayer=claimed?game?.players[owner]:undefined,ownerColor=ownerPlayer?PLAYER_COLORS[ownerPlayer.colorIndex]:undefined;
  const col=ownerColor?.hex??(r.color==='gray'?'#9f9276':COLOR_INFO[r.color].hex);
  const affordable=game&&!blocked&&game.legal.includes(r.id);const filtered=!claimed&&!!filter&&r.color!==filter&&r.color!=='gray';
  const label=`${CITY[r.a].name} — ${CITY[r.b].name} · ${r.color==='gray'?'灰色':COLOR_INFO[r.color].name} · ${r.len} 节`;
  const accessibleLabel=claimed?`${label} · 已建成 · ${ownerPlayer?.name??'玩家'}的铁路`:label;
  const path=`M ${g.a.x} ${g.a.y} Q ${g.cx} ${g.cy} ${g.b.x} ${g.b.y}`;
  return <g className={`tr-map-route ${claimed?'tr-claimed':''} ${selected===r.id?'tr-route-selected':''} ${highlight.has(r.id)?'tr-ticket-highlight':''} ${blocked&&!claimed?'tr-blocked':''} ${filtered?'tr-filtered':''} ${affordable?'tr-affordable':''}`} role={interactive?'button':claimed?'img':undefined} aria-label={interactive||claimed?accessibleLabel:undefined} tabIndex={interactive?0:undefined} data-testid={`route-${r.id}`} data-route-state={claimed?'claimed':'unclaimed'} onClick={interactive?()=>onSelect?.(r):undefined} onKeyDown={interactive?e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onSelect?.(r);}}:undefined}>
    <title>{accessibleLabel}{affordable?' · 手牌可支付':''}</title>
    <path className="tr-route-planning-glow" d={path} stroke={selected===r.id?'#1d6a61':'#d0a543'} strokeWidth={selected===r.id?23:18} opacity={selected===r.id?.22:.15} fill="none"/>
    {claimed?<><path className="tr-built-track" d={path} stroke="#102d30" strokeWidth={6} fill="none"/><path d={path} stroke={col} strokeWidth={3.8} fill="none"/></>:<path d={path} stroke="#9c8454" strokeWidth={1.3} fill="none" opacity=".4"/>}
    {Array.from({length:r.len},(_,i)=>{const p=routePoint(r,(i+1)/(r.len+1)),width=Math.min(38,Math.max(15,(g.dist-22)/(r.len+1)-5));return <g key={i} transform={`translate(${p.x} ${p.y}) rotate(${p.angle})`}>{claimed?<ClaimedCar width={width} color={col} symbol={ownerColor?.symbol??'●'} ink={ownerPlayer?.colorIndex===1?'#102d30':'#f3e8cd'}/>:<><rect x={-width/2} y={-5.2} width={width} height={10.4} rx={2.6} fill={col} stroke="#9d875b" strokeWidth={1.4}/><rect x={-width/2+2} y={-3.1} width={width-4} height={6.2} rx={1.3} fill="none" stroke="#6d7569" strokeWidth=".6" opacity=".35"/><text textAnchor="middle" dominantBaseline="central" fontSize="6.3" fill={r.color==='white'||r.color==='gray'?'#5c613f':'#fff8e8'}>{r.color==='gray'?'—':COLOR_INFO[r.color].symbol}</text></>}</g>;})}
    <path className="tr-route-hit-area" d={path} stroke="transparent" strokeWidth={24} fill="none"/>
  </g>;
}
export function Board({game,onSelect,selected,ticket,filter,preview=false,focusVersion=0,onClearTicket}:{game?:MapGame,onSelect?:(r:Route)=>void,selected?:string|null,ticket?:Ticket|null,filter?:string|null,preview?:boolean,focusVersion?:number,onClearTicket?:()=>void}){
  const { isMobile: mobile }=useMobileViewport(); const [zoom,setZoom]=useState(1),scroller=useRef<HTMLDivElement>(null),drag=useRef<{x:number,y:number,left:number,top:number}|null>(null);
  useEffect(()=>{setZoom(mobile&&!preview?2.2:1);},[mobile,preview]);
  useEffect(()=>{if(selected&&mobile){window.setTimeout(()=>{const box=scroller.current,el=box?.querySelector(`[data-testid="route-${selected}"]`);if(box&&el){const b=box.getBoundingClientRect(),e=el.getBoundingClientRect();box.scrollTo({left:box.scrollLeft+e.x+e.width/2-b.x-b.width/2,top:box.scrollTop+e.y+e.height/2-b.y-b.height/2,behavior:'smooth'});}},70);}},[selected,mobile]);
  const [viewport,setViewport]=useState({width:0,height:0});
  useEffect(()=>{const element=scroller.current;if(!element)return;const measure=()=>setViewport({width:element.clientWidth,height:element.clientHeight});measure();const observer=new ResizeObserver(measure);observer.observe(element);return()=>observer.disconnect()},[]);
  useEffect(()=>{
    if(!ticket||preview||viewport.width===0||viewport.height===0)return;
    const a=CITY[ticket.a],b=CITY[ticket.b],base=viewport.width/1120;
    const fit=Math.min((viewport.width-32)/(Math.abs(a.x-b.x)+24),(viewport.height-32)/(Math.abs(a.y-b.y)+24));
    const nextZoom=Math.min(3,Math.max(1,fit/base));setZoom(nextZoom);
    const frame=requestAnimationFrame(()=>{const element=scroller.current;if(!element)return;const scale=base*nextZoom;element.scrollTo({left:Math.max(0,(a.x+b.x)/2*scale-viewport.width/2),top:Math.max(0,(a.y+b.y)/2*scale-viewport.height/2),behavior:'auto'})});
    return()=>cancelAnimationFrame(frame);
  },[ticket?.id,ticket?.a,ticket?.b,focusVersion,viewport.width,viewport.height,preview]);
  const path=ticket&&game?planTicket(game.claims,0,ticket,game.players.length):null,highlight=new Set(path?.ids??[]),endpoints=ticket?[ticket.a,ticket.b]:[];
  // Built railways stay above empty tracks at crossings. City labels remain on top.
  const tracks=[...ROUTES.filter(r=>game?.claims[r.id]===undefined),...ROUTES.filter(r=>game?.claims[r.id]!==undefined)];
  return <div className={`tr-map ${preview?'tr-preview-map':''}`} style={{'--own-route-color':game?PLAYER_COLORS[game.players[0].colorIndex].hex:'#286a61'} as CSSProperties}>
    {!preview&&<div className="tr-map-top"><div className="tr-map-identity">{ticket?<TicketIcon size={14}/>:<MapIcon size={14}/>}<b title={ticket?`${CITY[ticket.a].name} — ${CITY[ticket.b].name}`:undefined}>{ticket?`${CITY[ticket.a].name} — ${CITY[ticket.b].name}`:'北美铁路图'}</b><span>USA · CLASSIC</span></div><div className="tr-map-scale"><button aria-label="缩小地图" className="tr-icon-button" disabled={zoom<=1} onClick={()=>setZoom(z=>Math.max(1,z-.4))}><Minus size={15}/></button><span>{Math.round(zoom*100)}%</span><button aria-label="放大地图" className="tr-icon-button" disabled={zoom>=3} onClick={()=>setZoom(z=>Math.min(3,z+.4))}><Plus size={15}/></button><button aria-label={ticket&&onClearTicket?"清除目的地规划":"地图总览"} title={ticket&&onClearTicket?"清除目的地规划":"地图总览"} className="tr-icon-button" onClick={()=>{if(ticket&&onClearTicket){onClearTicket();return}setZoom(1);scroller.current?.scrollTo(0,0)}}>{ticket&&onClearTicket?<X size={15}/>:<Maximize2 size={15}/>}</button></div></div>}
    <div className="tr-map-scroll" ref={scroller} tabIndex={0} role="region" aria-label="铁路地图滚动区域" data-game-scroll-region="both" onPointerDown={e=>{if(e.pointerType==='mouse'&&!(e.target as Element).closest('[role="button"]')){const box=scroller.current!;drag.current={x:e.clientX,y:e.clientY,left:box.scrollLeft,top:box.scrollTop};e.currentTarget.setPointerCapture(e.pointerId);}}} onPointerMove={e=>{if(drag.current&&scroller.current){scroller.current.scrollLeft=drag.current.left-(e.clientX-drag.current.x);scroller.current.scrollTop=drag.current.top-(e.clientY-drag.current.y);}}} onPointerUp={()=>drag.current=null} onPointerCancel={()=>drag.current=null}>
      <svg className="tr-map-svg" viewBox="0 0 1120 660" style={{width:`${zoom*100}%`,height:ticket?'auto':zoom===1?'100%':'auto'}} aria-label="北美 36 座城市铁路地图">
        <defs><linearGradient id="ttr-tr-map-paper" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stopColor="var(--tr-map-paper-light,#ecdab3)"/><stop offset="1" stopColor="var(--tr-map-paper-dark,#d4bc87)"/></linearGradient><pattern id="ttr-tr-map-grid" width="55" height="55" patternUnits="userSpaceOnUse"><path d="M 55 0 H 0 V 55" fill="none" stroke="#bda76e" strokeWidth=".5" opacity=".19"/></pattern><pattern id="ttr-tr-map-dots" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".6" fill="#927743" opacity=".14"/></pattern></defs>
        <rect width="1120" height="660" fill="#193e40"/>
        <path d="M 65 -10 L 985 -10 990 76 1020 100 1055 110 1052 155 1079 183 1067 219 1081 256 1070 292 1090 320 1074 365 1100 410 1090 455 1099 495 1060 518 1055 550 1072 615 1040 645 1018 623 1000 589 980 553 947 548 919 565 898 583 862 597 834 592 814 608 761 615 730 635 696 632 644 618 608 601 568 615 544 592 517 599 473 626 448 617 415 631 374 604 333 581 299 575 264 546 222 557 184 541 143 562 114 540 93 511 77 475 64 451 45 409 52 375 41 339 35 292 41 250 62 226 64 196 80 162 62 134 52 96 Z" fill="url(#ttr-tr-map-paper)" stroke="#a28c57" strokeWidth="1.5"/>
        <rect width="1120" height="660" fill="url(#ttr-tr-map-grid)"/>
        <path d="M 153 229 Q 228 165 259 213 T 280 319 Q 252 381 298 427 T 325 505" fill="none" stroke="#a3a275" strokeWidth="45" opacity=".19"/>
        <path d="M 601 259 Q 650 286 702 335 T 705 468 Q 755 487 778 540" stroke="#7d9b84" strokeWidth="3.5" fill="none" opacity=".6"/>
        <path d="M 726 186 q 29 -39 68 -31 l 24 22 -10 24 -20 3 -8 -18 -17 8 z M 820 150 l 34 3 8 23 -28 12 -17 -14 z M 847 243 q 40 -20 67 -12 l -12 13 -26 10 z" fill="#8ca999" stroke="#617f71" strokeWidth="1"/>
        <g fill="none" stroke="#8e8e62" strokeWidth="1" opacity=".38" strokeDasharray="3 5"><path d="M 203 107 L 222 326 196 466 M 330 95 L 329 308 349 540 M 507 128 L 508 324 516 530 M 582 188 L 578 503 M 649 96 L 675 390 M 201 271 L 620 272 M 280 394 L 723 409 M 320 522 L 750 521 M 156 114 L 636 118"/></g>
        <g fill="#8e9d71" opacity=".43">{[0,1,2,3,4,5,6,7].map(i=><g key={i} transform={`translate(${184+(i%2)*28+i*5} ${240+i*29})`}><path d="M -12 9 0 -15 14 9 Z"/><path d="M -5 -5 0 -15 6 -5 1 -8 Z" fill="#ecdbb3"/></g>)}</g>
        <g fill="#5a7854" opacity=".35">{Array.from({length:19},(_,i)=><g key={i} transform={`translate(${164+(i%6)*23} ${103+Math.floor(i/6)*21})`}><path d="M -4 5 0 -6 4 5 Z M -5 10 0 0 5 10 Z"/><path d="M 0 6 v8" stroke="#5a7854"/></g>)}</g>
        <text className="tr-map-water-label" x="12" y="353" transform="rotate(-90 12 353)">PACIFIC OCEAN</text>
        <text className="tr-map-region-label" x="448" y="229">THE GREAT PLAINS</text><text className="tr-map-region-label" x="154" y="613">SOUTHWEST</text>
        {tracks.map(r=><Track key={r.id} route={r} game={game} selected={selected??undefined} highlight={highlight} onSelect={onSelect} interactive={!preview&&!!onSelect} filter={filter}/>)}
        {CITIES.map(c=><g key={c.id} className={`tr-map-city ${endpoints.includes(c.id)?'tr-endpoint':''}`}><title>{c.name} · {c.en}</title>{endpoints.includes(c.id)&&<circle cx={c.x} cy={c.y} r={14} fill="#bd923b" opacity=".24"/>}<circle cx={c.x} cy={c.y} r={6.3} fill="#f0ddb0" stroke={endpoints.includes(c.id)?'#97702c':'#506d52'} strokeWidth="1.8"/><circle cx={c.x} cy={c.y} r={2.3} fill={endpoints.includes(c.id)?'#97702c':'#506d52'}/><text x={c.x+(c.dx??0)} y={c.y+(c.dy??-16)} textAnchor={(c.dx??0)<-12?'end':(c.dx??0)>12?'start':'middle'}>{c.name}</text></g>)}
        <g transform="translate(71 600)" fill="none" stroke="#c4b47b" opacity=".75"><circle r={24} strokeWidth=".7"/><path d="M 0 -29 4 -5 29 0 4 5 0 29 -4 5 -29 0 -4 -5 Z" strokeWidth=".8"/><path d="M 0 -23 -3 0 0 -3 3 0 Z" fill="#c4b47b"/><text y={-34} textAnchor="middle" fontSize="9" fill="#c4b47b">N</text></g>
      </svg>
    </div>
    {!preview&&<div className="tr-map-bottom"><span><MousePointer2 size={11}/>{mobile?(game&&Object.keys(game.claims).length?'车厢表示已建成 · 滑动探索':'滑动探索 · 点击线路预览'):'点击铁路查看费用 · 拖动探索地图'}</span><span className="tr-map-legend"><svg width="28" height="16" viewBox="-14 -8 28 16" aria-hidden="true"><ClaimedCar width={22} color={game?PLAYER_COLORS[game.players[0].colorIndex].hex:'#246b65'} symbol={game?PLAYER_COLORS[game.players[0].colorIndex].symbol:'●'} ink={game?.players[0].colorIndex===1?'#102d30':'#f3e8cd'}/></svg><span>你的铁路</span><b>◆</b><span>规划路线</span></span></div>}
  </div>;
}
