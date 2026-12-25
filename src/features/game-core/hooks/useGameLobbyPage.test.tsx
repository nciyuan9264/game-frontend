import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useGameLobbyPage } from './useGameLobbyPage';

describe('useGameLobbyPage', () => {
  beforeEach(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
    });
  });

  it('creates with the current draft and enters the result', async () => {
    const createRoom = vi.fn().mockResolvedValue({ roomID: 'room-1' });
    const enterCreated = vi.fn();
    const hook = renderHook(() => useGameLobbyPage({
      initialDraft: { visibility: 'public' },
      createRoom,
      enterCreated,
      enterRoom: vi.fn(),
    }));

    await act(async () => {
      await hook.result.current.create();
    });

    expect(createRoom).toHaveBeenCalledWith(
      { visibility: 'public' },
      expect.any(AbortSignal),
    );
    expect(enterCreated).toHaveBeenCalledWith({ roomID: 'room-1' });
  });

  it('clears stale room lookup when the code changes', async () => {
    const room = { roomID: 'room-2', allowed: true };
    const enterRoom = vi.fn();
    const hook = renderHook(() => useGameLobbyPage({
      initialDraft: {},
      createRoom: vi.fn(),
      enterCreated: vi.fn(),
      lookupRoom: vi.fn().mockResolvedValue(room),
      enterRoom,
      canEnter: value => value.allowed,
    }));

    act(() => hook.result.current.setCode(' room-2 '));
    await act(async () => {
      await hook.result.current.find();
    });
    expect(hook.result.current.foundRoom).toEqual(room);
    expect(hook.result.current.enterFound()).toBe(true);
    expect(enterRoom).toHaveBeenCalledWith(room);

    act(() => hook.result.current.setCode('room-3'));
    expect(hook.result.current.foundRoom).toBeUndefined();
  });

  it('ignores a late lookup result after the room code changes', async () => {
    let resolve!: (room: { roomID: string }) => void;
    const response = new Promise<{ roomID: string }>(done => { resolve = done; });
    const hook = renderHook(() => useGameLobbyPage({ initialDraft: {}, createRoom: vi.fn(), enterCreated: vi.fn(),
      enterRoom: vi.fn(), lookupRoom: vi.fn(() => response) }));
    act(() => hook.result.current.setCode('old-room'));
    let lookup!: Promise<unknown>;
    act(() => { lookup = hook.result.current.find(); });
    act(() => hook.result.current.setCode('new-room'));
    await act(async () => { resolve({ roomID: 'old-room' }); await lookup; });
    expect(hook.result.current.code).toBe('new-room');
    expect(hook.result.current.foundRoom).toBeUndefined();
    expect(hook.result.current.action.pending).toBe(false);
    expect(hook.result.current.enterFound()).toBe(false);
  });

  it('cancels a pending lookup and ignores a later response', async () => {
    let resolve!: (room: { roomID: string }) => void;
    const response = new Promise<{ roomID: string }>(done => { resolve = done; });
    const hook = renderHook(() => useGameLobbyPage({ initialDraft: {}, createRoom: vi.fn(), enterCreated: vi.fn(),
      enterRoom: vi.fn(), lookupRoom: vi.fn(() => response) }));
    act(() => { hook.result.current.setCode('room'); hook.result.current.open('join'); });
    let lookup!: Promise<unknown>;
    act(() => { lookup = hook.result.current.find(); });
    act(() => hook.result.current.closeLookup());
    expect(hook.result.current.panel).toBeUndefined();
    await act(async () => { resolve({ roomID: 'room' }); await lookup; });
    expect(hook.result.current.foundRoom).toBeUndefined();
    expect(hook.result.current.action.pending).toBe(false);
  });
});
