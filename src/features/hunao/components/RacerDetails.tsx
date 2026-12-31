import { Info } from 'lucide-react';
import type { HunaoRacer } from '@/api/generated/game-platform';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { athlete, playerColor } from '../model/catalog';
import { AthletePortrait } from './Artwork';
import { currentAbility } from '../model/current-ability';
export function RacerDetails({ racer, name, onDetail }: { racer: HunaoRacer; name: string; onDetail: (id: string) => void }) {
  const base = athlete(racer.id), ability = currentAbility(racer), borrowed = ability && ability.id !== racer.id;
  const status = racer.eliminated ? '已淘汰' : racer.awards.length > 1 ? '金杯与银章' : racer.rank ? `第 ${racer.rank} 名` : racer.tripped ? '已绊倒，下次跳过主移动' : '正在比赛';
  return <div className="hn-tile-detail" data-racer-info={racer.player}><span className="hn-player-dot" style={{ background: playerColor(racer.player) }} /><AthletePortrait id={racer.id} />
    <span><b>{base?.name} · {name}</b><p>{racer.pos === 0 ? '起点' : `${racer.pos} 格`} · {status}</p>
      {borrowed && <small className="hn-ability-source">当前拥有：{ability.name} · {ability.power}</small>}
      <p>{ability?.ability}</p></span>
    <ActionButton aria-label={`查看${base?.name}当前能力`} onClick={() => onDetail(ability?.id ?? racer.id)}><Info size={16} />能力</ActionButton>
  </div>;
}
