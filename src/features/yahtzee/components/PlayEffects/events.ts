import type { GameSnapshot } from '../../model/session';
export type ScoreEvent = {
  key: string; playerID: string; category: string; amount: number; from: number; to: number;
  tier: 'zero' | 'ordinary' | 'great' | 'yahtzee';
};
/** Only a new, authoritative score item can generate credit feedback. */
export function confirmedScore(before: GameSnapshot, after: GameSnapshot): ScoreEvent | undefined {
  if (before.roomID !== after.roomID || before.matchID !== after.matchID || after.seq <= before.seq) return;
  const changes = after.roomData.playerOrder.flatMap(playerID => {
    const previous = before.playerData[playerID], current = after.playerData[playerID];
    if (!previous || !current) return [];
    return Object.keys(current.scores).filter(category => previous.scores[category] === undefined)
      .map(category => ({ playerID, category, previous, current }));
  });
  if (changes.length !== 1) return;
  const { playerID, category, previous, current } = changes[0];
  const amount = current.summary.total - previous.summary.total;
  if (amount < 0) return;
  const jackpot = category === 'yahtzee' && current.scores[category] === 50 || current.summary.yahtzeeBonus > previous.summary.yahtzeeBonus;
  return { key: `${after.matchID}:${after.seq}:${playerID}:${category}`, playerID, category, amount,
    from: previous.summary.total, to: current.summary.total,
    tier: jackpot ? 'yahtzee' : amount === 0 ? 'zero' : amount >= 25 ? 'great' : 'ordinary' };
}
