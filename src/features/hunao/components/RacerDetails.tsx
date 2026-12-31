import { Info } from 'lucide-react';
import type { HunaoRacer } from '@/api/generated/game-platform';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { athlete, playerColor } from '../model/catalog';
import type { CSSProperties } from 'react';
import { AthletePortrait } from './Artwork';
import { currentAbility } from '../model/current-ability';
export function RacerDetails({ racer, name, onDetail }: { racer: HunaoRacer; name: string; onDetail: (id: string) => void }) {
  const base = athlete(racer.id), ability = currentAbility(racer), borrowed = ability && ability.id !== racer.id;
  const status = racer.eliminated ? '已淘汰' : racer.awards.length > 1 ? '金杯与银章' : racer.rank ? `第 ${racer.rank} 名` : racer.tripped ? '已绊倒，下次跳过主移动' : '正在比赛';
  return <article className="hn-racer-detail" data-racer-info={racer.player} style={{ '--player-color': playerColor(racer.player) } as CSSProperties}>
    <header><span className="hn-racer-detail-art"><AthletePortrait id={racer.id} size={64} /></span>
      <div><h3>{base?.name}</h3><span>{name}</span><small>{racer.pos === 0 ? '起点' : `${racer.pos} 格`} · {status}</small></div>
      <ActionButton variant="quiet" aria-label={`查看${base?.name}当前能力`} onClick={() => onDetail(ability?.id ?? racer.id)}><Info size={20} /></ActionButton>
    </header>
    <div className="hn-racer-detail-power">{borrowed && <small className="hn-ability-source">当前拥有：{ability.name} · {ability.power}</small>}<p>{ability?.ability}</p></div>
  </article>;
}
