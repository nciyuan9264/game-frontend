import { useState } from 'react';
import { ArrowLeftRight, Check, Minus, Plus, X } from 'lucide-react';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { Feedback } from '@/components/GameUI/Panel';
import type { CatanSession } from '../../hooks/useCatanSession';
import type { GameSnapshot } from '../../model/session';
import { playerName } from '../../model/session';
import { resources, resourceColors, resourceBackgrounds } from '../../model/types';
import { ResourceIcon, ResourcePill } from '../Artwork';
import { Dialog } from '../Dialog';
export function Quantity({ value, onChange, min = 0, max, step = 1, label }: { value: number; onChange: (value: number) => void; min?: number; max: number; step?: number; label: string }) {
  return <div className="ct-quantity"><button type="button" aria-label={`减少${label}`} disabled={value - step < min} onClick={() => onChange(value - step)}><Minus size={17} /></button><b>{value}</b><button type="button" aria-label={`增加${label}`} disabled={value + step > max} onClick={() => onChange(value + step)}><Plus size={17} /></button></div>;
}
export function TradePanel({ data, session, onClose }: { data: GameSnapshot; session: CatanSession; onClose: () => void }) {
  const submit: CatanSession['submit'] = (type, payload = {}) => session.submit(type, payload, { onAccepted: onClose });
  const [mode, setMode] = useState<'player' | 'bank'>('player');
  const [give, setGive] = useState(0), [want, setWant] = useState(3), [quantity, setQuantity] = useState(1), [giveQuantity, setGiveQuantity] = useState(1);
  const d = data.roomData, hand = data.self?.resources ?? [0, 0, 0, 0, 0];
  const enabled = session.connection.status === 'connected' && !session.pending && d.gameStatus === 'action';
  const owner = d.currentPlayer === data.playerId, offer = mode === 'player' ? d.offer : undefined;
  const ratio = d.portRatios[give] ?? 4, amount = mode === 'bank' ? ratio * quantity : giveQuantity;
  const valid = enabled && owner && give !== want && amount <= hand[give] && (mode !== 'bank' || d.bank[want] >= quantity);
  const vector = (resource: number, n: number) => resources.map((_, index) => resource === index ? n : 0);
  const picker = (side: 'give' | 'want') => <section className="ct-trade-picker"><header><b>{side === 'give' ? '我给出' : '我想获得'}</b><small>{side === 'give' ? '从你的资源中选择' : '选择需要的资源'}</small></header><div>{resources.map((name, resource) => <button type="button" key={name} aria-label={`${side === 'give' ? '给出' : '获得'}${name}`} aria-pressed={(side === 'give' ? give : want) === resource} style={{ color: resourceColors[resource], background: resourceBackgrounds[resource] }} onClick={() => { if (side === 'give') setGive(resource); else setWant(resource); }}><ResourceIcon resource={resource} /><b>{name}</b><small>{side === 'give' ? `持有 ${hand[resource]}` : mode === 'bank' ? `银行 ${d.bank[resource]}` : '提出你的需要'}</small></button>)}</div></section>;
  const footer = offer ? offer.playerID === data.playerId ? <ActionButton disabled={!enabled} onClick={() => submit('game_cancel_trade', { offerID: offer.id })}>撤回报价</ActionButton> : <><ActionButton disabled={!enabled} onClick={() => submit('game_respond_trade', { offerID: offer.id, accept: false })}><X size={16} />拒绝报价</ActionButton><ActionButton variant="primary" disabled={!enabled || offer.want.some((n, resource) => n > hand[resource])} onClick={() => submit('game_respond_trade', { offerID: offer.id, accept: true })}><Check size={16} />接受报价</ActionButton></>
    : <ActionButton variant="primary" disabled={!valid} onClick={() => submit(mode === 'bank' ? 'game_bank_trade' : 'game_offer_trade', { give: vector(give, amount), want: vector(want, quantity) })}>{mode === 'bank' ? `确认兑换 · ${amount} 换 ${quantity}` : '向其他船员发出报价'}</ActionButton>;
  return <Dialog title="给你的下一步，找点资源。" eyebrow="TRADE & CONNECT" onClose={onClose} footer={footer}>
    <div className="ct-trade-tabs"><button type="button" aria-pressed={mode === 'player'} onClick={() => setMode('player')}>玩家交换</button><button type="button" aria-pressed={mode === 'bank'} onClick={() => setMode('bank')}>银行与港口</button></div>
    {session.feedback && <Feedback error>{session.feedback}</Feedback>}
    {offer ? <><h3>{playerName(offer.playerID, d.players)}的报价</h3><div className="ct-trade-preview">{offer.give.map((n, resource) => n > 0 && <ResourcePill key={resource} resource={resource} count={n} />)}<ArrowLeftRight size={19} />{offer.want.map((n, resource) => n > 0 && <ResourcePill key={resource} resource={resource} count={n} />)}</div><p>发起者给出左侧资源，获得右侧资源。回应不会扣除手牌，发起者选择一位接受者后才成交。</p>
      <div className="ct-trade-responses">{d.playerOrder.filter(id => id !== offer.playerID).map(id => <div key={id}><span>{playerName(id, d.players)}</span><small>{Object.prototype.hasOwnProperty.call(offer.responses, id) ? offer.responses[id] ? '接受报价' : '暂不接受' : '等待回应'}</small>{offer.playerID === data.playerId && <ActionButton disabled={!enabled || !offer.responses[id] || offer.give.some((n, resource) => n > hand[resource])} onClick={() => submit('game_confirm_trade', { offerID: offer.id, playerID: id })}>与{playerName(id, d.players)}成交</ActionButton>}</div>)}</div></>
      : <>{mode === 'bank' && <p className="ct-callout">当前最优比例 {ratio}:1。{ratio === 4 ? '此资源未取得港口资格，使用银行标准兑换。' : '你在对应港口拥有建筑，可以使用此比例。'}</p>}{picker('give')}<div className="ct-trade-divider"><ArrowLeftRight size={20} /></div>{picker('want')}<div className="ct-trade-quantity"><ResourcePill resource={give} count={amount} /><ArrowLeftRight size={17} /><ResourcePill resource={want} count={quantity} />{mode === 'player' && <label>给出数量<Quantity label="给出数量" value={giveQuantity} min={1} max={Math.max(1, hand[give])} onChange={setGiveQuantity} /></label>}<label>获得数量<Quantity label="获得数量" value={quantity} min={1} max={19} onChange={setQuantity} /></label></div><p>{give === want ? '请选择不同的两种资源。' : amount > hand[give] ? '给出的资源不足。' : !owner ? '只有当前回合玩家可以发起交易或兑换。' : mode === 'bank' && d.bank[want] < quantity ? '银行库存不足。' : mode === 'player' ? '发出报价不扣资源；选择回应者并确认后才会成交。' : '确认后按当前合法比例即时兑换。'}</p></>}
  </Dialog>;
}
