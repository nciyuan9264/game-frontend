import type { HunaoDice, HunaoEvent, HunaoRacer } from '@/api/generated/game-platform';
import type { GameSnapshot } from '../model/session';

export interface RaceFrame {
  identity: string;
  seq: number;
  epoch: number;
  connected: boolean;
  phase: string;
  racers: HunaoRacer[];
  events: HunaoEvent[];
}
export interface RaceCue {
  id: string;
  kind: 'intro' | 'event';
  event?: HunaoEvent;
  previous: HunaoRacer[];
  racers: HunaoRacer[];
  dice: HunaoDice[];
  reroll: boolean;
}
export interface RacePresentation {
  frame: RaceFrame;
  racers: HunaoRacer[];
  current?: RaceCue;
  queue: RaceCue[];
  disabled: boolean;
}
export function raceFrame(data: GameSnapshot, connected: boolean, epoch: number): RaceFrame {
  return { identity: `${data.roomID}:${data.matchID}:${data.roomData.lap}`, seq: data.seq, epoch, connected,
    phase: data.roomData.gameStatus, racers: data.roomData.race?.racers ?? [], events: data.roomData.activityLog };
}
// Old recorded matches have the exact authoritative roll in the event title.
// New events carry structured dice; neither path uses client randomness.
export function eventDice(event: HunaoEvent): HunaoDice[] {
  const dice = event.dice?.filter(d => Number.isInteger(d.player) && d.player >= 0 && Number.isInteger(d.value) && d.value >= 1 && d.value <= 6) ?? [];
  if (dice.length || event.kind !== 'roll' || event.actor == null) return dice;
  const match = /^掷出 ([1-6]) 点$/.exec(event.title);
  return match ? [{ player: event.actor, value: Number(match[1]) }] : [];
}
export function initialPresentation(frame: RaceFrame, disabled: boolean): RacePresentation {
  return { frame, disabled, racers: frame.racers, queue: [] };
}
export function reconcilePresentation(state: RacePresentation, frame: RaceFrame, disabled: boolean): RacePresentation {
  if (state.frame.seq === frame.seq && state.frame.identity === frame.identity && state.frame.epoch === frame.epoch && state.frame.connected === frame.connected && state.disabled === disabled) return state;
  if (disabled || !frame.connected || !state.frame.connected || frame.epoch !== state.frame.epoch || frame.identity !== state.frame.identity || state.disabled !== disabled || frame.seq < state.frame.seq) return initialPresentation(frame, disabled);
  if (state.frame.phase === 'lineup' && frame.phase === 'race' && frame.racers.length) {
    const revealed = frame.events[0]?.snapshot ?? frame.racers;
    const intro: RaceCue = { id: `${frame.identity}:intro:${frame.seq}`, kind: 'intro', racers: revealed, previous: revealed, dice: [], reroll: false };
    const next = initialPresentation({ ...state.frame, racers: frame.racers }, disabled);
    return enqueueEvents({ ...next, current: intro }, frame);
  }
  return enqueueEvents(state, frame);
}
function enqueueEvents(state: RacePresentation, frame: RaceFrame): RacePresentation {
  const seen = state.frame.events.at(-1)?.serial ?? 0;
  const added = frame.events.filter(event => event.serial > seen);
  if (!added.length) return { ...state, frame, racers: state.current ? state.racers : frame.racers };
  // A truncated log cannot reconstruct skipped positions. Recover immediately.
  // Serial also advances for decision keys, so legitimate event IDs have gaps.
  // The previous last event must still be in the retained log to bridge frames.
  if (seen > 0 && !frame.events.some(event => event.serial === seen) || added.some((event, i) => i > 0 && event.serial <= added[i - 1].serial || event.snapshot?.length !== frame.racers.length)) return initialPresentation(frame, state.disabled);
  let previous = state.queue.at(-1)?.racers ?? state.current?.racers ?? state.racers;
  const cues = added.map(event => {
    const earlier = frame.events.filter(e => e.serial < event.serial);
    const last = earlier.at(-1);
    const reroll = event.kind === 'roll' && (event.motion === 'reroll' || last?.kind === 'power' && ['magician', 'dicemonger'].includes(last.ability ?? ''));
    const cue: RaceCue = { id: `${frame.identity}:${event.serial}`, kind: 'event', event, previous, racers: event.snapshot, dice: eventDice(event), reroll };
    previous = event.snapshot;
    return cue;
  });
  const queue = [...state.queue, ...cues];
  if (queue.length > 120) return initialPresentation(frame, state.disabled);
  const current = state.current ?? queue.shift();
  return { ...state, frame, current, queue, racers: current?.racers ?? frame.racers };
}
export function completeCue(state: RacePresentation, id: string): RacePresentation {
  if (state.current?.id !== id) return state;
  const [current, ...queue] = state.queue;
  return { ...state, current, queue, racers: current?.racers ?? state.frame.racers };
}
export function cueDuration(cue: RaceCue | undefined, fast: boolean, backlog: number): number {
  if (!cue) return 0;
  if (cue.kind === 'intro') return fast ? 920 : 2400;
  const distance = Math.max(0, ...cue.racers.map(r => Math.abs(r.pos - (cue.previous.find(p => p.player === r.player)?.pos ?? r.pos))));
  const kind = cue.event?.kind;
  const normal = cue.dice.length ? 1060 : distance ? Math.min(1750, 360 + distance * 85) : kind === 'finish' ? 1100 : kind === 'power' ? 760 : kind === 'track' || kind === 'eliminate' ? 650 : 280;
  return Math.max(100, Math.round(Math.min(normal * (fast ? .38 : 1), backlog > 6 ? 4200 / (backlog + 1) : normal)));
}
export function runnerPath(cue: RaceCue | undefined, player: number, from: number, to: number): number[] {
  const route = cue?.event?.paths?.[String(player)] ?? Array.from({ length: Math.abs(to - from) + 1 }, (_, i) => from + i * Math.sign(to - from));
  const valid = route.filter(n => Number.isInteger(n) && n >= 0 && n <= 30);
  if (valid[0] !== from) valid.unshift(from);
  if (valid.at(-1) !== to) valid.push(to);
  return valid;
}
