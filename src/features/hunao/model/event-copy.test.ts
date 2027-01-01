import { describe, expect, it } from 'vitest';
import recorded from '../testdata/final-six.json';
import { parseServerMessage } from './session';
import { eventCopy } from './event-copy';

const data = parseServerMessage(JSON.stringify(recorded));
if (!data || data.type !== 'ROOM_SYNC') throw Error('Recorded engine state is invalid');
const events = data.roomData.activityLog;
describe('authoritative event copy', () => {
  it('presents a real backward movement with endpoints instead of the sync summary', () => {
    const event = events.find(e => e.kind === 'move' && Object.values(e.paths).some(path => path[0] === 24 && path.at(-1) === 21))!;
    const copy = eventCopy(event, data);
    expect(copy.title).toBe('船长后退 3 格');
    expect(copy.detail).toContain('船长 24 → 21');
    expect(copy.detail).not.toContain('同步更新');
  });
  it('replaces generic power titles with the actual ability', () => {
    const event = events.find(e => e.kind === 'power' && e.source === 'lackey')!;
    expect(eventCopy(event, data).title).toBe('侍从 · 好的大人');
    expect(eventCopy(event, data).detail).toBe(event.text);
  });
  it('keeps the real die result without duplicating player identity', () => {
    const event = events.find(e => e.kind === 'roll')!;
    expect(eventCopy(event, data)).toMatchObject({ title: '掷出 4 点', detail: '侍从的主移动掷骰。' });
  });
  it('keeps the actual finishing award and gold marker', () => {
    const event = events.find(e => e.kind === 'finish')!;
    expect(eventCopy(event, data)).toMatchObject({ title: event.title, detail: event.text, tone: 'gold' });
  });
});
