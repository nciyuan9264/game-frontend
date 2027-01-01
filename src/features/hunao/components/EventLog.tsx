import { Flag, Footprints, Layers, Star } from 'lucide-react';
import type { GameSnapshot } from '../model/session';
import { eventCopy } from '../model/event-copy';

export function EventLog({ data }: { data: GameSnapshot }) {
  return <div className="hn-event-log">
    <div className="hn-event-order"><Layers size={18} /><p>按发生时间保存。能力顺序：当前玩家 → 顺时针其他玩家 → 赛道格子。</p></div>
    {data.roomData.activityLog.length > 0 && <ol aria-label="本场事件，最新在前">{[...data.roomData.activityLog].reverse().map(event => {
      const copy = eventCopy(event, data), Icon = event.kind === 'finish' ? Flag : copy.tone === 'purple' ? Star : Footprints;
      return <li key={event.serial} data-hunao-event={event.serial}>
        <span className="hn-event-icon" data-tone={copy.tone}><Icon size={14} /></span>
        <div><strong>{copy.title}</strong>{copy.detail && <p className={event.kind === 'move' ? 'hn-event-path' : undefined}>{copy.detail}</p>}</div>
      </li>;
    })}</ol>}
  </div>;
}
