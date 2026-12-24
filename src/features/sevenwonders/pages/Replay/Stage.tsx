import type { SevenWondersReplaySnapshot } from '@/api/generated/game-platform';
import { BuildingCard, TokenIcon, WonderCard } from '../../components/Artwork';
import { Board } from '../../components/Board';
import { buildings, tokens, wonders } from '../../model/catalog';
import { playerName } from '../../model/session';

export function ReplayStage({ frame }: { frame: SevenWondersReplaySnapshot }) {
  const room = frame.roomData;
  const cities = <div className="sw-replay-cities">{room.playerOrder.map(id => <section key={id}>
    <h3>{playerName(id, room.players)}的奇迹</h3>
    <div className="sw-city-wonders">{(frame.playersData[id]?.wonders ?? []).filter(wonder => wonders[wonder]).map(wonder =>
      <WonderCard key={wonder} wonder={wonders[wonder]} built={frame.playersData[id]?.built.includes(wonder)} />)}</div>
    {!frame.playersData[id]?.wonders.length && <p>尚未选择奇迹。</p>}
  </section>)}</div>;

  if (room.gameStatus === 'draft_wonders') return <section className="sw-draft sw-replay-draft" aria-label="奇迹选秀回放">
    <header><h2>奇迹选秀 · 已选 {room.draftStep} / 8 座</h2><p>{playerName(room.currentPlayer, room.players)}正在选择。每组按 1–2–1 分配。</p></header>
    <div>{room.draftPool.filter(id => wonders[id]).map(id => <article key={id}><WonderCard wonder={wonders[id]} /></article>)}</div>
    {cities}
  </section>;

  if (room.gameStatus === 'waiting') return <section className="sw-replay-decision" aria-label="等待开局回放"><h2>等待文明对决开始。</h2><p>开局后展示奇迹选秀与时代牌阵。</p></section>;

  if (room.gameStatus === 'end') return <section className="sw-replay-decision" aria-label="对局结束回放"><h2>文明对决结束</h2>
    {room.playerOrder.map(id => <p key={id}>{playerName(id, room.players)} · {frame.result?.scores[id] ?? frame.playersData[id]?.score ?? 0} 分</p>)}{cities}</section>;

  return <>
    {room.gameStatus === 'choose_progress' && <section className="sw-replay-decision" aria-label="进步标记回放"><h2>科技配对 · 领取进步标记</h2>
      <p>{playerName(room.currentPlayer, room.players)}正在完成进步标记选择。</p>
      <div className="sw-token-options">{room.pendingOptions.filter(id => tokens[id]).map(id => <article key={id}><span className="sw-medallion"><TokenIcon id={id} /></span><div><h3>{tokens[id].name}</h3><p>{tokens[id].description}</p></div></article>)}</div>
    </section>}
    {room.gameStatus === 'resolve_wonder' && <section className="sw-replay-decision" aria-label="奇迹效果回放"><h2>完成奇迹效果</h2><p>{playerName(room.currentPlayer, room.players)}正在选择目标建筑。</p>
      <div className="sw-replay-targets">{room.pendingOptions.filter(id => buildings[id]).map(id => <BuildingCard key={id} card={buildings[id]} age={buildings[id].age} />)}</div>
    </section>}
    {room.gameStatus === 'choose_starter' && <section className="sw-replay-decision" aria-label="时代先手回放"><h2>决定下个时代的先手</h2><p>由{playerName(room.currentPlayer, room.players)}决定{room.playerOrder.map(id => playerName(id, room.players)).join('或')}先行动。</p></section>}
    <Board slots={room.board} age={room.age} />
  </>;
}
