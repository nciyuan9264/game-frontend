import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MotionScene } from './model';
import { AcquireParticles } from './renderer';

afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();document.body.replaceChildren()});

function renderer(initialMyTurn:boolean) {
  let myTurn=initialMyTurn;
  let nextFrame:FrameRequestCallback|undefined;
  const gradient={addColorStop:vi.fn()};
  const context={
    setTransform:vi.fn(),clearRect:vi.fn(),save:vi.fn(),restore:vi.fn(),
    beginPath:vi.fn(),roundRect:vi.fn(),stroke:vi.fn(),arc:vi.fn(),rect:vi.fn(),clip:vi.fn(),
    fillRect:vi.fn(),drawImage:vi.fn(),fillText:vi.fn(),translate:vi.fn(),rotate:vi.fn(),fill:vi.fn(),
    createLinearGradient:vi.fn(()=>gradient),createRadialGradient:vi.fn(()=>gradient),
  };
  vi.spyOn(HTMLCanvasElement.prototype,'getContext').mockImplementation((()=>context) as unknown as HTMLCanvasElement['getContext']);
  vi.spyOn(performance,'now').mockReturnValue(0);
  vi.spyOn(window,'requestAnimationFrame').mockImplementation(callback=>{nextFrame=callback;return 1});
  vi.spyOn(window,'cancelAnimationFrame').mockImplementation(()=>{});
  vi.stubGlobal('CSS',{escape:(value:string)=>value});
  vi.stubGlobal('ResizeObserver',class{observe(){} disconnect(){}});
  const root=document.createElement('section');root.getBoundingClientRect=()=>new DOMRect(0,0,400,600);
  const board=document.createElement('div');board.dataset.acquireBoard='';board.getBoundingClientRect=()=>new DOMRect(20,50,360,240);
  const tile=document.createElement('button');tile.dataset.acquireCell='1A';tile.getBoundingClientRect=()=>new DOMRect(60,80,24,24);
  board.append(tile);root.append(board);document.body.append(root);
  const engine=new AcquireParticles(document.createElement('canvas'),root,vi.fn(),()=>myTurn);
  const cue=(kind:MotionScene['kind'],actor:string):MotionScene=>({id:kind,kind,actor,cells:[],sources:[],drawn:[],cash:0,stocks:{},duration:1500,impact:80});
  return {context,engine,cue,setMyTurn:(value:boolean)=>{myTurn=value},draw:(time:number)=>{expect(nextFrame).toBeDefined();nextFrame!(time)}};
}

describe('Acquire whole-board turn emphasis',()=>{
  it('sweeps the board on the viewer turn even when the preceding actor was an opponent',()=>{
    const r=renderer(true);r.engine.emit(r.cue('turn','opponent'));r.draw(300);
    expect(r.context.rect).toHaveBeenCalledWith(20,50,360,240);expect(r.context.clip).toHaveBeenCalledOnce();
    expect(r.context.arc).not.toHaveBeenCalled();expect(r.context.drawImage).not.toHaveBeenCalled();r.engine.destroy();
  });
  it('omits central particles, rings and the board sweep on an opponent turn',()=>{
    const r=renderer(false);r.engine.emit(r.cue('turn','viewer'));r.draw(300);
    expect(r.context.clip).not.toHaveBeenCalled();expect(r.context.createLinearGradient).not.toHaveBeenCalled();
    expect(r.context.arc).not.toHaveBeenCalled();expect(r.context.drawImage).not.toHaveBeenCalled();r.engine.destroy();
  });
  it('stops the sweep immediately when current turn ownership changes during an existing effect',()=>{
    const r=renderer(true);r.engine.emit(r.cue('turn','opponent'));r.draw(300);expect(r.context.clip).toHaveBeenCalledOnce();
    r.context.clip.mockClear();r.context.createLinearGradient.mockClear();r.setMyTurn(false);r.draw(400);
    expect(r.context.clip).not.toHaveBeenCalled();expect(r.context.createLinearGradient).not.toHaveBeenCalled();r.engine.destroy();
  });
  it('retains the final board celebration for all viewers',()=>{
    const r=renderer(false);r.engine.emit(r.cue('finish','opponent'));r.draw(300);
    expect(r.context.clip).toHaveBeenCalledOnce();expect(r.context.drawImage).toHaveBeenCalled();r.engine.destroy();
  });
  it.each(['place','found','expand','merge'] as const)('retains %s particles at the real parcel on an opponent turn',kind=>{
    const r=renderer(false);r.engine.emit({...r.cue(kind,'opponent'),tile:'1A'});r.draw(300);
    expect(r.context.drawImage).toHaveBeenCalled();
    expect(r.context.arc.mock.calls.some(([x,y])=>x===72&&y===92)).toBe(true);
    expect(r.context.clip).not.toHaveBeenCalled();r.engine.destroy();
  });
});
