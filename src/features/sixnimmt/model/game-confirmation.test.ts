import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseServerMessage, type GameSnapshot, type PendingCommand } from './session';
import { confirmsCommand } from './selectors';
const frame = JSON.parse(readFileSync('src/features/dev-preview/game-ui-states.json', 'utf8')).sixnimmt.find((state: { key: string }) => state.key === 'selecting').view;
function before(): GameSnapshot { const value = parseServerMessage(JSON.stringify(structuredClone(frame))) as GameSnapshot; value.roomData.lastResolution = undefined; value.playerData[value.playerId].locked = false; value.privateData.lockedCard = undefined; return value; }
function command(data: GameSnapshot, type: PendingCommand['type'], payload: Record<string, unknown>): PendingCommand { return { before: data, type, payload, commandID: 'own-command', epoch: 1 }; }
describe('Six Nimmt own-command confirmation', () => {
  it('does not accept a lock merely because another player updates the snapshot', () => {
    const data = before(), next = structuredClone(data); next.seq++; next.playerData[next.roomData.playerOrder.find(id => id !== data.playerId)!].locked = true;
    expect(confirmsCommand(command(data, 'game_lock_card', { card: 55 }), next)).toBe(false);
    next.privateData.lockedCard = 55; next.playerData[data.playerId].locked = true;
    expect(confirmsCommand(command(data, 'game_lock_card', { card: 55 }), next)).toBe(true);
  });
  it('accepts a fast reveal only when its public selection belongs to this turn and command', () => {
    const data = before(), next = structuredClone(data); next.seq++; next.roomData.gameStatus = 'revealing';
    next.roomData.lastResolution = { resolutionID: 'reveal', roundNo: data.roomData.roundNo, turnNo: data.roomData.turnNo, rowsBefore: data.roomData.rows, rowsAfter: data.roomData.rows, selections: [{ playerID: data.playerId, card: 55 }], placements: [], complete: false };
    expect(confirmsCommand(command(data, 'game_lock_card', { card: 55 }), next)).toBe(true);
    next.roomData.lastResolution.turnNo--; expect(confirmsCommand(command(data, 'game_lock_card', { card: 55 }), next)).toBe(false);
  });
  it('does not treat a reveal or peer update as a successful unlock', () => {
    const data = before(); data.privateData.lockedCard = 55; data.playerData[data.playerId].locked = true;
    const next = structuredClone(data); next.seq++; expect(confirmsCommand(command(data, 'game_unlock_card', {}), next)).toBe(false);
    next.privateData.lockedCard = undefined; next.playerData[data.playerId].locked = false; next.roomData.gameStatus = 'revealing';
    expect(confirmsCommand(command(data, 'game_unlock_card', {}), next)).toBe(false); next.roomData.gameStatus = 'selecting';
    expect(confirmsCommand(command(data, 'game_unlock_card', {}), next)).toBe(true);
  });
  it('requires the exact human card, row and resolution when confirming a row choice', () => {
    const data = before(); data.roomData.gameStatus = 'chooseRow'; data.roomData.pendingChoice = { playerID: data.playerId, card: 7, rowPenalties: [8, 3, 3, 2] };
    data.roomData.lastResolution = { resolutionID: 'choice', roundNo: data.roomData.roundNo, turnNo: data.roomData.turnNo, rowsBefore: data.roomData.rows, rowsAfter: data.roomData.rows, selections: [{ playerID: data.playerId, card: 7 }], placements: [], complete: false };
    const next = structuredClone(data); next.seq++; expect(confirmsCommand(command(data, 'game_choose_row', { rowIndex: 3 }), next)).toBe(false);
    next.roomData.lastResolution!.placements.push({ playerID: data.playerId, card: 7, rowIndex: 2, kind: 'low', penalty: 3, collectedCards: [] });
    expect(confirmsCommand(command(data, 'game_choose_row', { rowIndex: 3 }), next)).toBe(false); next.roomData.lastResolution!.placements[0].rowIndex = 3;
    expect(confirmsCommand(command(data, 'game_choose_row', { rowIndex: 3 }), next)).toBe(true);
  });
});
