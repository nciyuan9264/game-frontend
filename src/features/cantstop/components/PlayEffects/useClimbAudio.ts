import { useCallback, useEffect, useRef } from 'react';
import { playGameSound, preloadGameSounds, stopGameSound } from '@/components/GameUI/GameAudio';
import { DICE_ROLL_STEP } from '@/components/GameUI/GameDice/cube';
import type { GameSnapshot } from '../../model/session';
import { confirmedClimb } from './events';
import { CANTSTOP_SOUNDS, CLIMB_SOUNDS, ROLL_SOUNDS, soundForClimb } from './audio';

export function useClimbAudio(data: GameSnapshot) {
  const previous = useRef(data), latest = useRef(data); latest.current = data;
  const nextRollB = useRef(false), victoryPlayed = useRef(false);
  const rolling = useRef<{ key: string; confirmed: boolean; landed: boolean; startedAt: number }>();
  const landingTimeout = useRef<ReturnType<typeof setTimeout>>();
  const stopRoll = useCallback(() => {
    clearTimeout(landingTimeout.current);
    rolling.current = undefined;
    ROLL_SOUNDS.forEach(sound => stopGameSound(sound));
  }, []);
  const stopAudio = useCallback(() => {
    stopRoll();
    CLIMB_SOUNDS.forEach(sound => stopGameSound(sound));
    stopGameSound('cantstop-select');
  }, [stopRoll]);
  const startRoll = useCallback((key: string, confirmed: boolean) => {
    stopRoll();
    rolling.current = { key, confirmed, landed: false, startedAt: performance.now() };
    playGameSound(nextRollB.current ? 'cantstop-roll-b' : 'cantstop-roll-a');
    nextRollB.current = !nextRollB.current;
  }, [stopRoll]);
  const rollAudio = useCallback(() => {
    const room = latest.current.roomData;
    if (!document.hidden) startRoll(`${room.turnNumber}:${room.rollNumber + 1}`, false);
  }, [startRoll]);
  const landAudio = useCallback(() => {
    const roll = rolling.current;
    if (!roll?.confirmed || roll.landed || document.hidden) return;
    roll.landed = true;
    clearTimeout(landingTimeout.current);
    stopGameSound('cantstop-roll-a'); stopGameSound('cantstop-roll-b');
    playGameSound('cantstop-land');
  }, []);
  const selectAudio = useCallback(() => {
    if (!document.hidden) playGameSound('cantstop-select');
  }, []);
  useEffect(() => {
    preloadGameSounds(CANTSTOP_SOUNDS);
    return stopAudio;
  }, [stopAudio]);
  useEffect(() => {
    const before = previous.current;
    if (before.roomID !== data.roomID || before.matchID !== data.matchID) {
      previous.current = data;
      stopAudio(); nextRollB.current = false; victoryPlayed.current = false;
      return;
    }
    if (data.seq <= before.seq) return;
    previous.current = data;
    if (document.hidden) { stopAudio(); return; }
    const lastID = before.roomData.activityLog.at(-1)?.id ?? 0;
    const actions = data.roomData.activityLog.filter(action => action.id > lastID);
    const sameTurn = before.roomData.turnNumber === data.roomData.turnNumber;
    const consecutive = actions.every((action, index) => action.id === lastID + index + 1
      && action.playerID === before.roomData.currentPlayer
      && action.turnNumber === before.roomData.turnNumber);
    if (data.roomData.gameStatus === 'end') {
      if (before.roomData.gameStatus !== 'end') stopAudio();
      const bank = actions.length === 1 && actions[0].kind === 'bank';
      if (sameTurn && consecutive && bank && !victoryPlayed.current
        && before.roomData.gameStatus !== 'end' && data.result?.winnerID === data.playerId) {
        victoryPlayed.current = true;
        playGameSound('cantstop-victory');
      }
      return;
    }
    if (!sameTurn || !consecutive || actions.length > 2) { stopRoll(); return; }
    const roll = actions[0];
    const newRoll = roll?.kind === 'roll' && data.roomData.rollNumber === before.roomData.rollNumber + 1
      && roll.rollNumber === data.roomData.rollNumber
      && (actions.length === 1 || actions.length === 2 && actions[1].kind === 'bust'
        && actions[1].rollNumber === roll.rollNumber);
    if (newRoll && data.roomData.gameStatus !== 'bust') {
      const key = `${data.roomData.turnNumber}:${data.roomData.rollNumber}`;
      if (rolling.current?.key === key) rolling.current.confirmed = true;
      else startRoll(key, true);
      // The same timeline also works with reduced motion or an unavailable canvas.
      clearTimeout(landingTimeout.current);
      landingTimeout.current = setTimeout(landAudio, Math.max(0, DICE_ROLL_STEP - (performance.now() - rolling.current!.startedAt)));
    }
    const event = confirmedClimb(before, data);
    if (event) {
      stopRoll();
      CLIMB_SOUNDS.forEach(sound => stopGameSound(sound));
      playGameSound(soundForClimb(event));
    } else if (data.roomData.gameStatus === 'banked' || data.roomData.gameStatus === 'bust') stopRoll();
  }, [data, landAudio, startRoll, stopAudio, stopRoll]);
  useEffect(() => {
    const hide = () => { if (document.hidden) stopAudio(); };
    document.addEventListener('visibilitychange', hide);
    return () => document.removeEventListener('visibilitychange', hide);
  }, [stopAudio]);
  return { rollAudio, landAudio, selectAudio };
}
