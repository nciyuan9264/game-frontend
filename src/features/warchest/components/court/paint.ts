import { CELLS, SITES, type Unit } from './model';
import { GLYPHS } from './Glyph';
type Palette = { top:string; bottom:string; edge:string; under:string; accent:string; ink:string; you:string; enemy:string; light:string };
const PALETTES: Record<string,Palette> = {
  court:{top:'#25332e',bottom:'#18241f',edge:'#62644a',under:'#080e0c',accent:'#ddbd7b',ink:'#85907d',you:'#47785e',enemy:'#b37157',light:'#eee0b7'},
  command:{top:'#132c36',bottom:'#0c1d27',edge:'#2e515a',under:'#050d14',accent:'#71eed0',ink:'#648a96',you:'#337f7c',enemy:'#d37d67',light:'#d5fff2'},
  journal:{top:'#f2edde',bottom:'#e9e0cc',edge:'#b9ac8e',under:'#bbad8d',accent:'#38604b',ink:'#9a917d',you:'#47664a',enemy:'#a8543e',light:'#fcf5df'},
};
const DIRECTION: string = 'court';
const P = PALETTES.court;
const TAU=Math.PI*2;
const random=(n:number)=>{const x=Math.sin(n*12.9898+78.233)*43758.5453;return x-Math.floor(x)};
const rgba=(hex:string,a:number)=>{const s=hex.replace('#','');return `rgba(${parseInt(s.slice(0,2),16)},${parseInt(s.slice(2,4),16)},${parseInt(s.slice(4,6),16)},${a})`};
function hex(c:CanvasRenderingContext2D,x:number,y:number,r:number){ c.beginPath();for(let i=0;i<6;i++){const a=i*Math.PI/3; const px=x+Math.cos(a)*r,py=y+Math.sin(a)*r;i?c.lineTo(px,py):c.moveTo(px,py)}c.closePath() }
function circle(c:CanvasRenderingContext2D,x:number,y:number,r:number){c.beginPath();c.arc(x,y,r,0,TAU)}
function line(c:CanvasRenderingContext2D,pts:number[]){c.beginPath();for(let i=0;i<pts.length;i+=2){i?c.lineTo(pts[i],pts[i+1]):c.moveTo(pts[i],pts[i+1])}c.stroke()}
function fort(c:CanvasRenderingContext2D,x:number,y:number,color:string,scale=1){
  c.save();c.translate(x,y);c.scale(scale,scale);c.strokeStyle=color;c.lineWidth=.8;
  line(c,[-9,6,-9,-2,-5,-2,-5,-8,0,-8,0,-2,4,-2,4,-5,9,-5,9,6,-9,6]);
  line(c,[-3,6,-3,0,2,0,2,6]);line(c,[-7,-1,-7,1]);line(c,[6,-2,6,1]);c.restore();
}
export function makeBase(showCoordinates: boolean):HTMLCanvasElement {
  const canvas=document.createElement('canvas');canvas.width=780;canvas.height=850;
  const c=canvas.getContext('2d')!;c.scale(2,2);
  c.save();
  if(DIRECTION==='court'){
    const g=c.createRadialGradient(195,212,30,195,212,210);g.addColorStop(0,'rgba(190,155,91,.09)');g.addColorStop(1,'rgba(190,155,91,0)');c.fillStyle=g;c.fillRect(0,0,390,425);
    [186,192,200].forEach((r,i)=>{circle(c,195,212,r);c.strokeStyle=`rgba(165,144,93,${i===1?.12:.05})`;c.lineWidth=.65;c.stroke()});
    for(let i=0;i<72;i++){const a=i/72*TAU;c.strokeStyle=rgba(P.accent,i%6===0?.18:.07);line(c,[195+Math.cos(a)*192,212+Math.sin(a)*192,195+Math.cos(a)*(i%6===0?199:195),212+Math.sin(a)*(i%6===0?199:195)])}
  } else if(DIRECTION==='command') {
    c.strokeStyle='rgba(73,141,154,.07)';c.lineWidth=.5;for(let i=0;i<390;i+=15)line(c,[i,0,i,425]);for(let i=0;i<425;i+=15)line(c,[0,i,390,i]);
    c.strokeStyle=rgba(P.accent,.24);[[8,8,1,1],[382,8,-1,1],[8,417,1,-1],[382,417,-1,-1]].forEach(([x,y,a,b])=>line(c,[x+a*19,y,x,y,x,y+b*19]));
    c.font='6px ui-monospace, monospace';c.fillStyle=P.ink;c.fillText('SECTOR 04 / LIVE',15,17);c.textAlign='right';c.fillText('37 HEXES',375,411);
  } else {
    c.strokeStyle='rgba(107,101,72,.09)';c.lineWidth=.8;
    for(let i=0;i<9;i++){c.beginPath();c.ellipse(202,216,165+i*6,167+i*5,.11,0,TAU);c.stroke()}
    for(let i=0;i<4000;i++){c.fillStyle=`rgba(80,66,38,${random(i+3)*.045})`;c.fillRect(random(i+4)*390,random(i+10)*425,.65,.65)}
    c.strokeStyle='rgba(78,99,65,.3)';line(c,[357,43,357,23,353,31,357,28,361,31,357,23]);c.fillStyle='rgba(78,99,65,.55)';c.font='6px Georgia';c.fillText('N',355,20);
  }
  c.restore();
  CELLS.forEach((v,index)=>{
    hex(c,v.x,v.y+3,32.9);c.fillStyle=P.under;c.fill();
    const g=c.createLinearGradient(v.x,v.y-26,v.x,v.y+27);g.addColorStop(0,P.top);g.addColorStop(1,P.bottom);
    hex(c,v.x,v.y,32.9);c.fillStyle=g;c.fill();c.strokeStyle=rgba(P.edge,DIRECTION==='journal'?.84:.86);c.lineWidth=.7;c.stroke();
    hex(c,v.x,v.y-.4,31.3);c.strokeStyle=rgba(DIRECTION==='journal'?'#ffffff':P.accent,.07);c.lineWidth=.5;c.stroke();
    c.save();hex(c,v.x,v.y,32);c.clip();
    for(let j=0;j<19;j++){c.fillStyle=rgba(DIRECTION==='journal'?'#806d40':'#c8bd97',random(index*13+j)*.05);c.fillRect(v.x-30+random(index*18+j)*60,v.y-26+random(index*11+j)*52,random(index+j)*1.2,.6)}
    c.restore();
    if(SITES.includes(v.id)){
      const t=rgba(P.ink,DIRECTION==='journal'?.52:.4);
      fort(c,v.x,v.y-1,t,.8);circle(c,v.x,v.y,15.5);c.strokeStyle=rgba(P.ink,.15);c.lineWidth=.55;c.stroke();
    }
    c.font='6.5px ui-monospace, SFMono-Regular, monospace';c.textAlign='center';c.fillStyle=rgba(P.ink,.88);c.fillText(showCoordinates?v.label:'',v.x,v.y-24);
  });
  return canvas;
}
export function drawCoin(c:CanvasRenderingContext2D,u:Unit,x:number,y:number,selected:boolean,t:number,scale=1){
  const enemy=u.side==='enemy';
  const r=DIRECTION==='command'?22.7:23;
  c.save();c.translate(x,y-2);c.scale(scale,scale);
  if(selected){
    circle(c,0,0,30.5);c.strokeStyle=rgba(P.accent,.22+.12*Math.sin(t/550));c.lineWidth=1.6;c.stroke();
    c.strokeStyle=P.accent;c.lineWidth=1.15;
    for(let i=0;i<4;i++){const a=i*Math.PI/2+.17;c.beginPath();c.arc(0,0,28.8,a,a+.64);c.stroke()}
    c.fillStyle=P.accent;circle(c,0,32,1.6);c.fill();
  }
  if(DIRECTION==='command'){
    circle(c,0,1,r+3);c.fillStyle='rgba(1,8,12,.5)';c.fill();
    circle(c,0,0,r);c.fillStyle=enemy?'#423639':'#153d40';c.fill();c.strokeStyle=enemy?'#bf7e6b':'#64cfb6';c.lineWidth=1.4;c.stroke();
    circle(c,0,0,r-3.2);c.strokeStyle=rgba(enemy?P.enemy:P.accent,.27);c.lineWidth=.7;c.stroke();
    c.fillStyle=rgba(enemy?P.enemy:P.accent,.35);c.fillRect(-6,r-1,12,2.5);
  } else {
    c.shadowColor=DIRECTION==='journal'?'rgba(79,65,29,.25)':'rgba(0,0,0,.75)';c.shadowBlur=7;c.shadowOffsetY=5;
    circle(c,0,3+(Math.min(u.stack,3)-1)*1.8,r);c.fillStyle=DIRECTION==='journal'?'#8c7952':'#80704a';c.fill();c.shadowBlur=0;c.shadowOffsetY=0;
    for(let i=Math.min(u.stack,3)-1;i>=0;i--){circle(c,0,i*2.2,r);c.fillStyle=DIRECTION==='journal'?'#c1a679':'#ae9566';c.fill();c.strokeStyle=rgba('#111b12',.5);c.lineWidth=.7;c.stroke()}
    const metal=c.createLinearGradient(-r,-r,r,r);metal.addColorStop(0,'#f5dfa0');metal.addColorStop(.27,'#c5ac70');metal.addColorStop(.65,'#8b7349');metal.addColorStop(1,'#cbb176');
    circle(c,0,0,r);c.fillStyle=metal;c.fill();
    c.strokeStyle='rgba(255,240,181,.36)';c.lineWidth=.7;
    for(let i=0;i<28;i++){const a=i/28*TAU;line(c,[Math.cos(a)*(r-.7),Math.sin(a)*(r-.7),Math.cos(a)*(r-2.1),Math.sin(a)*(r-2.1)])}
    const inner=c.createLinearGradient(-13,-18,15,20);inner.addColorStop(0,enemy?'#b6795a':'#54795d');inner.addColorStop(1,enemy?'#6e3f32':'#1d422f');
    circle(c,0,0,r-3.6);c.fillStyle=inner;c.fill();c.strokeStyle='rgba(250,232,180,.63)';c.lineWidth=.85;c.stroke();
    circle(c,0,0,r-6);c.strokeStyle='rgba(246,222,160,.14)';c.lineWidth=.65;c.stroke();
    if(DIRECTION==='journal'){circle(c,0,0,r);c.strokeStyle='rgba(105,81,34,.75)';c.lineWidth=.9;c.stroke()}
  }
  c.save();c.translate(-12,-13);c.lineCap='round';c.lineJoin='round';c.lineWidth=1.25;c.strokeStyle=DIRECTION==='command'?(enemy?'#ffb59e':'#bcfbe7'):'#f1e5bf';
  c.scale(.75,.8125);GLYPHS[u.kind].forEach(d=>c.stroke(new Path2D(d)));c.restore();
  if(u.stack>1){
    circle(c,17,17,6.8);c.fillStyle=DIRECTION==='journal'?'#294535':'#0c1c17';c.fill();c.strokeStyle=rgba(P.accent,.65);c.lineWidth=.8;c.stroke();
    c.fillStyle='#ecdfb8';c.font='bold 7px Arial';c.textAlign='center';c.fillText(String(u.stack),17,19.5);
  }
  c.restore();
}
