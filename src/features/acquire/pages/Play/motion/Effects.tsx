import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import type { MotionScene } from './model';
import { AcquireParticles } from './renderer';
import type { PlacementIntent } from './usePlayMotion';
import styles from './index.module.less';

export function AcquireEffects({scope,scene,selected,reduced,myTurn,intent,complete}:{
  scope:RefObject<HTMLElement>; scene?:MotionScene; selected?:string; reduced:boolean;
  myTurn:boolean;
  intent:RefObject<PlacementIntent|undefined>; complete:(id:string)=>void;
}) {
  const canvas=useRef<HTMLCanvasElement>(null),engine=useRef<AcquireParticles>();
  const myTurnRef=useRef(myTurn);myTurnRef.current=myTurn;
  useEffect(()=>()=>{engine.current?.destroy();engine.current=undefined},[]);
  useLayoutEffect(()=>{
    if(reduced){engine.current?.destroy();engine.current=undefined;if(scene)complete(scene.id);return}
    const root=scope.current?.closest<HTMLElement>('[data-game-match-viewport]');
    if(!engine.current&&(scene||selected)&&root&&canvas.current&&typeof window.CanvasRenderingContext2D!=='undefined'){
      try{engine.current=new AcquireParticles(canvas.current,root,complete,()=>myTurnRef.current)}catch{engine.current=undefined}
    }
    if(scene){if(engine.current)engine.current.emit(scene,intent.current ?? undefined);else complete(scene.id);}
    else if(selected)engine.current?.select(selected);
    else engine.current?.clear(false);
  },[scope,scene,selected,reduced,intent,complete]);
  return createPortal(<canvas ref={canvas} className={styles.canvas} aria-hidden="true" data-acquire-effects data-acquire-motion="idle" />,document.body);
}
