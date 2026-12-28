import { CELL, KIND, SITES, type Effect, type Game, type Kind, type Unit } from './model';
import { CEREMONIES, isCeremony, type CeremonyKind } from './choreography';
import type { CoinPainter } from './AttackScene';

export type EventScene={effect:Effect;kind:CeremonyKind;start:number;duration:number;impact:number;point:{x:number;y:number};intensity:number;reduced:boolean;actor:Unit;coins:Kind[];sites:string[]};
export type EventPhase='prepare'|'crest'|'fade';
const TAU=Math.PI*2;
const clamp=(x:number)=>Math.min(1,Math.max(0,x));
const out=(x:number)=>1-Math.pow(1-clamp(x),3);
const smooth=(x:number)=>{x=clamp(x);return x*x*(3-2*x)};
const rand=(x:number)=>{const t=Math.sin(x*12.9898+78.233)*43758.5453;return t-Math.floor(t)};
const gold='#edc887',hot='#fff1c7',bronze='#b58b4e';
function alpha(hex:string,a:number){const h=hex.slice(1);return `rgba(${parseInt(h.slice(0,2),16)},${parseInt(h.slice(2,4),16)},${parseInt(h.slice(4,6),16)},${clamp(a)})`}
function circle(c:CanvasRenderingContext2D,x:number,y:number,r:number){c.beginPath();c.arc(x,y,Math.max(.01,r),0,TAU)}
function path(c:CanvasRenderingContext2D,pts:number[],color:string,w=1){c.beginPath();for(let i=0;i<pts.length;i+=2)i?c.lineTo(pts[i],pts[i+1]):c.moveTo(pts[i],pts[i+1]);c.strokeStyle=color;c.lineWidth=w;c.stroke()}
function hex(c:CanvasRenderingContext2D,x:number,y:number,r:number){c.beginPath();for(let j=0;j<6;j++){const t=j*TAU/6;j?c.lineTo(x+Math.cos(t)*r,y+Math.sin(t)*r):c.moveTo(x+Math.cos(t)*r,y+Math.sin(t)*r)}c.closePath()}
function glow(c:CanvasRenderingContext2D,x:number,y:number,r:number,a:number){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,alpha(gold,a));g.addColorStop(.3,alpha(bronze,a*.3));g.addColorStop(1,alpha(gold,0));c.fillStyle=g;circle(c,x,y,r);c.fill()}
function sigil(c:CanvasRenderingContext2D,x:number,y:number,r:number,t:number,a:number){
  c.save();c.translate(x,y);c.globalAlpha*=a;c.strokeStyle=gold;c.lineWidth=.8;
  circle(c,0,0,r);c.stroke();circle(c,0,0,r-5);c.strokeStyle=alpha(bronze,.65);c.stroke();
  c.rotate(t*.18);for(let n=0;n<24;n++){const angle=n/24*TAU,rr=n%3?3:8;path(c,[Math.cos(angle)*(r-1),Math.sin(angle)*(r-1),Math.cos(angle)*(r-rr),Math.sin(angle)*(r-rr)],gold,n%3?.6:1.1)}
  for(let n=0;n<6;n++){c.save();c.rotate(n/6*TAU);c.translate(r+5,0);c.fillStyle=alpha(gold,.65);c.beginPath();c.moveTo(-3,0);c.lineTo(0,-2);c.lineTo(3,0);c.lineTo(0,2);c.closePath();c.fill();c.restore()}
  c.restore();
}
function leaf(c:CanvasRenderingContext2D,x:number,y:number,angle:number,size:number,a:number){
  c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha*=a;
  const g=c.createLinearGradient(-size,0,size,0);g.addColorStop(0,bronze);g.addColorStop(.48,hot);g.addColorStop(1,gold);c.fillStyle=g;
  c.beginPath();c.moveTo(-size,0);c.quadraticCurveTo(0,-size*.72,size,0);c.quadraticCurveTo(0,size*.72,-size,0);c.fill();
  path(c,[-size*.7,0,size*.7,0],'#6a562f',.45);c.restore();
}
function wreath(c:CanvasRenderingContext2D,x:number,y:number,r:number,progress:number){
  c.save();c.strokeStyle=alpha(gold,.7);c.lineWidth=1;
  for(const side of [-1,1]){
    c.beginPath();c.moveTo(x,y+r*.85);c.bezierCurveTo(x+side*r*1.05,y+r*.55,x+side*r*1.02,y-r*.55,x+side*r*.51,y-r*.93);c.stroke();
    for(let j=0;j<11;j++){
      const p=j/11,a=out(progress*1.65-j*.055);if(a<=0)continue;
      const theta=(side===1?-.05:.05)+Math.PI*.43+side*(p*1.85),xx=x+Math.cos(theta)*r*.92,yy=y+Math.sin(theta)*r*.88;
      leaf(c,xx,yy,theta+side*.7,8.8*a,a);
    }
  }
  path(c,[x-18,y+r*.88,x+18,y+r*.88],gold,1.6);c.restore();
}
function crown(c:CanvasRenderingContext2D,x:number,y:number,size:number,a:number){
  c.save();c.translate(x,y);c.scale(size/60,size/60);c.globalAlpha*=a;
  const metal=c.createLinearGradient(-31,-28,30,27);metal.addColorStop(0,hot);metal.addColorStop(.25,gold);metal.addColorStop(.55,bronze);metal.addColorStop(.85,'#e8c685');metal.addColorStop(1,hot);
  c.shadowColor='#efc571';c.shadowBlur=15;c.fillStyle=metal;c.strokeStyle=hot;c.lineWidth=.7;
  c.beginPath();c.moveTo(-27,15);c.lineTo(-33,-18);c.lineTo(-13,-6);c.lineTo(0,-31);c.lineTo(13,-6);c.lineTo(33,-18);c.lineTo(27,15);c.closePath();c.fill();c.stroke();
  c.shadowBlur=0;c.fillStyle='#273f2e';c.fillRect(-24,4,48,5);c.fillStyle=metal;c.fillRect(-26,18,52,5);
  [[-32,-18],[0,-31],[32,-18]].forEach(([x,y])=>{circle(c,x,y,2.8);c.fill()});
  c.fillStyle='#5c7854';c.beginPath();c.moveTo(0,-12);c.lineTo(4,-5);c.lineTo(0,1);c.lineTo(-4,-5);c.closePath();c.fill();c.restore();
}
export function createEvent(effect:Effect,game:Game,start:number,intensity:number,reduced:boolean):EventScene|null{
  if(!isCeremony(effect.kind))return null;
  const kind=effect.kind,point=kind==='round'||kind==='victory'||kind==='recruit'?{x:195,y:222}:CELL[effect.to]||CELL.D4;
  const live=game.units.find(u=>(!effect.preview&&u.id===effect.unit)||(u.cell===effect.to&&u.side===effect.side));
  const actor:Unit={id:live?.id||'ceremony-coin',kind:effect.unitKind||live?.kind||'footman',side:effect.side,cell:effect.to,stack:kind==='bolster'?(effect.count||2):1};
  const sites=Object.keys(game.controls).filter(k=>game.controls[k]===effect.side);
  return {effect,kind,start,duration:reduced?1000:CEREMONIES[kind].duration,impact:reduced?0:CEREMONIES[kind].impact,point,intensity,reduced,actor,coins:game.hand.filter(c=>!c.used).slice(0,3).map(c=>c.kind),sites:effect.preview&&kind==='victory'?SITES.slice(0,6):sites};
}
export const eventAlive=(s:EventScene,now:number)=>now-s.start<s.duration;
export function eventPhase(s:EventScene,now:number):EventPhase{const e=now-s.start;return e<s.impact?'prepare':e<s.duration-320?'crest':'fade'}
export const eventHidesUnit=(s:EventScene,u:Unit)=>(s.kind==='deploy'||s.kind==='bolster')&&(u.id===s.actor.id||u.cell===s.effect.to);
export function eventDetail(s:EventScene){
  const f=s.effect,name=KIND[s.actor.kind].name;
  if(s.kind==='deploy')return `${name} · 部署于 ${CELL[f.to]?.label||f.to}`;
  if(s.kind==='bolster')return `${name} · ${f.before||1} → ${f.count||2} 枚兵币`;
  if(s.kind==='control')return `控制 +1 · ${f.count??0} / 6 据点`;
  if(s.kind==='recruit')return `${name} · 新币进入弃币区`;
  if(s.kind==='round')return `第 ${f.round??0} 轮 · ${f.reshuffled?'弃币回袋，再抽':'抽取'} ${f.count??0} 枚军令`;
  return (f.count??0)>=6 ? '六处据点，胜负已定' : '胜负已定，战场归于胜者';
}
export function eventCamera(c:CanvasRenderingContext2D,s:EventScene,e:number){
  if(s.reduced)return;
  if(s.kind==='deploy'||s.kind==='bolster'){
    const t=e-s.impact;if(t>=0&&t<210){const y=Math.sin(t*.082)*2.2*Math.exp(-t/70)*s.intensity;c.translate(0,y)}
  }
}
export function eventBackdrop(c:CanvasRenderingContext2D,s:EventScene,e:number){
  const p=s.point,fade=1-smooth((e-s.duration+380)/380),intro=out(e/260),age=Math.max(0,e-s.impact);
  c.save();
  if(s.reduced){sigil(c,p.x,p.y,35,0,.55);c.restore();return}
  const f=fade*intro;
  const dark=c.createRadialGradient(p.x,p.y,40,p.x,p.y,300);dark.addColorStop(0,'#00000000');dark.addColorStop(.55,alpha('#030c06',.14*f));dark.addColorStop(1,alpha('#030c06',.58*f));
  c.save();c.globalCompositeOperation='source-atop';c.fillStyle=dark;c.fillRect(0,0,390,425);c.restore();
  c.globalAlpha=f;
  if(s.kind==='deploy'||s.kind==='bolster'){
    const r=s.kind==='deploy'?58:48;glow(c,p.x,p.y,100,.14);sigil(c,p.x,p.y,r*intro,e/500,.75);
    c.save();c.translate(p.x,p.y);c.rotate(-e/1900);hex(c,0,0,r*.82);c.strokeStyle=alpha(gold,.35);c.lineWidth=.75;c.stroke();c.restore();
    if(e>=s.impact){
      for(let n=0;n<2;n++){const t=clamp((age-n*70)/740);if(t<=0)continue;c.save();c.translate(p.x,p.y);c.scale(1,.78);circle(c,0,0,25+out(t)*88);c.strokeStyle=alpha(gold,(1-t)*.8);c.lineWidth=2*(1-t)+.5;c.stroke();c.restore()}
    }
    if(s.kind==='bolster'){
      for(let j=0;j<3;j++){const y=p.y+18-j*12-out(age/450)*10;c.save();c.translate(p.x,y);c.scale(1,.32);circle(c,0,0,32+j*4);c.strokeStyle=alpha(gold,.5*(1-j*.15));c.lineWidth=1.5;c.stroke();c.restore()}
    }
  }else if(s.kind==='control'){
    const pulse=out(age/950);sigil(c,p.x,p.y,31+76*pulse,e/850,.5);
    for(let j=0;j<3;j++){const t=clamp((age-j*90)/1150);if(t<=0)continue;hex(c,p.x,p.y,34+116*out(t));c.strokeStyle=alpha(gold,(1-t)*.75);c.lineWidth=j?1:1.8;c.stroke()}
    glow(c,p.x,p.y,135,.24);
    for(let j=0;j<6;j++){const a=j/6*TAU,r=35+65*out(age/800);path(c,[p.x+Math.cos(a)*34,p.y+Math.sin(a)*34,p.x+Math.cos(a)*r,p.y+Math.sin(a)*r],alpha(gold,.42),.6)}
  }else if(s.kind==='recruit'){
    sigil(c,p.x,p.y,57,e/500,.65);glow(c,p.x,p.y,110,.22);
    c.save();c.setLineDash([3,5]);c.strokeStyle=alpha(gold,.25);c.lineWidth=1;c.beginPath();c.moveTo(195,225);c.bezierCurveTo(265,255,257,329,195,355);c.stroke();c.restore();
    for(let j=2;j>=0;j--){c.save();c.translate(195,352-j*4);c.scale(1,.27);circle(c,0,0,24);c.strokeStyle=alpha(gold,.6);c.fillStyle=alpha('#16331e',.6);c.fill();c.lineWidth=1;c.stroke();c.restore()}
    c.fillStyle=alpha(gold,.65);c.font='8px Georgia,"Noto Serif SC Variable","Noto Serif SC",serif';c.textAlign='center';c.fillText('弃币区',195,378);
  }else if(s.kind==='round'){
    sigil(c,195,225,133,e/1250,.44);glow(c,195,218,158,.13);
    for(let j=0;j<3;j++){const x=117+j*78;const g=c.createLinearGradient(x,100,x,290);g.addColorStop(0,'#dcc58b00');g.addColorStop(.7,'#dcc58b18');g.addColorStop(1,'#dcc58b00');c.fillStyle=g;c.beginPath();c.moveTo(x-11,100);c.lineTo(x+11,100);c.lineTo(x+36,290);c.lineTo(x-36,290);c.fill()}
  }else if(s.kind==='victory'){
    glow(c,195,220,210,.28);sigil(c,195,222,136,e/1700,.6);
    const grow=out(e/950);
    for(let j=0;j<36;j++){const a=j/36*TAU+e/16000,outer=102+(j%3?32:65)*grow;c.save();c.translate(195,222);c.rotate(a);const g=c.createLinearGradient(56,0,outer,0);g.addColorStop(0,alpha(gold,.01));g.addColorStop(.5,alpha(gold,.18));g.addColorStop(1,alpha(gold,0));c.fillStyle=g;c.beginPath();c.moveTo(56,-.2);c.lineTo(outer,-5);c.lineTo(outer,5);c.lineTo(56,.2);c.fill();c.restore()}
    s.sites.slice(0,6).forEach((id,n)=>{const v=CELL[id],t=clamp((e-150-n*70)/1000);if(!v||t<=0)return;const x=v.x+(195-v.x)*out(t),y=v.y+(222-v.y)*out(t);glow(c,x,y,18,(1-t)*.55);path(c,[v.x,v.y,x,y],alpha(gold,(1-t)*.4),1);hex(c,v.x,v.y,30);c.strokeStyle=alpha(gold,(1-t)*.5);c.stroke()});
  }
  c.restore();
}
export function eventForeground(c:CanvasRenderingContext2D,s:EventScene,e:number,paint:CoinPainter){
  const {kind,point:p,actor}=s,fade=1-smooth((e-s.duration+330)/330),intro=out(e/280),age=Math.max(0,e-s.impact),k=s.intensity;
  c.save();
  if(s.reduced){
    if(kind==='deploy'||kind==='bolster')paint(c,actor,p.x,p.y,false,0);
    if(kind==='victory')crown(c,195,218,62,.8);
    c.restore();return;
  }
  if(kind==='deploy'){
    const fall=out(e/s.impact),lift=(1-fall)*93,scale=.66+.34*fall+(age<170?Math.sin(age/170*Math.PI)*.09:0);
    c.save();c.translate(p.x,p.y+12);c.scale(1,.32);circle(c,0,0,24);c.fillStyle=alpha('#020803',.5*fall);c.fill();c.restore();
    if(e<s.impact){for(let j=3;j>=1;j--){c.save();c.globalAlpha=.065;paint(c,actor,p.x,p.y-lift-j*12,false,0,scale);c.restore()}}
    paint(c,actor,p.x,p.y-lift,false,0,scale);
  }else if(kind==='bolster'){
    const t=out(e/s.impact);
    paint(c,{...actor,stack:e<s.impact?(s.effect.before||1):actor.stack},p.x,p.y,false,0,1+(age<180?Math.sin(age/180*Math.PI)*.055:0));
    if(e<s.impact){c.save();c.globalAlpha=.45+.55*t;paint(c,{...actor,stack:1},p.x,p.y-85*(1-t),false,0,.65+.35*t);c.restore()}
    if(e>=s.impact){c.save();c.globalAlpha=fade;circle(c,p.x+24,p.y-28,12);c.fillStyle='#183522';c.fill();c.strokeStyle=gold;c.lineWidth=1;c.stroke();c.fillStyle=hot;c.font='600 11px Georgia';c.textAlign='center';c.fillText('+1',p.x+24,p.y-24);c.restore()}
  }else if(kind==='control'){
    const rise=out((e-150)/560),bottom=p.y+14,top=bottom-91*rise;c.save();c.globalAlpha=fade;
    path(c,[p.x-4,bottom,p.x-4,top-5],gold,2);circle(c,p.x-4,top-7,2.6);c.fillStyle=hot;c.fill();
    const wave=Math.sin(e/210)*3;
    const g=c.createLinearGradient(p.x,top,p.x+43,top+38);g.addColorStop(0,s.effect.side==='enemy'?'#b6795a':'#547450');g.addColorStop(.4,s.effect.side==='enemy'?'#804733':'#264c34');g.addColorStop(1,s.effect.side==='enemy'?'#5c3428':'#1a3526');c.fillStyle=g;c.strokeStyle=gold;c.lineWidth=.9;
    c.beginPath();c.moveTo(p.x-3,top);c.bezierCurveTo(p.x+13,top-5+wave,p.x+28,top+7-wave,p.x+46,top+1);c.lineTo(p.x+37,top+18);c.lineTo(p.x+46,top+37);c.bezierCurveTo(p.x+22,top+43-wave,p.x+14,top+28+wave,p.x-3,top+34);c.closePath();c.fill();c.stroke();
    c.save();c.translate(p.x+20,top+19);path(c,[0,-10,0,10,-7,4,0,9,7,4],gold,1.2);path(c,[-7,-4,0,2,7,-4],gold,1);c.restore();
    if(age>180){c.globalAlpha=fade*.7;c.fillStyle=gold;c.font='9px Georgia';c.textAlign='center';c.fillText(`${s.effect.count||3} / VI`,p.x,p.y+60)}c.restore();
  }else if(kind==='recruit'){
    const depart=clamp((e-770)/630),travel=out(depart),x=195+Math.sin(travel*Math.PI)*60,y=222+travel*130,scale=(.9+.1*intro)*(1-travel*.55);
    c.save();c.globalAlpha=1-smooth((e-1390)/160);paint(c,actor,x,y,false,0,scale);c.restore();
    if(e>1400){c.save();c.globalAlpha=fade;c.fillStyle=hot;c.font='600 12px Georgia';c.textAlign='center';c.fillText('+1',195,327);c.restore()}
  }else if(kind==='round'){
    const coins=s.coins;
    for(let j=0;j<coins.length;j++){
      const t=out((e-170-j*130)/490),exit=out((e-s.duration+480)/360),x=195+(j-(coins.length-1)/2)*78,y=229-28*t+exit*180;
      c.save();c.globalAlpha=t*(1-exit);paint(c,{id:`order-${j}`,kind:coins[j],side:s.effect.side,stack:1,cell:'D4'},x,y,false,0,1.16);
      c.fillStyle=gold;c.font='9px Georgia,"Noto Serif SC Variable","Noto Serif SC",serif';c.textAlign='center';c.fillText(KIND[coins[j]].name,x,y+48);c.fillStyle=alpha(gold,.5);c.font='6px ui-monospace,monospace';c.fillText(`0${j+1}`,x,y+62);c.restore();
    }
  }else if(kind==='victory'){
    c.save();c.globalAlpha=fade;wreath(c,195,222,83,out((e-250)/840));crown(c,195,210,65+7*out(e/900),intro);
    c.fillStyle=hot;c.font='26px Georgia';c.textAlign='center';c.fillText(['0','I','II','III','IV','V','VI'][s.effect.count??0]??String(s.effect.count??0),195,276);c.fillStyle=alpha(gold,.75);c.font='6px ui-monospace,monospace';c.fillText('HONOUR · COURAGE · VICTORY',195,300);c.restore();
  }
  // Deliberate event signatures: rising motes for a banner, leaf gold for victory,
  // forging sparks for stacking, and a focused landing burst for deployment.
  if(e>=s.impact&&kind!=='round'){
    const count=kind==='victory'?50:kind==='control'?42:30;
    for(let j=0;j<count;j++){
      const delay=kind==='victory'?j*18:j*7,t=(age-delay)/1000,life=kind==='victory'?1.8:1.1;
      if(t<0||t>life)continue;
      const a=(1-t/life)*fade,theta=rand(j+12)*TAU,speed=(20+rand(j+73)*80)*k;
      let x=p.x+Math.cos(theta)*speed*(1-Math.exp(-t*2))/2,y=p.y+Math.sin(theta)*speed*t+30*t*t;
      if(kind==='control'){x=p.x+(rand(j+8)-.5)*145;y=p.y+20-t*(40+rand(j+51)*94)}
      if(kind==='victory'){x=28+rand(j+4)*334+Math.sin(t*2+j)*14;y=110+rand(j+33)*70+t*87;leaf(c,x,y,j+t*1.4,2.3+rand(j)*2.2,a*.75);continue}
      if(kind==='recruit'){x=195+(rand(j+5)-.5)*46;y=353-t*38}
      c.save();c.globalAlpha=a*.8;c.translate(x,y);c.rotate(theta+t);c.fillStyle=j%4===0?hot:gold;const size=.8+rand(j)*1.7;c.fillRect(-size/2,-size*1.4,size,size*2.8);c.restore();
    }
  }
  c.restore();
}
