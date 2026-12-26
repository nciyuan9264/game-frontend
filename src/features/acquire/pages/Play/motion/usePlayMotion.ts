import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameSnapshot } from '../../../model/session';
import { motionFrame, sceneFromFrames, type MotionScene } from './model';

export interface PlacementIntent { tile:string; x:number; y:number; }
export function usePlayMotion(data: GameSnapshot) {
  const frame=motionFrame(data);
  const [state,setState]=useState(()=>({frame,scene:undefined as MotionScene|undefined,queue:[] as MotionScene[]}));
  const [presentationDone,setPresentationDone]=useState('');
  const [reduced,setReduced]=useState(()=>typeof window.matchMedia==='function'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [hidden,setHidden]=useState(()=>document.hidden);
  const intent=useRef<PlacementIntent>();
  const supported=typeof window.CanvasRenderingContext2D!=='undefined';
  if(state.frame.signature!==frame.signature){
    const scene=supported&&!reduced&&!hidden?sceneFromFrames(state.frame,frame):undefined;
    if(frame.identity!==state.frame.identity)setState({frame,scene:undefined,queue:[]});
    else if(!scene)setState({...state,frame});
    else if(!state.scene||scene.kind==='finish'||scene.kind!=='turn'&&(scene.actor===data.playerId||state.scene.actor!==data.playerId))setState({frame,scene,queue:[]});
    else setState({...state,frame,queue:[...state.queue.filter(value=>scene.kind==='turn'?value.kind!=='turn':value.kind==='turn'),scene].slice(-2)});
  }
  const complete=useCallback((id:string)=>setState(value=>value.scene?.id===id?{...value,scene:value.queue[0],queue:value.queue.slice(1)}:value),[]);
  const finish=useCallback(()=>setState(value=>({...value,scene:undefined,queue:[]})),[]);
  useEffect(()=>{
    const query=window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const preference=()=>setReduced(!!query?.matches),visibility=()=>setHidden(document.hidden);
    query?.addEventListener?.('change',preference);document.addEventListener('visibilitychange',visibility);
    return()=>{query?.removeEventListener?.('change',preference);document.removeEventListener('visibilitychange',visibility)};
  },[]);
  useEffect(()=>{
    if(!state.scene)return;
    const scene=state.scene;
    const present=window.setTimeout(()=>setPresentationDone(scene.id),Math.min(scene.duration-180,1400));
    // A missing or suspended canvas can never hold the existing UI indefinitely.
    const fallback=window.setTimeout(()=>complete(scene.id),scene.duration+120);
    return()=>{clearTimeout(present);clearTimeout(fallback)};
  },[state.scene,complete]);
  const presentationBusy=state.frame.status!=='setTile'&&!!state.scene&&['place','expand','found','merge','settle','buy','payout'].includes(state.scene.kind)&&presentationDone!==state.scene.id&&!reduced&&!hidden;
  const finishing=state.scene?.kind==='finish'&&!reduced&&!hidden&&supported;
  const rememberPlacement=useCallback((tile:string,element:HTMLElement)=>{
    const r=element.getBoundingClientRect();intent.current={tile,x:r.x+r.width/2,y:r.y+r.height/2};
  },[]);
  return {scene:state.scene,complete,finish,presentationBusy,finishing,reduced:hidden||reduced,intent,rememberPlacement};
}
