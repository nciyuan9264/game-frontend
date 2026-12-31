import { describe, expect, it } from 'vitest';
import fixture from '../../../../e2e/fixtures/cascadia-initial.json';
import { createClientCommand } from '@/features/game-core/model/realtime';
import { parseServerMessage } from './session';
describe('Cascadia authoritative wire format', () => {
  it('reads the actual plugin view and rejects invalid coordinates or scoring cards', () => {
    const message = parseServerMessage(JSON.stringify(fixture));
    expect(message?.type).toBe('ROOM_SYNC');
    if (message?.type !== 'ROOM_SYNC') throw new Error('missing engine view');
    expect(message.roomData.marketTiles).toHaveLength(4);
    expect(message.playerData[message.playerId].board).toHaveLength(3);
    const bad = structuredClone(fixture);
    bad.view.cascadia.roomData.cards.bear = 'Z';
    expect(parseServerMessage(JSON.stringify(bad))).toBeUndefined();
    const position = structuredClone(fixture);
    position.view.cascadia.playerData['preview-player'].board[0].rotation = 8;
    expect(parseServerMessage(JSON.stringify(position))).toBeUndefined();
  });
  it('sends a complete typed turn intent including zero coordinates', () => {
    const payload = { turnNumber: 1, tileIndex: 0, animalIndex: 0, q: 0, r: -1, rotation: 0, animalQ: 0, animalR: 0, discardAnimal: false, useNature: false };
    const command = createClientCommand('cascadia', 'm1', 'c1', 'game_commit_turn', payload);
    expect(command.payload).toEqual({ cascadia: { commitTurn: payload } });
    expect(command.matchID).toBe('m1');
    expect(command.commandID).toBe('c1');
  });
  it('rejects malformed inventory, occupied duplicate positions and missing players', () => {
    const invalidAnimal = structuredClone(fixture);
    invalidAnimal.view.cascadia.roomData.marketAnimals[0] = 'unknown';
    expect(parseServerMessage(JSON.stringify(invalidAnimal))).toBeUndefined();
    const invalidHabitat = structuredClone(fixture);
    invalidHabitat.view.cascadia.roomData.marketTiles[0].habitats[0] = 'unknown';
    expect(parseServerMessage(JSON.stringify(invalidHabitat))).toBeUndefined();
    const duplicate = structuredClone(fixture);
    const board = duplicate.view.cascadia.playerData['preview-player'].board;
    board[1].q = board[0].q; board[1].r = board[0].r;
    expect(parseServerMessage(JSON.stringify(duplicate))).toBeUndefined();
    const missingPlayer = structuredClone(fixture);
    missingPlayer.view.cascadia.roomData.playerOrder[0] = 'missing-player';
    expect(parseServerMessage(JSON.stringify(missingPlayer))).toBeUndefined();
  });
});
