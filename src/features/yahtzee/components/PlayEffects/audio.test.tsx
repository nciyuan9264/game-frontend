import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fixtures from '../../../dev-preview/yahtzee-fixtures.json';
import type { GameSnapshot } from '../../model/session';
import { YAHTZEE_SOUNDS } from './audio';
import { useGameplayEffects } from './useGameplayEffects';

const audio = vi.hoisted(() => ({ play: vi.fn(), preload: vi.fn(), stop: vi.fn() }));
vi.mock('@/components/GameUI/GameAudio', () => ({ playGameSound: audio.play, preloadGameSounds: audio.preload, stopGameSound: audio.stop }));
const base = () => structuredClone(fixtures.play) as unknown as GameSnapshot;
function rolled(before: GameSnapshot) {
  const after = structuredClone(before), reference = fixtures.roll as unknown as GameSnapshot;
  after.seq += 1;
  after.roomData.rollCount += 1;
  after.roomData.dice = [...reference.roomData.dice];
  after.roomData.scoreOptions = structuredClone(reference.roomData.scoreOptions);
  after.roomData.activityLog.push({ ...reference.roomData.activityLog[0], id: (before.roomData.activityLog.at(-1)?.id ?? 0) + 1, rollCount: after.roomData.rollCount });
  return after;
}
function scored(before: GameSnapshot, category: string, amount: number, bonus = 0) {
  const after = structuredClone(before), player = after.playerData[after.playerId];
  after.seq += 1;
  player.scores[category] = amount;
  player.summary.total += amount + bonus;
  player.summary.filled += 1;
  player.summary.yahtzeeBonus += bonus;
  return after;
}
function ended(before: GameSnapshot, won = true) {
  const after = structuredClone(before);
  after.seq += 1; after.roomData.gameStatus = 'end';
  after.result = { winnerIDs: won ? [after.playerId] : [after.roomData.playerOrder.find(id => id !== after.playerId) ?? after.playerId], reason: 'complete', ranks: Object.fromEntries(after.roomData.playerOrder.map((id, index) => [id, index + 1])), breakdown: Object.fromEntries(after.roomData.playerOrder.map(id => [id, after.playerData[id].summary])) };
  return after;
}
beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
});
afterEach(() => { cleanup(); vi.useRealTimers(); });

describe('selected Yahtzee audio', () => {
  it('preloads exactly the eight selected sounds', () => {
    renderHook(() => useGameplayEffects(base(), false));
    expect(audio.preload).toHaveBeenCalledWith(YAHTZEE_SOUNDS);
    expect(YAHTZEE_SOUNDS).toHaveLength(8);
  });

  it('alternates roll A/B and plays a single full landing after confirmation', () => {
    const before = base(), after = rolled(before);
    const { result, rerender } = renderHook(({ data }) => useGameplayEffects(data, false), { initialProps: { data: before } });
    act(() => result.current.rollAudio());
    act(() => result.current.onLand(0));
    expect(audio.play.mock.calls.map(([sound]) => sound)).toEqual(['yahtzee-roll-a']);
    rerender({ data: after });
    act(() => { result.current.onLand(0); result.current.onLand(1); result.current.onLand(4); });
    act(() => result.current.rollAudio());
    expect(audio.play.mock.calls.map(([sound]) => sound)).toEqual(['yahtzee-roll-a', 'yahtzee-land', 'yahtzee-roll-b']);
    expect(audio.stop).toHaveBeenCalledWith('yahtzee-roll-a');
  });

  it('also handles a visible server roll without a local request', () => {
    const before = base();
    const { result, rerender } = renderHook(({ data }) => useGameplayEffects(data, false), { initialProps: { data: before } });
    rerender({ data: rolled(before) });
    act(() => result.current.onLand(0));
    expect(audio.play.mock.calls.map(([sound]) => sound)).toEqual(['yahtzee-roll-a', 'yahtzee-land']);
  });

  it.each([
    ['chance', 11, 0, 'yahtzee-pattern'],
    ['full-house', 25, 0, 'yahtzee-pattern'],
    ['small-straight', 30, 0, 'yahtzee-pattern'],
    ['four-kind', 20, 0, 'yahtzee-pattern-strong'],
    ['large-straight', 40, 0, 'yahtzee-pattern-strong'],
    ['yahtzee', 50, 0, 'yahtzee-five-kind'],
    ['ones', 3, 100, 'yahtzee-five-kind'],
  ])('plays %s only after authoritative credit', (category, amount, bonus, sound) => {
    const before = base();
    const { rerender } = renderHook(({ data }) => useGameplayEffects(data, false), { initialProps: { data: before } });
    const preview = structuredClone(before); preview.seq += 1;
    preview.roomData.scoreOptions = [{ category, score: amount, yahtzeeBonus: bonus, upperBonus: 0 }];
    rerender({ data: preview });
    expect(audio.play).not.toHaveBeenCalled();
    const after = scored(preview, category, amount, bonus);
    rerender({ data: after }); rerender({ data: structuredClone(after) });
    expect(audio.play).toHaveBeenCalledTimes(1);
    expect(audio.play).toHaveBeenCalledWith(sound);
  });

  it('does not add zero-score or bulk-history cues', () => {
    const before = base();
    const { rerender } = renderHook(({ data }) => useGameplayEffects(data, false), { initialProps: { data: before } });
    const zero = scored(before, 'full-house', 0); rerender({ data: zero });
    const bulk = scored(zero, 'ones', 2); bulk.playerData[bulk.playerId].scores.chance = 11;
    bulk.playerData[bulk.playerId].summary.total += 11;
    rerender({ data: bulk });
    expect(audio.play).not.toHaveBeenCalled();
  });

  it('plays victory once and does not cut it on repeated terminal frames', () => {
    const before = base();
    const { rerender } = renderHook(({ data }) => useGameplayEffects(data, false), { initialProps: { data: before } });
    const after = ended(before); rerender({ data: after });
    const stops = audio.stop.mock.calls.length;
    const repeated = structuredClone(after); repeated.seq += 1; rerender({ data: repeated });
    expect(audio.play).toHaveBeenCalledTimes(1);
    expect(audio.play).toHaveBeenCalledWith('yahtzee-victory');
    expect(audio.stop).toHaveBeenCalledTimes(stops);
  });

  it('does not play victory for a loss or an already-ended snapshot', () => {
    const before = base();
    const hook = renderHook(({ data }) => useGameplayEffects(data, false), { initialProps: { data: before } });
    hook.rerender({ data: ended(before, false) }); hook.unmount();
    renderHook(() => useGameplayEffects(ended(before), false));
    expect(audio.play).not.toHaveBeenCalled();
  });

  it('keeps reduced-motion landing on the audio timeline and cancels it when hidden', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
    const before = base();
    const { result, rerender } = renderHook(({ data }) => useGameplayEffects(data, true), { initialProps: { data: before } });
    act(() => result.current.rollAudio()); rerender({ data: rolled(before) });
    act(() => vi.advanceTimersByTime(799));
    expect(audio.play).toHaveBeenCalledTimes(1);
    expect(audio.play).toHaveBeenCalledWith('yahtzee-roll-a');
    act(() => vi.advanceTimersByTime(1));
    expect(audio.play).toHaveBeenLastCalledWith('yahtzee-land');
    act(() => result.current.rollAudio());
    const after = rolled(rolled(before)); rerender({ data: after });
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    act(() => document.dispatchEvent(new Event('visibilitychange')));
    const count = audio.play.mock.calls.length;
    act(() => vi.advanceTimersByTime(1000));
    expect(audio.play).toHaveBeenCalledTimes(count);
  });
});
