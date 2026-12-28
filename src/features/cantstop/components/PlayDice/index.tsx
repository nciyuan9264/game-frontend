import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { DICE_ROLL_DURATION, DICE_ROLL_STAGGER, DICE_ROLL_STEP, diceRestPose, diceRollPose, drawDiceCube } from '@/components/GameUI/GameDice/cube';

type Props = { dice: number[]; rollNumber: number; turnKey: string; request: number; reduced: boolean; groups?: number[]; onLand: (index: number) => void };
const pips: Record<number, number[]> = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
export function PlayDice(props: Props) {
  const root = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), latest = useRef(props); latest.current = props;
  const frame = useRef(0), draw = useRef<(time: number) => void>(() => {}), [ready, setReady] = useState(false);
  const last = useRef({ turn: props.turnKey, count: props.rollNumber, request: props.request });
  const animation = useRef({ active: false, start: 0, before: props.rollNumber, landed: new Set<number>() });
  const wake = useCallback(() => { if (!frame.current && !document.hidden) frame.current = requestAnimationFrame(time => draw.current(time)); }, []);
  draw.current = time => {
    frame.current = 0; const el = canvas.current, owner = root.current, ctx = el?.getContext('2d'); if (!el || !owner || !ctx) return;
    const p = latest.current, a = animation.current, area = owner.getBoundingClientRect(); if (area.width < 10 || area.height < 10) return;
    const dpr = Math.min(devicePixelRatio || 1, 2), width = area.width + 24, height = area.height + 36;
    if (el.width !== Math.round(width * dpr) || el.height !== Math.round(height * dpr)) { el.width = Math.round(width * dpr); el.height = Math.round(height * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, width, height);
    for (const [index, node] of [...owner.querySelectorAll<HTMLElement>('[data-cs-die-index]')].entries()) {
      const b = node.getBoundingClientRect(), cx = b.left - area.left + b.width / 2 + 12, cy = b.top - area.top + b.height / 2 + 20;
      const t = Math.max(0, Math.min(1, (time - a.start - index * DICE_ROLL_STAGGER) / DICE_ROLL_STEP));
      const pose = a.active && !p.reduced ? diceRollPose(t, index) : diceRestPose(index), size = b.width * .92;
      ctx.save(); ctx.translate(cx, cy + size * .53); ctx.scale(1, .25);
      const shadow = ctx.createRadialGradient(0, 0, 1, 0, 0, size * .68); shadow.addColorStop(0, `rgba(55,67,44,${.19 - pose.lift * .004})`); shadow.addColorStop(1, 'rgba(55,67,44,0)');
      ctx.fillStyle = shadow; ctx.beginPath(); ctx.ellipse(0, 0, size * .68, size * .56, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      drawDiceCube(ctx, cx, cy - pose.lift, size * pose.scale, p.dice[index] || 0, pose.rx, pose.ry, pose.rz,
        { ink: '#44533d', pipEdge: '#26332255', edge: '#b8ac8a70' });
      if (a.active && t === 1 && !a.landed.has(index) && p.rollNumber > a.before && p.dice[index]) { a.landed.add(index); p.onLand(index); }
    }
    if (p.reduced || time - a.start >= DICE_ROLL_DURATION) a.active = false;
    owner.dataset.csDiceMotion = a.active ? 'rolling' : 'idle';
    if (a.active && !document.hidden) frame.current = requestAnimationFrame(now => draw.current(now));
  };
  useLayoutEffect(() => {
    const old = last.current, a = animation.current, changedTurn = old.turn !== props.turnKey;
    if (changedTurn) a.active = false;
    if (props.request !== old.request || !changedTurn && props.rollNumber > old.count && !a.active) {
      a.active = !props.reduced && !document.hidden; a.start = performance.now(); a.before = old.count; a.landed = new Set();
    }
    last.current = { turn: props.turnKey, count: props.rollNumber, request: props.request }; wake();
  }, [props.dice, props.rollNumber, props.turnKey, props.request, props.reduced, wake]);
  useEffect(() => {
    if (!canvas.current?.getContext('2d') || !root.current) return;
    setReady(true); const observer = new ResizeObserver(wake); observer.observe(root.current); wake();
    const visibility = () => { if (document.hidden) { cancelAnimationFrame(frame.current); frame.current = 0; animation.current.active = false; } else wake(); };
    document.addEventListener('visibilitychange', visibility);
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', visibility); cancelAnimationFrame(frame.current); frame.current = 0; };
  }, [wake]);
  return <div className="cs-play-dice" ref={root} data-cs-canvas-ready={ready} data-cs-dice-motion="idle" aria-label="四枚骰子">
    <canvas className="cs-dice-canvas" ref={canvas} aria-hidden="true" />
    {[0, 1, 2, 3].map(index => { const value = props.dice[index] || 0, group = props.groups?.indexOf(index);
      return <span key={index} className="cs-play-die" data-cs-pair={group == null || group < 0 ? undefined : group < 2 ? 'first' : 'second'}>
        <span className="cs-die" data-cs-die-index={index} role="img" aria-label={`骰子 ${String.fromCharCode(65 + index)}，${value ? `${value} 点` : '尚未掷出'}`}>
          <svg viewBox="0 0 30 30" aria-hidden="true">{(pips[value] || []).map(cell => <circle key={cell} cx={7 + cell % 3 * 8} cy={7 + Math.floor(cell / 3) * 8} r="2.6" />)}</svg>
        </span></span>;
    })}
  </div>;
}
