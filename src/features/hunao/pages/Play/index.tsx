import { useCallback, useEffect, useRef, useState } from 'react';
import type { HunaoRacer } from '@/api/generated/game-platform';
import { GameMatchTopbar } from '@/components/GameUI/GameMatchTopbar';
import { ArrowRight, Check, Dices, Flag, Footprints, Trophy } from 'lucide-react';
import { GameActionPanel, GameBoardActionLayout, GameMatchViewport, GameScrollRegion, ResponsiveDialog } from '@/components/GameUI/GameUI';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { AthleteCard, AthletePortrait } from '../../components/Artwork';
import { Track } from '../../components/Track';
import { Avatar } from '../../components/Shell';
import { athlete, playerColor } from '../../model/catalog';
import { playerName, type GameSnapshot } from '../../model/session';
import type { HunaoSession } from '../../hooks/useHunaoSession';
import { HunaoEffects, useHunaoEffects } from '../../motion/Effects';
import { RaceReveal } from '../../motion/Ceremony';
import { useRacePresentation } from '../../motion/useRacePresentation';
import { RaceAction } from '../../components/RaceAction';
import { RacerDetails } from '../../components/RacerDetails';
import { AthleteDetails } from '../../components/AthleteDetails';
import { PlayerStrip } from '../../components/PlayerStrip';
import { RoundResult } from '../../components/RoundResult';
import { EventLog } from '../../components/EventLog';
import { SelectionInfo, SelectionStage, SelectionStatus, selectionActionBudget } from '../../components/SelectionStage';
const stageLabels: Record<string, string> = { waiting: '同步选手', draft: '招募队伍', lineup: '秘密选人', race: '比赛进行中', 'race-result': '本场结算', end: '赛事结束' };
type PlayProps = { session: HunaoSession; data: GameSnapshot; onLeave: () => void; onNextMatch: () => void; nextPending: boolean };
export function Play(props: PlayProps) { return <HunaoEffects><PlaySurface {...props} /></HunaoEffects>; }
function PlaySurface({ session, data, onLeave, onNextMatch, nextPending }: PlayProps) {
  const [selected, setSelected] = useState(''), [detail, setDetail] = useState(''), [panel, setPanel] = useState(''), [tile, setTile] = useState<number | null>(null), [review, setReview] = useState(false);
  const [roundReview, setRoundReview] = useState(false);
  useEffect(() => setRoundReview(false), [data.matchID, data.roomData.lap, data.roomData.gameStatus]);
  const [tileSelection, setTileSelection] = useState<{ id: string; racer: HunaoRacer }[]>([]);
  const d = data.roomData, race = d.race, me = data.playerData[data.playerId], pending = race?.pending;
  const presentation = useRacePresentation(data, session.connection.status === 'connected', session.connection.epoch.current);
  const effects = useHunaoEffects();
  const skipPresentation = useCallback(() => { presentation.skip(); effects.clear(); }, [presentation.skip, effects]);
  useEffect(() => effects.clear(), [effects, data.matchID, d.lap, session.connection.status, session.connection.epoch.current, presentation.reduced]);
  const writable = session.connection.status === 'connected' && !session.pending;
  const mine = d.gameStatus === 'lineup' ? !me?.locked : d.gameStatus === 'race-result' ? !me?.nextReady : d.currentPlayer === data.playerId;
  useEffect(() => setSelected(''), [data.matchID, data.phaseVersion, d.gameStatus, pending?.key]);
  const a = athlete(detail), players = d.players, selecting = d.gameStatus === 'draft' || d.gameStatus === 'lineup';
  const eventOrigin = useRef<HTMLDivElement>(null), recruited = useRef(data.ownTeam.length);
  useEffect(() => {
    if (d.gameStatus === 'draft' && data.ownTeam.length > recruited.current && eventOrigin.current) effects.burst({ element: eventOrigin.current, kind: 'select', count: 28 });
    recruited.current = data.ownTeam.length;
  }, [d.gameStatus, data.ownTeam.length, effects]);
  const inspectPlayer = (id: string) => {
    const racer = presentation.racers.find(r => d.playerOrder[r.player] === id);
    setTileSelection(racer ? [{ id, racer }] : []); setTile(racer?.pos ?? 0); skipPresentation();
  };
  const playerLegend = <PlayerStrip data={data} racers={presentation.racers} reduced={presentation.reduced} onOpen={inspectPlayer} presentation="track" />;
  if (d.gameStatus === 'end' && data.result && !review) return <RoundResult kind="final" data={data} writable={writable} pending={!!session.pending} onLeave={onLeave} onReview={() => { skipPresentation(); setReview(true); }} onRestart={onNextMatch} restartPending={nextPending} feedback={session.feedback} />;
  const submit = () => {
    if (!writable || !mine) return;
    skipPresentation();
    if (d.gameStatus === 'draft' && selected) session.submit('game_draft_athlete', { athleteID: selected });
    if (d.gameStatus === 'lineup' && selected) session.submit('game_lock_athlete', { athleteID: selected });
    if (d.gameStatus === 'race') session.submit('game_race_action', pending ? { decisionKey: pending.key, answer: selected || (pending.options.length === 1 ? pending.options[0].value : '') } : { answer: 'begin' });
    if (d.gameStatus === 'race-result') session.submit('game_next_race');
  };
  const needsSelection = d.gameStatus === 'draft' || d.gameStatus === 'lineup' || d.gameStatus === 'race' && !!pending && pending.options.length !== 1;
  const ready = mine && writable && (!needsSelection || !!selected);
  const optionLabel = pending?.options.find(option => option.value === selected)?.label ?? (pending?.options.length === 1 ? pending.options[0].label : '确认选择');
  const label = d.gameStatus === 'draft' ? '确认招募' : d.gameStatus === 'lineup' ? me?.locked ? '已锁定，等待揭晓' : '锁定出场' : d.gameStatus === 'race-result' ? me?.nextReady ? '等待队友准备' : '准备下一场' : d.gameStatus === 'race' ? pending ? optionLabel : '开始本回合' : '等待同步';
  const inspectTile = (position: number) => { setTileSelection(presentation.racers.filter(r => r.pos === position).map(racer => ({ id: d.playerOrder[racer.player], racer }))); setTile(position); skipPresentation(); };
  const cards = <div className="hn-card-grid">{(d.gameStatus === 'draft' ? d.pool : data.ownTeam).map((id, index) => <AthleteCard key={id} id={id} entranceIndex={index} selected={selected === id} used={d.gameStatus === 'lineup' && me?.used.includes(id)} disabled={!writable || !mine || d.gameStatus === 'lineup' && me?.used.includes(id)} onSelect={() => setSelected(current => current === id ? '' : id)} onDetail={() => setDetail(id)} />)}</div>;
  const board = selecting
    ? <SelectionStage data={data} mine={mine} reduced={presentation.reduced} feedback={session.feedback} originRef={eventOrigin}>{cards}</SelectionStage>
    : d.gameStatus === 'waiting' ? <GameScrollRegion name="hunao-athlete-pool" aria-label="我的出场队伍" className="hn-pool">{cards}</GameScrollRegion>
    : <div className="hn-race-board"><div className="hn-track-stage">{race && <Track race={race} racers={presentation.racers} cue={presentation.cue} duration={presentation.duration} reduced={presentation.reduced} players={players} order={d.playerOrder} fast={presentation.fast} onFast={() => presentation.setFast(value => !value)} onSkip={skipPresentation} onTile={inspectTile} legend={playerLegend} status={mine ? '轮到你选择了' : `等待${playerName(d.currentPlayer, players)}`} onScores={() => setPanel('scores')} />}</div>{presentation.cue?.kind === 'intro' && <RaceReveal racers={presentation.racers} players={players} order={d.playerOrder} lap={d.lap} duration={presentation.duration} onSkip={skipPresentation} />}</div>;
  const body = selecting ? <SelectionInfo data={data} selected={selected || data.ownLineup || ''} /> : <>
    {session.feedback && <p role="alert">{session.feedback}</p>}
    {d.gameStatus === 'race' && race && <RaceAction race={race} pending={pending} mine={mine} writable={writable} actorName={playerName(d.currentPlayer, players)} selected={selected} onSelect={value => { skipPresentation(); setSelected(current => current === value ? '' : value); }} onDetail={setDetail} />}
    {(d.gameStatus === 'race-result' || d.gameStatus === 'end') && <><h2>{d.gameStatus === 'end' ? '四场比赛已结束。' : '本场结束。'}</h2><p className="hn-round-own-score">本场 <b>+{me.roundScores.at(-1) ?? 0}</b> 分 · 总积分 <b>{me.score}</b> 分</p>{d.gameStatus !== 'end' && <dl className="hn-next-race"><div><dt>下一场</dt><dd>{d.schedule === 'alternating' && (d.lap + 1) % 2 ? '狂野赛道' : '温和赛道'}</dd></div><div><dt>先手</dt><dd>{playerName(d.playerOrder[d.starter ?? 0], players)}</dd></div></dl>}</>}
  </>;
  if (d.gameStatus === 'race-result' && race && !roundReview && !presentation.cue) return <RoundResult kind="round" data={data} writable={writable} pending={!!session.pending} onLeave={onLeave} onReview={() => { skipPresentation(); setRoundReview(true); }} onNext={submit} feedback={session.feedback} />;
  const lastEvent = presentation.cue?.event ?? d.activityLog.at(-1);
  const eventText = lastEvent?.kind === 'move' ? lastEvent.motion === 'warp' ? '换个位置，不触发越过。' : lastEvent.motion === 'push' ? '怪队友挤了挤，位置变了！' : '怪队友到位了，继续看好连锁。' : lastEvent?.text;
  const ownRacer = presentation.racers.find(r => d.playerOrder[r.player] === data.playerId);
  return <><GameMatchViewport variant="board-with-sidebar" topbar={<GameMatchTopbar title={`第 ${d.lap + 1} / 4 场 · ${stageLabels[d.gameStatus]}`} onBack={onLeave} backLabel="暂时离开运动会" deadline={d.turnDeadline} actions={[{ id: 'rules', label: '玩法与选手', onAction: () => setPanel('rules') }, { id: 'activity', label: '赛事记录', onAction: () => setPanel('activity') }]} />}>
    <div className={`hn-play-content${selecting ? ' hn-selection-content' : ''}`} data-game-play-content data-hunao-scene={selecting ? 'selection' : 'race'}>
      {!selecting && <div className="hn-match-status" ref={eventOrigin} data-event-kind={lastEvent?.kind} role="status">{lastEvent?.source ? <AthletePortrait id={lastEvent.source} size={32} /> : <Flag size={17} />}<span title={eventText}><strong className="hn-event-title">{presentation.cue?.kind === 'intro' ? '怪队友亮相，准备开跑。' : lastEvent?.title ?? (ownRacer ? `${athlete(ownRacer.id)?.name} · ${ownRacer.pos === 0 ? '起点' : `${ownRacer.pos}格`}` : d.currentPlayer ? playerName(d.currentPlayer, players) : stageLabels[d.gameStatus])}</strong><small>{eventText ?? '怪队友俱乐部'}</small></span>{lastEvent?.kind === 'roll' ? <Dices size={18} /> : lastEvent?.kind === 'finish' ? <Trophy size={18} /> : <Footprints size={18} />}</div>}
      <GameBoardActionLayout label={selecting ? '选手卡牌与确认' : '运动会赛道与操作'} variant="sidebar" actionBudget={selecting ? selectionActionBudget : { normal: 156, compact: 148 }} board={board} actions={<GameActionPanel name="hunao-current-action" label="当前操作" className={selecting ? 'hn-selection-action' : ''} primary={selecting
        ? <div className="hn-selection-confirm"><SelectionStatus data={data} selected={selected} mine={mine} writable={writable} onClear={() => setSelected('')} /><ActionButton variant="primary" pending={!!session.pending} disabled={!ready} onClick={submit}>{d.gameStatus === 'lineup' && me.locked ? '已锁定' : mine ? label : '等待当前玩家'}<ArrowRight size={17} /></ActionButton></div>
        : <ActionButton variant="primary" pending={!!session.pending && !review} disabled={!roundReview && d.gameStatus !== 'race-result' && !review && !ready} onClick={d.gameStatus === 'race-result' ? () => { skipPresentation(); setRoundReview(false); } : review ? () => setReview(false) : submit}>{mine && (d.gameStatus === 'race' ? <Dices size={18} /> : <Check size={18} />)}{roundReview ? '返回本场结算' : d.gameStatus === 'race-result' ? '查看本场结算' : review ? '返回最终积分榜' : mine ? label : '等待当前玩家'}</ActionButton>}>{body}</GameActionPanel>} />
    </div>
  </GameMatchViewport>
    {a && <ResponsiveDialog themeClassName="hunao-root" title={a.name} onClose={() => setDetail('')}><AthleteDetails id={a.id} /></ResponsiveDialog>}
    {tile != null && <ResponsiveDialog themeClassName="hunao-root" title={tile === 0 ? '起点选手' : `${tile} 格选手`} onClose={() => setTile(null)}>{tileSelection.length > 0 && <p>选手继续比赛，位置和能力实时更新。</p>}{tileSelection.map(({ id, racer }) => <RacerDetails key={id} racer={race?.racers.find(r => d.playerOrder[r.player] === id) ?? racer} name={playerName(id, players)} onDetail={id => { setDetail(id); setTile(null); }} />)}{tileSelection.length === 0 && <p>这里暂时没有选手。</p>}</ResponsiveDialog>}
    {panel && <ResponsiveDialog themeClassName="hunao-root" eyebrow={panel === 'activity' ? 'MAGICAL ATHLETE' : undefined} title={panel === 'scores' ? '参赛者积分' : panel === 'rules' ? '玩法与本场选手' : '本场事件记录'} onClose={() => setPanel('')}>{panel === 'scores' ? <div className="hn-scores-dialog">{d.playerOrder.map((id, index) => <div key={id}><span style={{ color: playerColor(index) }}>{index + 1}</span><Avatar name={playerName(id, players)} avatar={players[id].avatar} ai={players[id].ai} /><strong>{playerName(id, players)}</strong><b>{data.playerData[id].score} 分</b></div>)}</div> : panel === 'activity' ? <EventLog data={data} /> : <><p>两轮蛇形招募，每人四名选手；每场秘密派出一名，四场累计积分。第二名产生后本场立即结束。</p><p>绊倒跳过下次主移动；传送不触发越过；同时到格不触发共同停格能力。可选能力可以放弃。</p>{race ? race.racers.map(r => <RacerDetails key={r.player} racer={r} name={playerName(d.playerOrder[r.player], players)} onDetail={id => { setDetail(id); setPanel(''); }} />) : <div className="hn-card-grid">{data.ownTeam.map(id => <AthleteCard key={id} id={id} readonly onDetail={() => { setDetail(id); setPanel(''); }} />)}</div>}</>}</ResponsiveDialog>}
  </>;
}
