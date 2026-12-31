import { describe, expect, it } from 'vitest';
import states from '@/features/dev-preview/game-ui-states.json';
import { parseServerMessage } from '../model/session';
import { completeCue, cueDuration, eventDice, initialPresentation, raceFrame, reconcilePresentation, runnerPath, type RaceFrame } from './presentation';

function recorded(key: string): RaceFrame {
  const raw = states.hunao.find(state => state.key === key)!;
  const view = parseServerMessage(JSON.stringify(raw.view));
  if (view?.type !== 'ROOM_SYNC') throw new Error('Expected real engine ROOM_SYNC');
  return raceFrame(view, true, 1);
}
function start(frame: RaceFrame) { return { ...frame, seq: 1, events: frame.events.slice(0, 1), racers: frame.events[0].snapshot }; }

describe('authoritative race presentation', () => {
  it('opens a running match at its latest state without replaying retained history', () => {
    const frame = recorded('race-modify'), state = initialPresentation(frame, false);
    expect(state.current).toBeUndefined(); expect(state.queue).toEqual([]); expect(state.racers).toBe(frame.racers);
  });
  it('reveals a newly locked lineup before presenting its authoritative setup events', () => {
    const frame = recorded('race-main');
    const before = initialPresentation({ ...frame, seq: 1, phase: 'lineup', racers: [], events: [] }, false);
    const next = reconcilePresentation(before, { ...frame, seq: 2 }, false);
    expect(next.current?.kind).toBe('intro');
    expect(cueDuration(next.current, false, 30)).toBe(2400);
    expect(cueDuration(next.current, true, 30)).toBe(920);
    expect(next.racers.map(r => r.points)).toEqual([0, 0, 0, 0]);
    expect(frame.racers.some(r => r.points > 0)).toBe(true);
    expect(next.queue.map(c => c.event!.serial)).toEqual(frame.events.map(e => e.serial));
    expect(completeCue(next, next.current!.id).current?.event?.serial).toBe(frame.events[0].serial);
  });
  it('presents every new recorded event in order, including gaps used by decision keys', () => {
    const frame = recorded('race-modify'), before = initialPresentation(start(frame), false);
    let state = reconcilePresentation(before, { ...frame, seq: 2 }, false);
    const serials: number[] = [];
    while (state.current) { serials.push(state.current.event!.serial); state = completeCue(state, state.current.id); }
    expect(serials).toEqual(frame.events.slice(1).map(e => e.serial));
    expect(serials).toContain(5); expect(serials).toContain(11); expect(state.racers).toBe(frame.racers);
  });
  it('appends incoming events while a cue is playing and rejects late completion after skip', () => {
    const frame = recorded('race-modify');
    const partial = { ...frame, seq: 2, events: frame.events.slice(0, 4), racers: frame.events[3].snapshot };
    const playing = reconcilePresentation(initialPresentation(start(frame), false), partial, false);
    const next = reconcilePresentation(playing, { ...frame, seq: 3 }, false);
    expect(next.current).toBe(playing.current);
    expect([next.current!, ...next.queue].map(c => c.event!.serial)).toEqual(frame.events.slice(1).map(e => e.serial));
    const skipped = initialPresentation(next.frame, false);
    expect(completeCue(skipped, playing.current!.id)).toBe(skipped);
  });
  it('recovers immediately on reconnect, reduced motion, change of match or missing retained overlap', () => {
    const frame = recorded('race-modify'), playing = reconcilePresentation(initialPresentation(start(frame), false), { ...frame, seq: 2 }, false);
    for (const next of [{ ...frame, seq: 3, epoch: 2 }, { ...frame, seq: 3, identity: 'new-match' }, { ...frame, seq: 3, connected: false }, { ...frame, seq: 3, events: frame.events.slice(4).map(e => ({ ...e, serial: e.serial + 30 })) }]) {
      const state = reconcilePresentation(playing, next, false);
      expect(state.current).toBeUndefined(); expect(state.queue).toEqual([]); expect(state.racers).toBe(next.racers);
    }
    expect(reconcilePresentation(playing, { ...frame, seq: 3 }, true).current).toBeUndefined();
  });
  it('uses structured dice in preference to legacy text and retains both duel dice', () => {
    const roll = recorded('race-modify').events.find(e => e.kind === 'roll')!;
    expect(eventDice(roll)).toEqual([{ player: roll.actor, value: 2 }]);
    expect(eventDice({ ...roll, dice: [{ player: 0, value: 4 }, { player: 2, value: 6 }] })).toEqual([{ player: 0, value: 4 }, { player: 2, value: 6 }]);
    expect(eventDice({ ...roll, title: '未知点数' })).toEqual([]);
  });
  it('keeps recorded routes and the exact final square without generating dice or game results', () => {
    const frame = recorded('race-modify'), move = frame.events.find(e => e.kind === 'move')!;
    const state = reconcilePresentation(initialPresentation({ ...frame, seq: 1, events: frame.events.slice(0, frame.events.indexOf(move)), racers: frame.events[frame.events.indexOf(move) - 1].snapshot }, false), { ...frame, seq: 2 }, false);
    const cue = state.current!;
    expect(cue.event!.serial).toBe(move.serial);
    expect(runnerPath(cue, 2, 0, 2)).toEqual([0, 1, 2]);
    expect(runnerPath({ ...cue, event: { ...move, paths: { '2': [28, 29, 31] } } }, 2, 28, 30)).toEqual([28, 29, 30]);
  });
  it('labels a new reroll from metadata and does not call a later ordinary turn a reroll', () => {
    const frame = recorded('race-modify'), roll = frame.events.at(-1)!;
    const before = initialPresentation({ ...frame, seq: 1, events: frame.events.slice(0, -1) }, false);
    expect(reconcilePresentation(before, { ...frame, seq: 2 }, false).current!.reroll).toBe(false);
    expect(reconcilePresentation(before, { ...frame, seq: 2, events: [...frame.events.slice(0, -1), { ...roll, motion: 'reroll' }] }, false).current!.reroll).toBe(true);
  });
});
