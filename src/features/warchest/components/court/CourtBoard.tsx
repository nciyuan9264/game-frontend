import { useEffect, useRef, useState, type ComponentProps } from 'react';
import { Board } from '../Board';
import { useGameElementSize } from '@/components/GameUI/GameViewport';
import { UnitGlyph } from '../../visuals';
import { cellLabel } from '../../model';
import { CELL } from './model';
import { sceneGame } from './transitions';
import { makeBase, drawCoin } from './paint';
import { ATTACK_PROFILES, CEREMONIES, isCeremony } from './choreography';
import { createAttack, phase, attackCamera, attackBackdrop, attackActors, attackForeground } from './AttackScene';
import { createEvent, eventPhase, eventBackdrop, eventForeground, eventHidesUnit, eventCamera, eventDetail } from './EventScene';
import type { Presentation } from './usePresentation';

type Props = ComponentProps<typeof Board> & { frame: Presentation; reduced: boolean };
const ease=(t:number)=>1-Math.pow(1-Math.min(1,Math.max(0,t)),3);
const random=(n:number)=>{const x=Math.sin(n*12.9898+78.233)*43758.5453;return x-Math.floor(x);};
export function CourtBoard({frame,reduced,...props}:Props) {
  const stage=useGameElementSize<HTMLDivElement>();
  const width=Math.min(stage.size?.width ?? 0, (stage.size?.height ?? 0)*560/598,640);
  const canvas=useRef<HTMLCanvasElement>(null),host=useRef<HTMLDivElement>(null);
  const state=useRef({frame,reduced,selected:props.selected});
  const [hudPhase,setHudPhase]=useState('');
  const [canvasAvailable,setCanvasAvailable]=useState(true);
  state.current={frame,reduced,selected:props.selected};
  useEffect(()=>{
    const element=canvas.current,container=host.current;
    if (!element || !container) return;
    const c=element.getContext('2d');if(!c) {setCanvasAvailable(false);return;}
    const base=makeBase(props.showCoordinates ?? true);
    const game=sceneGame(frame.game,frame.effect?.side==='enemy'?1:0),effect=frame.effect;
    if(effect?.kind==='move') {
      game.units=game.units.map(unit=>unit.id===effect.unit ? {...unit,cell:effect.to} : unit);
      for(const unit of effect.keep ?? [])if(!game.units.some(value=>value.id===unit.id))game.units.push(unit);
    }
    const shot=effect?.kind==='attack' ? createAttack(effect,frame.start,1,reduced,drawCoin) : null;
    const event=effect ? createEvent(effect,game,frame.start,1,reduced) : null;
    let raf=0,last=0,active=!document.hidden,previousPhase='';
    let redraw=()=>{};
    const resize=()=>{
      const rect=container.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,2);
      const width=Math.max(1,Math.round(rect.width*dpr)),height=Math.max(1,Math.round(rect.height*dpr));
      const changed=element.width!==width || element.height!==height;
      if(changed){element.width=width;element.height=height;}
      c.setTransform(element.width/390,0,0,element.height/425,0,0);
      if(changed)redraw();
    };
    const observer=new ResizeObserver(resize);observer.observe(container);resize();
    const render=(now:number)=>{
      if(!active)return;
      raf=requestAnimationFrame(render);if(now-last<(reduced?120:1000/40))return;last=now;
      const age=effect?Math.max(0,now-frame.start):10000;
      const nextPhase=shot?phase(shot,now):event?eventPhase(event,now):'';
      if(previousPhase!==nextPhase){previousPhase=nextPhase;setHudPhase(nextPhase);}
      c.clearRect(0,0,390,425);c.save();
      if(shot)attackCamera(c,shot,age);if(event)eventCamera(c,event,age);
      c.drawImage(base,0,0,390,425);
      if(!state.current.reduced){
        for(let i=0;i<11;i++){
          const x=12+random(i+200)*366+Math.sin(now/3000+i)*8,y=(random(i+300)*425-now*.003+i*4+4250)%425;
          c.beginPath();c.arc(x,y,.5+random(i+90)*.5,0,Math.PI*2);c.fillStyle=`rgba(221,189,123,${.13+random(i)*.18})`;c.fill();
        }
      }
      for(const [key,side] of Object.entries(game.controls)){
        const v=CELL[key];if(!v)continue;
        c.save();c.translate(v.x,v.y+22);c.beginPath();c.moveTo(-11,-1);c.lineTo(0,-5);c.lineTo(11,-1);c.lineTo(0,4);c.closePath();
        c.fillStyle=side==='you'?'#47785e':'#b37157';c.fill();c.strokeStyle='#eee0b77a';c.lineWidth=.6;c.stroke();c.restore();
      }
      if(shot)attackBackdrop(c,shot,age,base);if(event){eventBackdrop(c,event,age);}
      for(const u of game.units){
        if(shot && (u.id===shot.shot.attacker.id || u.id===shot.shot.defender.id))continue;
        if(event && eventHidesUnit(event,u))continue;
        const v=CELL[u.cell];if(!v)continue;let {x,y}=v;
        if(effect?.kind==='move' && effect.unit===u.id && !reduced && age<510){
          const keys=[effect.from,...(effect.path?.length?effect.path:[effect.to])].filter(key=>CELL[key]);
          if(keys[keys.length-1]!==effect.to)keys.push(effect.to);
          const t=ease(age/510)*(keys.length-1),i=Math.min(keys.length-2,Math.floor(t)),p=t-i;
          const a=CELL[keys[i]],b=CELL[keys[i+1]];
          if(a&&b){x=a.x+(b.x-a.x)*p;y=a.y+(b.y-a.y)*p-Math.sin(p*Math.PI)*4;
            c.save();c.strokeStyle=`rgba(221,189,123,${.45*(1-age/650)})`;c.lineWidth=3;c.lineCap='round';c.beginPath();c.moveTo(a.x,a.y);c.lineTo(x,y);c.stroke();c.restore();}
        }
        c.save();if(shot&&!reduced)c.globalAlpha=.5;
        drawCoin(c,u,x,y,!effect&&state.current.selected===u.cell,reduced?0:now);c.restore();
      }
      if(shot){attackActors(c,shot,age,drawCoin);attackForeground(c,shot,age);}
      if(event)eventForeground(c,event,age,drawCoin);
      if(effect?.kind==='move'&&!reduced && age>350){
        const v=CELL[effect.to];
        for(let i=0;i<12;i++){
          const t=(age-350)/750;if(t<0||t>1)continue;
          const a=random(i+effect.id*5)*Math.PI*2,r=8+t*(20+random(i)*20);
          c.save();c.globalAlpha=(1-t)*.75;c.fillStyle=effect.side==='you'?'#ddbd7b':'#c39379';c.fillRect(v.x+Math.cos(a)*r,v.y+Math.sin(a)*r,1,3);c.restore();
        }
      }
      c.restore();element.dataset.particleCount=String(reduced?0:shot&&age>shot.profile.hit?shot.grains.length:event?event.kind==='control'?42:event.kind==='victory'?50:30:11);
      element.dataset.motionTime=String(Math.round(age));
    };
    redraw=()=>{cancelAnimationFrame(raf);last=0;render(performance.now());};
    const visibility=()=>{active=!document.hidden;cancelAnimationFrame(raf);if(active)raf=requestAnimationFrame(render);};
    document.addEventListener('visibilitychange',visibility);redraw();
    return()=>{active=false;cancelAnimationFrame(raf);observer.disconnect();document.removeEventListener('visibilitychange',visibility);};
  },[frame,reduced,props.showCoordinates]);
  const effect=frame.effect,profile=effect?.attack&&ATTACK_PROFILES[effect.attack.attacker.kind];
  const ceremony=effect&&isCeremony(effect.kind)?CEREMONIES[effect.kind]:undefined;
  const event=effect && ceremony ? createEvent(effect,sceneGame(frame.game,effect.side==='enemy'?1:0),frame.start,1,reduced) : null;
  return <div className="court-board-stage" ref={stage.ref}><div className="court-board" style={{width,height:width*598/560}} ref={host} data-testid="warchest-court-board" data-effect={effect?.kind||'idle'} data-scene={effect?.id}>
    <canvas ref={canvas} aria-hidden="true" data-testid="warchest-particles" hidden={!canvasAvailable} />
    <Board {...props} court={canvasAvailable} />
    {profile && <div className={`attack-cinematic-hud phase-${hudPhase}`} key={effect!.id}>
      {hudPhase==='windup'||hudPhase==='contact'||!hudPhase ? <div className="combat-banner"><span className="combat-emblem"><UnitGlyph type={effect!.attack!.attacker.kind}/></span>
        <div><small>{profile.en}</small><strong>{profile.title}</strong></div><span className="combat-target">目标<strong>{cellLabel(effect!.to)}</strong></span></div>
        : <div className="combat-verdict" role="status"><span>{profile.en}</span><strong>{effect!.attack!.destroyed?'击破':'命中'}</strong><small>{cellLabel(effect!.to)} · 兵币 −1</small></div>}
      {['impact','settle'].includes(hudPhase)&&<div className="combat-damage" aria-hidden="true" style={{left:`${CELL[effect!.to].x/390*100}%`,top:`${CELL[effect!.to].y/425*100}%`}}>−1<span>兵币</span></div>}
    </div>}
    {ceremony && <div className={`event-cinematic-hud event-${effect!.kind} event-phase-${hudPhase}`} key={effect!.id}>
      <div className="event-title" role="status"><span>{ceremony.en}</span><strong>{ceremony.title}</strong><small>{event?eventDetail(event):''}</small></div>
    </div>}
  </div></div>;
}
