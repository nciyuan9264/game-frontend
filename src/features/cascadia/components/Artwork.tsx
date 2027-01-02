import React,{memo,useId,useRef} from 'react';
import {motion,useReducedMotion} from 'motion/react';
import {type Animal,animalColors,animalNames,type Tile,habitatColors} from '../model/types';
export const paths:Record<string,string>={
 bear:'M5 19 Q4 13 9 11 Q15 7 24 11 L28 9 Q30 5 32 8 L34 9 Q38 9 38 12 L41 14 L40 18 L35 19 L32 25 L31 34 L26 34 L25 25 L17 25 L15 34 L10 34 L10 25 L7 27 L4 25 Z',
 elk:'M8 19 Q14 15 23 18 L27 11 L30 9 L31 5 L27 2 L26 0 L28 0 L31 3 L31 0 L33 0 L34 5 L38 3 L40 4 L35 8 L38 10 L41 12 L39 15 L34 15 L30 22 L29 34 L26 34 L25 25 L18 25 L15 34 L12 34 L12 24 L9 24 L8 34 L5 34 L6 21 L3 18 L4 16 Z',
 salmon:'M3 18 L8 12 L15 12 Q23 7 33 13 L40 19 Q29 28 17 25 L13 29 L10 26 L13 23 L9 23 L3 29 L4 22 L1 20 Z M19 12 L21 7 L25 11 Z',
 hawk:'M21 15 Q16 8 4 7 L0 3 L0 9 L5 13 L2 13 L4 17 L11 21 L8 22 L14 25 L19 23 L18 30 L14 36 L20 35 L22 32 L26 36 L30 35 L26 29 L25 22 L32 25 L36 22 L32 21 L39 17 L41 13 L37 13 L42 9 L42 3 L37 7 Q28 8 24 14 L24 11 L27 10 L24 8 L21 9 Z',
 fox:'M5 18 Q10 12 20 16 L25 14 L26 7 L30 12 L34 7 L35 15 L41 20 L35 23 L29 23 L29 33 L26 33 L25 24 L18 24 L16 33 L13 33 L13 24 Q2 28 1 22 L1 16 Q3 21 5 18 Z',
};
export function AnimalGlyph({animal,size=24,className=''}:{animal:Animal,size?:number,className?:string}){return <svg aria-hidden viewBox="-1 -1 44 40" width={size} height={size} className={className}><path d={paths[animal]} fill="currentColor"/></svg>}
export function Token({animal,size=36,label=false}:{animal:Animal,size?:number,label?:boolean}){return <span className="token-with-label"><span className="animal-token" title={animalNames[animal]} style={{'--token':animalColors[animal],width:size,height:size} as React.CSSProperties}><AnimalGlyph animal={animal} size={size*.67}/></span>{label&&<span>{animalNames[animal]}</span>}</span>}
export const hexPoints=(radius:number)=>Array.from({length:6},(_,i)=>{const a=(i*60-90)*Math.PI/180;return `${Math.cos(a)*radius},${Math.sin(a)*radius}`}).join(' ');
export const TerrainDefs=memo(function TerrainDefs({id}:{id:string}){return <defs>
 <linearGradient id={`${id}-surface`} x1="0" y1="0" x2="0.8" y2="1"><stop offset="0" stopColor="#fff8d9" stopOpacity=".22"/><stop offset=".55" stopColor="#fff8d9" stopOpacity="0"/><stop offset="1" stopColor="#142b22" stopOpacity=".18"/></linearGradient>
 <linearGradient id={`${id}-rim`} x1="0" y1="0" x2=".8" y2="1"><stop offset="0" stopColor="#fff3ce"/><stop offset=".5" stopColor="#e6d3a4"/><stop offset="1" stopColor="#98825b"/></linearGradient>
 {Object.keys(animalColors).map(a=><radialGradient key={a} id={`${id}-coin-${a}`} cx=".32" cy=".22" r=".85"><stop offset="0" stopColor="#fff2c6"/><stop offset=".23" stopColor={animalColors[a as Animal]}/><stop offset="1" stopColor={animalColors[a as Animal]}/></radialGradient>)}
 <pattern id={`${id}-forest`} width="24" height="28" patternUnits="userSpaceOnUse"><rect width="24" height="28" fill={habitatColors.forest}/><path d="M7 4L2 12H5L1 17H13L9 12H12Z M19 18L15 25H23Z" fill="#234834" opacity=".30"/><path d="M7 17V21" stroke="#dbe3bf" strokeWidth="1" opacity=".3"/></pattern>
 <pattern id={`${id}-mountain`} width="33" height="30" patternUnits="userSpaceOnUse"><rect width="33" height="30" fill={habitatColors.mountain}/><path d="M2 25L15 5L27 25Z" fill="#dde2d6" opacity=".65"/><path d="M15 5L15 25H27Z" fill="#778882" opacity=".6"/><path d="M15 5L10 13L15 11L18 14L21 14Z" fill="#faf7e9" opacity=".8"/></pattern>
 <pattern id={`${id}-prairie`} width="25" height="22" patternUnits="userSpaceOnUse"><rect width="25" height="22" fill={habitatColors.prairie}/><path d="M7 13L4 8M7 13V6M7 13L10 8M18 21V15M18 21L21 17" stroke="#9e8548" opacity=".46" strokeWidth="1.2"/></pattern>
 <pattern id={`${id}-wetland`} width="30" height="28" patternUnits="userSpaceOnUse"><rect width="30" height="28" fill={habitatColors.wetland}/><path d="M3 22Q10 18 17 22M16 8Q23 4 30 8" fill="none" stroke="#e1e1b1" opacity=".55"/><path d="M10 20V11M10 16L7 13M10 14L13 11" stroke="#607e6c" opacity=".4" strokeWidth="1.2"/></pattern>
 <pattern id={`${id}-river`} width="34" height="25" patternUnits="userSpaceOnUse"><rect width="34" height="25" fill={habitatColors.river}/><path d="M-3 7Q6 3 15 7T35 7M9 19Q18 15 28 19" fill="none" stroke="#d0e5d9" opacity=".6" strokeWidth="1.5"/></pattern>
 </defs>});
export function HexGraphic({tile,animal,radius=38,id,selected=false,dim=false,arriving=false}:{tile:Tile,animal?:string,radius?:number,id:string,selected?:boolean,dim?:boolean,arriving?:boolean}){
 const reduced=useReducedMotion(),clip=useId().replace(/:/g,''),turn=useRef({last:tile.rotation,angle:tile.rotation*60});
 if(turn.current.last!==tile.rotation){turn.current.angle+=((tile.rotation-turn.current.last+6)%6)*60;turn.current.last=tile.rotation}
 const vertices=Array.from({length:6},(_,i)=>{const a=(i*60-90)*Math.PI/180;return [Math.cos(a)*radius,Math.sin(a)*radius]});
 return <motion.g animate={{opacity:dim?.72:1}} transition={{duration:reduced?0:.24}} className="hex-material">
 <defs><clipPath id={`terrain-clip-${clip}`}><polygon points={hexPoints(radius)}/></clipPath></defs>
 <polygon points={hexPoints(radius+.2)} transform="translate(0,3.2)" fill="#3d4d36" stroke="#746f4e" strokeWidth="1.4"/>
 <polygon points={hexPoints(radius+.3)} fill={`url(#${id}-rim)`} stroke={selected?'#e8c776':'#d5c99d'} strokeWidth={selected?3:1.5}/>
 <g clipPath={`url(#terrain-clip-${clip})`}><motion.g className="terrain-face" initial={false} animate={{rotate:turn.current.angle}} transition={reduced?{duration:0}:{type:'spring',stiffness:320,damping:30}} style={{originX:'50%',originY:'50%',transformBox:'fill-box'}}>
 {vertices.map((v,i)=><polygon key={i} points={`0,0 ${v.map(n=>n*1.18).join(',')} ${vertices[(i+1)%6].map(n=>n*1.18).join(',')}`} fill={`url(#${id}-${tile.habitats.length===1?tile.habitats[0]:tile.habitats[i<3?0:1]})`}/>)}
 </motion.g></g>
 <polygon points={hexPoints(radius)} fill={`url(#${id}-surface)`}/>
 <polygon points={hexPoints(radius-.9)} fill="none" stroke={selected?'#ffe6a0':'#f8edd1'} strokeWidth={selected?2.2:1.2}/>
 <path d={`M${vertices[5][0]} ${vertices[5][1]}L${vertices[0][0]} ${vertices[0][1]}L${vertices[1][0]} ${vertices[1][1]}`} fill="none" stroke="#fff8df" opacity=".6" strokeWidth="1.6"/>
 {tile.habitats.length===1&&<g transform={`translate(0,${-radius+10})`}><path d="M0 -3C-6 -4 -6 4 0 4C6 4 6 -4 0 -3Z" fill="#f7efd5"/><path d="M0 -2V4" stroke="#738866" strokeWidth="1"/></g>}
 {animal?<motion.g key={animal} className="wildlife-piece" initial={arriving&&!reduced?{scale:1.45,y:-22,opacity:0}:false} animate={{scale:1,y:0,opacity:1}} transition={reduced?{duration:0}:{type:'spring',stiffness:330,damping:19,mass:.7}} style={{originX:'0px',originY:'0px'}}><ellipse cy="3.1" rx={radius*.49} ry={radius*.44} fill="#142a21" opacity=".3"/><circle cy="1.7" r={radius*.48} fill="#847353"/><circle r={radius*.48} fill={`url(#${id}-coin-${animal})`} stroke="#f8edcc" strokeWidth="2.2"/><circle r={radius*.40} fill="none" stroke="#fff9db" strokeOpacity=".24" strokeWidth=".75"/><g transform={`translate(${-radius*.33},${-radius*.29}) scale(${radius*.016})`}><path d={paths[animal]} fill="#fff8e8"/></g></motion.g>:<g>{tile.wildlife.map((a,i)=><g key={a} transform={`translate(${(i-(tile.wildlife.length-1)/2)*17},5)`}><circle cy="1" r="9" fill="#263f30" opacity=".2"/><circle r="8.5" fill="#f6edcd" opacity=".94"/><g transform="translate(-6,-5) scale(.28)"><path d={paths[a]} fill="#294838"/></g></g>)}</g>}
 </motion.g>
}
export const TilePreview=memo(function TilePreview({tile,size=76,animal}:{tile:Tile,size?:number,animal?:Animal}){const id=useId().replace(/:/g,'');return <svg viewBox="-44 -46 88 92" width={size} height={size} aria-hidden><TerrainDefs id={id}/><HexGraphic key={tile.id} tile={tile} animal={animal} id={id} radius={41}/></svg>},(a,b)=>a.size===b.size&&a.animal===b.animal&&a.tile.id===b.tile.id&&a.tile.rotation===b.tile.rotation&&a.tile.habitats.length===b.tile.habitats.length&&a.tile.habitats.every((h,i)=>h===b.tile.habitats[i])&&a.tile.wildlife.length===b.tile.wildlife.length&&a.tile.wildlife.every((h,i)=>h===b.tile.wildlife[i]));

export function CascadiaMark({size=32,className}:{size?:number|string,className?:string}) { return <svg width={size} height={size} className={className} viewBox="0 0 40 44" fill="none" aria-hidden="true"><path d="M20 2L37 12V32L20 42L3 32V12Z" stroke="currentColor" strokeWidth="1.3"/><path d="M20 9L12 22H16L9 31H31L24 22H28L20 9Z" fill="currentColor"/><path d="M20 30V36" stroke="currentColor" strokeWidth="1.5"/></svg>;}
