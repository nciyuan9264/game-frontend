import { ATTACK_PROFILES, CEREMONIES, isCeremony } from './choreography';
import type { Effect, Kind } from './model';
const noiseCache=new WeakMap<AudioContext,AudioBuffer>();
const activeMixes=new WeakMap<AudioContext,Set<GainNode>>();
function noise(ctx:AudioContext){
  let b=noiseCache.get(ctx);if(b)return b;
  b=ctx.createBuffer(1,Math.floor(ctx.sampleRate*1.1),ctx.sampleRate);const d=b.getChannelData(0);
  for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*.7;
  noiseCache.set(ctx,b);return b;
}
function mixer(ctx:AudioContext,intensity:number){
  const m=ctx.createGain();m.gain.value=.32*Math.min(1.2,intensity);m.connect(ctx.destination);
  let active=activeMixes.get(ctx);if(!active){active=new Set();activeMixes.set(ctx,active)}active.add(m);
  setTimeout(()=>{m.disconnect();active?.delete(m)},4600);return m;
}
function tone(ctx:AudioContext,m:GainNode,at:number,hz:number,duration:number,level:number,type:OscillatorType='sine',endHz=hz){
  const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(hz,at);o.frequency.exponentialRampToValueAtTime(Math.max(20,endHz),at+duration);
  g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(level,at+.012);g.gain.exponentialRampToValueAtTime(.0001,at+duration);
  o.connect(g);g.connect(m);o.start(at);o.stop(at+duration+.02);
}
function air(ctx:AudioContext,m:GainNode,at:number,duration:number,level:number,hz:number,endHz=hz){
  const source=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();source.buffer=noise(ctx);f.type='bandpass';f.Q.value=.7;
  f.frequency.setValueAtTime(hz,at);f.frequency.exponentialRampToValueAtTime(endHz,at+duration);
  g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(level,at+Math.min(.08,duration*.4));g.gain.exponentialRampToValueAtTime(.0001,at+duration);
  source.connect(f);f.connect(g);g.connect(m);source.start(at);source.stop(at+duration+.03);
}
export function stopEffectSounds(ctx:AudioContext){for(const m of activeMixes.get(ctx)||[]){m.gain.cancelScheduledValues(ctx.currentTime);m.gain.setValueAtTime(0,ctx.currentTime);m.disconnect()}activeMixes.get(ctx)?.clear()}
export function playAttackSound(ctx:AudioContext,intensity:number,kind:Kind='cavalry',reduced=false){
  const p=ATTACK_PROFILES[kind],t=ctx.currentTime,hit=t+(reduced?180:p.hit)/1000,m=mixer(ctx,intensity);
  if(!reduced){
    if(kind==='archer'){
      tone(ctx,m,t+.17,180,.25,.065,'triangle',310);
      tone(ctx,m,hit-.19,480,.18,.22,'triangle',145);air(ctx,m,hit-.17,.22,.12,2400,5200);
    }else{
      air(ctx,m,t+.08,(p.hit-30)/1000,.22,kind==='footman'?390:650,kind==='pike'?4500:3100);
      if(kind==='cavalry')[.10,.22,.33].forEach((d,i)=>tone(ctx,m,t+d,145,.08,.15+i*.03,'sine',64));
      if(kind==='footman')tone(ctx,m,t+.18,280,.24,.13,'triangle',120);
      if(kind==='pike')air(ctx,m,hit-.19,.15,.13,3600,6600);
    }
  }
  tone(ctx,m,hit,kind==='footman'?138:kind==='archer'?195:158,kind==='footman'?.42:.34,kind==='archer'?.27:.6,'sine',kind==='footman'?34:46);
  air(ctx,m,hit,.22,kind==='archer'?.2:.31,kind==='footman'?1250:2500,900);
  const tones=kind==='pike'?[1250,1875,2500]:kind==='archer'?[1680,2250]:kind==='footman'?[510,930,1470]:[940,1520,2370];
  tones.forEach((hz,i)=>tone(ctx,m,hit+.025,hz,.34+i*.055,.07/(i+1)));
}
export function playEffectSound(ctx:AudioContext,e:Effect,intensity:number,reduced=false){
  if(e.kind==='attack'){playAttackSound(ctx,intensity,e.attack?.attacker.kind||'cavalry',reduced);return}
  const t=ctx.currentTime,m=mixer(ctx,intensity);
  if(!isCeremony(e.kind)){if(e.kind==='move')tone(ctx,m,t+.29,310,.15,.075,'sine',175);return}
  const hit=t+(reduced?0:CEREMONIES[e.kind].impact/1000);
  if(e.kind==='deploy'||e.kind==='bolster'){
    if(!reduced)air(ctx,m,t+.13,.37,.1,1500,420);
    tone(ctx,m,hit,e.kind==='bolster'?270:160,.28,.29,'sine',58);
    [740,1190,1770].forEach((hz,i)=>tone(ctx,m,hit+i*.023,hz,.35,.09/(i+1)));
  }else if(e.kind==='control'){
    air(ctx,m,t+.12,.65,.05,400,1700);
    [261.63,392,523.25].forEach((hz,i)=>{tone(ctx,m,hit+i*.14,hz,.65,.13,'triangle');tone(ctx,m,hit+i*.14,hz*2,.45,.035)});
  }else if(e.kind==='recruit'){
    [523.25,659.25,783.99].forEach((hz,i)=>tone(ctx,m,hit+i*.12,hz,.36,.1));
    tone(ctx,m,t+1.34,880,.23,.12,'sine',510);
  }else if(e.kind==='round'){
    [392,493.88,587.33].forEach((hz,i)=>{tone(ctx,m,hit+i*.13,hz,.38,.12);tone(ctx,m,hit+i*.13,hz*2,.28,.035)});
  }else{
    air(ctx,m,t+.1,.9,.065,370,2200);
    [261.63,329.63,392,523.25].forEach((hz,i)=>{tone(ctx,m,hit+i*.19,hz,1.25,.115,'triangle');tone(ctx,m,hit+i*.19,hz*2,.85,.028)});
    tone(ctx,m,hit+1,783.99,.8,.09);
  }
}
