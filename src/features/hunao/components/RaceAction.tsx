import { Check, ChevronRight, Dices, Info, Radio, Sparkles, Target } from 'lucide-react';
import type { HunaoDecision, HunaoEvent, HunaoRace, HunaoRacer } from '@/api/generated/game-platform';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { athlete, athleteColor } from '../model/catalog';
import { AthletePortrait } from './Artwork';
import { currentAbility } from '../model/current-ability';
import { eventCopy } from '../model/event-copy';
import type { GameSnapshot } from '../model/session';

export function RaceAction({ data, race, own, event, pending, mine, writable, actorName, selected, onSelect, onDetail, onLog }: {
  data: GameSnapshot; race: HunaoRace; own?: HunaoRacer; event?: HunaoEvent;
  pending?: HunaoDecision; mine: boolean; writable: boolean; actorName: string;
  selected: string; onSelect: (answer: string) => void; onDetail: (id: string) => void; onLog: () => void;
}) {
  const a = athlete(own?.id ?? ''), ability = own && currentAbility(own), borrowed = ability && ability.id !== own?.id;
  const outside = pending && pending.actor !== race.turn;
  const Icon = outside ? Radio : pending?.kind === 'main' ? Dices : pending?.kind === 'prediction' || pending?.kind === 'setup' ? Target : pending ? Sparkles : Dices;
  const simpleRoll = pending?.options.length === 1 && pending.options[0].value === 'roll';
  const copy = event && eventCopy(event, data);
  return <>
    {copy && <button className="hn-latest-event" onClick={onLog} aria-label="查看本场事件记录"><Sparkles size={17} /><span><strong>{copy.title}</strong>{copy.detail && <small>{copy.detail}</small>}</span><ChevronRight size={16} /></button>}
    {a && ability && <section className="hn-own-athlete hn-current-athlete" aria-label="我的本场选手">
      <span className="hn-own-athlete-art" style={{ background: athleteColor(a.id) }}><AthletePortrait id={a.id} size={44} /></span>
      <div><small className="hn-own-eyebrow" title={`YOUR ATHLETE${borrowed ? ` · 借用${ability.name}` : ''}`}>YOUR ATHLETE{borrowed && <span className="hn-ability-source"> · 借用{ability.name}</span>}</small><h3>{a.name}<span className="hn-athlete-state" data-warning={own?.tripped || own?.eliminated || undefined}>{own?.eliminated ? '已淘汰' : own?.tripped ? '已绊倒' : own?.rank ? `第 ${own.rank} 名` : '比赛中'}</span></h3><p>{own?.eliminated ? '本场能力已停止，已获积分保留。' : ability.ability}</p></div>
      <ActionButton variant="quiet" aria-label={borrowed ? '查看当前借用能力' : `查看${a.name}能力`} onClick={() => onDetail(ability.id)}><Info size={18} /></ActionButton>
    </section>}
    <section className="hn-race-decision" aria-label="本次行动">
      <div className="hn-decision-heading"><span className="hn-decision-mark"><Icon size={20} /></span><div><h2>{pending && !mine ? `等待${actorName}选择能力` : pending?.title ?? (mine ? '准备开跑' : `等待${actorName}行动`)}</h2><p>{pending?.text || (mine ? '掷出好运气，让怪队友出发。' : '留意选手能力与赛道上的连锁。')}</p></div></div>
      {outside && mine && <small className="hn-response-label">你的回合外响应</small>}
      {pending && mine && !simpleRoll && pending.options.length > 1 && <div className="hn-decision-options" role="group" aria-label="选择本次行动">{pending.options.map(option => {
        const OptionIcon = option.value === 'roll' ? Dices : option.value === 'double' ? Sparkles : option.value === 'keep' ? Check : Target;
        return <button key={option.value} disabled={!writable} data-tone={['roll', 'double', 'four', 'magician', 'merchant', 'five'].includes(option.value) ? 'primary' : 'quiet'} aria-pressed={selected === option.value} onClick={() => onSelect(option.value)}>
          {option.athleteId ? <span style={{ background: athleteColor(option.athleteId), borderRadius: 6 }}><AthletePortrait id={option.athleteId} size={32} /></span> : <OptionIcon size={18} />}
          <span>{option.label}{option.hint && <small>{option.hint}</small>}</span>{selected === option.value && <Check size={16} aria-hidden="true" />}
        </button>;
      })}</div>}
    </section>
  </>;
}
