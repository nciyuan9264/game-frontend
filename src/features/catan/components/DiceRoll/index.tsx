import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { diceRestPose, diceRollPose, drawDiceCube, DICE_ROLL_DURATION, DICE_ROLL_STAGGER, DICE_ROLL_STEP } from '@/components/GameUI/GameDice/cube';

export function DiceRoll({ dice, turnKey, rollKey, requestEpoch }: { dice: number[]; turnKey: string; rollKey: string; requestEpoch: number }) {
  const root = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef(dice); latest.current = dice;
  const animation = useRef({ start: 0, active: false }), last = useRef({ turnKey, rollKey, requestEpoch });
  const frame = useRef(0), draw = useRef<(now: number) => void>(() => {});
  const [ready, setReady] = useState(false);
  const [reduced, setReduced] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  const wake = useCallback(() => { if (!frame.current && !document.hidden) frame.current = requestAnimationFrame(time => draw.current(time)); }, []);
  draw.current = now => {
    frame.current = 0;
    const wrap = root.current, el = canvas.current, ctx = el?.getContext('2d'); if (!wrap || !el || !ctx) return;
    const bounds = wrap.getBoundingClientRect(), area = el.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (el.width !== Math.round(area.width * dpr) || el.height !== Math.round(area.height * dpr)) { el.width = Math.round(area.width * dpr); el.height = Math.round(area.height * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, area.width, area.height);
    const a = animation.current;
    [...wrap.querySelectorAll<HTMLElement>('[data-catan-die]')].forEach((slot, index) => {
      const box = slot.getBoundingClientRect(), progress = (now - a.start - index * DICE_ROLL_STAGGER) / DICE_ROLL_STEP;
      const pose = a.active && !reduced ? diceRollPose(progress, index) : diceRestPose(index);
      drawDiceCube(ctx, box.left - bounds.left + box.width / 2, box.top - bounds.top + box.height / 2 - pose.lift,
        box.width * .9 * pose.scale, latest.current[index], pose.rx, pose.ry, pose.rz, { ink: '#193230', pipEdge: '#0b24243d' });
    });
    if (now - a.start >= DICE_ROLL_DURATION || reduced) a.active = false;
    wrap.dataset.diceMotion = a.active ? 'rolling' : 'idle';
    if (a.active && !document.hidden) frame.current = requestAnimationFrame(time => draw.current(time));
  };
  useLayoutEffect(() => {
    if (turnKey !== last.current.turnKey) animation.current.active = false;
    if (requestEpoch !== last.current.requestEpoch || !animation.current.active && rollKey !== last.current.rollKey && dice.some(Boolean)) {
      animation.current = { start: performance.now(), active: !reduced };
    }
    last.current = { turnKey, rollKey, requestEpoch }; wake();
  }, [dice, turnKey, rollKey, requestEpoch, reduced, wake]);
  useEffect(() => {
    const preference = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const update = () => { setReduced(preference?.matches ?? false); }; preference?.addEventListener('change', update);
    if (!canvas.current?.getContext('2d') || !root.current) return () => preference?.removeEventListener('change', update);
    setReady(true); const observer = new ResizeObserver(wake); observer.observe(root.current); wake();
    const visibility = () => { if (document.hidden) { cancelAnimationFrame(frame.current); frame.current = 0; animation.current.active = false; } else wake(); };
    document.addEventListener('visibilitychange', visibility);
    return () => { preference?.removeEventListener('change', update); observer.disconnect(); document.removeEventListener('visibilitychange', visibility); cancelAnimationFrame(frame.current); frame.current = 0; };
  }, [wake]);
  const rolled = dice.every(value => value > 0);
  return <div className="ct-dice-roll" ref={root} data-canvas-ready={ready} data-dice-motion="idle" role="group"
    aria-label={rolled ? '骰子 ' + dice.join(' + ') + ' = ' + (dice[0] + dice[1]) : '骰子尚未掷出'}>
    <canvas ref={canvas} className="ct-dice-canvas" aria-hidden="true" />
    <div className="ct-dice-pair">{dice.map((value, index) => <span key={index} data-catan-die className="ct-die"
      role="img" aria-label={'骰子 ' + (index + 1) + '，' + (value ? value + ' 点' : '尚未掷出')}><b>{value || '?'}</b></span>)}</div>
    <div className="ct-dice-total"><small>{rolled ? '合计' : '骰子'}</small><output aria-live="polite">{rolled ? dice[0] + dice[1] : '待掷'}</output></div>
  </div>;
}
