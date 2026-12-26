import { useEffect, useRef, useState } from 'react';
import type { GameSnapshot } from '../model/session';

/** Dismissal survives syncs; only a new turn or confirmed move can reopen. */
export function useOpponentWatch(data: GameSnapshot, enabled: boolean, blocked: boolean) {
  const [playerID, setPlayerID] = useState<string>();
  const seenTurn = useRef('');
  const seenAction = useRef<string>();
  const d = data.roomData;
  const opponentTurn = d.gameStatus === 'drafting' && d.currentPlayer !== data.playerId;
  const turnKey = opponentTurn ? `${data.matchID}:${d.round}:${d.turnNumber}:${d.currentPlayer}` : '';
  const action = d.lastAction?.round === d.round ? d.lastAction : undefined;
  const actionKey = action ? `${data.matchID}:${action.round}:${action.id}:${action.playerID}` : '';

  useEffect(() => {
    const initial = seenAction.current == null;
    const newAction = !initial && actionKey !== seenAction.current;
    seenAction.current = actionKey;
    if (!enabled || d.gameStatus !== 'drafting' || blocked) {
      seenTurn.current = turnKey;
      setPlayerID(undefined);
      return;
    }
    if (newAction && action && action.playerID !== data.playerId) {
      // A new currentPlayer may already be assigned when this move arrives.
      seenTurn.current = turnKey;
      setPlayerID(action.playerID);
    } else if (turnKey && turnKey !== seenTurn.current) {
      seenTurn.current = turnKey;
      setPlayerID(d.currentPlayer);
    }
  }, [enabled, blocked, turnKey, actionKey, action, d.gameStatus, d.currentPlayer, data.playerId]);

  useEffect(() => {
    if (!playerID || d.currentPlayer !== data.playerId) return;
    // Reveal the committed placement briefly before freeing the user's turn.
    const timer = setTimeout(() => setPlayerID(undefined), 1800);
    return () => clearTimeout(timer);
  }, [playerID, d.currentPlayer, data.playerId]);

  return { playerID, close: () => setPlayerID(undefined) };
}
