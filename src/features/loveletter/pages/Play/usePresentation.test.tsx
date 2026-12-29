import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import fixtures from '../../../dev-preview/game-ui-fixtures.json';
import { parseServerMessage, type GameSnapshot } from '../../model/session';
import { usePresentation } from './usePresentation';

const snapshot = () => parseServerMessage(JSON.stringify(fixtures.loveletter)) as GameSnapshot;
describe('live presentation lifecycle', () => {
  afterEach(() => vi.useRealTimers());
  it('starts quietly, expires effects despite presence updates, and ignores reconnect history', () => {
    vi.useFakeTimers();
    const data=snapshot();
    const {result,rerender}=renderHook(({view,connected,epoch})=>usePresentation(view,connected,epoch),{initialProps:{view:data,connected:true,epoch:1}});
    expect(result.current).toEqual([]);
    const next=snapshot();next.seq++;next.roomData.activityLog.push({id:2,roundNo:1,kind:'draw',playerID:'ai_001',automatic:false});
    rerender({view:next,connected:true,epoch:1});expect(result.current).toHaveLength(1);
    act(()=>vi.advanceTimersByTime(800));rerender({view:{...next,seq:next.seq+1},connected:true,epoch:1});
    act(()=>vi.advanceTimersByTime(850));expect(result.current).toEqual([]);
    rerender({view:next,connected:false,epoch:1});
    const history=snapshot();history.seq+=3;history.roomData.activityLog.push({id:3,roundNo:1,kind:'draw',playerID:'ai_002',automatic:false});
    rerender({view:history,connected:true,epoch:2});expect(result.current).toEqual([]);
  });
});
