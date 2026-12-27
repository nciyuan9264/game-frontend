import { useEffect, useRef, useState } from 'react';
import type { GameSnapshot } from '../model/session';

/** Dismissal survives syncs; only a new turn or confirmed move can reopen. */
export function useOpponentWatch(data: GameSnapshot, enabled: boolean, blocked: boolean) {
  const [playerID, setPlayerID] = useState<string>();
  const seenTurn = useRef('');
  const seenAction = useRef<string>();
  const wasEnabled = useRef(enabled), activation = useRef(false);
  const d = data.roomData;
  const opponentTurn = d.gameStatus === 'drafting' && d.currentPlayer !== data.playerId;
  const turnKey = opponentTurn ? `${data.matchID}:${d.round}:${d.turnNumber}:${d.currentPlayer}` : '';
  const action = d.lastAction?.round === d.round ? d.lastAction : undefined;
  const actionKey = action ? `${data.matchID}:${action.round}:${action.id}:${action.playerID}` : '';

  useEffect(() => {
    if (enabled && !wasEnabled.current) activation.current = true;
    wasEnabled.current = enabled;
    const initial = seenAction.current == null;
    const newAction = !initial && actionKey !== seenAction.current;
    seenAction.current = actionKey;
    if (!enabled || d.gameStatus !== 'drafting' || blocked) {
      if (!enabled || d.gameStatus !== 'drafting') activation.current = false;
      seenTurn.current = turnKey;
      setPlayerID(undefined);
      return;
    }
    if (activation.current && opponentTurn) {
      activation.current = false;
      seenTurn.current = turnKey;
      setPlayerID(d.currentPlayer);
    } else if (newAction && action && action.playerID !== data.playerId) {
      // A new currentPlayer may already be assigned when this move arrives.
      seenTurn.current = turnKey;
      setPlayerID(action.playerID);
    } else if (turnKey && turnKey !== seenTurn.current) {
      seenTurn.current = turnKey;
      setPlayerID(d.currentPlayer);
    }
  }, [enabled, blocked, turnKey, actionKey, action, d.gameStatus, d.currentPlayer, data.playerId, opponentTurn]);

  useEffect(() => {
    if (!playerID || d.currentPlayer !== data.playerId) return;
    // Reveal the committed placement briefly before freeing the user's turn.
    const timer = setTimeout(() => setPlayerID(undefined), 1800);
    return () => clearTimeout(timer);
  }, [playerID, d.currentPlayer, data.playerId]);

  const activated = enabled && !blocked && activation.current && opponentTurn ? d.currentPlayer : undefined;
  return { playerID: activated ?? playerID, close: () => setPlayerID(undefined) };
}
