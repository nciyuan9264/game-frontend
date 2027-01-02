import {memo} from 'react';
import {landscape} from '../../assets/illustrations';

function Frond({angle,scale=1}:{angle:number,scale?:number}){
 return <g transform={`translate(82 183) rotate(${angle}) scale(${scale})`}>
  <path className="fern-stem" d="M0 0Q-10 -62 20 -160"/>
  {Array.from({length:9},(_,i)=>{
   const t=.11+i*.094,x=-20*t*(1-t)+20*t*t,y=-124*t*(1-t)-160*t*t,length=32*(1-t)+3;
   return <g key={i}>
    <path d={`M${x} ${y}q${-length*.8} ${-length*.16} ${-length} ${-length*.78}Q${x-length*.08} ${y-length*.78} ${x} ${y-3}Z`}/>
    <path d={`M${x} ${y-2}q${length*.9} ${-length*.16} ${length} ${-length*.95}Q${x+length*.2} ${y-length*.72} ${x} ${y-5}Z`}/>
   </g>;
  })}
 </g>;
}

/** Scenery is outside the camera transform and never intercepts map gestures. */
export const ForestScene=memo(function ForestScene(){
 return <div className="forest-scene" aria-hidden="true">
  <img className="forest-landscape" src={landscape} alt="" draggable={false}/>
  <div className="forest-clearing"/>
  <div className="forest-light"/>
  <div className="forest-mist"/>
  <svg className="forest-fern forest-fern-far" viewBox="0 0 180 210" focusable="false"><Frond angle={-39} scale={.8}/><Frond angle={4}/><Frond angle={43} scale={.82}/></svg>
  <svg className="forest-fern forest-fern-near" viewBox="0 0 180 210" focusable="false"><Frond angle={-48} scale={.8}/><Frond angle={-7}/><Frond angle={36} scale={.86}/></svg>
 </div>;
});
