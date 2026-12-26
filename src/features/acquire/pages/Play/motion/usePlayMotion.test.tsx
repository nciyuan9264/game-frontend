import { act,cleanup,renderHook } from '@testing-library/react';
import { afterEach,describe,expect,it,vi } from 'vitest';
import fixtures from '@/features/dev-preview/game-ui-states.json';
import type { GameSnapshot } from '../../../model/session';
import { usePlayMotion } from './usePlayMotion';

afterEach(()=>{cleanup();vi.unstubAllGlobals()});
const snapshot=(key:string)=>{
  const state=fixtures.acquire.find(s=>s.key===key)!;
  return {...structuredClone(state.view.view.acquire),roomID:state.view.roomID,matchID:state.view.matchID} as unknown as GameSnapshot;
};
describe('Acquire motion lifetime',()=>{
  it('keeps a founder impact when a fast next-turn frame arrives and leaves actions available',()=>{
    vi.stubGlobal('CanvasRenderingContext2D',class{});
    vi.stubGlobal('matchMedia',()=>({matches:false,addEventListener:vi.fn(),removeEventListener:vi.fn()}));
    const initial=snapshot('createCompany'),accepted=snapshot('buyStock');
    const {result,rerender}=renderHook(({data})=>usePlayMotion(data),{initialProps:{data:initial}});
    expect(result.current.scene).toBeUndefined();
    rerender({data:accepted});expect(result.current.scene?.kind).toBe('found');
    const id=result.current.scene!.id;
    const next=structuredClone(accepted);next.roomData.gameStatus='setTile';next.roomData.currentPlayer='ai_001';next.playerData.tiles.push('1A');
    rerender({data:next});expect(result.current.scene?.id).toBe(id);expect(result.current.presentationBusy).toBe(false);
    act(()=>result.current.complete(id));expect(result.current.scene?.kind).toBe('turn');expect(result.current.scene?.drawn).toContain('1A');
    act(()=>result.current.finish());expect(result.current.scene).toBeUndefined();
  });
  it('never delays results or queues animation when motion is reduced',()=>{
    vi.stubGlobal('CanvasRenderingContext2D',class{});
    vi.stubGlobal('matchMedia',()=>({matches:true,addEventListener:vi.fn(),removeEventListener:vi.fn()}));
    const {result,rerender}=renderHook(({data})=>usePlayMotion(data),{initialProps:{data:snapshot('createCompany')}});
    rerender({data:snapshot('buyStock')});expect(result.current.scene).toBeUndefined();expect(result.current.presentationBusy).toBe(false);
  });
});
