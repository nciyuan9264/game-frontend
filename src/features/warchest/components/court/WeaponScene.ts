import type { AttackScene } from './AttackScene';

type Slash=(c:CanvasRenderingContext2D,x:number,y:number,a:number,length:number,width:number,opacity:number)=>void;
const TAU=Math.PI*2;
const clamp=(x:number)=>Math.min(1,Math.max(0,x));
const out=(x:number)=>1-Math.pow(1-clamp(x),3);
const smooth=(x:number)=>{x=clamp(x);return x*x*(3-2*x)};
const gold='#efc27b',hot='#fff2c6',copper='#ab6034';
function stroke(c:CanvasRenderingContext2D,pts:number[],color:string | CanvasGradient,w=1){c.beginPath();for(let i=0;i<pts.length;i+=2)i?c.lineTo(pts[i],pts[i+1]):c.moveTo(pts[i],pts[i+1]);c.strokeStyle=color;c.lineWidth=w;c.stroke()}
function spear(c:CanvasRenderingContext2D,length:number,alpha:number){
  c.save();c.globalAlpha*=alpha;
  const metal=c.createLinearGradient(0,-7,0,7);metal.addColorStop(0,hot);metal.addColorStop(.33,gold);metal.addColorStop(.57,copper);metal.addColorStop(1,'#ffe2a1');
  c.shadowColor='#ffc365';c.shadowBlur=10;c.fillStyle=metal;c.fillRect(-length,-1.5,length-23,3);
  c.beginPath();c.moveTo(9,0);c.lineTo(-30,-8);c.lineTo(-23,0);c.lineTo(-30,8);c.closePath();c.fill();
  stroke(c,[-25,0,8,0],hot,.8);c.shadowBlur=0;
  for(let i=0;i<6;i++)stroke(c,[-65-i*4,-2,-65-i*4,2],'#674327',.9);
  stroke(c,[-length-8,-3,-length,-1,-length-8,3],gold,1.2);c.restore();
}
function arrow(c:CanvasRenderingContext2D,length:number,alpha:number){
  c.save();c.globalAlpha*=alpha;c.shadowColor='#ffca73';c.shadowBlur=9;
  stroke(c,[-length,0,-8,0],hot,1.6);
  c.fillStyle=gold;c.beginPath();c.moveTo(4,0);c.lineTo(-12,-4.2);c.lineTo(-9,0);c.lineTo(-12,4.2);c.closePath();c.fill();
  for(let i=0;i<3;i++)stroke(c,[-length+8+i*4,0,-length+2+i*4,-4,-length+9+i*4,0,-length+2+i*4,4],gold,.8);
  c.restore();
}
function bow(c:CanvasRenderingContext2D,s:AttackScene,e:number){
  const hit=s.profile.hit,release=hit-190,draw=clamp(e/release),fade=1-smooth((e-release-100)/250);
  if(fade<=0)return;
  c.save();c.translate(s.a.x+s.ux*12,s.a.y+s.uy*12);c.rotate(s.angle);c.globalAlpha=.85*fade;
  c.shadowColor=gold;c.shadowBlur=11;c.strokeStyle=gold;c.lineWidth=2.7;
  c.beginPath();c.moveTo(0,-44);c.bezierCurveTo(28,-35,29,-12,15,0);c.bezierCurveTo(29,12,28,35,0,44);c.stroke();
  c.shadowBlur=0;stroke(c,[1,-44, -18*draw+(e>release?Math.sin((e-release)*.11)*6:0),0,1,44],hot,.85);
  stroke(c,[15,-6,15,6],copper,5);
  if(e<release){c.translate(28-15*draw,0);arrow(c,62,.7+draw*.3)}
  c.restore();
}
function shield(c:CanvasRenderingContext2D,s:AttackScene,e:number){
  const p=clamp(e/s.profile.hit),fade=1-smooth((e-s.profile.hit-35)/210),d=-8+31*p*p;
  if(fade<=0)return;
  c.save();c.translate(s.a.x+s.ux*d,s.a.y+s.uy*d);c.rotate(s.angle-Math.PI/2);c.scale(1+.16*p,1+.16*p);c.globalAlpha=.75*fade;
  const g=c.createLinearGradient(-25,-28,25,30);g.addColorStop(0,'#e9c689');g.addColorStop(.25,'#526249');g.addColorStop(.6,'#213d2e');g.addColorStop(1,'#ad864b');
  c.shadowColor=gold;c.shadowBlur=14;c.fillStyle=g;c.strokeStyle=gold;c.lineWidth=2;
  c.beginPath();c.moveTo(0,-30);c.lineTo(24,-19);c.lineTo(20,8);c.quadraticCurveTo(14,23,0,33);c.quadraticCurveTo(-14,23,-20,8);c.lineTo(-24,-19);c.closePath();c.fill();c.stroke();
  c.shadowBlur=0;c.strokeStyle='#f9e6b6';c.lineWidth=.75;c.beginPath();c.moveTo(0,-23);c.lineTo(18,-15);c.lineTo(15,6);c.quadraticCurveTo(8,19,0,26);c.quadraticCurveTo(-8,19,-15,6);c.lineTo(-18,-15);c.closePath();c.stroke();
  stroke(c,[0,-15,0,16],gold,1.5);stroke(c,[-9,-3,0,4,9,-3],hot,1.3);c.restore();
}
export function weaponTracks(c:CanvasRenderingContext2D,s:AttackScene,e:number,slash:Slash){
  const kind=['cavalry','light','lancer'].includes(s.shot.attacker.kind)?'cavalry':s.shot.attacker.kind==='pike'?'pike':['archer','crossbow'].includes(s.shot.attacker.kind)?'archer':'footman',hit=s.profile.hit,k=s.intensity,b=s.b,age=e-hit;
  const enter=out((e-hit*.5)/(hit*.5)),fade=1-smooth((e-hit-490)/590),opacity=enter*fade;
  if(kind==='cavalry'){
    if(e>hit*.5&&opacity>0){
      slash(c,b.x-6,b.y+4,s.angle-.35,238*k*enter,12*k,opacity);
      slash(c,b.x-15,b.y+17,s.angle-.28,201*k*enter,5*k,opacity*.55);
    }
    // The paired hoof impressions travel with the force of the charge, then lift into dust.
    if(e>150&&age<630){
      c.save();c.translate(s.a.x,s.a.y);c.rotate(s.angle);
      for(let n=0;n<6;n++){
        const delay=150+n*53,t=clamp((e-delay)/550);if(e<delay||t>=1)continue;
        const x=-54+n*16,y=(n%2?1:-1)*20;c.save();c.translate(x,y);c.rotate(Math.PI/2);
        c.globalAlpha=(1-t)*.55;c.strokeStyle=gold;c.lineWidth=1.6;c.beginPath();c.arc(0,0,5.5,-.25,Math.PI+.25);c.stroke();c.restore();
      }
      c.restore();
    }
  } else if(kind==='pike'){
    if(e<hit*.38||opacity<=0)return;
    c.save();c.translate(b.x,b.y);c.rotate(s.angle);const travel=-104+140*out((e-hit*.48)/(hit*.52));
    for(let j=2;j>=0;j--){c.save();c.translate(travel-j*15,(j-1)*9);spear(c,(149-j*12)*k,opacity*(j===0?1:.3));c.restore()}
    if(age>0){
      c.save();c.globalAlpha=(1-smooth(age/770))*.72;c.strokeStyle=gold;c.lineWidth=.8;
      for(let j=0;j<3;j++){c.beginPath();c.ellipse(19+j*27,0,8+out(age/200)*7,31-j*5,0,0,TAU);c.stroke()}
      c.restore();
    }
    c.restore();
  } else if(kind==='footman'){
    shield(c,s,e);
    if(e>hit-100&&opacity>0){
      const slice=out((e-hit+100)/140);
      slash(c,b.x,b.y+8,s.angle-.97,207*k*slice,23*k,opacity);
      slash(c,b.x+4,b.y-7,s.angle+.88,150*k*slice,8*k,opacity*.75);
    }
    if(age>=0&&age<880){
      c.save();c.translate(b.x,b.y);c.scale(1,.54);c.globalAlpha=(1-smooth(age/880))*.56;
      c.strokeStyle=gold;c.lineWidth=3.2*(1-age/1000);c.beginPath();c.arc(0,0,30+out(age/530)*95,0,TAU);c.stroke();c.restore();
    }
  } else {
    bow(c,s,e);
    const release=hit-190;
    if(e>=release&&age<1050){
      const t=clamp((e-release)/190),x=s.a.x+(b.x-s.a.x)*t,y=s.a.y+(b.y-s.a.y)*t-Math.sin(t*Math.PI)*13;
      const theta=Math.atan2(b.y-s.a.y-Math.cos(t*Math.PI)*Math.PI*13,b.x-s.a.x),op=age<0?1:1-smooth((age-450)/600);
      c.save();c.translate(x,y);c.rotate(age<0?theta:s.angle);arrow(c,67*k,op);
      c.globalAlpha=op*.6;const g=c.createLinearGradient(-127,0,-7,0);g.addColorStop(0,'#d39b3800');g.addColorStop(1,'#fce4a1');
      stroke(c,[-127,0,-9,0],g,1.1);
      stroke(c,[-91,-4,-24,-2],'#c4914555',.6);stroke(c,[-103,4,-21,2],'#eac88744',.6);c.restore();
    }
    if(age>=0&&age<800){
      c.save();c.translate(b.x,b.y);c.rotate(s.angle);c.globalAlpha=(1-smooth(age/800))*.75;c.strokeStyle=hot;c.lineWidth=.8;
      for(let j=0;j<3;j++){c.beginPath();c.ellipse(13+j*15,0,4+j*3,15+out(age/350)*16,0,0,TAU);c.stroke()}
      c.restore();
    }
  }
}
