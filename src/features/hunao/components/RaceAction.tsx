import { Check, Dices, Info, Radio, Sparkles, Target } from 'lucide-react';
import type { HunaoDecision, HunaoRace } from '@/api/generated/game-platform';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { athlete, athleteColor } from '../model/catalog';
import { AthletePortrait } from './Artwork';
import { currentAbility } from '../model/current-ability';

export function RaceAction({ race, pending, mine, writable, actorName, selected, onSelect, onDetail }: {
  race: HunaoRace; pending?: HunaoDecision; mine: boolean; writable: boolean; actorName: string;
  selected: string; onSelect: (answer: string) => void; onDetail: (id: string) => void;
}) {
  const r = race.racers[pending?.actor ?? race.turn], a = athlete(r?.id), outside = pending && pending.actor !== race.turn;
  const ability = r && currentAbility(r), borrowed = ability && ability.id !== r.id;
  const Icon = outside ? Radio : pending?.kind === 'prediction' || pending?.kind === 'setup' ? Target : pending ? Sparkles : Dices;
  const simpleRoll = pending?.options.length === 1 && pending.options[0].value === 'roll';
  return <><div className="hn-decision-heading"><Icon size={24} /><div><h2>{pending && !mine ? `等待${actorName}选择能力` : pending?.title ?? `${actorName}，准备开跑。`}</h2>{borrowed && <small className="hn-ability-source">{ability.name} · {ability.power}</small>}</div>{borrowed && <ActionButton className="hn-current-ability-button" variant="quiet" aria-label="查看当前借用能力" onClick={() => onDetail(ability.id)}><Info size={18} /></ActionButton>}</div>
    {outside && mine && <small className="hn-response-label">你的回合外响应</small>}
    {pending?.text && <p>{pending.text}</p>}
    {pending && mine && !simpleRoll && <div className="hn-decision-options" role="group" aria-label="选择本次行动">{pending.options.map(option => {
      const OptionIcon = option.value === 'roll' ? Dices : option.value === 'double' ? Sparkles : option.value === 'keep' ? Check : Target;
      return <button key={option.value} disabled={!writable} data-tone={['roll', 'double', 'four', 'magician', 'merchant', 'five'].includes(option.value) ? 'primary' : 'quiet'} aria-pressed={selected === option.value} onClick={() => onSelect(option.value)}>
        {option.athleteId ? <span style={{ background: athleteColor(option.athleteId), borderRadius: 6 }}><AthletePortrait id={option.athleteId} size={32} /></span> : <OptionIcon size={18} />}
        <span>{option.label}{option.hint && <small>{option.hint}</small>}</span>{selected === option.value && <Check size={16} aria-hidden="true" />}
      </button>;
    })}</div>}
    {!pending && a && <div className="hn-current-athlete"><span style={{ background: athleteColor(a.id), borderRadius: 6 }}><AthletePortrait id={a.id} size={44} /></span><span><strong>{a.name}</strong><small>{a.power}{r.tripped ? ' · 已绊倒' : ''}</small></span><ActionButton variant="quiet" aria-label={`查看${a.name}能力`} onClick={() => onDetail(a.id)}><Info size={18} /></ActionButton></div>}
    {race.die != null && <p className="hn-die-static"><Dices size={16} />主移动骰<b>{race.die}</b></p>}
  </>;
}
