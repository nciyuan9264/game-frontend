import type { CommandType, GameSnapshot } from '../../model/session';
import { playerName } from '../../model/session';
import { buildings, tokens } from '../../model/catalog';
import { kindNames, resourceNames, scienceNames } from '../../model/types';
import { ProgressTokenInfo } from '../ProgressTokenInfo';

interface TaskOption { id: string; name: string; description?: string }
export interface ForcedTaskDefinition {
 phase: 'choose_progress' | 'resolve_wonder' | 'choose_starter';
 title: string;
 summary: string;
 openLabel: string;
 command: CommandType;
 payloadKey: 'tokenID' | 'cardID' | 'playerID';
 options: TaskOption[];
 confirmLabel: (name?: string) => string;
}

export function getForcedTask(room: GameSnapshot['roomData'], playerID: string): ForcedTaskDefinition | undefined {
 if (room.gameStatus === 'choose_progress') return {
  phase: 'choose_progress', title: '选择进步标记', summary: '选择一枚进步标记，查看效果后领取。', openLabel: '选择进步标记',
  command: 'game_choose_progress', payloadKey: 'tokenID',
  options: room.pendingOptions.map(id => ({ id, name: tokens[id]?.name ?? '进步标记', description: tokens[id]?.description })),
  confirmLabel: name => `领取${name ?? '进步标记'}`,
 };
 if (room.gameStatus === 'resolve_wonder') return {
  phase: 'resolve_wonder', title: '完成奇迹效果', summary: '选择一张目标建筑，完成奇迹效果。', openLabel: '选择目标建筑',
  command: 'game_resolve_wonder', payloadKey: 'cardID',
  options: room.pendingOptions.map(id => {
   const card = buildings[id];
   const description = card && [kindNames[card.kind], card.points > 0 && `${card.points} 分`, card.shields > 0 && `${card.shields} 面盾牌`, card.science && `科技：${scienceNames[card.science]}`, ...card.production.map((n, i) => n > 0 && `${resourceNames[i]} ${n} 份 / 回合`)].filter(Boolean).join(' · ');
   return { id, name: card?.name ?? '建筑', description: description || undefined };
  }),
  confirmLabel: name => name ? `确认选择${name}` : '确认目标建筑',
 };
 if (room.gameStatus === 'choose_starter') return {
  phase: 'choose_starter', title: '决定下个时代的先手', summary: '选择谁先开始下个时代。', openLabel: '决定先手',
  command: 'game_choose_starter', payloadKey: 'playerID',
  options: room.playerOrder.map(id => ({ id, name: id === playerID ? '我先行动' : '对方先行动', description: playerName(id, room.players) })),
  confirmLabel: () => '确认先手',
 };
}

export function ForcedTaskContent({ task, selected, disabled, showHeading = false, onSelect }: {
 task: ForcedTaskDefinition; selected: string; disabled: boolean; showHeading?: boolean; onSelect: (id: string) => void;
}) {
 return <div className="sw-forced-task" data-sw-forced-task={task.phase}>
  {showHeading && <h2>{task.title}</h2>}
  <p className="sw-task-intro">{task.summary}</p>
  <div className="sw-forced-options">
   {task.options.map(option => <button type="button" key={option.id} data-sw-task-choice={option.id}
    aria-label={[`选择${option.name}`, option.description].filter(Boolean).join('，')}
    aria-pressed={selected === option.id} disabled={disabled} onClick={() => onSelect(option.id)}>
    {task.phase === 'choose_progress' ? <ProgressTokenInfo id={option.id} /> : <span className="sw-task-option-copy"><strong>{option.name}</strong>{option.description && <span>{option.description}</span>}</span>}
   </button>)}
   {!task.options.length && <p>没有可选项，正在等待牌桌更新。</p>}
  </div>
 </div>;
}
