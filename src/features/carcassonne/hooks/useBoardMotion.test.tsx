import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import states from '@/features/dev-preview/game-ui-states.json';
import { useBoardMotion } from './useBoardMotion';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); });
describe('painted Carcassonne motion clock', () => {
  it('zooms below placement scale and never zooms inward when the limit changes', () => {
    const view = states.carcassonne.find(value => value.key === 'turn_result')!.view.view.carcassonne;
    const input = { tiles: view.roomData.board, claims: view.roomData.claims, size: { width: 360, height: 280 }, fit: { x: 36, y: 36, scale: 1 }, minimumScale: .1 };
    const { result, rerender } = renderHook(props => useBoardMotion(props), { initialProps: input });
    act(() => result.current.zoom(.05)); expect(result.current.view.scale).toBe(.1);
    rerender({ ...input, minimumScale: .2 });
    act(() => result.current.zoom(.8)); expect(result.current.view.scale).toBe(.1);
    act(() => result.current.zoom(1.25)); expect(result.current.view.scale).toBe(.125);
  });
  it('hands control to the displayed camera before a pending animation update can move the touch point', () => {
    vi.useFakeTimers(); let id = 0; const callbacks = new Map<number, FrameRequestCallback>();
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => { callbacks.set(++id, callback); return id; });
    vi.stubGlobal('cancelAnimationFrame', (value: number) => callbacks.delete(value));
    const before = states.carcassonne.find(value => value.key === 'turn_result')!.view.view.carcassonne;
    const after = states.carcassonne.find(value => value.key === 'place_meeple')!.view.view.carcassonne;
    const props = (view: typeof before | typeof after, seq: number) => ({ tiles: view.roomData.board, claims: view.roomData.claims, observation: { matchID: 'test-match', seq, selfID: 'preview-player', currentPlayer: view.roomData.currentPlayer, actions: view.roomData.activityLog, live: true }, size: { width: 360, height: 280 }, fit: { x: 1000, y: 36, scale: 1 }, minimumScale: 0 });
    const { result, rerender } = renderHook(input => useBoardMotion(input), { initialProps: props(before, 1) }); rerender(props(after, 2));
    const displayed = result.current.view;
    act(() => { const [key, callback] = callbacks.entries().next().value!; callbacks.delete(key); callback(performance.now() + 1000); result.current.beginGesture(displayed); });
    expect(result.current.view).toEqual(displayed); expect(result.current.frame.active).toBeUndefined();
    act(() => result.current.endGesture());
  });
  it('preserves every arrival stage even with one second between rendered frames', () => {
    vi.useFakeTimers(); let id = 0, now = performance.now(); const callbacks = new Map<number, FrameRequestCallback>();
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => { callbacks.set(++id, callback); return id; });
    vi.stubGlobal('cancelAnimationFrame', (value: number) => callbacks.delete(value));
    const before = states.carcassonne.find(value => value.key === 'turn_result')!.view.view.carcassonne;
    const after = states.carcassonne.find(value => value.key === 'place_meeple')!.view.view.carcassonne;
    const props = (view: typeof before | typeof after, seq: number) => ({ tiles: view.roomData.board, claims: view.roomData.claims, observation: { matchID: 'test-match', seq, selfID: 'preview-player', currentPlayer: view.roomData.currentPlayer, actions: view.roomData.activityLog, live: true }, size: { width: 360, height: 280 }, fit: { x: 1000, y: 36, scale: 1 }, minimumScale: 0 });
    const { result, rerender } = renderHook(input => useBoardMotion(input), { initialProps: props(before, 1) });
    rerender(props(after, 2)); const samples: number[] = [], positions: number[] = [];
    for (let i = 0; i < 50 && result.current.frame.active; i++) {
      act(() => { const [key, callback] = callbacks.entries().next().value!; callbacks.delete(key); callback(now += 1000); });
      samples.push(result.current.appearance('tile', '-1,0').opacity); positions.push(result.current.view.x);
      if (i === 0) { expect(result.current.frame.elapsed).toBeLessThanOrEqual(48); expect(result.current.phase).toBe('camera'); }
    }
    expect(samples.filter(value => value > .05 && value < .95).length).toBeGreaterThan(5);
    expect(new Set(positions).size).toBeGreaterThan(8);
    expect(result.current.frame.active).toBeUndefined(); expect(result.current.view).toEqual({ x: -36, y: 36, scale: 1 });
  });
});
