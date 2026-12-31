import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Flag, Sparkles, Trophy } from 'lucide-react';
import type { HunaoRacer, RoomPlayer } from '@/api/generated/game-platform';
import { GameScrollRegion } from '@/components/GameUI/GameScrollRegion';
import { athlete, athleteArt, athleteColor, playerColor } from '../model/catalog';
import { useHunaoEffects } from './Effects';
import type { RaceCue } from './presentation';

export function RaceReveal({ racers, players, order, lap, duration, onSkip }: { racers: HunaoRacer[]; players: Record<string, RoomPlayer>; order: string[]; lap: number; duration: number; onSkip: () => void }) {
  const [count, setCount] = useState(3), ref = useRef<HTMLDivElement>(null), effects = useHunaoEffects();
  useEffect(() => { const timer = window.setInterval(() => setCount(n => Math.max(0, n - 1)), duration / 4); return () => clearInterval(timer); }, [duration]);
  useEffect(() => { if (count === 0 && ref.current) effects.burst({ element: ref.current, kind: 'finish', count: 55 }); }, [count, effects]);
  return <div className="hn-race-reveal" role="status" aria-label="本场选手亮相"><button className="hn-skip-reveal" onClick={onSkip}>跳过开场<ArrowRight size={15} /></button>
    <span className="hn-eyebrow">RACE 0{lap + 1}</span><h2>怪队友，全员到齐。</h2><div className="hn-reveal-racers">{racers.map((r, i) => <motion.div className="hn-reveal-racer" key={r.player} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .3, delay: i * .07 }} style={{ background: athleteColor(r.id), borderColor: playerColor(r.player) }}><small>{players[order[r.player]]?.displayName}</small><img src={athleteArt(r.id)} alt="" /><strong>{athlete(r.id)?.name}</strong><span>{athlete(r.id)?.power}</span></motion.div>)}</div><div className="hn-reveal-count" ref={ref} key={count}>{count || <Flag size={30} />}</div>
  </div>;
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
