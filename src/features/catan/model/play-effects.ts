import type { GameSnapshot } from './session';

export interface CatanPlayEffect {
  key: string;
  roads: number[];
  buildings: number[];
  resources: number[];
  scores: Record<string, number>;
  rollTotal?: number;
  robberFrom?: number;
  purchasedCard?: number;
}

/** Feedback describes a single new server event, never an initial or replayed board. */
export function confirmedPlayEffect(before: GameSnapshot, after: GameSnapshot): CatanPlayEffect | undefined {
  if (before.matchID !== after.matchID || before.roomID !== after.roomID || after.seq <= before.seq || after.roomData.gameStatus === 'end') return;
  const last = before.roomData.activityLog.at(-1)?.id ?? 0;
  const fresh = after.roomData.activityLog.filter(action => action.id > last);
  if (fresh.length !== 1 || fresh[0].id !== last + 1) return;
  const action = fresh[0], d = after.roomData;
  const effect: CatanPlayEffect = {
    key: after.matchID + ':' + action.id,
    roads: d.board.edges.filter(edge => edge.owner && edge.owner === action.playerID && before.roomData.board.edges[edge.id]?.owner !== edge.owner).map(edge => edge.id),
    buildings: d.board.vertices.filter(vertex => vertex.owner && vertex.owner === action.playerID && (before.roomData.board.vertices[vertex.id]?.owner !== vertex.owner || before.roomData.board.vertices[vertex.id]?.level !== vertex.level)).map(vertex => vertex.id),
    resources: after.self!.resources.map((value, resource) => value - before.self!.resources[resource]),
    scores: Object.fromEntries(d.playerOrder.flatMap(id => {
      const delta = (after.playerData[id]?.score ?? 0) - (before.playerData[id]?.score ?? 0);
      return delta > 0 ? [[id, delta]] : [];
    })),
  };
  if (action.kind === 'roll') effect.rollTotal = d.dice[0] + d.dice[1];
  if (d.robber !== before.roomData.robber) effect.robberFrom = before.roomData.robber;
  if (action.kind === 'buy_development' && action.playerID === after.playerId) {
    const card = after.self!.newDevelopment.findIndex((count, kind) => count > before.self!.newDevelopment[kind]);
    if (card >= 0) effect.purchasedCard = card;
  }
  return effect.roads.length || effect.buildings.length || effect.resources.some(Boolean) || Object.keys(effect.scores).length || effect.rollTotal != null || effect.robberFrom != null || effect.purchasedCard != null ? effect : undefined;
}
