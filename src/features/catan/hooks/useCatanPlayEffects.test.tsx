import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import type { GameSnapshot } from '../model/session';
import { useCatanPlayEffects } from './useCatanPlayEffects';

const states = JSON.parse(readFileSync('src/features/dev-preview/game-ui-states.json', 'utf8')).catan;
function snapshot(): GameSnapshot {
  const frame = structuredClone(states.find((state: { key: string }) => state.key === 'action').view);
  return { ...frame.view.catan, roomID: frame.roomID, matchID: frame.matchID, seq: frame.seq, type: 'ROOM_SYNC' } as GameSnapshot;
}
function roll(before: GameSnapshot): GameSnapshot {
  const after = structuredClone(before); after.seq++;
  after.roomData.activityLog.push({ id: (before.roomData.activityLog.at(-1)?.id ?? 0) + 1, kind: 'roll', target: 0, playerID: after.playerId, turnNumber: after.roomData.turnNumber, message: '掷骰' });
  after.roomData.dice = [3, 3]; return after;
}
let change: (() => void) | undefined;
const media = { matches: false, addEventListener: vi.fn((_event: string, listener: () => void) => { change = listener; }), removeEventListener: vi.fn() };
beforeEach(() => { vi.useFakeTimers(); media.matches = false; change = undefined; vi.stubGlobal('matchMedia', () => media); });
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });
describe('Catan motion lifecycle', () => {
  it('starts at a settled board, animates once and expires without a new snapshot', () => {
    const data = snapshot(), { result, rerender } = renderHook(({ data }) => useCatanPlayEffects(data, true, 1), { initialProps: { data } });
    expect(result.current.effect).toBeUndefined(); const next = roll(data); rerender({ data: next });
    expect(result.current.effect?.rollTotal).toBe(6); act(() => vi.advanceTimersByTime(1100)); expect(result.current.effect).toBeUndefined();
    rerender({ data: { ...next, seq: next.seq + 1 } }); expect(result.current.effect).toBeUndefined();
  });
  it('skips reconnection catch-up and resumes only on a subsequent live event', () => {
    const data = snapshot(); const { result, rerender } = renderHook(props => useCatanPlayEffects(props.data, props.connected, props.epoch), { initialProps: { data, connected: true, epoch: 1 } });
    rerender({ data, connected: false, epoch: 1 }); const next = roll(data); rerender({ data: next, connected: true, epoch: 2 }); expect(result.current.effect).toBeUndefined();
    rerender({ data: roll(next), connected: true, epoch: 2 }); expect(result.current.effect?.rollTotal).toBe(6);
  });
  it('honors live reduced-motion changes without replaying the previous event', () => {
    const data = snapshot(), { result, rerender } = renderHook(({ data }) => useCatanPlayEffects(data, true, 1), { initialProps: { data } });
    const next = roll(data); rerender({ data: next }); expect(result.current.effect).toBeTruthy();
    act(() => { media.matches = true; change?.(); }); expect(result.current.effect).toBeUndefined(); expect(result.current.reduced).toBe(true);
    act(() => { media.matches = false; change?.(); }); expect(result.current.effect).toBeUndefined();
    rerender({ data: roll(next) }); expect(result.current.effect).toBeTruthy();
  });
  it('clears hidden-page feedback and takes a fresh baseline on return', () => {
    const data = snapshot(), { result, rerender } = renderHook(({ data }) => useCatanPlayEffects(data, true, 1), { initialProps: { data } });
    const next = roll(data); rerender({ data: next }); expect(result.current.effect).toBeTruthy();
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true); act(() => document.dispatchEvent(new Event('visibilitychange'))); expect(result.current.effect).toBeUndefined();
    hidden.mockReturnValue(false); rerender({ data: roll(next) }); expect(result.current.effect).toBeUndefined(); hidden.mockRestore();
  });
});
