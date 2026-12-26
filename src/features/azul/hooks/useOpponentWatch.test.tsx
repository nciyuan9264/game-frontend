import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { GameSnapshot } from '../model/session';
import { useOpponentWatch } from './useOpponentWatch';

afterEach(() => { cleanup(); vi.useRealTimers(); });
function data(player = 'other', turn = 1, actionID?: number, actor = 'other'): GameSnapshot {
  return { matchID: 'match', playerId: 'me', seq: turn, roomData: { gameStatus: 'drafting', currentPlayer: player, round: 1, turnNumber: turn,
    lastAction: actionID == null ? undefined : { id: actionID, playerID: actor, round: 1 } } } as unknown as GameSnapshot;
}
describe('Azul opponent watch', () => {
  it('stays closed when disabled and immediately follows the current turn after opting in', () => {
    const { result, rerender } = renderHook(({ view, enabled, blocked }) => useOpponentWatch(view, enabled, blocked), { initialProps: { view: data(), enabled: false, blocked: false } });
    expect(result.current.playerID).toBeUndefined();
    rerender({ view: data('third', 2, 1), enabled: false, blocked: false });
    expect(result.current.playerID).toBeUndefined();
    rerender({ view: data('third', 2, 1), enabled: true, blocked: true });
    expect(result.current.playerID).toBeUndefined();
    rerender({ view: data('third', 2, 1), enabled: true, blocked: false });
    expect(result.current.playerID).toBe('third');
    rerender({ view: data('third', 2, 1), enabled: false, blocked: false });
    expect(result.current.playerID).toBeUndefined();
    rerender({ view: data('other', 3, 2, 'third'), enabled: false, blocked: false });
    expect(result.current.playerID).toBeUndefined();
  });
  it('opens on the opponent turn and remembers dismissal across ordinary syncs', () => {
    const { result, rerender } = renderHook(({ view }) => useOpponentWatch(view, true, false), { initialProps: { view: data() } });
    expect(result.current.playerID).toBe('other');
    act(() => result.current.close());
    rerender({ view: { ...data(), seq: 3 } });
    expect(result.current.playerID).toBeUndefined();
    rerender({ view: data('third', 2, 1) });
    expect(result.current.playerID).toBe('other');
    act(() => result.current.close());
    rerender({ view: { ...data('third', 2, 1), seq: 4 } });
    expect(result.current.playerID).toBeUndefined();
    rerender({ view: data('other', 3, 2, 'third') });
    expect(result.current.playerID).toBe('third');
  });
  it('shows the opponent completed action briefly before the human turn', () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(({ view }) => useOpponentWatch(view, true, false), { initialProps: { view: data() } });
    rerender({ view: data('me', 2, 1) });
    expect(result.current.playerID).toBe('other');
    act(() => vi.advanceTimersByTime(1800));
    expect(result.current.playerID).toBeUndefined();
    rerender({ view: { ...data('me', 2, 1), seq: 4 } });
    expect(result.current.playerID).toBeUndefined();
  });
  it('does not interrupt help and closes on disconnect or phase change', () => {
    const { result, rerender } = renderHook(({ view, enabled, blocked }) => useOpponentWatch(view, enabled, blocked), { initialProps: { view: data(), enabled: true, blocked: true } });
    expect(result.current.playerID).toBeUndefined();
    rerender({ view: data(), enabled: true, blocked: false });
    expect(result.current.playerID).toBeUndefined();
    rerender({ view: data('third', 2), enabled: true, blocked: false });
    expect(result.current.playerID).toBe('third');
    rerender({ view: data('third', 2), enabled: false, blocked: false });
    expect(result.current.playerID).toBeUndefined();
    rerender({ view: { ...data('third', 3), roomData: { ...data('third', 3).roomData, gameStatus: 'round_result' } }, enabled: true, blocked: false });
    expect(result.current.playerID).toBeUndefined();
  });
});
