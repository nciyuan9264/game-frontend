import { companyColors, type Company } from '../../../model/types';
import type { MotionScene } from './model';
import type { PlacementIntent } from './usePlayMotion';

interface Point { x:number; y:number; }
interface Box extends Point { width:number; height:number; }
interface Particle extends Point { vx:number; vy:number; age:number; life:number; size:number; color:string; spin:number; }
interface Scene {
  cue:MotionScene; start:number; target:Box; from:Point; cells:Box[]; sources:Box[];
  wallet?:Box; stocks:Partial<Record<Company,Box>>; board:Box; impacted:boolean;
}
const GOLD='#edc98b',CREAM='#fff0ce';
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const ease=(n:number)=>1-(1-clamp(n))**3;
const center=(r:Box):Point=>({x:r.x+r.width/2,y:r.y+r.height/2});
const curve=(a:Point,b:Point,t:number,arc:number):Point=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t-Math.sin(Math.PI*t)*arc});

/** One bounded Canvas overlay; it never changes the DOM used for layout or input. */
export class AcquireParticles {
  private ctx:CanvasRenderingContext2D;
  private observer:ResizeObserver;
  private frame=0;
  private width=0;
  private height=0;
  private origin:Point={x:0,y:0};
  private scene?:Scene;
  private particles:Particle[]=[];
  private animations:Animation[]=[];
  private sprites=new Map<string,HTMLCanvasElement>();
  private previous=0;
  private seed=17;
  private destroyed=false;
  private family:string;
  constructor(private canvas:HTMLCanvasElement,private root:HTMLElement,private complete:(id:string)=>void,private isMyTurn:()=>boolean) {
    const ctx=canvas.getContext('2d',{alpha:true});
    if(!ctx)throw new Error('Canvas unavailable');
    this.ctx=ctx;this.family=getComputedStyle(root).fontFamily;
    this.measure();
    this.observer=new ResizeObserver(this.measure);this.observer.observe(root);
    window.addEventListener('resize',this.measure);
    root.addEventListener('scroll',this.measure,true);
  }
  private random=()=>{this.seed=(1664525*this.seed+1013904223)>>>0;return this.seed/4294967296};
  private box=(element:Element|null):Box|undefined=>{
    if(!element)return;const r=element.getBoundingClientRect();
    if(!r.width||!r.height)return;
    return{x:r.x-this.origin.x,y:r.y-this.origin.y,width:r.width,height:r.height};
  };
  private find=(selector:string)=>[...this.root.querySelectorAll(selector)].map(e=>this.box(e)).find(Boolean);
  private tile=(key:string)=>this.find(`[data-acquire-cell="${CSS.escape(key)}"]`);
  private measure=()=>{
    const r=this.root.getBoundingClientRect();
    if(this.width&&Math.max(Math.abs(r.width-this.width),Math.abs(r.height-this.height),Math.abs(r.x-this.origin.x),Math.abs(r.y-this.origin.y))>1)this.clear();
    this.origin={x:r.x,y:r.y};this.width=r.width;this.height=r.height;
    const dpr=Math.min(window.devicePixelRatio||1,2);
    const w=Math.round(r.width*dpr),h=Math.round(r.height*dpr);
    this.canvas.style.left=r.x+'px';this.canvas.style.top=r.y+'px';this.canvas.style.width=r.width+'px';this.canvas.style.height=r.height+'px';
    if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h;this.ctx.setTransform(dpr,0,0,dpr,0,0);}
  };
  emit(cue:MotionScene,intent?:PlacementIntent) {
    if(this.destroyed||document.hidden)return;
    if(this.scene?.cue.id===cue.id)return;
    this.clear(false);
    const board=this.find('[data-acquire-board]');if(!board){this.complete(cue.id);return}
    const cells=cue.cells.map(this.tile).filter((r):r is Box=>!!r),sources=cue.sources.map(this.tile).filter((r):r is Box=>!!r);
    const target=this.tile(cue.tile||'')||cells[0]||{x:board.x+board.width/2-15,y:board.y+board.height/2-15,width:30,height:30};
    const avatar=this.find('[data-acquire-phase-player]');
    const action=this.find('[data-acquire-primary-action]');
    const wallet=this.find('[data-acquire-cash]');
    const from=intent&&intent.tile===cue.tile?{x:intent.x-this.origin.x,y:intent.y-this.origin.y}:center(avatar||action||board);
    const stocks=Object.fromEntries(Object.keys(cue.stocks).map(company=>[company,this.find(`[data-acquire-stock="${company}"]`)])) as Scene['stocks'];
    this.scene={cue,start:performance.now(),target,from,cells,sources,wallet,stocks,board,impacted:false};
    this.canvas.dataset.acquireMotion=cue.kind;this.canvas.dataset.acquireMotionPhase='flight';this.canvas.dataset.acquireFrames='0';
    this.previous=0;this.frame=requestAnimationFrame(this.draw);
  }
  select(tile:string) {
    if(this.scene)return;
    const target=this.tile(tile),board=this.find('[data-acquire-board]');if(!target||!board)return;
    this.emit({id:'select-'+tile,kind:'select',tile,cells:[tile],sources:[],drawn:[],cash:0,stocks:{},actor:'',duration:650,impact:30});
  }
  private burst(p:Point,color:string,count:number,power=110) {
    const small=this.width<768,cap=small?150:280;
    for(let i=0;i<Math.round(count*(small?.55:1))&&this.particles.length<cap;i++){
      const angle=this.random()*Math.PI*2,speed=power*(.2+.8*this.random());
      this.particles.push({...p,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed-24,age:0,life:.45+this.random()*.7,size:1+this.random()*2.3,color:i%4?color:CREAM,spin:angle});
    }
  }
  private sprite(color:string) {
    let image=this.sprites.get(color);if(image)return image;
    image=document.createElement('canvas');image.width=image.height=24;
    const c=image.getContext('2d')!;const g=c.createRadialGradient(12,12,0,12,12,12);
    g.addColorStop(0,CREAM);g.addColorStop(.17,color);g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(0,0,24,24);
    this.sprites.set(color,image);return image;
  }
  private outline(box:Box,color:string,alpha:number,pad=2) {
    if(alpha<=0)return;const c=this.ctx;c.save();c.globalAlpha=alpha;c.strokeStyle=color;c.lineWidth=1.5;c.beginPath();
    c.roundRect(box.x-pad,box.y-pad,box.width+pad*2,box.height+pad*2,4);c.stroke();c.restore();
  }
  private beam(a:Point,b:Point,t:number,color:string,arc=50) {
    const p=curve(a,b,ease(t),arc),c=this.ctx;c.save();c.globalCompositeOperation='lighter';c.globalAlpha=Math.sin(clamp(t)*Math.PI)*.8;
    c.drawImage(this.sprite(color),p.x-10,p.y-10,20,20);c.restore();
  }
  private impact(scene:Scene) {
    scene.impacted=true;const {cue}=scene,color=cue.company?companyColors[cue.company]:GOLD;
    this.canvas.dataset.acquireMotionPhase='impact';
    if(cue.kind!=='turn')this.burst(center(scene.target),color,cue.kind==='select'?16:cue.kind==='place'?44:85);
    // Filter-only highlights preserve cells, click targets, and all outer rectangles.
    for(const [i,key] of cue.cells.slice(0,20).entries()){
      const element=this.root.querySelector<HTMLElement>(`[data-acquire-cell="${CSS.escape(key)}"]`);
      if(element)this.animations.push(element.animate([{filter:'brightness(1)'},{filter:'brightness(1.5)',offset:.4},{filter:'brightness(1)'}],{duration:620,delay:Math.min(i*30,240),easing:'ease-out'}));
    }
    const highlighted=new Set([cue.company,...Object.keys(cue.stocks)].filter(Boolean));
    for(const company of highlighted)for(const element of this.root.querySelectorAll<HTMLElement>(`[data-acquire-company="${company}"]`))this.animations.push(element.animate([{filter:'brightness(1)'},{filter:'brightness(1.3)',offset:.4},{filter:'brightness(1)'}],{duration:700}));
    if(cue.kind==='turn')for(const element of this.root.querySelectorAll<HTMLElement>('[data-acquire-phase-player]'))if(element.getBoundingClientRect().width)this.animations.push(element.animate([{filter:'brightness(1)'},{filter:'brightness(1.3)',offset:.4},{filter:'brightness(1)'}],{duration:650}));
    if(cue.cash||Object.keys(cue.stocks).length){
      for(const element of this.root.querySelectorAll<HTMLElement>('[data-acquire-cash], [data-acquire-portfolio]'))this.animations.push(element.animate([{filter:'brightness(1)'},{filter:'brightness(1.3)',offset:.4},{filter:'brightness(1)'}],{duration:650}));
    }
    if(cue.kind==='finish'){
      this.burst({x:scene.board.x+10,y:scene.board.y+scene.board.height*.7},GOLD,90,220);
      this.burst({x:scene.board.x+scene.board.width-10,y:scene.board.y+scene.board.height*.7},CREAM,90,220);
    }
  }
  private drawScene(s:Scene,now:number) {
    const c=this.ctx,q=s.cue,age=now-s.start,color=q.company?companyColors[q.company]:GOLD;
    if(age>q.duration){this.clear();return}
    if(!s.impacted&&age>=q.impact)this.impact(s);
    const p=center(s.target),life=clamp(age/q.duration);
    if(q.kind==='select')this.outline(s.target,GOLD,Math.sin(life*Math.PI)*.7,3);
    if(q.tile&&['place','expand','merge'].includes(q.kind)&&age<q.impact){
      const t=clamp(age/q.impact),at=curve(s.from,p,t*t*(3-2*t),Math.min(100,Math.abs(s.from.y-p.y)*.25+38));
      for(let i=1;i<6;i++){const trail=curve(s.from,p,clamp(t-i*.028),70);c.globalAlpha=(1-i/6)*.4;c.drawImage(this.sprite(GOLD),trail.x-7,trail.y-7,14,14)}
      c.globalAlpha=1;c.save();c.translate(at.x,at.y);c.rotate(Math.sin(t*Math.PI)*.12);
      const size=Math.min(32,Math.max(20,s.target.width));c.fillStyle=CREAM;c.strokeStyle=GOLD;c.lineWidth=1;c.beginPath();c.roundRect(-size/2,-size/2,size,size,4);c.fill();c.stroke();
      c.fillStyle='#263f39';c.font=`600 12px ${this.family}`;c.textAlign='center';c.textBaseline='middle';c.fillText(q.tile,0,0);c.restore();
    }
    if(s.impacted&&q.kind!=='turn'){const t=clamp((age-q.impact)/650);c.save();c.globalAlpha=(1-t)*.65;c.strokeStyle=color;
      for(let i=0;i<2;i++){c.beginPath();c.arc(p.x,p.y,Math.max(5,s.target.width*.4)+t*(35+i*14),0,Math.PI*2);c.stroke()}c.restore();}
    if(['found','expand','merge','settle'].includes(q.kind))s.cells.forEach((r,i)=>this.outline(r,color,Math.sin(clamp((age-150-Math.min(i*35,350))/800)*Math.PI)*.75,1));
    if(q.kind==='merge'||q.kind==='settle')s.sources.slice(0,18).forEach((r,i)=>{const t=(age-120-i*25)/800;if(t>0&&t<1)this.beam(center(r),p,t,color,35+i%3*10)});
    for(const [company,amount] of Object.entries(q.stocks)){
      const target=s.stocks[company as Company];if(!target||!amount)continue;
      for(let i=0;i<Math.min(5,Math.abs(amount));i++){const t=(age-250-i*65)/650;if(t>0&&t<1)this.beam(p,center(target),t,companyColors[company as Company],55)}
      this.number(center(target),`${amount>0?'+':''}${amount} 股`,age-500,q.duration-500,companyColors[company as Company]);
    }
    if(q.cash&&s.wallet){
      if(q.cash>0)for(let i=0;i<5;i++){const t=(age-300-i*55)/650;if(t>0&&t<1)this.beam(p,center(s.wallet),t,GOLD,60)}
      this.number(center(s.wallet),`${q.cash>0?'+':'−'}$${Math.abs(q.cash).toLocaleString('en-US')}`,age-250,q.duration-250,q.cash>0?GOLD:'#dda397');
    }
    q.drawn.slice(0,6).forEach((key,i)=>{const r=this.tile(key);if(!r)return;const t=(age-80-i*40)/650;if(t>0&&t<1){this.beam({x:s.board.x+s.board.width/2,y:s.board.y+s.board.height},center(r),t,GOLD,35);this.outline(r,GOLD,Math.sin(t*Math.PI)*.6,2)}});
    if(q.kind==='finish'||q.kind==='turn'&&this.isMyTurn()){
      this.outline(s.board,GOLD,Math.sin(life*Math.PI)*.5,3);
      c.save();c.beginPath();c.rect(s.board.x,s.board.y,s.board.width,s.board.height);c.clip();
      const x=s.board.x-s.board.width*.3+s.board.width*1.6*ease(life),g=c.createLinearGradient(x-45,0,x+45,0);
      g.addColorStop(0,'#edc98b00');g.addColorStop(.5,q.kind==='finish'?'#edc98b28':'#edc98b12');g.addColorStop(1,'#edc98b00');c.fillStyle=g;c.fillRect(s.board.x,s.board.y,s.board.width,s.board.height);c.restore();
    }
    if(age>q.impact&&['found','merge','settle','buy','payout','finish'].includes(q.kind)){
      const text=q.kind==='finish'?'城市已定格':q.kind==='found'?`${q.company} 成立`:q.kind==='merge'?'城市版图正在汇合':q.kind==='settle'?'持股处理完成':q.kind==='payout'?'收益已到账':'持股已更新';
      c.save();c.globalAlpha=Math.sin(clamp((age-q.impact)/(q.duration-q.impact))*Math.PI)*.9;c.font=`600 14px ${this.family}`;c.textAlign='center';c.fillStyle=CREAM;c.shadowColor='#10232d';c.shadowBlur=6;c.fillText(text,s.board.x+s.board.width/2,s.board.y+22);c.restore();
    }
    if(age>q.duration-200)this.canvas.dataset.acquireMotionPhase='tail';
  }
  private number(p:Point,text:string,age:number,duration:number,color:string) {
    if(age<0||age>duration)return;const c=this.ctx,t=clamp(age/duration);c.save();
    c.globalAlpha=Math.sin(t*Math.PI);c.fillStyle=color;c.font=`600 13px ${this.family}`;c.textAlign='center';c.shadowColor='#0d2430';c.shadowBlur=5;
    c.fillText(text,Math.max(45,Math.min(this.width-45,p.x)),Math.max(18,p.y-15-ease(t)*16));c.restore();
  }
  private draw=(now:number)=>{
    if(this.destroyed)return;const dt=this.previous?Math.min((now-this.previous)/1000,.04):0;this.previous=now;
    this.ctx.clearRect(0,0,this.width,this.height);
    if(this.scene)this.drawScene(this.scene,now);
    this.particles=this.particles.filter(p=>p.age<p.life);
    for(const p of this.particles){p.age+=dt;p.vx*=.985;p.vy+=32*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;this.ctx.globalAlpha=Math.max(0,1-p.age/p.life)*.8;const size=p.size*6;this.ctx.drawImage(this.sprite(p.color),p.x-size/2,p.y-size/2,size,size)}
    this.ctx.globalAlpha=1;this.canvas.dataset.acquireParticleCount=String(this.particles.length);
    this.canvas.dataset.acquireFrames=String(Number(this.canvas.dataset.acquireFrames||0)+1);
    this.frame=this.scene||this.particles.length?requestAnimationFrame(this.draw):0;
  };
  clear(notify=true) {
    cancelAnimationFrame(this.frame);this.frame=0;this.previous=0;
    for(const animation of this.animations)animation.cancel();this.animations=[];
    const id=this.scene?.cue.id;this.scene=undefined;this.particles=[];
    this.ctx.clearRect(0,0,this.width,this.height);this.canvas.dataset.acquireMotion='idle';this.canvas.dataset.acquireParticleCount='0';
    if(notify&&id)this.complete(id);
  }
  destroy(){this.destroyed=true;this.clear(false);this.observer.disconnect();window.removeEventListener('resize',this.measure);this.root.removeEventListener('scroll',this.measure,true);this.sprites.clear()}
}
