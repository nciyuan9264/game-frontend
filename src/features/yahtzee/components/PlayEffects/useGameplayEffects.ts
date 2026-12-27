import { useCallback, useEffect, useRef, useState } from 'react';
import { playGameSound, preloadGameSounds, stopGameSound } from '@/components/GameUI/GameAudio';
import type { GameSnapshot } from '../../model/session';
import type { ParticleApi, Point } from './Particles';
import { confirmedScore, type ScoreEvent } from './events';
import { ROLL_SOUNDS, SCORE_SOUNDS, YAHTZEE_SOUNDS, soundForScore } from './audio';

export function useGameplayEffects(data: GameSnapshot, reduced: boolean) {
  const root = useRef<HTMLDivElement>(null), particles = useRef<ParticleApi>(null);
  const previous = useRef(data);
  const [moment, setMoment] = useState<ScoreEvent>();
  const timeout = useRef<ReturnType<typeof setTimeout>>();
  const landingTimeout = useRef<ReturnType<typeof setTimeout>>();
  const latest = useRef(data); latest.current = data;
  const nextRollB = useRef(false), victoryPlayed = useRef(false);
  const rolling = useRef<{ key: string; confirmed: boolean; landed: boolean; startedAt: number }>();
  const stopPhysical = useCallback(() => {
    clearTimeout(landingTimeout.current);
    rolling.current = undefined;
    ROLL_SOUNDS.forEach(stopGameSound);
  }, []);
  const stopAudio = useCallback(() => {
    stopPhysical();
    SCORE_SOUNDS.forEach(stopGameSound);
    stopGameSound('yahtzee-hold');
  }, [stopPhysical]);
  const startRoll = useCallback((key: string, confirmed: boolean) => {
    stopPhysical();
    rolling.current = { key, confirmed, landed: false, startedAt: performance.now() };
    playGameSound(nextRollB.current ? 'yahtzee-roll-b' : 'yahtzee-roll-a');
    nextRollB.current = !nextRollB.current;
  }, [stopPhysical]);
  const rollAudio = useCallback(() => {
    const room = latest.current.roomData;
    if (!document.hidden) startRoll(`${room.turnNumber}:${room.rollCount + 1}`, false);
  }, [startRoll]);
  const landAudio = useCallback(() => {
    const roll = rolling.current;
    if (!roll?.confirmed || roll.landed || document.hidden) return;
    roll.landed = true;
    clearTimeout(landingTimeout.current);
    stopGameSound('yahtzee-roll-a'); stopGameSound('yahtzee-roll-b');
    playGameSound('yahtzee-land');
  }, []);
  const reducedLand = useCallback(() => {
    const roll = rolling.current;
    if (!roll?.confirmed || roll.landed) return;
    clearTimeout(landingTimeout.current);
    landingTimeout.current = setTimeout(landAudio, Math.max(0, 800 - (performance.now() - roll.startedAt)));
  }, [landAudio]);
  useEffect(() => {
    preloadGameSounds(YAHTZEE_SOUNDS);
    return stopAudio;
  }, [stopAudio]);
  useEffect(() => { if (reduced) reducedLand(); }, [reduced, reducedLand]);
  const anchor = useCallback((selector: string, fx = .5, fy = .5): Point | undefined => {
    const owner = root.current, node = Array.from(owner?.querySelectorAll(selector) ?? []).find(element => {
      const box = element.getBoundingClientRect();
      return box.width > 0 && box.height > 0;
    });
    if (!owner || !node) return;
    const area = owner.getBoundingClientRect(), box = node.getBoundingClientRect();
    const point = { x: box.left - area.left + box.width * fx, y: box.top - area.top + box.height * fy };
    return point.x >= 0 && point.x <= area.width && point.y >= 0 && point.y <= area.height ? point : undefined;
  }, []);
  const burstDie = useCallback((index: number, kind: 'lock' | 'land') => {
    const point = anchor(`[data-die-index="${index}"]`); if (point) particles.current?.burst(point, kind);
  }, [anchor]);
  const select = useCallback((category: string) => {
    const point = anchor(`[data-yz-category="${category}"]`, .84, .5); if (point) particles.current?.burst(point, 'select');
  }, [anchor]);
  useEffect(() => {
    const before = previous.current;
    if (before.roomID !== data.roomID || before.matchID !== data.matchID) {
      previous.current = data;
      stopAudio(); victoryPlayed.current = false;
      clearTimeout(timeout.current); setMoment(undefined); particles.current?.clear(); return;
    }
    if (data.seq <= before.seq) return;
    previous.current = data;
    if (document.hidden) { stopAudio(); return; }
    if (data.roomData.gameStatus === 'end') {
      if (before.roomData.gameStatus !== 'end') stopAudio();
      if (before.roomData.gameStatus === 'play' && !victoryPlayed.current && data.result?.winnerIDs.includes(data.playerId)) {
        victoryPlayed.current = true;
        playGameSound('yahtzee-victory');
      }
      return;
    }
    if (data.roomData.gameStatus !== 'play' || before.roomData.turnNumber !== data.roomData.turnNumber) stopPhysical();
    const freshActions = data.roomData.activityLog.filter(action => action.id > (before.roomData.activityLog.at(-1)?.id ?? 0));
    const newRoll = before.roomData.turnNumber === data.roomData.turnNumber
      && data.roomData.rollCount === before.roomData.rollCount + 1 && freshActions.length <= 1;
    if (newRoll) {
      const key = `${data.roomData.turnNumber}:${data.roomData.rollCount}`;
      if (rolling.current?.key === key) rolling.current.confirmed = true;
      else startRoll(key, true);
      if (reduced) reducedLand();
    } else if (freshActions.length > 1) stopPhysical();
    data.roomData.held.forEach((held, index) => {
      if (held && !before.roomData.held[index] && before.roomData.turnNumber === data.roomData.turnNumber) burstDie(index, 'lock');
    });
    const event = confirmedScore(before, data);
    if (!event || data.roomData.gameStatus === 'end') return;
    stopPhysical();
    const sound = soundForScore(event);
    if (sound) { SCORE_SOUNDS.forEach(stopGameSound); playGameSound(sound); }
    setMoment(event);
    const from = anchor(`[data-yz-category="${event.category}"]`, .75),
      to = anchor(`[data-yz-player="${event.playerID}"] .yz-player-score`, .4);
    if (from && to) particles.current?.score(from, to, event.amount, event.tier === 'great' || event.tier === 'yahtzee');
    if (event.tier === 'great' || event.tier === 'yahtzee') {
      const point = anchor('.yz-dice-pane'); if (point) particles.current?.burst(point, event.tier);
    }
    clearTimeout(timeout.current);
    timeout.current = setTimeout(() => setMoment(undefined), reduced ? 900 : event.tier === 'yahtzee' ? 2200 : event.tier === 'great' ? 1700 : 1300);
  }, [anchor, burstDie, data, reduced, reducedLand, startRoll, stopAudio, stopPhysical]);
  useEffect(() => {
    const hide = () => { if (document.hidden) { stopAudio(); clearTimeout(timeout.current); setMoment(undefined); particles.current?.clear(); } };
    document.addEventListener('visibilitychange', hide);
    return () => { document.removeEventListener('visibilitychange', hide); clearTimeout(timeout.current); };
  }, [stopAudio]);
  return { root, particles, moment, select, rollAudio, onLand: (index: number) => { burstDie(index, 'land'); landAudio(); } };
}
