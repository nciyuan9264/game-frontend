import { GameBoardActionLayout } from '@/components/GameUI/GameBoardActionLayout';
import { GameScrollRegion } from '@/components/GameUI/GameScrollRegion';
import { GameMatchViewport } from '@/components/GameUI/GameMatchViewport';
import { useEffect, useState } from 'react';
import { BookOpen, Check, ChevronRight, RotateCcw, RotateCw, Trophy } from 'lucide-react';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { Feedback } from '@/components/GameUI/Panel';
import { GameMatchTopbar } from '@/components/GameUI/GameMatchTopbar';
import { useGameSurfaceViewport } from '@/components/GameUI/GameViewport';
import { GameRulesSummary } from '@/components/GameUI/GameRulesSummary';
import { PlayerAvatar } from '../../components/AppShell';
import { Board } from '../../components/Board';
import { Dialog } from '../../components/Dialog';
import { Meeple, TileArt } from '../../components/Artwork';
import { TILES } from '../../model/catalog';
import { COLORS, ROLE, type Tile } from '../../model/types';
import { playerName, type GameSnapshot } from '../../model/session';
import type { CarcassonneSession } from '../../hooks/useCarcassonneSession';
import { Results } from '../Results';

const quickRules = [
  { id: 'tile', title: '拼入地块', content: '至少共享一条边，所有相邻边的地形都要匹配。' },
  { id: 'meeple', title: '选择随从', content: '只能驻守刚拼入的地块；整个连通区域不能已有随从，包括自己的。' },
  { id: 'city', title: '城市计分', content: '城市完成时，每块地和每个纹章各计 2 分；终局未完成时，各计 1 分。' },
  { id: 'road', title: '道路与修道院', content: '道路每块地计 1 分。修道院计算本格及周围已拼地块，最多 9 分。' },
  { id: 'field', title: '农夫', content: '农夫留到终局，每座相邻已完成城市计 3 分；同一座城市只计一次。' },
  { id: 'majority', title: '区域合并', content: '随从最多者获得全额，并列时各获全额。城市、道路或修道院完成后，收回该区域的随从。' },
];
const phaseLabels: Record<string, string> = { waiting: '等待入场', place_tile: '拼入地块', place_meeple: '放置随从', turn_result: '本手计分', end: '拼城结束' };
export function Play({ session, data, onLeave, onStartNextMatch, startNextMatchPending }: { session: CarcassonneSession; data: GameSnapshot; onLeave: () => void; onStartNextMatch: () => void; startNextMatchPending: boolean }) {
  const mobile = useGameSurfaceViewport().width < 768;
  const room = data.roomData; const key = `${data.matchID}:${room.turnNumber}:${room.gameStatus}`;
  const [choice, setChoice] = useState<{ key: string; rot: number; tile?: Tile; feature?: string; page: number }>({ key: '', rot: 0, page: 0 });
  const [guide, setGuide] = useState(false); const [review, setReview] = useState(false);
  const current = choice.key === key ? choice : { key, rot: 0, page: 0, tile: undefined, feature: undefined };
  const ownTurn = room.currentPlayer === data.playerId;
  const turnCaption = room.gameStatus === 'end' ? '只读复盘' : `第 ${room.turnNumber} 手 · ${ownTurn ? '轮到你' : playerName(room.currentPlayer, room.players)}`;
  const enabled = session.connection.status === 'connected' && !session.pending && room.currentPlayer === data.playerId;
  const options = room.legalMoves.filter(move => move.rot === current.rot);
  const page = Math.min(current.page, Math.max(0, Math.ceil(options.length / 6) - 1));
  const visible = (mobile ? options : options.slice(page * 6, page * 6 + 6)).map(move => ({ x: move.x, y: move.y, rot: move.rot, type: room.currentTile }));
  const selected = current.tile; const claim = room.claimOptions.find(option => option.feature.id === current.feature);
  const chooseTile = (tile: Tile) => { if (enabled) setChoice({ ...current, key, tile }); };
  const rotate = (delta: number) => { const rot = (current.rot + delta + 4) % 4; const tile = selected && room.legalMoves.some(move => move.x === selected.x && move.y === selected.y && move.rot === rot) ? { ...selected, rot } : undefined; setChoice({ ...current, key, rot, tile, page: 0 }); };
  const confirmTile = () => { if (enabled && selected) session.submit('game_place_tile', { x: selected.x, y: selected.y, rot: selected.rot, turnNumber: room.turnNumber }); };
  useEffect(() => { const handle = (event: KeyboardEvent) => { if (guide || !enabled || room.gameStatus !== 'place_tile' || (event.target as HTMLElement)?.closest('input,textarea,select,button,a,[role=button],[data-game-scroll-region]')) return; if (event.key.toLowerCase() === 'r') { event.preventDefault(); rotate(event.shiftKey ? -1 : 1); } if (event.key === 'Escape') setChoice({ ...current, key, tile: undefined }); if (event.key === 'Enter' && selected) { event.preventDefault(); confirmTile(); } }; window.addEventListener('keydown', handle); return () => window.removeEventListener('keydown', handle); });
  const actionFooter = room.gameStatus === 'place_tile' && ownTurn
    ? <div className="cc-tile-action-controls"><div className="cc-rotate"><ActionButton disabled={!enabled} onClick={() => rotate(-1)} aria-label="逆时针旋转地块"><RotateCcw size={17} /><span className="cc-rotation-label">左转</span></ActionButton><span>{current.rot * 90}°</span><ActionButton disabled={!enabled} onClick={() => rotate(1)} aria-label="顺时针旋转地块"><span className="cc-rotation-label">右转</span><RotateCw size={17} /></ActionButton></div><ActionButton variant="primary" className="cc-confirm" disabled={!enabled || !selected} onClick={confirmTile}><Check size={17} />确认地块</ActionButton></div>
    : room.gameStatus === 'place_meeple' && ownTurn
      ? <div className="cc-claim-actions"><ActionButton disabled={!enabled} onClick={() => session.submit('game_place_meeple', { feature: '', turnNumber: room.turnNumber })}>跳过随从</ActionButton><ActionButton variant="primary" disabled={!enabled || !claim?.available} onClick={() => session.submit('game_place_meeple', { feature: claim!.feature.id, turnNumber: room.turnNumber })}>确认随从</ActionButton></div>
      : room.gameStatus === 'turn_result' && ownTurn
        ? <ActionButton variant="primary" disabled={!enabled} onClick={() => session.submit('game_next_turn', { turnNumber: room.turnNumber })}>下一回合<ChevronRight size={17} /></ActionButton>
        : room.gameStatus === 'end' ? <ActionButton onClick={() => setReview(false)}>返回结算</ActionButton> : null;
  const headerActions = [ { id: 'rules' as const, label: "对局玩法速查", onAction: () => setGuide(true), icon: <><BookOpen size={18} /></> } ];
  if (room.gameStatus === 'end' && !review) return <Results data={data} onExit={onLeave} onReview={() => setReview(true)} onRematch={onStartNextMatch} enabled={session.connection.status === 'connected' && !session.pending} rematchPending={startNextMatchPending} />;
  return <GameMatchViewport topbar={<GameMatchTopbar
        onBack={onLeave}
        backLabel="离开当前牌桌"
        kicker="CARCASSONNE · 房间号"
        title={data.roomID}
        deadline={room.turnDeadline}
        actions={headerActions} />}><div className="cc-play" data-game-play-content><>
      <GameScrollRegion name="carcassonne-players" axis="x" className="cc-player-strip" data-game-match-peer aria-label="同桌建筑师">{room.playerOrder.map((id, index) => <article key={id} className={room.currentPlayer === id ? 'cc-current-player' : ''}><PlayerAvatar name={playerName(id, room.players)} avatar={room.players[id]?.avatar} ai={room.players[id]?.ai} size={30} /><span><b>{playerName(id, room.players)}{id === data.playerId && ' · 你'}</b><small><Meeple color={COLORS[index]} size={12} />{data.playerData[id]?.supply} / 7</small></span><strong>{data.playerData[id]?.score}<small>分</small></strong></article>)}</GameScrollRegion>
      <div className="cc-turn-line" data-game-match-peer><span title={turnCaption}>{turnCaption}</span><b>{phaseLabels[room.gameStatus]}</b><span className="cc-deck-count" data-carcassonne-deck-count>{room.deckCount} 块待抽</span>{room.gameStatus === 'end' && <button type="button" onClick={() => setReview(false)}>返回结算</button>}</div>
      <GameBoardActionLayout label="拼城与当前行动" variant="sidebar" className="cc-play-grid" actionBudget={{normal:280,compact:190}} board={<Board tiles={room.board} claims={room.claims} order={room.playerOrder} observation={{matchID:data.matchID,seq:data.seq,selfID:data.playerId,currentPlayer:room.currentPlayer,actions:room.activityLog,live:session.connection.status === 'connected' && !guide && room.gameStatus !== 'end'}} playerNames={Object.fromEntries(room.playerOrder.map(id=>[id,playerName(id,room.players)]))} options={enabled ? visible : []} selected={selected} highlight={claim?.region} interaction={room.gameStatus === 'place_tile' ? 'tile' : room.gameStatus === 'place_meeple' ? 'meeple' : 'readonly'} previewClaim={ownTurn && room.gameStatus === 'place_meeple' && claim?.available && room.lastTile ? { tile:room.lastTile, feature:claim.feature, owner:data.playerId } : undefined} onPick={chooseTile} minTileSize={mobile ? 48 : 0} focusTile={mobile && room.gameStatus === 'place_meeple' ? room.lastTile ?? undefined : undefined} data-game-layout-region="board" data-game-region-priority="essential" data-game-region-label="棋盘" />} actions={<section className="cc-action-panel" data-carcassonne-phase={room.gameStatus} data-carcassonne-claim-rows={Math.ceil(room.claimOptions.length / 3)} data-game-layout-region="actions" data-game-region-priority="essential" data-game-region-label="当前行动" data-game-match-surface><GameScrollRegion name="carcassonne-actions" className="cc-action-content" aria-label="当前回合操作">
          {session.feedback && <Feedback error>{session.feedback}</Feedback>}
          {room.gameStatus === 'waiting' && <><h2>同桌正在入场。</h2><p>所有玩家同步完成后，开始这片风景。</p></>}
          {room.gameStatus === 'place_tile' && <><small>01 / BUILD THE LANDSCAPE</small><h2>{ownTurn ? '这一块，落在哪里？' : '同桌正在拼入地块。'}</h2><div className="cc-current-tile"><TileArt type={room.currentTile} rot={current.rot} /><div><h3>{TILES[room.currentTile]?.name}<small className="cc-tile-rotation">{current.rot * 90}°</small></h3>{mobile ? <p className="cc-tile-hint">{!ownTurn ? '等待同桌拼入地块。' : selected ? '已预览，确认后拼入。' : options.length ? '点击绿色空位预览。' : '当前方向没有落点，请旋转。'}</p> : <p>城市接城市，道路接道路。每条相邻边都要匹配。</p>}</div></div>
            {ownTurn && <>{!mobile && <div className="cc-candidates">{visible.map((tile, index) => <button type="button" key={`${tile.x},${tile.y}`} disabled={!enabled} aria-label={`选择候选 ${String.fromCharCode(65 + index)}`} aria-pressed={selected?.x === tile.x && selected?.y === tile.y} onClick={() => chooseTile(tile)}><b>{String.fromCharCode(65 + index)}</b><span>{tile.x}, {tile.y}</span></button>)}</div>}{!mobile && !options.length && <p>当前方向没有落点，试试旋转。</p>}{!mobile && options.length > 6 && <div className="cc-candidate-pages"><ActionButton disabled={page === 0} onClick={() => setChoice({ ...current, key, page: page - 1 })}>上一组</ActionButton><span>{page + 1} / {Math.ceil(options.length / 6)}</span><ActionButton disabled={(page + 1) * 6 >= options.length} onClick={() => setChoice({ ...current, key, page: page + 1 })}>下一组</ActionButton></div>}{!mobile && <p className="cc-selection-note">{selected ? `已预览 (${selected.x}, ${selected.y})，确认后拼入。` : '选择绿色字母位置，先预览再确认。'}</p>}</>}
          </>}
          {room.gameStatus === 'place_meeple' && <><small>02 / CHOOSE YOUR ROLE</small><h2>{ownTurn ? mobile ? '选择随从（可跳过）' : '要派出一枚随从吗？' : '同桌正在选择驻守。'}</h2><p className="cc-claim-hint">仅能驻守刚拼入地块上的无人占领区域。</p>{ownTurn && <><div className="cc-claim-options">{room.claimOptions.map(option => {
            const peers = room.claimOptions.filter(value => value.feature.kind === option.feature.kind);
            const ordinal = peers.length > 1 ? peers.findIndex(value => value.feature.id === option.feature.id) + 1 : '';
            const unavailable = data.playerData[data.playerId]?.supply === 0 ? '无可用随从' : option.reason?.includes('随从') ? '已有驻守' : option.reason;
            return <button type="button" key={option.feature.id} disabled={!option.available} title={option.reason || undefined} aria-label={`选择${ROLE[option.feature.kind]?.name} ${option.feature.id}`} aria-pressed={option.feature.id === current.feature} onClick={() => setChoice({ ...current, key, feature: option.feature.id })}>
              <span className="cc-claim-name"><Meeple size={mobile ? 18 : 22} color={COLORS[room.playerOrder.indexOf(data.playerId)]} lying={option.feature.kind === 'field'} /><b>{mobile ? `${ROLE[option.feature.kind]?.name}${ordinal}` : `${ROLE[option.feature.kind]?.name} · ${ROLE[option.feature.kind]?.place}`}</b></span>
              <small className="cc-claim-details">{mobile ? option.available ? <><span className="cc-claim-terrain">{ROLE[option.feature.kind]?.place}·{option.feature.kind === 'field' ? `${option.cities}城` : `${option.region.tiles.length}块`}</span><span>{option.feature.kind === 'field' ? '终局3分/城' : option.region.complete ? '已完成' : '未完成'}</span></> : unavailable : option.available ? option.feature.kind === 'field' ? `留到终局 · 当前相邻完成城市 ${option.cities}` : `${option.region.tiles.length} 块地 · ${option.region.complete ? '已完成' : '尚未完成'}` : option.reason}</small>
            </button>;
          })}</div>{!room.claimOptions.length && <p>本手没有可驻守区域，可以直接跳过。</p>}{!mobile && claim?.feature.kind === 'field' && <Feedback>农夫留到终局，每座相邻完成城市计 3 分；同一座城市只计一次。</Feedback>}</>}</>}
          {room.gameStatus === 'turn_result' && <><small>03 / EVERY POINT COUNTS</small><h2>这一手，风景又近了一步。</h2>{room.awards.length ? room.awards.map((award, index) => <article className="cc-award" key={index}><b>{ROLE[award.kind]?.place} · {award.points} 分</b><p>{award.kind === 'city' ? `${award.region.tiles.length} 地块 × 2 + ${award.region.shields} 纹章 × 2` : award.kind === 'field' ? `${award.cities} 座完成城市 × 3` : `${award.region.tiles.length} 地块 × 1`}</p><small>{award.winners.map(id => playerName(id, room.players)).join('、')}获得全额 · 收回 {award.returned.length} 枚随从</small></article>) : <p>本手没有完成区域，驻守随从继续等待。</p>}<p>计分结束后自动交给下一位建筑师。</p></>}
          {room.gameStatus === 'end' && <><Trophy size={26} /><h2>这片风景，已经完成。</h2><p>地图仅供复盘，得分与随从已完成终局结算。</p></>}
        </GameScrollRegion><footer className="cc-action-footer" data-carcassonne-action-footer>{actionFooter}</footer></section>} />
    </>{guide && <Dialog title="拼城玩法速查" eyebrow="CARCASSONNE · CLASSIC" onClose={() => setGuide(false)} footer={<ActionButton variant="primary" onClick={() => setGuide(false)}>回到当前对局</ActionButton>}><GameRulesSummary items={quickRules} note={mobile
      ? '拖动地图查看，双指缩放；点击绿色空位预览，确认后拼入。'
      : '拖动或缩放地图查看。R 右转，Shift + R 左转，Enter 确认，Esc 撤销预览。'} /></Dialog>}</div></GameMatchViewport>;
}
