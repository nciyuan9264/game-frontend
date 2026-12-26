import { describe, expect, it } from 'vitest';
import snapshots from '../../../dev-preview/yahtzee-fixtures.json';
import type { GameSnapshot } from '../../model/session';
import { confirmedScore } from './events';
const fixture = snapshots as unknown as { roll: GameSnapshot };
function before() { return structuredClone(fixture.roll); }
function credit(category = 'chance', score = 11, total = score) {
  const old = before(), next = structuredClone(old); next.seq += 1;
  next.playerData[next.playerId].scores[category] = score;
  next.playerData[next.playerId].summary = { ...next.playerData[next.playerId].summary, filled: 1, lower: score, total };
  return { old, next };
}
describe('authoritative score feedback', () => {
  it('does not celebrate a selection or an unchanged server frame', () => {
    const old = before(), next = structuredClone(old); next.seq += 1;
    expect(confirmedScore(old, next)).toBeUndefined();
  });
  it('credits only the new recorded category and confirmed total difference', () => {
    const { old, next } = credit();
    expect(confirmedScore(old, next)).toMatchObject({ category: 'chance', amount: 11, from: 0, to: 11, tier: 'ordinary' });
  });
  it('records a zero score without inventing a positive gain', () => {
    const { old, next } = credit('full-house', 0); expect(confirmedScore(old, next)?.tier).toBe('zero');
  });
  it('uses actual Yahtzee and bonus totals rather than a hardcoded 50', () => {
    const { old, next } = credit('large-straight', 40, 140); next.playerData[next.playerId].summary.yahtzeeBonus = 100;
    expect(confirmedScore(old, next)).toMatchObject({ amount: 140, tier: 'yahtzee' });
  });
  it('ignores duplicates, earlier frames and a different match', () => {
    const { old, next } = credit(); expect(confirmedScore(next, next)).toBeUndefined(); expect(confirmedScore(next, old)).toBeUndefined();
    next.matchID = 'another-match'; expect(confirmedScore(old, next)).toBeUndefined();
  });
  it('does not replay a bulk history synchronization as one celebration', () => {
    const { old, next } = credit(); next.playerData[next.playerId].scores.ones = 2;
    expect(confirmedScore(old, next)).toBeUndefined();
  });
});
