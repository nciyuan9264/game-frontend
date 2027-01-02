import {memo,forwardRef,useLayoutEffect,useImperativeHandle,useRef} from 'react';

export type BurstKind='place'|'animal'|'nature'|'confirm'|'celebrate';
type Point={x:number,y:number};
type Particle={x:number,y:number,vx:number,vy:number,life:number,age:number,size:number,spin:number,angle:number,color:string,leaf:boolean,spark?:boolean,trail:Point[],from?:Point,to?:Point};
type Ripple={x:number,y:number,radius:number,reach:number,age:number,life:number,hex:boolean};
type Mote={x:number,y:number,speed:number,phase:number,radius:number,kind:'dust'|'firefly'|'leaf'};
export type ParticleHandle={burst:(element:Element|null,kind:BurstKind)=>void;flight:(from:Element|null,to:Element|null)=>void};
const palettes={place:['#f1d28b','#bcceaa','#ffedbc'],animal:['#fff0ba','#dab574','#c5d7b5'],nature:['#e8c878','#f9e3a4','#a5c18c'],confirm:['#fbe2a0','#d2b36d','#b9cfaa'],celebrate:['#ffe8ab','#d1ad61','#a9c18e','#faf6df']};

type Textures={glow:HTMLCanvasElement,wash:HTMLCanvasElement};
let sharedTextures:Textures|undefined;
function textures():Textures|undefined{
 if(sharedTextures)return sharedTextures;
 const make=(stops:[number,string][])=>{const sprite=document.createElement('canvas');sprite.width=sprite.height=64;const ctx=sprite.getContext('2d');if(!ctx)return;const gradient=ctx.createRadialGradient(32,32,0,32,32,32);for(const [offset,color] of stops)gradient.addColorStop(offset,color);ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);return sprite};
 const glow=make([[0,'rgba(255,250,216,1)'],[.12,'rgba(255,232,155,.86)'],[.32,'rgba(255,210,106,.28)'],[1,'rgba(240,186,83,0)']]),wash=make([[0,'#fff2c2'],[1,'rgba(255,231,169,0)']]);
 if(glow&&wash)sharedTextures={glow,wash};return sharedTextures;
}

/** Two depths of living light; bounded bursts; hidden and reduced-motion states do no work. */
export const Particles=memo(forwardRef<ParticleHandle,{ambient?:boolean,clearing?:boolean,className?:string}>(({ambient=false,clearing=false,className=''},ref)=>{
 const canvas=useRef<HTMLCanvasElement>(null),api=useRef<ParticleHandle>({burst:()=>{},flight:()=>{}});
 useImperativeHandle(ref,()=>({burst:(el,k)=>api.current.burst(el,k),flight:(from,to)=>api.current.flight(from,to)}),[]);
 useLayoutEffect(()=>{
  const node=canvas.current!;if(!node)return;const ctx=node.getContext('2d'),images=textures();if(!ctx||!images)return;const sprite=images.glow,wash=images.wash;
  const media=window.matchMedia('(prefers-reduced-motion: reduce)');let reduced=media.matches,visible=true,disposed=false;
  let width=1,height=1,frame=0,geometryFrame=0,last=0,elapsed=0,particles:Particle[]=[],ripples:Ripple[]=[],pending:(()=>void)[]=[];
  let bounds={left:0,top:0},anchors=new Map<Element,DOMRect>();
  const fract=(n:number)=>n-Math.floor(n);
  const motes:Mote[]=Array.from({length:ambient?52:0},(_,i)=>({x:fract(Math.sin((i+1)*12.9898)*43758.5453),y:fract(Math.sin((i+1)*78.233+2.4)*9632.3279),speed:i<18?5+i%4:i<46?10+(i%5)*2:9+(i%4)*2,phase:i*2.39,radius:i<18?.55+(i%3)*.25:i<46?1.15+(i%5)*.28:4.7+(i%3)*1.2,kind:i<18?'dust':i<46?'firefly':'leaf'}));
  node.dataset.ambient=String(reduced?0:motes.length);
  const canRun=()=>!disposed&&!reduced&&visible&&!document.hidden;
  const publishCount=()=>{const next=String(particles.length);if(node.dataset.particles!==next)node.dataset.particles=next};
  function clearTransient(){particles=[];ripples=[];pending=[];ctx!.clearRect(0,0,width,height);publishCount()}
  function resize(w:number,h:number){const nextW=Math.max(1,w),nextH=Math.max(1,h),dpr=Math.min(window.devicePixelRatio||1,2),pixelsW=Math.round(nextW*dpr),pixelsH=Math.round(nextH*dpr);if(node.width!==pixelsW||node.height!==pixelsH){if(width>1)clearTransient();node.width=pixelsW;node.height=pixelsH;ctx!.setTransform(dpr,0,0,dpr,0,0)}width=nextW;height=nextH;}
  function capture(){geometryFrame=0;if(disposed)return;const r=node.getBoundingClientRect();bounds={left:r.left,top:r.top};resize(r.width,r.height);anchors=new Map();const jobs=pending;pending=[];if(canRun())for(const job of jobs)job();}
  function schedule(){if(!geometryFrame&&!disposed)geometryFrame=requestAnimationFrame(capture)}
  function local(el:Element|null):Point{if(!el)return{x:width/2,y:height*.43};if(el===node.parentElement||el===node)return{x:width/2,y:height/2};let r=anchors.get(el);if(!r){r=el.getBoundingClientRect();anchors.set(el,r)}return{x:r.left+r.width/2-bounds.left,y:r.top+r.height/2-bounds.top}}
  function enqueue(job:()=>void){pending.push(job);pending=pending.slice(-8);schedule()}
  const observer=new ResizeObserver(([entry])=>{resize(entry.contentRect.width,entry.contentRect.height);schedule();start()});observer.observe(node);capture();
  function start(){if(!frame&&canRun()&&(ambient||particles.length||ripples.length)){last=performance.now();frame=requestAnimationFrame(draw)}}
  function leaf(x:number,y:number,size:number,angle:number,color:string){ctx!.save();ctx!.translate(x,y);ctx!.rotate(angle);ctx!.fillStyle=color;ctx!.beginPath();ctx!.moveTo(-size,0);ctx!.quadraticCurveTo(-size*.15,-size*.82,size,0);ctx!.quadraticCurveTo(size*.15,size*.82,-size,0);ctx!.fill();ctx!.strokeStyle='#fff4c18c';ctx!.lineWidth=.55;ctx!.beginPath();ctx!.moveTo(-size*.7,0);ctx!.lineTo(size*.72,0);ctx!.stroke();ctx!.restore()}
  function spark(x:number,y:number,size:number){ctx!.beginPath();ctx!.moveTo(x,y-size);ctx!.lineTo(x+size*.23,y-size*.23);ctx!.lineTo(x+size,y);ctx!.lineTo(x+size*.23,y+size*.23);ctx!.lineTo(x,y+size);ctx!.lineTo(x-size*.23,y+size*.23);ctx!.lineTo(x-size,y);ctx!.lineTo(x-size*.23,y-size*.23);ctx!.closePath();ctx!.fill()}
  function motePoint(m:Mote,time:number):Point{
   const span=height+40,drift=m.kind==='leaf'?time*5:Math.sin(time*.43+m.phase)*11;
   const x=((m.x*width+Math.sin(time*.82+m.phase)*16+drift+30)%(width+60)+(width+60))%(width+60)-30;
   const y=((m.y*height+(m.kind==='leaf'?1:-1)*time*m.speed)%span+span)%span-20;
   return{x,y};
  }
  function draw(now:number){frame=0;if(!canRun())return;const backgroundOnly=ambient&&!particles.length&&!ripples.length;if(backgroundOnly&&now-last<32.8){frame=requestAnimationFrame(draw);return}const dt=Math.min((now-last)/1000,backgroundOnly?.067:.033);last=now;elapsed+=dt;ctx!.clearRect(0,0,width,height);
   motes.forEach((m,i)=>{
    const {x,y}=motePoint(m,elapsed),distance=Math.hypot((x-width*.49)/(width*.38),(y-height*.5)/(height*.42));
    const space=clearing?.22+.78*Math.min(1,Math.max(0,distance-.48)/.75):1;
    const pulse=.5+.5*Math.sin(elapsed*1.4+m.phase),alpha=(m.kind==='dust'?.22+pulse*.2:m.kind==='leaf'?.64:.46+pulse*.48)*space;
    ctx!.globalAlpha=alpha;
    if(m.kind==='leaf'){leaf(x,y,m.radius,Math.sin(elapsed*.58+m.phase)*.8+m.phase,['#d5ba72','#aabd88','#cdd49a'][i%3]);return}
    if(m.kind==='firefly'){
     ctx!.strokeStyle='#f9d994';ctx!.lineCap='round';ctx!.lineWidth=Math.max(.7,m.radius*.55);
     for(let j=5;j>0;j--){const a=motePoint(m,elapsed-j*.08),b=motePoint(m,elapsed-(j-1)*.08);if(Math.hypot(a.x-b.x,a.y-b.y)>25)continue;ctx!.globalAlpha=alpha*(1-j/6)*.55;ctx!.beginPath();ctx!.moveTo(a.x,a.y);ctx!.lineTo(b.x,b.y);ctx!.stroke()}
     ctx!.globalAlpha=alpha;const halo=17+m.radius*5;ctx!.drawImage(sprite,x-halo/2,y-halo/2,halo,halo);
    }
    ctx!.globalAlpha=alpha;ctx!.fillStyle=m.kind==='dust'?'#d9debb':'#fff1bd';ctx!.beginPath();ctx!.arc(x,y,m.radius*(.9+pulse*.14),0,Math.PI*2);ctx!.fill();
    if(m.kind==='firefly'&&i%7===0&&pulse>.82){ctx!.globalAlpha=alpha*(pulse-.82)*3.2;spark(x,y,m.radius*3.3)}
   });
   ripples=ripples.filter(p=>p.age<p.life);for(const p of ripples){p.age+=dt;if(p.age<0)continue;const t=Math.min(1,p.age/p.life),r=p.radius+(1-Math.pow(1-t,3))*p.reach;ctx!.globalAlpha=Math.pow(1-t,1.65)*.8;ctx!.lineWidth=1.65;ctx!.strokeStyle='#ffe7a9';ctx!.beginPath();if(p.hex){for(let i=0;i<6;i++){const a=(i*60-90)*Math.PI/180,x=p.x+Math.cos(a)*r,y=p.y+Math.sin(a)*r;i?ctx!.lineTo(x,y):ctx!.moveTo(x,y)}ctx!.closePath()}else ctx!.arc(p.x,p.y,r,0,Math.PI*2);ctx!.stroke();ctx!.globalAlpha=Math.pow(1-t,2)*.2;ctx!.save();ctx!.clip();ctx!.drawImage(wash,p.x-r,p.y-r,r*2,r*2);ctx!.restore()}
   particles=particles.filter(p=>p.age<p.life);for(const p of particles){p.age+=dt;if(p.age<0)continue;const t=Math.min(1,p.age/p.life);p.angle+=p.spin*dt;
    p.trail.push({x:p.x,y:p.y});if(p.trail.length>6)p.trail.shift();
    if(p.from&&p.to){const ease=1-Math.pow(1-t,3);p.x=p.from.x+(p.to.x-p.from.x)*ease+Math.sin(t*Math.PI)*32;p.y=p.from.y+(p.to.y-p.from.y)*ease-Math.sin(t*Math.PI)*65;ctx!.globalAlpha=Math.min(1,(1-t)*6)}
    else{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=Math.pow(.979,dt*60);p.vy+=p.leaf?18*dt:31*dt;ctx!.globalAlpha=Math.pow(1-t,1.1)}
    const opacity=ctx!.globalAlpha;
    if(!p.leaf||p.from){ctx!.globalAlpha=opacity*.4;ctx!.strokeStyle=p.color;ctx!.lineWidth=Math.max(.65,p.size*.38);ctx!.lineCap='round';ctx!.beginPath();p.trail.forEach((pt,i)=>i?ctx!.lineTo(pt.x,pt.y):ctx!.moveTo(pt.x,pt.y));ctx!.lineTo(p.x,p.y);ctx!.stroke()}
    ctx!.globalAlpha=opacity*.65;const halo=p.from?28:18+p.size*2;ctx!.drawImage(sprite,p.x-halo/2,p.y-halo/2,halo,halo);ctx!.globalAlpha=opacity;
    if(p.leaf)leaf(p.x,p.y,p.size,p.angle,p.color);else{ctx!.fillStyle=p.color;const size=Math.max(.3,p.size*(1-t*.3));if(p.spark)spark(p.x,p.y,size*1.6);else{ctx!.beginPath();ctx!.arc(p.x,p.y,size,0,Math.PI*2);ctx!.fill()}}
   }
   ctx!.globalAlpha=1;publishCount();if(ambient||particles.length||ripples.length)frame=requestAnimationFrame(draw);
  }
  api.current={burst:(el,kind)=>{if(!canRun())return;const emit=()=>{if(!canRun())return;const pos=local(el),count=kind==='celebrate'?140:kind==='confirm'?72:kind==='nature'?60:kind==='animal'?50:44;const colors=palettes[kind];
    for(let i=0;i<count;i++){const angle=i/count*Math.PI*2+Math.random()*.18,isLeaf=i%6===0,speed=(kind==='celebrate'?85:45)+Math.random()*(kind==='celebrate'?160:kind==='confirm'?115:80);particles.push({x:pos.x,y:pos.y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed-(kind==='celebrate'?75:18),life:(kind==='celebrate'?1.25:.9)+Math.random()*.85,size:isLeaf?3.5+Math.random()*3:1.45+Math.random()*(kind==='celebrate'?3:2),age:0,spin:Math.random()*3-1.5,angle,leaf:isLeaf,spark:i%7===0,trail:[],color:colors[i%colors.length]})}
    const radius=el?Math.min(62,(el===node.parentElement||el===node?height:anchors.get(el)!.height)*.43):28;
    for(let i=0;i<2;i++)ripples.push({...pos,radius,reach:44+i*15,age:-i*.16,life:.9+i*.15,hex:kind==='place'||kind==='confirm'});ripples=ripples.slice(-8);
    particles=particles.slice(-240);publishCount();start()};if(!el||el===node.parentElement||el===node)emit();else enqueue(emit)},
   flight:(from,to)=>{if(!canRun()||!from||!to)return;enqueue(()=>{if(!canRun())return;const a=local(from),b=local(to);for(let i=0;i<18;i++)particles.push({x:a.x,y:a.y,vx:0,vy:0,age:-i*.02,life:.76,size:i===0?9:1.5+(1-i/18)*1.5,spin:1.2,angle:-.8,color:i===0?'#fff0ad':'#f4d78c',leaf:i===0,spark:i%5===0,trail:[],from:a,to:b});ripples.push({...b,radius:14,reach:23,age:-.52,life:.7,hex:false});ripples=ripples.slice(-8);particles=particles.slice(-240);publishCount();start()})}};
  const halt=()=>{if(frame)cancelAnimationFrame(frame);frame=0;if(geometryFrame)cancelAnimationFrame(geometryFrame);geometryFrame=0};
  const onMotion=()=>{reduced=media.matches;node.dataset.ambient=String(reduced?0:motes.length);if(reduced){halt();clearTransient()}else{schedule();start()}};
  const onVisible=()=>{if(document.hidden){halt();clearTransient()}else{schedule();start()}};
  const intersection=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible){schedule();start()}else{halt();clearTransient()}});intersection.observe(node);
  const visual=window.visualViewport;window.addEventListener('resize',schedule);window.addEventListener('scroll',schedule,{capture:true,passive:true});visual?.addEventListener('resize',schedule);visual?.addEventListener('scroll',schedule);
  document.addEventListener('visibilitychange',onVisible);media.addEventListener('change',onMotion);start();
  return()=>{disposed=true;halt();observer.disconnect();intersection.disconnect();window.removeEventListener('resize',schedule);window.removeEventListener('scroll',schedule,true);visual?.removeEventListener('resize',schedule);visual?.removeEventListener('scroll',schedule);document.removeEventListener('visibilitychange',onVisible);media.removeEventListener('change',onMotion);pending=[];api.current={burst:()=>{},flight:()=>{}}};
 },[ambient,clearing]);
 return <canvas ref={canvas} className={`particle-layer ${ambient?'ambient-particles':'action-particles'} ${className}`} aria-hidden="true" data-particles="0"/>;
}));
Particles.displayName='Particles';
