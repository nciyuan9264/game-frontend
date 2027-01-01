import { Dices, Flag, Footprints, Layers, Sparkles, Star, XCircle } from 'lucide-react';
import type { HunaoEvent } from '@/api/generated/game-platform';
import { athlete } from '../model/catalog';
import { playerName, type GameSnapshot } from '../model/session';

export function EventLog({ data }: { data: GameSnapshot }) {
  const d = data.roomData;
  const icon = (event: HunaoEvent) => event.kind === 'roll' ? Dices : event.kind === 'finish' ? Flag : event.kind === 'eliminate' ? XCircle : event.kind === 'power' ? Sparkles : event.kind === 'track' ? Star : Footprints;
  return <div className="hn-event-log">
    <div className="hn-event-order"><Layers size={19} /><p>按发生时间保存。能力顺序：当前玩家 → 顺时针其他玩家 → 赛道格子。</p></div>
    {d.activityLog.length ? <ol aria-label="本场事件，最新在前">{[...d.activityLog].reverse().map(event => {
      const Icon = icon(event), actor = event.actor, racer = event.snapshot?.find(r => r.player === actor) ?? d.race?.racers.find(r => r.player === actor);
      const source = athlete(event.source ?? racer?.id ?? ''), name = actor == null ? '' : playerName(d.playerOrder[actor], d.players);
      const title = source && event.kind !== 'roll' && !event.title.includes(source.name) ? `${source.name} · ${event.title}` : event.title;
      const paths = Object.entries(event.paths ?? {}).filter(([, path]) => path.length > 1).map(([player, path]) => {
        const runner = event.snapshot?.find(r => r.player === Number(player));
        return `${athlete(runner?.id ?? '')?.name ?? playerName(d.playerOrder[Number(player)], d.players)} ${path[0]} → ${path.at(-1)}`;
      });
      return <li key={event.serial} data-hunao-event={event.serial}>
        <span className="hn-event-icon" data-tone={event.kind === 'finish' ? 'gold' : event.kind === 'power' || event.kind === 'track' ? 'purple' : 'green'}><Icon size={17} /></span>
        <div><strong>{title}</strong><p>{event.text}</p>{paths.length > 0 && <p className="hn-event-path">{paths.join(' · ')}</p>}{name && <small>{name}{source && ` · ${source.name}`}</small>}{event.dice?.length > 0 && <small>{event.dice.map(die => `${playerName(d.playerOrder[die.player], d.players)} ${die.value} 点`).join(' · ')}</small>}</div>
      </li>;
    })}</ol> : <p className="hn-event-empty">本场尚未发生事件。</p>}
  </div>;
}
