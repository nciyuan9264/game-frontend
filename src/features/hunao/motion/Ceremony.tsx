import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Sparkles, Trophy } from 'lucide-react';
import type { HunaoRacer, RoomPlayer } from '@/api/generated/game-platform';
import { GameScrollRegion } from '@/components/GameUI/GameScrollRegion';
import { athlete, athleteArt, athleteColor, playerColor } from '../model/catalog';
import { useHunaoEffects } from './Effects';
import type { RaceCue } from './presentation';
import { useGameElementSize } from '@/components/GameUI/GameViewport';
import { useMobileViewport } from '@/features/game-core/hooks/useMobileViewport';

export function RaceReveal({ racers, players, order, lap, duration, onSkip }: { racers: HunaoRacer[]; players: Record<string, RoomPlayer>; order: string[]; lap: number; duration: number; onSkip: () => void }) {
  const [step, setStep] = useState(0), ref = useRef<HTMLDivElement>(null), effects = useHunaoEffects();
  const stage = useGameElementSize<HTMLDivElement>(), { isMobile } = useMobileViewport(), [height, setHeight] = useState(0);
  useLayoutEffect(() => { setHeight(stage.ref.current?.clientHeight ?? 0); }, [stage.ref, stage.size?.height]);
  const density = height && height < (isMobile ? 360 : 300) ? 'tight' : height && height < (isMobile ? racers.length > 4 ? 600 : 480 : 440) ? 'compact' : 'full';
  const rows = isMobile && racers.length > 4 ? 2 : 1;
  const artHeight = Math.max(24, Math.min(isMobile ? 70 : 94, Math.floor((height - 174 - (rows - 1) * 12) / rows - (racers.length <= 4 ? 61 : 41) - 8)));
  useEffect(() => { const timers = [.35, .5, .65, .8].map((fraction, index) => window.setTimeout(() => setStep(index + 1), duration * fraction)); return () => timers.forEach(clearTimeout); }, [duration]);
  useEffect(() => { if (step === 4 && ref.current) effects.burst({ element: ref.current, kind: 'finish', count: 70 }); }, [step, effects]);
  return <motion.div ref={stage.ref} className="hn-race-reveal" data-density={density} style={{ '--reveal-art-height': `${artHeight}px` } as CSSProperties} role="status" aria-label="本场选手亮相" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: .18 }}>
    <span className="hn-reveal-light" aria-hidden="true" /><button className="hn-skip-reveal" onClick={onSkip}>跳过开场<ArrowRight size={15} /></button>
    <div className="hn-reveal-content"><span className="hn-eyebrow">RACE 0{lap + 1} · THE WEIRD ONES ARE HERE</span><h2>怪队友，全员到齐。</h2>
      <div className="hn-reveal-racers" data-count={racers.length}>{racers.map((r, i) => <motion.div className="hn-reveal-racer" key={r.player} initial={{ opacity: 0, y: 24, rotate: i % 2 ? 4 : -4 }} animate={{ opacity: 1, y: 0, rotate: i % 2 ? 1 : -1 }} transition={{ duration: .38, delay: i * .08, type: 'spring', bounce: .3 }} style={{ background: athleteColor(r.id), borderColor: playerColor(r.player) }}>
        <small style={{ background: playerColor(r.player) }}>{players[order[r.player]]?.displayName}</small><img src={athleteArt(r.id)} alt="" /><strong>{athlete(r.id)?.name}</strong><span>{athlete(r.id)?.power}</span>
      </motion.div>)}</div><div className="hn-reveal-count" ref={ref}><b key={step}>{step === 0 ? 'READY?' : step === 4 ? 'GO!' : 4 - step}</b><span>{step === 4 ? '跑出你的意外。' : '准备好，下一秒就开跑。'}</span></div>
    </div>
  </motion.div>;
}
export function EventSpotlight({ cue }: { cue: RaceCue }) {
  const event = cue.event;
  if (!event || !['power', 'track', 'finish', 'eliminate'].includes(event.kind) || cue.dice.length) return null;
  const a = event.source ? athlete(event.source) : undefined;
  return <motion.div className="hn-event-spotlight" data-kind={event.kind} initial={{ opacity: .3, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .18 }} role="status">
    {a ? <span className="hn-spotlight-art" style={{ background: athleteColor(a.id) }}><img src={athleteArt(a.id)} alt="" /></span> : <Sparkles size={23} />}
    <div><small>{event.kind === 'finish' ? 'FINISH!' : event.kind === 'track' ? 'TRACK SURPRISE' : event.kind === 'eliminate' ? 'OUT · 下场再来' : 'ABILITY ON!'}</small><strong>{event.title}</strong><p>{event.text}</p></div>{event.kind === 'finish' && <Trophy size={25} />}
  </motion.div>;
}
export function RoundCeremony({ racers, players, order, scores, reason }: { racers: HunaoRacer[]; players: Record<string, RoomPlayer>; order: string[]; scores: number[]; reason?: string }) {
  return <GameScrollRegion name="hunao-round-awards" className="hn-round-ceremony" aria-label="本场领奖"><span className="hn-eyebrow">RACE COMPLETE</span><h2>{reason || '这场意外，精彩落幕。'}</h2><div>{racers.filter(r => r.rank > 0).sort((a, b) => a.rank - b.rank).map(r => <article key={r.player} style={{ background: athleteColor(r.id) }}><Trophy size={25} /><img src={athleteArt(r.id)} alt="" /><strong>{r.awards.length > 1 ? '金杯 + 银章' : r.rank === 1 ? '金杯' : '银章'} · {athlete(r.id)?.name}</strong><span>{players[order[r.player]]?.displayName} · 本场 {scores[r.player]} 分</span></article>)}</div></GameScrollRegion>;
}
export function FinalCelebration({ active }: { active: boolean }) {
  const ref = useRef<HTMLSpanElement>(null), fired = useRef(false), effects = useHunaoEffects();
  useEffect(() => { if (active && !fired.current && ref.current) { fired.current = true; effects.burst({ element: ref.current, kind: 'finish', count: 100 }); } }, [active, effects]);
  return <span ref={ref} className="hn-celebration-origin" aria-hidden="true" />;
}
export function ScoreCount({ value, reduced = false, from = value }: { value: number; reduced?: boolean; from?: number }) {
  const [shown, setShown] = useState(reduced ? value : from), previous = useRef(reduced ? value : from);
  useEffect(() => {
    const from = previous.current; previous.current = value;
    if (reduced || from === value) { setShown(value); return; }
    let raf = 0, start = 0;
    const draw = (time: number) => { if (!start) start = time; const progress = Math.min(1, (time - start) / 450); setShown(Math.round(from + (value - from) * (1 - Math.pow(1 - progress, 3)))); if (progress < 1) raf = requestAnimationFrame(draw); };
    raf = requestAnimationFrame(draw); return () => cancelAnimationFrame(raf);
  }, [value, reduced]);
  return <span aria-label={String(value)}><span aria-hidden="true">{shown}</span></span>;
}
