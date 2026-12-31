import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import type { RoomPlayer } from '@/api/generated/game-platform';
import { useHunaoEffects } from './Effects';
import type { RaceCue } from './presentation';

const pips: Record<number, number[]> = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const rotations: Record<number, [number, number]> = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] };
export function Die({ value, duration, reduced = false }: { value: number; duration?: number; reduced?: boolean }) {
  const [x, y] = rotations[value] ?? rotations[1];
  return <div className="hn-die-perspective"><motion.div className="hn-die-cube" data-die-value={value}
    initial={duration && !reduced ? { rotateX: x - 620, rotateY: y - 810, rotateZ: -25, y: -45, scale: .75 } : false}
    animate={{ rotateX: x, rotateY: y, rotateZ: 0, y: 0, scale: 1 }} transition={{ duration: duration && !reduced ? duration / 1000 : 0, ease: [.13, .7, .2, 1] }}>
    {[1, 2, 3, 4, 5, 6].map(face => <div className={`hn-die-face hn-die-face-${face}`} key={face} aria-hidden="true">{Array.from({ length: 9 }, (_, i) => <i className={pips[face].includes(i) ? 'hn-pip' : ''} key={i} />)}</div>)}
  </motion.div><span className="hn-die-shadow" /></div>;
}
export function DiceStage({ cue, duration, players, order, reduced }: { cue: RaceCue; duration: number; players: Record<string, RoomPlayer>; order: string[]; reduced: boolean }) {
  const [landed, setLanded] = useState(reduced), ref = useRef<HTMLDivElement>(null), effects = useHunaoEffects();
  useEffect(() => {
    const timer = window.setTimeout(() => { setLanded(true); if (ref.current) effects.burst({ element: ref.current, kind: 'power', color: '#a7bd48', count: 22 }); }, duration * .7);
    return () => clearTimeout(timer);
  }, [duration, effects]);
  const duel = cue.dice.length > 1;
  return <div className="hn-dice-stage" ref={ref} data-landed={landed} data-reroll={cue.reroll || undefined} role="status" aria-label={duel ? '对决掷骰结果' : landed ? `掷出 ${cue.dice[0].value} 点` : '骰子滚动中'}>
    <div className="hn-dice-halo" /><div className="hn-dice-heading"><span>{duel ? 'DUEL! · 两枚骰子，一场较量' : cue.reroll ? '再来一次。' : players[order[cue.dice[0].player]]?.displayName + '的回合'}</span><strong>{landed ? '就这个点数！' : '好运，转起来。'}</strong></div>
    <div className="hn-dice-pair">{cue.dice.map((die, i) => <div className="hn-dice-player" key={`${die.player}-${i}`}>
      <Die value={die.value} duration={duration * .75} reduced={reduced} /><span>{duel && players[order[die.player]]?.displayName}<b>{landed ? die.value : '…'}</b>{landed && '点'}</span>
    </div>)}</div>
  </div>;
}
