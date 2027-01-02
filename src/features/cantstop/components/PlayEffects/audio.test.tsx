import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import states from '../../../dev-preview/game-ui-states.json';
import { parseServerMessage, type GameSnapshot } from '../../model/session';
import { CANTSTOP_SOUNDS } from './audio';
import { useClimbAudio } from './useClimbAudio';

const audio = vi.hoisted(() => ({ play: vi.fn(), preload: vi.fn(), stop: vi.fn() }));
vi.mock('@/components/GameUI/GameAudio', () => ({ playGameSound: audio.play, preloadGameSounds: audio.preload, stopGameSound: audio.stop }));
const fixtures = states as unknown as Record<string, { phase: string; view: object }[]>;
const snapshot = (phase: string) => parseServerMessage(JSON.stringify(fixtures.cantstop.find(state => state.phase === phase)!.view)) as GameSnapshot;
const mount = (data: GameSnapshot) => renderHook(({ value }) => useClimbAudio(value), { initialProps: { value: data } });
const sounds = () => audio.play.mock.calls.map(([sound]) => sound);
function append(data: GameSnapshot, kind: 'roll' | 'bank' | 'bust', gain = 0) {
  const entry = { id: (data.roomData.activityLog.at(-1)?.id ?? 0) + 1, kind, gain,
    playerID: data.roomData.currentPlayer, turnNumber: data.roomData.turnNumber, rollNumber: data.roomData.rollNumber, columns: [], automatic: false };
  data.roomData.activityLog.push(entry); data.roomData.lastAction = entry;
}
function rolled(before: GameSnapshot) {
  const after = structuredClone(before); after.seq += 1; after.roomData.rollNumber += 1;
  after.roomData.gameStatus = 'choose'; after.roomData.dice = [3, 2, 2, 1]; append(after, 'roll'); return after;
}
function banked(before: GameSnapshot, claim = false) {
  const after = structuredClone(before); after.seq += 1; append(after, 'bank', 2);
  after.roomData.gameStatus = 'banked'; after.roomData.runners = {}; after.roomData.dice = [];
  after.playerData[before.playerId].savedProgress = { ...before.roomData.runners };
  if (claim) after.roomData.claimedBy[3] = before.playerId;
  return after;
}
beforeEach(() => {
  vi.useFakeTimers(); vi.spyOn(performance, 'now').mockImplementation(() => Date.now());
  Object.defineProperty(document, 'hidden', { configurable: true, value: false });
});
afterEach(() => { cleanup(); vi.useRealTimers(); Object.defineProperty(document, 'hidden', { configurable: true, value: false }); });

describe('Can’t Stop audio follows gameplay', () => {
  it('preloads the nine cues without replaying an initial snapshot', () => {
    mount(snapshot('decide')); expect(audio.preload).toHaveBeenCalledWith(CANTSTOP_SOUNDS); expect(sounds()).toEqual([]);
  });
  it('starts accepted local rolls immediately and lands once after authority confirms', () => {
    const before = snapshot('roll'), hook = mount(before);
    act(() => hook.result.current.rollAudio()); act(() => hook.result.current.landAudio());
    expect(sounds()).toEqual(['cantstop-roll-a']);
    hook.rerender({ value: rolled(before) });
    act(() => { hook.result.current.landAudio(); hook.result.current.landAudio(); vi.advanceTimersByTime(1000); });
    expect(sounds()).toEqual(['cantstop-roll-a', 'cantstop-land']);
    act(() => hook.result.current.rollAudio()); expect(sounds().at(-1)).toBe('cantstop-roll-b');
  });
  it('does not fabricate a landing or success for a rejected roll', () => {
    const hook = mount(snapshot('roll')); act(() => hook.result.current.rollAudio());
    act(() => { vi.advanceTimersByTime(2000); hook.result.current.landAudio(); });
    expect(sounds()).toEqual(['cantstop-roll-a']);
  });
  it('plays remote rolls and uses the same landing timeline without animation', () => {
    const before = snapshot('roll'); before.roomData.currentPlayer = before.roomData.playerOrder.find(id => id !== before.playerId)!;
    const hook = mount(before); hook.rerender({ value: rolled(before) });
    expect(sounds()).toEqual(['cantstop-roll-a']); act(() => vi.advanceTimersByTime(709));
    expect(sounds()).toHaveLength(1); act(() => vi.advanceTimersByTime(1)); expect(sounds().at(-1)).toBe('cantstop-land');
  });
  it('plays an advance only after runner positions and a new record arrive', () => {
    const before = snapshot('choose'), hook = mount(before), after = snapshot('decide'); after.seq += 1;
    const unchanged = structuredClone(before); unchanged.seq += 1; hook.rerender({ value: unchanged });
    expect(sounds()).toEqual([]); after.seq += 1; hook.rerender({ value: after });
    expect(sounds()).toEqual(['cantstop-advance']);
  });
  it.each([false, true])('distinguishes ordinary banking from actual ownership (claim=%s)', claim => {
    const before = snapshot('decide'), hook = mount(before); hook.rerender({ value: banked(before, claim) });
    expect(sounds()).toEqual([claim ? 'cantstop-summit' : 'cantstop-bank']);
  });
  it('treats the engine roll+bust pair as one sound and cancels landing', () => {
    const before = snapshot('decide'), hook = mount(before); act(() => hook.result.current.rollAudio());
    const after = rolled(before); append(after, 'bust', -2); after.roomData.gameStatus = 'bust'; after.roomData.lostGain = 2; after.roomData.runners = {};
    hook.rerender({ value: after }); act(() => vi.advanceTimersByTime(2000));
    expect(sounds()).toEqual(['cantstop-roll-a', 'cantstop-bust']);
    expect(audio.stop).toHaveBeenCalledWith('cantstop-roll-a');
  });
  it('ignores duplicates and older frames without poisoning the next comparison', () => {
    const before = snapshot('decide'), hook = mount(before), after = banked(before);
    hook.rerender({ value: after }); hook.rerender({ value: structuredClone(after) }); hook.rerender({ value: before });
    const refreshed = structuredClone(after); refreshed.seq += 1; hook.rerender({ value: refreshed }); expect(sounds()).toEqual(['cantstop-bank']);
  });
  it('does not replay bulk history, different matches or missing action records', () => {
    const before = snapshot('decide'), hook = mount(before), bulk = snapshot('banked'); bulk.seq += 1;
    hook.rerender({ value: bulk });
    const other = banked(bulk); other.matchID = 'another-match'; hook.rerender({ value: other });
    const roll = rolled(other); roll.roomData.activityLog = []; roll.roomData.lastAction = undefined; hook.rerender({ value: roll });
    expect(sounds()).toEqual([]);
  });
  it.each([true, false])('plays a final victory once for the local winner only (self=%s)', self => {
    const before = snapshot('decide'), hook = mount(before), after = banked(before, true);
    after.roomData.gameStatus = 'end'; after.result = { ...snapshot('end').result!, winnerID: self ? before.playerId : 'peer' };
    hook.rerender({ value: after }); const refreshed = structuredClone(after); refreshed.seq += 1; hook.rerender({ value: refreshed });
    expect(sounds()).toEqual(self ? ['cantstop-victory'] : []);
  });
  it('does not celebrate an initial end screen or a bulk restored victory', () => {
    const before = snapshot('end'); before.result!.winnerID = before.playerId; mount(before); expect(sounds()).toEqual([]);
    const start = snapshot('decide'), hook = mount(start), bulk = snapshot('end'); bulk.seq += 1; bulk.result!.winnerID = start.playerId;
    hook.rerender({ value: bulk }); expect(sounds()).toEqual([]);
  });
  it('stops audio and timers while hidden and consumes hidden events without replay', () => {
    const before = snapshot('roll'), hook = mount(before); hook.rerender({ value: rolled(before) });
    act(() => { Object.defineProperty(document, 'hidden', { configurable: true, value: true }); document.dispatchEvent(new Event('visibilitychange')); vi.advanceTimersByTime(2000); hook.result.current.selectAudio(); });
    expect(sounds()).toEqual(['cantstop-roll-a']);
    const after = banked(rolled(before)); hook.rerender({ value: after });
    Object.defineProperty(document, 'hidden', { configurable: true, value: false }); hook.rerender({ value: structuredClone(after) });
    expect(sounds()).toEqual(['cantstop-roll-a']); expect(audio.stop).toHaveBeenCalledWith('cantstop-bank');
  });
  it('cleans up pending landing on unmount and on a new turn', () => {
    const before = snapshot('roll'), hook = mount(before); hook.rerender({ value: rolled(before) });
    const next = rolled(before); next.seq += 1; next.roomData.turnNumber += 1; hook.rerender({ value: next });
    act(() => vi.advanceTimersByTime(2000)); expect(sounds()).toEqual(['cantstop-roll-a']);
    hook.unmount(); expect(audio.stop).toHaveBeenCalledWith('cantstop-victory');
  });
});
