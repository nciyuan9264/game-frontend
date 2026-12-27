import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Check, LockKeyhole } from 'lucide-react';
import { DiceFace } from '../Dice';
import { drawDiceCube } from './cube';

type Props = {
  dice: number[]; held: boolean[]; rollCount: number; turnKey: string; requestEpoch: number;
  disabled: boolean; settled: boolean; reduced: boolean; onHold: (index: number) => void;
  onLand: (index: number) => void;
};
const ROLL_TIME = 930;
export function PlayDice(props: Props) {
  const root = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef(props); latest.current = props;
  const frame = useRef(0), draw = useRef<(now: number) => void>(() => {});
  const last = useRef({ turn: props.turnKey, count: props.rollCount, request: props.requestEpoch, held: [...props.held] });
  const animation = useRef({ start: 0, active: false, baseline: [...props.held], landed: new Set<number>(), pulses: [0, 0, 0, 0, 0] });
  const [ready, setReady] = useState(false);
  const wake = useCallback(() => { if (!frame.current && !document.hidden) frame.current = requestAnimationFrame(time => draw.current(time)); }, []);
  draw.current = now => {
    frame.current = 0;
    const el = canvas.current, wrap = root.current, context = el?.getContext('2d');
    if (!el || !wrap || !context) return;
    const p = latest.current, a = animation.current, bounds = wrap.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2), width = bounds.width + 24, height = bounds.height + 40;
    if (el.width !== Math.round(width * dpr) || el.height !== Math.round(height * dpr)) { el.width = Math.round(width * dpr); el.height = Math.round(height * dpr); }
    context.setTransform(dpr, 0, 0, dpr, 0, 0); context.clearRect(0, 0, width, height);
    const buttons = [...wrap.querySelectorAll<HTMLElement>('[data-die-index]')];
    let moving = false;
    buttons.forEach((button, index) => {
      const box = button.getBoundingClientRect(), cx = box.left - bounds.left + box.width / 2 + 12, cy = box.top - bounds.top + box.height / 2 + 24;
      const size = box.width * .9;
      const rolling = a.active && !a.baseline[index] && !p.held[index] && !p.reduced;
      const progress = Math.max(0, Math.min(1, (now - a.start - index * 42) / 710));
      let lift = 0, rx = -.13, ry = -.13, rz = index % 2 ? -.014 : .014, scale = 1;
      if (rolling) {
        const decay = (1 - progress) ** 2;
        lift = Math.sin(progress * Math.PI) * 8;
        rx += Math.sin(progress * Math.PI * 2.5) * 4.2 * decay;
        ry += Math.sin(progress * Math.PI * 2.8) * 4.8 * decay;
        rz += Math.sin(progress * Math.PI * 3.5) * (index % 2 ? -1 : 1) * 1.5 * (1 - progress);
        scale += Math.sin(progress * Math.PI) * .045;
        if (progress < 1) moving = true;
        else if (!a.landed.has(index)) { a.landed.add(index); p.onLand(index); }
      }
      const pulse = (now - a.pulses[index]) / 400;
      if (a.pulses[index] && pulse < 1 && !p.reduced) { moving = true; scale += Math.sin(pulse * Math.PI) * .065; }
      if (p.held[index]) {
        context.beginPath(); context.roundRect(cx - size * .62, cy - size * .64, size * 1.24, size * 1.3, 10);
        context.fillStyle = '#dfd3f3'; context.fill(); context.lineWidth = 1.3; context.strokeStyle = '#b89edf'; context.stroke();
      }
      context.save(); context.translate(cx, cy + size * .53); context.scale(1, .26);
      const shadow = context.createRadialGradient(0, 0, 2, 0, 0, size * .65);
      shadow.addColorStop(0, `rgba(80,54,106,${.19 - lift * .004})`); shadow.addColorStop(1, 'rgba(80,54,106,0)'); context.fillStyle = shadow;
      context.beginPath(); context.ellipse(0, 0, size * .65, size * .58, 0, 0, Math.PI * 2); context.fill(); context.restore();
      drawDiceCube(context, cx, cy - lift, size * scale, p.dice[index], rx, ry, rz);
    });
    if (a.active && now - a.start >= ROLL_TIME) a.active = false;
    if (p.reduced) a.active = false;
    wrap.dataset.diceMotion = a.active ? 'rolling' : 'idle';
    if ((moving || a.active) && !document.hidden) frame.current = requestAnimationFrame(time => draw.current(time));
  };
  useLayoutEffect(() => {
    const a = animation.current, old = last.current;
    const nextTurn = props.turnKey !== old.turn;
    if (nextTurn) { a.active = false; a.pulses = [0, 0, 0, 0, 0]; }
    const requested = props.requestEpoch !== old.request;
    const serverRoll = !nextTurn && props.rollCount > old.count;
    if (requested || serverRoll && !a.active) { a.start = performance.now(); a.active = !props.reduced; a.baseline = [...props.held]; a.landed = new Set(); }
    props.held.forEach((held, index) => { if (held !== old.held[index]) a.pulses[index] = performance.now(); });
    if (!a.active) a.baseline = [...props.held];
    last.current = { turn: props.turnKey, count: props.rollCount, request: props.requestEpoch, held: [...props.held] };
    wake();
  }, [props.dice, props.held, props.rollCount, props.turnKey, props.requestEpoch, props.reduced, wake]);
  useEffect(() => {
    if (!canvas.current?.getContext('2d') || !root.current) return;
    setReady(true); const observer = new ResizeObserver(wake); observer.observe(root.current); wake();
    const visibility = () => { if (document.hidden) { cancelAnimationFrame(frame.current); frame.current = 0; animation.current.active = false; } else wake(); };
    document.addEventListener('visibilitychange', visibility);
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', visibility); cancelAnimationFrame(frame.current); frame.current = 0; };
  }, [wake]);
  return <div className="yz-dice-row yz-play-dice" ref={root} data-canvas-ready={ready} data-dice-motion="idle">
    <canvas ref={canvas} className="yz-dice-canvas" aria-hidden="true" />
    {props.dice.map((value, index) => <div key={index} className={props.held[index] ? 'yz-die yz-held' : 'yz-die'}>
      <button type="button" disabled={props.disabled} data-click-sound="false" data-die-index={index} data-testid={`die-${index}`} aria-pressed={props.held[index]}
        aria-label={`骰子 ${index + 1}，${value ? `${value} 点，${props.held[index] ? '已保留，点击松开' : props.settled ? '已落定' : '点击保留'}` : '尚未掷出'}`}
        onClick={() => props.onHold(index)}><span className="yz-dice-fallback" data-value={value}><DiceFace value={value} /></span>
        {props.held[index] && <span className="yz-held-check"><Check size={11} /></span>}
      </button>
      <small>{props.held[index] ? <><LockKeyhole size={10} />已保留</> : props.settled ? '已落定' : value ? '可重掷' : `0${index + 1}`}</small>
    </div>)}
  </div>;
}
