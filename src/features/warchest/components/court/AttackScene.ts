import { CELL, type AttackSnapshot, type Effect, type Unit } from './model';
import { GLYPHS } from './Glyph';
const DIRECTION: string = 'court';
import { ATTACK_PROFILES, type AttackProfile } from './choreography';
import { weaponTracks } from './WeaponScene';

// A deterministic, layered, event-driven cinematic. No random damage or rule changes.
export const ATTACK_HIT = 430;
export const ATTACK_STOP = 85;
export const ATTACK_END = 1840;
export type AttackPhase = 'windup' | 'contact' | 'impact' | 'settle';
export type CoinPainter = (c:CanvasRenderingContext2D,u:Unit,x:number,y:number,selected:boolean,t:number,scale?:number)=>void;
type Point={x:number;y:number};
type Grain={angle:number;speed:number;delay:number;life:number;size:number;spin:number;seed:number};
export type AttackScene={
  effect:Effect; shot:AttackSnapshot; start:number; intensity:number; reduced:boolean;
  a:Point; b:Point; ux:number; uy:number; angle:number; sprite:HTMLCanvasElement;
  grains:Grain[]; core:HTMLCanvasElement; dust:HTMLCanvasElement;
  profile:AttackProfile;
};
const TAU=Math.PI*2;
const clamp=(n:number,a=0,b=1)=>Math.min(b,Math.max(a,n));
const out=(t:number)=>1-Math.pow(1-clamp(t),3);
const smooth=(t:number)=>{t=clamp(t);return t*t*(3-2*t)};
const rand=(n:number)=>{const v=Math.sin(n*12.9898+78.233)*43758.5453;return v-Math.floor(v)};
const ink=DIRECTION==='journal';
const digital=DIRECTION==='command';
const COLOR=ink?{main:'#243a30',hot:'#f8efd4',edge:'#a25632',smoke:'#90713d'}:digital?{main:'#58ffe1',hot:'#f5fff5',edge:'#33bcd8',smoke:'#337f83'}:{main:'#ffc05c',hot:'#fff9da',edge:'#dc6635',smoke:'#867050'};
function alpha(hex:string,a:number){const h=hex.slice(1);return `rgba(${parseInt(h.slice(0,2),16)},${parseInt(h.slice(2,4),16)},${parseInt(h.slice(4,6),16)},${clamp(a)})`}
function disk(c:CanvasRenderingContext2D,x:number,y:number,r:number){c.beginPath();c.arc(x,y,Math.max(.01,r),0,TAU)}
function poly(c:CanvasRenderingContext2D,x:number,y:number,r:number,n=6,angle=0){c.beginPath();for(let i=0;i<n;i++){const a=i/n*TAU+angle;i?c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r):c.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}c.closePath()}
function beam(c:CanvasRenderingContext2D,x1:number,y1:number,x2:number,y2:number,width:number,color:string){c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke()}
function glowSprite(color:string){const cv=document.createElement('canvas');cv.width=cv.height=128;const c=cv.getContext('2d')!;const g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,alpha(color,.98));g.addColorStop(.12,alpha(color,.7));g.addColorStop(.42,alpha(color,.22));g.addColorStop(1,alpha(color,0));c.fillStyle=g;c.fillRect(0,0,128,128);return cv}
export function createAttack(effect:Effect,start:number,intensity:number,reduced:boolean,paint:CoinPainter):AttackScene|null{
  if(!effect.attack)return null;
  const a=CELL[effect.from],b=CELL[effect.to],d=Math.max(1,Math.hypot(b.x-a.x,b.y-a.y));
  const sprite=document.createElement('canvas');sprite.width=sprite.height=128;const p=sprite.getContext('2d')!;p.scale(2,2);paint(p,{...effect.attack.defender,stack:1},32,34,false,0);
  const kind=effect.attack.attacker.kind,angle=Math.atan2(b.y-a.y,b.x-a.x),profile=ATTACK_PROFILES[kind];
  const narrow=kind==='pike'||kind==='archer';
  const grains=Array.from({length:110},(_,i)=>({angle:narrow&&i%3?angle+(rand(i+effect.id*13)-.5)*(kind==='archer'?1.1:1.65):rand(i+effect.id*13)*TAU,speed:(85+rand(i*7+5)*340)*(kind==='footman'?.8:1),delay:rand(i*9+1)*110,life:570+rand(i+17)*830,size:.7+rand(i*13+7)*(kind==='footman'?3.6:2.7),spin:(rand(i+11)-.5)*8,seed:i}));
  return {effect,shot:effect.attack,start,intensity,reduced,a,b,ux:(b.x-a.x)/d,uy:(b.y-a.y)/d,angle,sprite,grains,core:glowSprite(COLOR.main),dust:glowSprite(COLOR.smoke),profile};
}
export function alive(s:AttackScene,now:number){return now-s.start<(s.reduced?1000:s.profile.end)}
export function phase(s:AttackScene,now:number):AttackPhase{
  const e=now-s.start;if(s.reduced)return e<180?'contact':e<740?'impact':'settle';
  return e<s.profile.hit?'windup':e<s.profile.hit+s.profile.stop+55?'contact':e<s.profile.end-320?'impact':'settle';
}
function visualAfterHit(s:AttackScene,e:number){return s.reduced?Math.max(0,e-180):Math.max(0,e-s.profile.hit-s.profile.stop)}
function focus(e:number,end=1840){return smooth(e/170)*(1-smooth((e-end+740)/650))}
export function attackCamera(c:CanvasRenderingContext2D,s:AttackScene,e:number){
  if(s.reduced)return;
  const i=s.intensity*s.profile.weight,age=Math.max(0,e-s.profile.hit),envelope=e>=s.profile.hit?Math.exp(-age/175)*(1-smooth(age/430)):0;
  const sx=Math.sin(age*.097)*5.6*envelope*i,sy=Math.cos(age*.13)*4.2*envelope*i;
  const zoom=1+.042*focus(e,s.profile.end)*i+.025*envelope*i;
  const cx=(s.a.x+s.b.x)/2,cy=(s.a.y+s.b.y)/2;
  c.translate(cx+sx,cy+sy);c.scale(zoom,zoom);c.translate(-cx,-cy);
}
export function attackBackdrop(c:CanvasRenderingContext2D,s:AttackScene,e:number,base:HTMLCanvasElement){
  const f=focus(e,s.profile.end),a=s.a,b=s.b,k=s.intensity,age=visualAfterHit(s,e),hit=s.profile.hit;
  c.save();
  if(!s.reduced){
    const g=c.createRadialGradient((a.x+b.x)/2,(a.y+b.y)/2,20,(a.x+b.x)/2,(a.y+b.y)/2,270);
    g.addColorStop(0,ink?'rgba(72,61,37,0)':'rgba(0,5,6,0)');g.addColorStop(.4,ink?alpha('#383526',.06*f):alpha('#000608',.23*f));g.addColorStop(1,ink?alpha('#2f3926',.42*f):alpha('#000508',.80*f));
    c.save();c.globalCompositeOperation='source-atop';c.fillStyle=g;c.fillRect(-35,-35,460,495);c.restore();
    if(e<hit){
      const t=clamp(e/hit),r=72-42*out(t);
      c.save();c.translate(a.x,a.y);c.rotate(-t*1.6);
      c.strokeStyle=alpha(COLOR.main,.25+.6*t);c.lineWidth=1.1;
      for(let n=0;n<3;n++){c.beginPath();c.arc(0,0,r,n*TAU/3,n*TAU/3+1.4);c.stroke()}
      c.restore();
      for(let j=0;j<20;j++){
        const theta=j/20*TAU+rand(j)*.6,rad=35+(1-t)*(55+rand(j+2)*25);
        const x=a.x+Math.cos(theta)*rad,y=a.y+Math.sin(theta)*rad;
        beam(c,x,y,x+Math.cos(theta)*5,y+Math.sin(theta)*5,.7,alpha(COLOR.main,t*.7));
      }
      disk(c,b.x,b.y,31+Math.sin(t*5)*2);c.strokeStyle=alpha(COLOR.edge,.7);c.lineWidth=1.2;c.stroke();
      c.save();c.translate(b.x,b.y);c.rotate(-t*.8);c.setLineDash([6,9]);disk(c,0,0,38);c.strokeStyle=alpha(COLOR.main,t*.6);c.lineWidth=.8;c.stroke();c.restore();
    }
    if(e>=hit){
      const t=clamp(age/800),r=24+135*out(t)*k;
      if(age<820){
        // Annular refraction subtly displaces the actual map, under the actors.
        c.save();c.beginPath();c.arc(b.x,b.y,r+5,0,TAU);c.arc(b.x,b.y,Math.max(1,r-5),0,TAU,true);c.clip('evenodd');
        c.globalAlpha=.56*(1-t);c.translate(b.x,b.y);c.scale(1.025,1.025);c.translate(-b.x,-b.y);c.drawImage(base,0,0,390,425);c.restore();
        for(let n=0;n<3;n++){
          const p=clamp((age-n*57)/760);if(p<=0&&n>0)continue;
          const rr=20+130*out(p)*k;c.save();c.translate(b.x,b.y);
          c.strokeStyle=alpha(COLOR.main,(1-p)*(.62-n*.13));c.lineWidth=n===0?3.6*(1-p)+.6:1;
          if(digital){poly(c,0,0,rr,6,p*.15);c.stroke()}else{c.rotate(s.angle);c.scale(s.shot.attacker.kind==='pike'?1.17:1,s.shot.attacker.kind==='archer'?.5:s.shot.attacker.kind==='pike'?.45:.82);disk(c,0,0,rr);c.stroke()}
          c.restore();
        }
      }
      // A short-lived fracture decal makes impact spatial, not a floating HUD sparkle.
      if(age<1300){
        const opacity=clamp(age/50)*(1-smooth((age-650)/650));c.save();c.strokeStyle=alpha(ink?'#726047':'#ead596',opacity*(ink?.4:.4));c.lineWidth=ink?.75:.6;
        for(let j=0;j<8;j++){const th=rand(j+21)*TAU;c.beginPath();c.moveTo(b.x,b.y);for(let p=1;p<=4;p++){const rr=p*(8+rand(j+55)*5),off=(rand(j*8+p)-.5)*.38;c.lineTo(b.x+Math.cos(th+off)*rr,b.y+Math.sin(th+off)*rr)}c.stroke()}
        c.restore();
      }
      // The impact light is local and singular, never a full-screen strobe.
      c.save();c.globalCompositeOperation=ink?'multiply':'screen';c.globalAlpha=(1-clamp(age/800))*(ink?.18:.48);const size=150+out(age/500)*80;c.drawImage(s.core,b.x-size/2,b.y-size/2,size,size);c.restore();
    }
  }
  c.restore();
}
function attackerPose(s:AttackScene,e:number){
  const ranged=['archer','crossbow'].includes(s.shot.attacker.kind);
  if(s.reduced)return {x:s.a.x,y:s.a.y,scale:1};
  const p=s.profile,prep=p.hit*.49;let d=0,scale=1;
  if(e<prep){const t=out(e/prep);d=-p.pull*t;scale=1+(ranged?.055:.13)*t}
  else if(e<p.hit){const t=clamp((e-prep)/(p.hit-prep));d=-p.pull+(p.pull+p.reach)*t*t*t;scale=1.13+.05*Math.sin(t*Math.PI)}
  else if(e<p.hit+p.stop){d=p.reach;scale=ranged?1.03:1.15}
  else{const t=out((e-p.hit-p.stop)/365);d=p.reach*(1-t)-(ranged?Math.sin(t*Math.PI)*5:0);scale=1+(ranged?.03:.15)*(1-t)}
  return {x:s.a.x+s.ux*d,y:s.a.y+s.uy*d-Math.sin(clamp(e/(p.hit+370))*Math.PI)*(ranged?1:4),scale};
}
export function attackActors(c:CanvasRenderingContext2D,s:AttackScene,e:number,paint:CoinPainter){
  const a=s.a,b=s.b,p=attackerPose(s,e),age=visualAfterHit(s,e);
  c.save();
  // The struck coin stays on the board until contact, even though the reducer has committed damage.
  if(e<(s.reduced?180:s.profile.hit)){
    paint(c,s.shot.defender,b.x,b.y,false,0);
  } else if(!s.shot.destroyed){
    const bump=s.reduced?0:8*Math.sin(clamp(age/240)*Math.PI)*(1-clamp(age/430));
    paint(c,{...s.shot.defender,stack:s.shot.defender.stack-1},b.x+s.ux*bump,b.y+s.uy*bump,false,0);
  }
  if(!s.reduced&&e>s.profile.hit*.5&&e<s.profile.hit+290){
    for(let j=5;j>=1;j--){const ghost=attackerPose(s,Math.max(0,e-j*25));c.save();c.globalAlpha=(1-j/6)*.24;paint(c,s.shot.attacker,ghost.x,ghost.y,false,0,ghost.scale);c.restore()}
    c.save();c.globalCompositeOperation=ink?'multiply':'screen';c.globalAlpha=ink?.12:.36;const size=86;c.drawImage(s.core,p.x-size/2,p.y-size/2,size,size);c.restore();
  }
  paint(c,s.shot.attacker,p.x,p.y,false,0,p.scale);
  if(!s.reduced&&e>s.profile.hit-200&&e<s.profile.hit+150){
    const t=clamp((e-s.profile.hit+200)/350);c.save();c.translate(a.x-s.ux*38,a.y-s.uy*38-18);c.rotate(s.angle*.2);c.scale(2.65,2.65);c.translate(-12,-13);c.globalAlpha=Math.sin(t*Math.PI)*.32;c.strokeStyle=COLOR.main;c.lineWidth=.9;c.shadowColor=COLOR.main;c.shadowBlur=8;
    c.scale(.75,.8125);GLYPHS[s.shot.attacker.kind].forEach(d=>c.stroke(new Path2D(d)));c.restore();
  }
  c.restore();
}
function crescent(c:CanvasRenderingContext2D,x:number,y:number,angle:number,length:number,width:number,opacity:number){
  c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha=opacity;
  const g=c.createLinearGradient(-length*.56,0,length*.6,0);
  g.addColorStop(0,alpha(COLOR.main,0));g.addColorStop(.18,COLOR.edge);g.addColorStop(.55,COLOR.main);g.addColorStop(.83,ink?COLOR.main:COLOR.hot);g.addColorStop(1,alpha(COLOR.main,0));
  c.fillStyle=g;c.shadowColor=COLOR.main;c.shadowBlur=ink?0:14;
  c.beginPath();c.moveTo(-length*.59,-width*.4);c.bezierCurveTo(-length*.22,-width*2.15,length*.39,-width*1.8,length*.59,width*.46);c.bezierCurveTo(length*.17,-width*.69,-length*.2,-width*.91,-length*.59,-width*.4);c.closePath();c.fill();
  c.shadowBlur=0;
  c.strokeStyle=alpha(ink?'#baa77a':COLOR.hot,.9);c.lineWidth=ink?.65:1.4;c.beginPath();c.moveTo(-length*.46,-width*.87);c.bezierCurveTo(-length*.06,-width*1.84,length*.32,-width*1.57,length*.52,width*.10);c.stroke();
  if(ink){for(let n=0;n<12;n++){const d=n*.75;c.strokeStyle=alpha('#f1e7cf',rand(n)*.55);c.lineWidth=.35;c.beginPath();c.moveTo(-length*.49,-width*.79-d);c.bezierCurveTo(-length*.1,-width*1.73-d,length*.30,-width*1.5-d,length*.5,-d*.7);c.stroke()}}
  c.restore();
}
export function attackForeground(c:CanvasRenderingContext2D,s:AttackScene,e:number){
  const b=s.b,age=visualAfterHit(s,e),i=s.intensity;
  c.save();
  if(s.reduced){
    if(e>180){disk(c,b.x,b.y,31);c.strokeStyle=alpha(COLOR.main,(1-clamp((e-250)/750))*.8);c.lineWidth=2;c.stroke()}
    c.restore();return;
  }
  weaponTracks(c,s,e,crescent);
  if(e>=s.profile.hit){
    // Broad speed wedges, behind the small sparks, establish a single force direction.
    if(age<900){
      const op=(1-age/900)*.8; c.save();c.translate(b.x,b.y);c.globalCompositeOperation=ink?'multiply':'screen';
      for(let n=0;n<13;n++){
        const narrow=s.shot.attacker.kind==='pike'||s.shot.attacker.kind==='archer';
        const theta=narrow?s.angle+(rand(n+10)-.5)*1.6:rand(n+10)*TAU,len=(34+rand(n+25)*88)*out((age+60)/300)*i,r=12+age*.06;
        c.save();c.rotate(theta);const grad=c.createLinearGradient(r,0,r+len,0);grad.addColorStop(0,alpha(COLOR.main,op*.5));grad.addColorStop(.6,alpha(COLOR.hot,op*.38));grad.addColorStop(1,alpha(COLOR.main,0));c.fillStyle=grad;c.beginPath();c.moveTo(r,-1.2);c.lineTo(r+len,0);c.lineTo(r,1.2);c.closePath();c.fill();c.restore();
      }
      c.restore();
    }
    // Real coin-face sectors tear apart; this is not confetti pretending to be damage.
    if(age<1120){
      for(let n=0;n<9;n++){
        const p=clamp((age-15)/1040),q=out(p),theta=n/9*TAU-.27,angle=theta+(rand(n+52)-.5)*.65,dist=(37+rand(n+18)*59)*q*i;
        const x=b.x+Math.cos(angle)*dist+s.ux*21*q,y=b.y+Math.sin(angle)*dist+46*p*p;
        c.save();c.translate(x,y);c.rotate((rand(n+31)-.5)*9*p);c.globalAlpha=Math.pow(1-p,.75);c.scale(1,Math.cos(p*(rand(n+62)*2-.6)));
        c.beginPath();c.moveTo(0,0);c.arc(0,0,26,theta+.045,theta+TAU/9-.045);c.closePath();c.clip();c.drawImage(s.sprite,-32,-32,64,64);
        if(!ink){c.globalCompositeOperation='screen';c.fillStyle=alpha(COLOR.main,(1-p)*.19);c.fillRect(-26,-26,52,52)}c.restore();
      }
    }
    if(!digital&&age>70&&age<1420){
      for(let n=0;n<9;n++){const p=clamp((age-n*35)/1300),theta=rand(n+77)*TAU,r=out(p)*61;const size=24+p*47;c.save();c.globalAlpha=Math.sin(p*Math.PI)*.12;c.globalCompositeOperation=ink?'multiply':'screen';c.drawImage(s.dust,b.x+Math.cos(theta)*r-size/2,b.y+Math.sin(theta)*r-size/2,size,size);c.restore()}
    }
    const amount=Math.min(s.grains.length,Math.floor((s.shot.attacker.kind==='archer'?62:ink?72:93)*i));
    for(let n=0;n<amount;n++){
      const p=s.grains[n],ms=age-p.delay;if(ms<0||ms>p.life)continue;
      const life=ms/p.life,seconds=ms/1000,drag=(1-Math.exp(-2.4*seconds))/2.4;
      const theta=p.angle,v=p.speed*i,x=b.x+Math.cos(theta)*v*drag+s.ux*15*drag,y=b.y+Math.sin(theta)*v*drag+(digital?0:78)*seconds*seconds;
      const opacity=Math.pow(1-life,.8);c.save();c.globalAlpha=opacity;
      if(ink){
        c.translate(x,y);c.rotate(p.spin*seconds);c.fillStyle=n%5===0?COLOR.edge:COLOR.main;
        c.beginPath();c.ellipse(0,0,Math.max(.2,p.size*.6),Math.max(.4,p.size*(n%4===0?3:1.2)),0,0,TAU);c.fill();
      }else if(digital&&n%3===0){
        c.translate(x,y);c.rotate(p.spin*seconds);c.fillStyle=n%2===0?COLOR.hot:COLOR.edge;c.fillRect(-p.size,-p.size*.38,p.size*2.8,p.size*.76);
      }else if(s.shot.attacker.kind==='footman'&&n%3===0){
        c.translate(x,y);c.rotate(p.spin*seconds);const metal=c.createLinearGradient(-p.size,-p.size,p.size,p.size);metal.addColorStop(0,COLOR.hot);metal.addColorStop(.4,COLOR.main);metal.addColorStop(1,'#7a4b24');c.fillStyle=metal;
        c.beginPath();c.moveTo(-p.size,-p.size);c.lineTo(p.size*.8,-p.size*.4);c.lineTo(p.size*.4,p.size*1.3);c.closePath();c.fill();
      }else{
        const tail=(4+14*(1-life))*Math.min(1,ms/60);const tx=x-Math.cos(theta)*tail,ty=y-Math.sin(theta)*tail;
        beam(c,tx,ty,x,y,p.size*1.8,alpha(COLOR.main,.18));beam(c,tx,ty,x,y,Math.max(.6,p.size*.45),n%4===0?COLOR.edge:COLOR.hot);
        if(n%5===0){c.globalCompositeOperation='screen';c.globalAlpha=opacity*.65;c.drawImage(s.core,x-9,y-9,18,18)}
      }
      c.restore();
    }
    // A localized contact bloom, a lens streak, then a decaying corona.
    if(age<740){
      const p=clamp(age/740),power=Math.pow(1-p,1.35);c.save();c.globalCompositeOperation=ink?'multiply':'screen';
      if(ink){
        c.fillStyle=alpha(COLOR.main,.8*power);c.beginPath();for(let n=0;n<20;n++){const theta=n/20*TAU,r=(n%2===0?29:8)*(1+out(p)*.8);n?c.lineTo(b.x+Math.cos(theta)*r,b.y+Math.sin(theta)*r):c.moveTo(b.x+Math.cos(theta)*r,b.y+Math.sin(theta)*r)}c.closePath();c.fill();
      } else {
        c.globalAlpha=power;const size=155+30*out(p);c.drawImage(s.core,b.x-size/2,b.y-size/2,size,size);
        const g=c.createRadialGradient(b.x,b.y,0,b.x,b.y,27);g.addColorStop(0,COLOR.hot);g.addColorStop(.22,alpha(COLOR.hot,.98));g.addColorStop(1,alpha(COLOR.main,0));c.fillStyle=g;disk(c,b.x,b.y,27);c.fill();
        c.translate(b.x,b.y);c.rotate(s.angle+.06);const beamGrad=c.createLinearGradient(-115,0,115,0);beamGrad.addColorStop(0,alpha(COLOR.main,0));beamGrad.addColorStop(.47,COLOR.hot);beamGrad.addColorStop(.53,COLOR.hot);beamGrad.addColorStop(1,alpha(COLOR.main,0));c.fillStyle=beamGrad;c.beginPath();c.moveTo(-115,0);c.quadraticCurveTo(-10,-5,0,-4);c.quadraticCurveTo(10,-5,115,0);c.quadraticCurveTo(10,5,0,4);c.quadraticCurveTo(-10,5,-115,0);c.fill();
      }
      c.restore();
    }
    if(digital&&age<750){
      const f=1-age/750;c.save();c.strokeStyle=alpha(COLOR.main,f*.7);c.lineWidth=.75;
      for(let j=0;j<5;j++){const a=j/5*TAU+.2;c.beginPath();c.moveTo(b.x,b.y);for(let k=1;k<7;k++){const r=k*13,out=(rand(j*21+k+Math.floor(age/65))-.5)*15;c.lineTo(b.x+Math.cos(a)*r+Math.sin(a)*out,b.y+Math.sin(a)*r-Math.cos(a)*out)}c.stroke()}
      c.restore();
    }
  }
  c.restore();
}
