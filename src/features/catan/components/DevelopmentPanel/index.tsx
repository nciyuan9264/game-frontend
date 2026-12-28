import { useState } from 'react';
import { Layers3, Route, Shield, Sparkles, Trophy } from 'lucide-react';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { Feedback } from '@/components/GameUI/Panel';
import { GameHorizontalRail } from '@/components/GameUI/GameHorizontalRail';
import { useCatanMotionPreference } from '../../hooks/useCatanPlayEffects';
import type { CatanSession } from '../../hooks/useCatanSession';
import type { GameSnapshot } from '../../model/session';
import { cardDescriptions, cardNames, resources, resourceColors } from '../../model/types';
import { ResourceIcon } from '../Artwork';
import { Dialog } from '../Dialog';
import { Quantity } from '../TradePanel';
const empty = () => [0, 0, 0, 0, 0];
export function DiscardPanel({ data, session, onAccepted }: { data: GameSnapshot; session: CatanSession; onAccepted?: () => void }) {
  const [selected, setSelected] = useState(empty);
  const required = data.roomData.discards[data.playerId] ?? 0, hand = data.self?.resources ?? empty(), total = selected.reduce((a, b) => a + b, 0);
  const enabled = session.connection.status === 'connected' && !session.pending;
  return <Dialog title="先放下一半，再往前走。" eyebrow="SEVEN · DISCARD RESOURCES" onClose={() => undefined} dismissible={false} footer={<ActionButton variant="primary" disabled={!enabled || total !== required} onClick={() => session.submit('game_discard', { resources: selected }, { onAccepted })}>确认弃掉 {required} 张资源 · 已选 {total}</ActionButton>}>
    <p>你的资源手牌超过 7 张，需要弃掉一半（向下取整）。发展卡不计入。所有应弃牌者完成后，当前玩家才能移动强盗。</p>
    {session.feedback && <Feedback error>{session.feedback}</Feedback>}
    <div className="ct-resource-rows">{resources.map((name, resource) => <div key={name} style={{ color: resourceColors[resource] }}><ResourceIcon resource={resource} /><span><b>{name}</b><small>{hand[resource]} → {hand[resource] - selected[resource]}</small></span><Quantity label={`弃掉的${name}`} value={selected[resource]} max={Math.min(hand[resource], selected[resource] + required - total)} onChange={value => setSelected(old => old.map((n, index) => index === resource ? value : n))} /></div>)}</div>
  </Dialog>;
}
export function DevelopmentPanel({ data, session, onClose, highlightCard }: { data: GameSnapshot; session: CatanSession; onClose: () => void; highlightCard?: number }) {
  const [card, setCard] = useState<number>(), [selected, setSelected] = useState(empty), [resource, setResource] = useState(3);
  const reduced = useCatanMotionPreference();
  const self = data.self!, d = data.roomData, total = selected.reduce((a, b) => a + b, 0);
  const enabled = session.connection.status === 'connected' && !session.pending && d.currentPlayer === data.playerId && ['roll', 'action'].includes(d.gameStatus) && !self.usedDevelopment;
  const icons = [Shield, Route, Sparkles, Layers3, Trophy];
  const play = (kind: number) => { session.submit('game_play_development', { card: kind, ...(kind === 2 ? { resources: selected } : {}), ...(kind === 3 ? { target: resource } : {}) }, { onAccepted: onClose }); };
  return <Dialog title="给手里，留一条暗线。" eyebrow="YOUR DEVELOPMENT CARDS" onClose={onClose} footer={card != null && <><ActionButton onClick={() => setCard(undefined)}>返回卡牌</ActionButton><ActionButton variant="primary" disabled={!enabled || card === 2 && total !== 2} onClick={() => play(card)}>确认打出{cardNames[card]}</ActionButton></>}>
    {session.feedback && <Feedback error>{session.feedback}</Feedback>}
    {card == null ? <><p>每回合最多打出一张旧的非胜利点卡，可以在掷骰前使用。新购入的行动卡下回合可打；胜利点秘密计入你的总分。</p><GameHorizontalRail name="catan-development-cards" label="我的发展卡" activeID={highlightCard != null ? cardNames[highlightCard] : ''} itemIDs={cardNames} itemAttribute="data-catan-development-card" railClassName="ct-development-cards" reduced={reduced}>{cardNames.map((name, kind) => { const Icon = icons[kind]; return <article key={name} data-catan-development-card={name} className={highlightCard === kind ? 'ct-card-purchased' : undefined}><div className="ct-card-medallion"><Icon size={30} /></div><h3>{name}</h3><p className="ct-card-purpose">{cardDescriptions[kind]}</p><strong>{self.development[kind] + self.newDevelopment[kind]} 张</strong>{self.newDevelopment[kind] > 0 && <small>{kind === 4 ? '新胜利点已计入分数' : `${self.newDevelopment[kind]} 张本回合购入`}</small>}{kind < 4 ? <ActionButton disabled={!enabled || self.development[kind] === 0} onClick={() => kind < 2 ? play(kind) : setCard(kind)}>打出{name}</ActionButton> : <small>秘密胜利点：{self.score.victoryPoints}</small>}</article>; })}</GameHorizontalRail>{self.usedDevelopment && <p className="ct-callout">本回合已打出一张行动卡，不能再使用第二张。</p>}</>
      : card === 2 ? <><h3>丰收：领取两张资源，可以相同。</h3><div className="ct-resource-rows">{resources.map((name, index) => <div key={name} style={{ color: resourceColors[index] }}><ResourceIcon resource={index} /><span>{name}<small>银行 {d.bank[index]}</small></span><Quantity label={`丰收${name}`} value={selected[index]} max={Math.min(d.bank[index], selected[index] + 2 - total)} onChange={value => setSelected(old => old.map((n, i) => i === index ? value : n))} /></div>)}</div><p>已选 {total} / 2 张</p></>
        : <><h3>垄断：取得所有对手的一种资源。</h3><div className="ct-monopoly-options">{resources.map((name, index) => <button type="button" key={name} aria-label={`垄断${name}`} aria-pressed={resource === index} onClick={() => setResource(index)}><ResourceIcon resource={index} />{name}</button>)}</div></>}
  </Dialog>;
}
