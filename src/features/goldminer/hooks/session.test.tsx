import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fixtures from '@/features/dev-preview/goldminer-fixtures.json';
import { parseServerMessage, type GameSnapshot, type ServerMessage } from '../model/session';
import { useGoldMinerSession } from './session';

const transport = vi.hoisted(() => ({
    epoch: { current: 1 },
    status: 'connected',
    send: vi.fn((_message: unknown) => true),
    retry: vi.fn(),
    receive: undefined as undefined | ((message: ServerMessage, epoch: number) => void),
}));
vi.mock('@/features/game-core/hooks/useGameConnection', () => ({
    useGameConnection: (_url: string, receive: typeof transport.receive) => {
        transport.receive = receive;
        return { ...transport, close: vi.fn() };
    },
}));

const initial = () => parseServerMessage(JSON.stringify(fixtures.find(f => f.key === 'play-1')!.view)) as GameSnapshot;
const receive = (message: ServerMessage) => act(() => transport.receive?.(message, transport.epoch.current));
const mount = () => {
    const snapshot = initial();
    const session = renderHook(() => useGoldMinerSession(snapshot.roomID, snapshot.matchID));
    receive(snapshot);
    return { ...session, snapshot };
};
const commandResult = (snapshot: GameSnapshot, commandID: string, accepted: boolean): ServerMessage => ({
    schemaVersion: 2, type: 'COMMAND_RESULT', roomID: snapshot.roomID,
    matchID: snapshot.matchID, seq: snapshot.seq, commandID, accepted,
    message: accepted ? '' : '当前无法下钩',
});

beforeEach(() => {
    transport.epoch.current = 1;
    transport.status = 'connected';
    transport.send.mockReturnValue(true);
});
afterEach(() => { cleanup(); vi.useRealTimers(); });

describe('release confirmation and authoritative session', () => {
    it('keeps the preview across other miners and an ack arriving before the snapshot', () => {
        const { result, snapshot } = mount();
        act(() => { expect(result.current.submit('game_drop')).toBe(true); });
        const preview = result.current.awaitingDropView;
        const commandID = result.current.pending!.commandID;
        expect(preview).toBe(true);
        const other = structuredClone(snapshot);
        other.seq++;
        const otherID = other.roomData.playerOrder.find(id => id !== other.playerId)!;
        other.roomData.miners[otherID].hook.phase = 'extend';
        receive(other);
        expect(result.current.awaitingDropView).toEqual(preview);
        expect(result.current.pending?.commandID).toBe(commandID);
        receive(commandResult(other, commandID, true));
        expect(result.current.pending).toBeUndefined();
        expect(result.current.awaitingDropView).toEqual(preview);
        act(() => { expect(result.current.submit('game_drop')).toBe(false); });
        const confirmed = structuredClone(other);
        confirmed.seq++;
        confirmed.roomData.miners[confirmed.playerId].hook.phase = 'extend';
        receive(confirmed);
        expect(result.current.awaitingDropView).toBe(false);
        expect(snapshot.roomData.miners[snapshot.playerId].hook.phase).toBe('swing');
    });

    it('clears a rejected preview and allows another attempt', () => {
        const { result, snapshot } = mount();
        act(() => { result.current.submit('game_drop'); });
        receive(commandResult(snapshot, result.current.pending!.commandID, false));
        expect(result.current.awaitingDropView).toBe(false);
        expect(result.current.feedback).toBe('当前无法下钩');
        act(() => { expect(result.current.submit('game_drop')).toBe(true); });
        expect(result.current.awaitingDropView).toBe(true);
    });

    it('does not preview a failed send or duplicate command', () => {
        const { result } = mount();
        transport.send.mockReturnValueOnce(false);
        act(() => { expect(result.current.submit('game_drop')).toBe(false); });
        expect(result.current.awaitingDropView).toBe(false);
        act(() => { result.current.submit('game_drop'); });
        const preview = result.current.awaitingDropView;
        act(() => { expect(result.current.submit('game_drop')).toBe(false); });
        expect(result.current.awaitingDropView).toEqual(preview);
    });

    it('resynchronizes if an accepted release never receives its authoritative view', () => {
        vi.useFakeTimers();
        const { result, snapshot } = mount();
        act(() => { result.current.submit('game_drop'); });
        receive(commandResult(snapshot, result.current.pending!.commandID, true));
        expect(result.current.awaitingDropView).toBe(true);
        act(() => { vi.advanceTimersByTime(12000); });
        expect(result.current.awaitingDropView).toBe(false);
        expect(transport.retry).toHaveBeenCalledOnce();
        expect(result.current.feedback).toContain('状态同步超时');
    });

    it.each(['round', 'elimination', 'shop', 'disconnect', 'epoch'])(
        'clears the preview on %s', change => {
            const { result, rerender, snapshot } = mount();
            act(() => { result.current.submit('game_drop'); });
            const next = structuredClone(snapshot);
            next.seq++;
            if (change === 'round') next.roomData.round++;
            if (change === 'elimination') next.roomData.miners[next.playerId].eliminated = true;
            if (change === 'shop') next.roomData.gameStatus = 'shop';
            if (change === 'disconnect') transport.status = 'reconnecting';
            if (change === 'epoch') transport.epoch.current++;
            receive(next);
            rerender();
            expect(result.current.awaitingDropView).toBe(false);
        },
    );
});
