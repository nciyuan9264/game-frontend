import type { HunaoEvent } from '@/api/generated/game-platform';
import { athlete } from './catalog';
import { playerName, type GameSnapshot } from './session';

/** Present the authoritative event once, without repeating transport summaries. */
export function eventCopy(event: HunaoEvent, data: GameSnapshot) {
  const d = data.roomData;
  const racer = (player: number) => event.snapshot?.find(r => r.player === player) ?? d.race?.racers.find(r => r.player === player);
  const name = (player: number) => athlete(racer(player)?.id ?? '')?.name ?? playerName(d.playerOrder[player], d.players);
  const source = athlete(event.source ?? (event.actor == null ? '' : racer(event.actor)?.id ?? ''));
  const paths = Object.entries(event.paths ?? {}).filter(([, path]) => path.length > 1);
  if (event.kind === 'move' && paths.length) {
    const entry = paths.find(([player]) => Number(player) === event.actor) ?? paths[0];
    const [player, path] = entry, start = path[0], end = path.at(-1)!, delta = end - start;
    const mode = event.motion === 'warp' ? '传送' : event.motion === 'push' ? '被挤动' : event.title.includes('主移动') ? '主移动' : event.ability ? '能力移动' : '移动';
    const title = event.motion === 'warp' ? `${name(Number(player))}传送到 ${end} 格`
      : `${name(Number(player))}${delta < 0 ? '后退' : '前进'} ${Math.abs(delta)} 格`;
    return { title, detail: paths.map(([p, points]) => `${name(Number(p))} ${points[0]} → ${points.at(-1)}`).join(' · ') + ` · ${mode}`, tone: 'green' };
  }
  if (event.kind === 'roll') {
    const dice = event.dice ?? [];
    return { title: dice.length === 1 ? `掷出 ${dice[0].value} 点` : event.title,
      detail: dice.length === 1 ? `${name(dice[0].player)}的主移动掷骰。` : [event.text, dice.map(d => `${name(d.player)} ${d.value} 点`).join(' · ')].filter(Boolean).join(' '), tone: 'green' };
  }
  const genericPower = event.kind === 'power' && /(?:^| · )(?:能力|发动能力|能力发动)$/.test(event.title);
  const ability = athlete(event.ability ?? source?.id ?? '');
  const hasAthlete = d.race?.racers.some(r => { const a = athlete(r.id); return a && event.title.includes(a.name); });
  const title = genericPower && source ? `${source.name} · ${ability?.power ?? source.power}`
    : source && event.kind !== 'system' && !hasAthlete && !event.title.includes(source.name) ? `${source.name} · ${event.title}` : event.title;
  return { title, detail: event.text, tone: event.kind === 'finish' ? 'gold' : event.title.includes('绊倒') ? 'green' : event.kind === 'power' || event.kind === 'track' ? 'purple' : 'green' };
}
