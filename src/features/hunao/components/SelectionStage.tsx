import type { ReactNode, Ref } from 'react';
import { Check, Flag, Lock, Trophy } from 'lucide-react';
import { GameScrollRegion } from '@/components/GameUI/GameScrollRegion';
import { GameHorizontalRail } from '@/components/GameUI/GameHorizontalRail';
import { athlete, playerColor } from '../model/catalog';
import { playerName, type GameSnapshot } from '../model/session';

/** Recruitment and secret lineup share one stable card-selection scene. */
export const selectionActionBudget = { normal: 80, compact: 80 };

export function SelectionStage({ data, mine, reduced, feedback, originRef, children }: {
  data: GameSnapshot; mine: boolean; reduced: boolean; feedback?: string;
  originRef: Ref<HTMLDivElement>; children: ReactNode;
}) {
  const d = data.roomData, drafting = d.gameStatus === 'draft';
  const wild = d.schedule === 'alternating' && d.lap % 2 === 1;
  const subtitle = drafting
    ? `第 ${d.draftRound + 1} 轮 · 已招募 ${data.ownTeam.length} / 4 名 · ${mine ? '轮到你选择' : `等待${playerName(d.currentPlayer, d.players)}招募`}`
    : '你的选择对其他选手保密，锁定后一起亮相。';
  return <section className="hn-selection-stage" data-hunao-selection-scene>
    <header className="hn-selection-intro">
      <div className="hn-selection-intro-top"><span className="hn-selection-eyebrow">{drafting ? 'BUILD YOUR WEIRD TEAM' : 'KEEP YOUR ACE UP YOUR SLEEVE'}</span>{!drafting && <span className="hn-selection-lock-count" role="status">{d.playerOrder.filter(id => data.playerData[id].locked).length} / {d.playerOrder.length} 已锁定</span>}</div>
      <h1>{drafting ? '挑一位怪队友。' : '这一次，谁来出场？'}</h1>
      <p title={subtitle}>{subtitle}</p>
    </header>
    <div className="hn-selection-round" ref={originRef}>
      <Flag size={22} />
      <div><strong>{wild ? '狂野赛道 · Wild Wilds' : '温和赛道 · Mild Mile'}</strong><small>{wild ? '星格、箭头和绊倒，意外加倍。' : '没有特殊格，先摸清选手能力。'}</small></div>
      <span><span><Trophy size={13} />金杯 {3 + d.lap} 分</span><small>银章 {1 + d.lap} 分</small></span>
    </div>
    {drafting ? <GameHorizontalRail name="hunao-draft-order" label="蛇形招募顺序，可左右滑动" activeID={String(d.draftIndex)} itemIDs={d.draftOrder.map((_, index) => String(index))} reduced={reduced} railClassName="hn-draft-rail">
      {d.draftOrder.map((id, index) => <span data-game-rail-item={index} key={`${id}-${index}`} data-current={index === d.draftIndex || undefined}>{playerName(id, d.players)}</span>)}
    </GameHorizontalRail> : <GameHorizontalRail name="hunao-lineup-locks" label="出场锁定情况，可左右滑动" activeID={data.playerId} itemIDs={d.playerOrder} reduced={reduced} className="hn-selection-locks" railClassName="hn-lineup-readiness">
      {d.playerOrder.map((id, index) => <span data-game-rail-item={id} key={id} data-locked={data.playerData[id].locked || undefined} style={{ borderColor: playerColor(index) }}><span title={playerName(id, d.players)}>{playerName(id, d.players)}</span>{data.playerData[id].locked ? <Check size={14} /> : <span aria-label="等待锁定">·</span>}</span>)}
    </GameHorizontalRail>}
    <GameScrollRegion name="hunao-athlete-pool" aria-label={drafting ? '招募选手池' : '我的出场队伍'} className="hn-pool">
      {feedback && <p className="hn-selection-feedback" role="alert">{feedback}</p>}
      {children}
    </GameScrollRegion>
  </section>;
}

export function SelectionInfo({ data, selected }: { data: GameSnapshot; selected: string }) {
  const drafting = data.roomData.gameStatus === 'draft';
  return <div className="hn-selection-info">
    {drafting ? <Flag size={28} /> : <Lock size={28} />}
    <h2>{drafting ? '四名怪队友，一起出发。' : '先藏好你的王牌。'}</h2>
    <p>{drafting ? '两轮蛇形招募，每人获得四名选手。强手要先抢，还是留着组合能力？' : '每名选手只能使用一次。所有人锁定后同时揭晓，不会提前暴露对手的选手。'}</p>
    {selected && <div><strong>{athlete(selected)?.name}</strong><p>{athlete(selected)?.ability}</p></div>}
    {!drafting && <ul>{data.roomData.playerOrder.map(id => <li key={id}><span>{playerName(id, data.roomData.players)}</span><span>{data.playerData[id].locked ? '已锁定' : '选择中'}</span></li>)}</ul>}
  </div>;
}

export function SelectionStatus({ data, selected, mine, writable, onClear }: {
  data: GameSnapshot; selected: string; mine: boolean; writable: boolean; onClear: () => void;
}) {
  const drafting = data.roomData.gameStatus === 'draft', locked = !drafting && data.playerData[data.playerId].locked;
  const choice = selected || data.ownLineup || '';
  const title = choice ? athlete(choice)?.name : drafting ? mine ? '挑一位怪队友' : `等待${playerName(data.roomData.currentPlayer, data.roomData.players)}` : '选择出赛选手';
  const hint = locked ? '已锁定，等待一起亮相' : selected ? '已选择 · 点击可取消' : drafting ? '确认后加入你的队伍' : '锁定后，本场不能更换';
  const content = <>{drafting ? <Flag size={20} /> : <Lock size={20} />}<span><strong title={title}>{title}</strong><small title={hint}>{hint}</small></span></>;
  return selected && !locked
    ? <button className="hn-selection-status" type="button" aria-label="取消选择" disabled={!writable} onClick={onClear}>{content}</button>
    : <div className="hn-selection-status" role="status">{content}</div>;
}
