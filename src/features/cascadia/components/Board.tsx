import React,{useState,useEffect,useRef,useId} from 'react';
import {motion,useReducedMotion} from 'motion/react';
import {Plus,Minus,LocateFixed,Maximize2,Minimize2} from 'lucide-react';
import {type Animal,type Cell,type Point as Coord,equal,animalNames,pointKey as coordKey} from '../model/types';
import {TerrainDefs,HexGraphic,hexPoints} from './Artwork';
import {Particles} from './effects/Particles';
import {ForestScene} from './effects/ForestScene';

type BoardProps={label?:string,board:Cell[],legalPoints?:Coord[],draft?:Cell|null,animalAt?:Coord|null,activeAnimal?:Animal,onSpace?:(c:Coord)=>void,onAnimal?:(c:Coord)=>void,mode?:'tile'|'animal',readOnly?:boolean,expanded?:boolean,onExpand?:()=>void,locked?:boolean};
type Point={x:number,y:number};
type Gesture={start:Point,pan:Point,zoom:number,distance?:number,mid?:Point};

function HexHalo({radius,active=false}:{radius:number,active?:boolean}){
 return <g className={`hex-halo ${active?'selected-halo':'legal-halo'}`} aria-hidden="true">
  <polygon className="halo-bloom" points={hexPoints(radius+2.8)} fill="none" strokeWidth="7"/>
  <polygon className="halo-line" points={hexPoints(radius+2.3)} fill="none" strokeWidth={active?1.8:1.25}/>
  {active&&<polygon className="halo-trace" points={hexPoints(radius+3)} fill="none" strokeWidth="2.2" strokeDasharray="9 34" strokeLinecap="round"/>}
 </g>;
}

export function Board({label='生态地图',board,legalPoints=[],draft,animalAt,activeAnimal,onSpace,onAnimal,mode,readOnly=false,expanded,onExpand,locked=false}:BoardProps){
 const ref=useRef<HTMLDivElement>(null),id=useId().replace(/:/g,''),reduced=useReducedMotion();
 const [dims,setDims]=useState({w:600,h:480}),[zoom,setZoom]=useState(1),[pan,setPan]=useState<Point>({x:0,y:0}),[dragging,setDragging]=useState(false);
 const points=useRef(new Map<number,Point>()),gesture=useRef<Gesture|null>(null),moved=useRef(false);
 const initialIds=useRef(new Set(board.map(c=>c.id)));
 useEffect(()=>{if(!ref.current)return;const ro=new ResizeObserver(([e])=>setDims({w:e.contentRect.width,h:e.contentRect.height}));ro.observe(ref.current);return()=>ro.disconnect()},[]);
 const radius=dims.w<500?35:44;
 const toXY=(c:Coord)=>({x:Math.sqrt(3)*radius*(c.q+c.r/2),y:1.5*radius*c.r});
 const projected=board.map(toXY),xs=projected.map(c=>c.x),ys=projected.map(c=>c.y);
 const cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2;
 const worldWidth=Math.max(...xs)-Math.min(...xs)+radius*5,worldHeight=Math.max(...ys)-Math.min(...ys)+radius*5;
 const fit=Math.min(1.16,(dims.w-30)/worldWidth,(dims.h-64)/worldHeight),scale=Math.max(.43,fit)*zoom;
 const all=[...board,...(draft?[draft]:[])],slots=readOnly?[]:legalPoints;
 const cameraTransition=reduced||dragging?{duration:0}:{type:'spring' as const,stiffness:280,damping:34,mass:.9};
 const onDown=(e:React.PointerEvent<SVGSVGElement>)=>{
  points.current.set(e.pointerId,{x:e.clientX,y:e.clientY});moved.current=false;
  if(points.current.size===1){gesture.current={start:{x:e.clientX,y:e.clientY},pan:{...pan},zoom};}
  else{const [a,b]=[...points.current.values()];gesture.current={start:a,pan:{...pan},zoom,distance:Math.hypot(b.x-a.x,b.y-a.y),mid:{x:(a.x+b.x)/2,y:(a.y+b.y)/2}};moved.current=true;setDragging(true)}
  if(!(e.target as Element).closest('[data-hex]'))e.currentTarget.setPointerCapture(e.pointerId);
 };
 const onMove=(e:React.PointerEvent<SVGSVGElement>)=>{
  if(!points.current.has(e.pointerId)||!gesture.current)return;points.current.set(e.pointerId,{x:e.clientX,y:e.clientY});const g=gesture.current;
  if(points.current.size>=2&&g.distance&&g.mid){
   const [a,b]=[...points.current.values()],next=Math.max(.6,Math.min(2.9,g.zoom*Math.hypot(b.x-a.x,b.y-a.y)/g.distance)),ratio=next/g.zoom;
   const rect=e.currentTarget.getBoundingClientRect(),mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
   setZoom(next);setPan({x:mid.x-rect.left-dims.w/2-(g.mid.x-rect.left-dims.w/2-g.pan.x)*ratio,y:mid.y-rect.top-dims.h/2-(g.mid.y-rect.top-dims.h/2-g.pan.y)*ratio});moved.current=true;setDragging(true);
  }else{const dx=e.clientX-g.start.x,dy=e.clientY-g.start.y;if(Math.hypot(dx,dy)>7||moved.current){moved.current=true;setDragging(true);setPan({x:g.pan.x+dx,y:g.pan.y+dy});if(!e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.setPointerCapture(e.pointerId)}}
 };
 const end=(e:React.PointerEvent<SVGSVGElement>)=>{
  points.current.delete(e.pointerId);if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);
  if(!points.current.size){gesture.current=null;setDragging(false)}else{const p=[...points.current.values()][0];gesture.current={start:p,pan:{...pan},zoom}}
 };
 const accessibleClick=(e:React.KeyboardEvent,fn:()=>void)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!locked)fn()}};
 return <div className={`board-surface ${expanded?'expanded-board':''} ${readOnly?'read-only-board':'live-board'} ${dragging?'is-panning':''}`} ref={ref}>
  <ForestScene/>
  {!readOnly&&<Particles ambient clearing/>}
  <div className="board-corner-label"><span className="tiny-label">{label}</span><span>{board.length} 块栖地</span></div>
  <svg className="board-svg" width="100%" height="100%" viewBox={`0 0 ${dims.w} ${dims.h}`} aria-label={`${label} · 六边形栖息地地图`} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={end} onPointerCancel={end}>
   <TerrainDefs id={id}/>
   <motion.g initial={false} animate={{x:dims.w/2+pan.x,y:dims.h/2+pan.y,scale}} transition={cameraTransition} style={{originX:'0px',originY:'0px',transformBox:'view-box'}}>
    <motion.g initial={false} animate={{x:-cx,y:-cy}} transition={cameraTransition} style={{originX:'0px',originY:'0px',transformBox:'view-box'}}>
     {slots.map(c=>{
      if(equal(c,draft))return null;const p=toXY(c),active=mode==='tile'&&!locked;
      return <g key={coordKey(c)} data-hex="empty" data-cell={coordKey(c)} transform={`translate(${p.x},${p.y})`} pointerEvents={active?'auto':'none'} role={active?'button':undefined} tabIndex={active?0:-1} aria-label={`放置地块 ${c.q},${c.r}`} onKeyDown={e=>accessibleClick(e,()=>{if(active)onSpace?.(c)})} onClick={()=>{if(!moved.current&&active)onSpace?.(c)}} className={`empty-hex ${active?'selectable':''}`}>
       <motion.g initial={false} animate={{opacity:active?1:.24}} transition={{duration:reduced?0:.22}}>
        <polygon className="slot-fill" points={hexPoints(radius-1)} fill="currentColor" strokeWidth="1.3" strokeDasharray="3 5"/>
        {active&&<path className="slot-plus" d="M-5 0H5M0 -5V5" fill="none" strokeWidth="1.5" strokeLinecap="round"/>}
       </motion.g>
       <polygon className="hex-focus-ring" points={hexPoints(radius+3)} fill="none" strokeWidth="2.5"/>
      </g>;
     })}
     {all.map((c,i)=>{
      const p=toXY(c),hasDraft=equal(c,draft),isAnimalTarget=equal(c,animalAt),selected=hasDraft||isAnimalTarget;
      const legal=mode==='animal'&&!!activeAnimal&&!c.animal&&c.wildlife.includes(activeAnimal)&&!readOnly&&!locked;
      const placed=isAnimalTarget?activeAnimal:c.animal;
      return <g key={c.id} data-hex="tile" data-cell={coordKey(c)} data-selected={selected?'true':'false'} pointerEvents={legal?'auto':'none'} role={legal?'button':undefined} tabIndex={legal?0:-1} aria-pressed={legal?isAnimalTarget:undefined} aria-label={legal?`安置${animalNames[activeAnimal!]} ${c.q},${c.r}`:undefined} transform={`translate(${p.x},${p.y})`} onClick={()=>{if(!moved.current&&legal)onAnimal?.(c)}} onKeyDown={e=>accessibleClick(e,()=>{if(legal)onAnimal?.(c)})} className={`map-tile ${legal?'selectable':''} ${selected?'is-selected':''}`}>
       {(selected||legal)&&<HexHalo radius={radius} active={selected}/>}
       <motion.g tabIndex={-1} initial={reduced?false:{scale:hasDraft?.78:.9,y:hasDraft?-18:7,opacity:0}} animate={{scale:1,y:0,opacity:1}} transition={reduced?{duration:0}:{type:'spring',stiffness:350,damping:22,mass:.7,delay:initialIds.current.has(c.id)?Math.min(i*.018,.22):0}} whileTap={legal&&!reduced?{scale:.94}:undefined} style={{originX:'0px',originY:'0px'}}>
        <HexGraphic tile={c} animal={placed} radius={radius-1.8} id={id} selected={selected} dim={mode==='animal'&&!legal&&!selected&&!readOnly} arriving={isAnimalTarget}/>
       </motion.g>
       <polygon className="hex-focus-ring" points={hexPoints(radius+5)} fill="none" strokeWidth="2"/>
      </g>;
     })}
    </motion.g>
   </motion.g>
  </svg>
  <div className="board-tools"><button className="icon-button" aria-label="缩小地图" onClick={()=>setZoom(z=>Math.max(.6,z-.2))}><Minus size={17}/></button><button className="icon-button" aria-label="适应地图" onClick={()=>{setZoom(1);setPan({x:0,y:0})}}><LocateFixed size={17}/></button><button className="icon-button" aria-label="放大地图" onClick={()=>setZoom(z=>Math.min(2.9,z+.2))}><Plus size={17}/></button>{onExpand&&<button className="icon-button" aria-label={expanded?'收起全屏地图':'全屏地图'} onClick={onExpand}>{expanded?<Minimize2 size={17}/>:<Maximize2 size={17}/>}</button>}</div>
  <div className="board-hint"><span/>{readOnly?'只读地图 · 可拖动与缩放':mode==='animal'?'轻点金色栖地，为动物安家':'拖动探索 · 双指缩放'}</div>
 </div>;
}
