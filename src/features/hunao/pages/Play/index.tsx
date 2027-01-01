import { useCallback, useEffect, useRef, useState } from 'react';
import type { HunaoRacer } from '@/api/generated/game-platform';
import { GameMatchTopbar } from '@/components/GameUI/GameMatchTopbar';
import { Check, Dices, Flag, Footprints, Trophy } from 'lucide-react';
import { GameActionPanel, GameBoardActionLayout, GameMatchViewport, GameScrollRegion, ResponsiveDialog } from '@/components/GameUI/GameUI';
import { GameFinalResult, GameFinalResultHero, GameFinalResultActions, GameFinalResultStandings } from '@/components/GameUI/GameFinalResult';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { ResultShareAction } from '@/features/game-core/result-share/ResultShareAction';
import { AthleteCard, AthletePortrait } from '../../components/Artwork';
import { Track } from '../../components/Track';
import { Avatar } from '../../components/Shell';
import { athlete, playerColor } from '../../model/catalog';
import { playerName, type GameSnapshot } from '../../model/session';
import type { HunaoSession } from '../../hooks/useHunaoSession';
import podium from '../../assets/podium.webp';
import { HunaoEffects, useHunaoEffects } from '../../motion/Effects';
import { FinalCelebration, RaceReveal, RoundCeremony, ScoreCount } from '../../motion/Ceremony';
import { useRacePresentation } from '../../motion/useRacePresentation';
import { RaceAction } from '../../components/RaceAction';
import { RacerDetails } from '../../components/RacerDetails';
import { AthleteDetails } from '../../components/AthleteDetails';
import { PlayerStrip } from '../../components/PlayerStrip';
import { GameHorizontalRail } from '@/components/GameUI/GameHorizontalRail';
const stageLabels: Record<string, string> = { waiting: '同步选手', draft: '招募队伍', lineup: '秘密选人', race: '比赛进行中', 'race-result': '本场结算', end: '赛事结束' };
type PlayProps = { session: HunaoSession; data: GameSnapshot; onLeave: () => void; onNextMatch: () => void; nextPending: boolean };
export function Play(props: PlayProps) { return <HunaoEffects><PlaySurface {...props} /></HunaoEffects>; }
function PlaySurface({ session, data, onLeave, onNextMatch, nextPending }: PlayProps) {
  const [selected, setSelected] = useState(''), [detail, setDetail] = useState(''), [panel, setPanel] = useState(''), [tile, setTile] = useState<number | null>(null), [review, setReview] = useState(false);
  const [tileSelection, setTileSelection] = useState<{ id: string; racer: HunaoRacer }[]>([]);
  const d = data.roomData, race = d.race, me = data.playerData[data.playerId], pending = race?.pending;
  const presentation = useRacePresentation(data, session.connection.status === 'connected', session.connection.epoch.current);
  const effects = useHunaoEffects();
  const skipPresentation = useCallback(() => { presentation.skip(); effects.clear(); }, [presentation.skip, effects]);
  useEffect(() => effects.clear(), [effects, data.matchID, d.lap, session.connection.status, session.connection.epoch.current, presentation.reduced]);
  const writable = session.connection.status === 'connected' && !session.pending;
  const mine = d.gameStatus === 'lineup' ? !me?.locked : d.gameStatus === 'race-result' ? !me?.nextReady : d.currentPlayer === data.playerId;
  useEffect(() => setSelected(''), [data.matchID, data.phaseVersion, d.gameStatus, pending?.key]);
  const a = athlete(detail), players = d.players;
  const eventOrigin = useRef<HTMLDivElement>(null), recruited = useRef(data.ownTeam.length);
  useEffect(() => {
    if (d.gameStatus === 'draft' && data.ownTeam.length > recruited.current && eventOrigin.current) effects.burst({ element: eventOrigin.current, kind: 'select', count: 28 });
    recruited.current = data.ownTeam.length;
  }, [d.gameStatus, data.ownTeam.length, effects]);
  const inspectPlayer = (id: string) => {
    const racer = presentation.racers.find(r => d.playerOrder[r.player] === id);
    setTileSelection(racer ? [{ id, racer }] : []); setTile(racer?.pos ?? 0); skipPresentation();
  };
  const scores = <PlayerStrip data={data} racers={presentation.racers} reduced={presentation.reduced} onOpen={inspectPlayer} presentation="track" />;
  if (d.gameStatus === 'end' && data.result && !review) return <GameFinalResult presentation="standard" mobileInset="self" heading="胡闹运动会 · 最终结算" headerActions={<ResultShareAction gameType="hunao" matchID={data.matchID} presentation="icon" />} heroDecoration={<><img src={podium} alt="" /><FinalCelebration active={!!presentation.cue} /></>} hero={<GameFinalResultHero mark={<Trophy size={28} />} kicker="MAGICAL ATHLETE" title={data.result.winnerIDs.includes(data.playerId) ? '怪队友，拿下这一局。' : '四场意外，都是好故事。'} description={data.result.winnerIDs.length > 1 ? '最高分并列，一起庆祝。' : '名次、星格与能力积分已累计完成。'} />} standings={<GameFinalResultStandings title="最终排名" players={[...d.playerOrder].sort((left, right) => data.result!.ranks[left] - data.result!.ranks[right]).map(id => ({ id, rank: data.result!.ranks[id], value: data.result!.scores[id], unit: '分', name: playerName(id, players), avatar: <Avatar name={playerName(id, players)} avatar={players[id].avatar} ai={players[id].ai} />, detail: `四场 ${data.playerData[id].roundScores.join(' / ')}`, self: id === data.playerId, winner: data.result!.ranks[id] === 1 }))} />} summary={<div><h2>四场积分</h2>{d.playerOrder.map(id => <p key={id}>{playerName(id, players)} · {data.playerData[id].roundScores.join(' / ')} 分 · 总分 <ScoreCount value={data.playerData[id].score} reduced={presentation.reduced || !presentation.cue} from={Math.max(0, data.playerData[id].score - (data.playerData[id].roundScores.at(-1) ?? 0))} /></p>)}</div>} actions={<GameFinalResultActions mode="live" share={{ gameType: 'hunao', matchID: data.matchID }} onViewBoard={() => setReview(true)} viewBoardLabel="回看最后一场" onLeave={onLeave} canRestart={data.ownerID === data.playerId} onRestart={onNextMatch} restartPending={nextPending} restartDisabled={!writable} />} />;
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
  const board = d.gameStatus === 'draft' || d.gameStatus === 'lineup' || d.gameStatus === 'waiting'
    ? <GameScrollRegion name="hunao-athlete-pool" aria-label={d.gameStatus === 'draft' ? '招募选手池' : '我的出场队伍'} className="hn-pool"><div className="hn-card-grid">{(d.gameStatus === 'draft' ? d.pool : data.ownTeam).map((id, index) => <AthleteCard key={id} id={id} entranceIndex={index} selected={selected === id} used={d.gameStatus === 'lineup' && me?.used.includes(id)} disabled={!writable || !mine || d.gameStatus === 'lineup' && me?.used.includes(id)} onSelect={() => setSelected(current => current === id ? '' : id)} onDetail={() => setDetail(id)} />)}</div></GameScrollRegion>
    : <div className="hn-race-board"><div className="hn-track-stage">{race && <Track race={race} racers={presentation.racers} cue={presentation.cue} duration={presentation.duration} reduced={presentation.reduced} players={players} order={d.playerOrder} fast={presentation.fast} onFast={() => presentation.setFast(value => !value)} onSkip={skipPresentation} onTile={inspectTile} legend={scores} status={mine ? '轮到你选择了' : `等待${playerName(d.currentPlayer, players)}`} onScores={() => setPanel('scores')} />}{d.gameStatus === 'race-result' && !presentation.cue && race && <RoundCeremony racers={race.racers} players={players} order={d.playerOrder} scores={d.playerOrder.map(id => data.playerData[id].roundScores.at(-1) ?? 0)} reason={race.endReason} />}</div>{presentation.cue?.kind === 'intro' && <RaceReveal racers={presentation.racers} players={players} order={d.playerOrder} lap={d.lap} duration={presentation.duration} onSkip={skipPresentation} />}</div>;
  const body = <>
    {session.feedback && <p role="alert">{session.feedback}</p>}
    {d.gameStatus === 'draft' && <><div className="hn-selection-heading">{selected ? <AthletePortrait id={selected} size={40} /> : <Flag size={24} />}<div><h2>{selected ? athlete(selected)?.name : mine ? '挑一位怪队友。' : `等待${playerName(d.currentPlayer, players)}招募`}</h2><p>{selected ? athlete(selected)?.power : `第 ${d.draftRound + 1} 轮 · 已招募 ${data.ownTeam.length} / 4 名`}</p></div>{selected && <ActionButton variant="quiet" aria-label="取消选择" onClick={() => setSelected('')}>取消</ActionButton>}</div>
      <GameHorizontalRail name="hunao-draft-order" label="蛇形招募顺序，可左右滑动" activeID={String(d.draftIndex)} itemIDs={d.draftOrder.map((_, index) => String(index))} reduced={presentation.reduced} railClassName="hn-draft-rail">
        {d.draftOrder.map((id, index) => <span data-game-rail-item={index} key={`${id}-${index}`} data-current={index === d.draftIndex || undefined}>{playerName(id, players)}</span>)}
      </GameHorizontalRail></>}
    {d.gameStatus === 'lineup' && <><div className="hn-selection-heading">{selected || data.ownLineup ? <AthletePortrait id={selected || data.ownLineup || ''} size={40} /> : <Flag size={24} />}<div><h2>{me.locked ? '出场已锁定。' : selected ? `派出${athlete(selected)?.name}` : '秘密派出一位怪队友。'}</h2><p>{me.locked ? '等待队友锁定后，一起揭晓。' : selected ? athlete(selected)?.power : `本场先手：${playerName(d.playerOrder[d.starter ?? 0], players)}`}</p></div>{selected && !me.locked && <ActionButton variant="quiet" aria-label="取消选择" onClick={() => setSelected('')}>取消</ActionButton>}</div>
      <GameHorizontalRail name="hunao-lineup-locks" label="出场锁定情况，可左右滑动" activeID={data.playerId} itemIDs={d.playerOrder} reduced={presentation.reduced} className="hn-lineup-rail" railClassName="hn-lineup-readiness">{d.playerOrder.map((id, index) => <span data-game-rail-item={id} key={id} data-locked={data.playerData[id].locked || undefined} style={{ borderColor: playerColor(index) }}><span title={playerName(id, players)}>{playerName(id, players)}</span>{data.playerData[id].locked ? <Check size={14} /> : <span aria-label="等待锁定">·</span>}</span>)}</GameHorizontalRail>
    </>}
    {d.gameStatus === 'race' && race && <RaceAction race={race} pending={pending} mine={mine} writable={writable} actorName={playerName(d.currentPlayer, players)} selected={selected} onSelect={value => { skipPresentation(); setSelected(current => current === value ? '' : value); }} onDetail={setDetail} />}
    {(d.gameStatus === 'race-result' || d.gameStatus === 'end') && <><h2>{d.gameStatus === 'end' ? '四场比赛已结束。' : '本场结束。'}</h2><p className="hn-round-own-score">本场 <b>+{me.roundScores.at(-1) ?? 0}</b> 分 · 总积分 <b>{me.score}</b> 分</p>{d.gameStatus !== 'end' && <dl className="hn-next-race"><div><dt>下一场</dt><dd>{d.schedule === 'alternating' && (d.lap + 1) % 2 ? '狂野赛道' : '温和赛道'}</dd></div><div><dt>先手</dt><dd>{playerName(d.playerOrder[d.starter ?? 0], players)}</dd></div></dl>}</>}
  </>;
  const lastEvent = presentation.cue?.event ?? d.activityLog.at(-1);
  const eventText = lastEvent?.kind === 'move' ? lastEvent.motion === 'warp' ? '换个位置，不触发越过。' : lastEvent.motion === 'push' ? '怪队友挤了挤，位置变了！' : '怪队友到位了，继续看好连锁。' : lastEvent?.text;
  const ownRacer = presentation.racers.find(r => d.playerOrder[r.player] === data.playerId);
  return <><GameMatchViewport variant="board-with-sidebar" topbar={<GameMatchTopbar title={`第 ${d.lap + 1} / 4 场 · ${stageLabels[d.gameStatus]}`} onBack={onLeave} backLabel="暂时离开运动会" deadline={d.turnDeadline} actions={[{ id: 'rules', label: '玩法与选手', onAction: () => setPanel('rules') }, { id: 'activity', label: '赛事记录', onAction: () => setPanel('activity') }]} />}>
    <div className="hn-play-content" data-game-play-content><div className="hn-match-status" ref={eventOrigin} data-event-kind={lastEvent?.kind} role="status">{lastEvent?.source ? <AthletePortrait id={lastEvent.source} size={32} /> : <Flag size={17} />}<span title={eventText}><strong className="hn-event-title">{presentation.cue?.kind === 'intro' ? '怪队友亮相，准备开跑。' : lastEvent?.title ?? (ownRacer ? `${athlete(ownRacer.id)?.name} · ${ownRacer.pos === 0 ? '起点' : `${ownRacer.pos}格`}` : d.currentPlayer ? playerName(d.currentPlayer, players) : stageLabels[d.gameStatus])}</strong><small>{eventText ?? '怪队友俱乐部'}</small></span>{lastEvent?.kind === 'roll' ? <Dices size={18} /> : lastEvent?.kind === 'finish' ? <Trophy size={18} /> : <Footprints size={18} />}</div><GameBoardActionLayout label="运动会赛道与操作" variant="sidebar" actionBudget={{ normal: 206, compact: 174 }} board={board} actions={<GameActionPanel name="hunao-current-action" label="当前操作" primary={<ActionButton variant="primary" pending={!!session.pending && !review} disabled={!review && !ready} onClick={review ? () => setReview(false) : submit}>{mine && (d.gameStatus === 'race' ? <Dices size={18} /> : <Check size={18} />)}{review ? '返回最终排名' : mine ? label : '等待当前玩家'}</ActionButton>}>{body}</GameActionPanel>} /></div>
  </GameMatchViewport>
    {a && <ResponsiveDialog themeClassName="hunao-root" title={a.name} onClose={() => setDetail('')}><AthleteDetails id={a.id} /></ResponsiveDialog>}
    {tile != null && <ResponsiveDialog themeClassName="hunao-root" title={tile === 0 ? '起点选手' : `${tile} 格选手`} onClose={() => setTile(null)}>{tileSelection.length > 0 && <p>选手继续比赛，位置和能力实时更新。</p>}{tileSelection.map(({ id, racer }) => <RacerDetails key={id} racer={race?.racers.find(r => d.playerOrder[r.player] === id) ?? racer} name={playerName(id, players)} onDetail={id => { setDetail(id); setTile(null); }} />)}{tileSelection.length === 0 && <p>这里暂时没有选手。</p>}</ResponsiveDialog>}
    {panel && <ResponsiveDialog themeClassName="hunao-root" title={panel === 'scores' ? '参赛者积分' : panel === 'rules' ? '玩法与本场选手' : '赛事记录'} onClose={() => setPanel('')}>{panel === 'scores' ? <div className="hn-scores-dialog">{d.playerOrder.map((id, index) => <div key={id}><span style={{ color: playerColor(index) }}>{index + 1}</span><Avatar name={playerName(id, players)} avatar={players[id].avatar} ai={players[id].ai} /><strong>{playerName(id, players)}</strong><b>{data.playerData[id].score} 分</b></div>)}</div> : panel === 'activity' ? <ol className="hn-event-list">{d.activityLog.map(event => <li key={event.serial}><b>{event.title}</b><p>{event.text}</p>{event.dice?.length > 0 && <p>{event.dice.map(die => `${playerName(d.playerOrder[die.player], players)} ${die.value} 点`).join(' / ')}</p>}</li>)}</ol> : <><p>两轮蛇形招募，每人四名选手；每场秘密派出一名，四场累计积分。第二名产生后本场立即结束。</p><p>绊倒跳过下次主移动；传送不触发越过；同时到格不触发共同停格能力。可选能力可以放弃。</p>{race ? race.racers.map(r => <RacerDetails key={r.player} racer={r} name={playerName(d.playerOrder[r.player], players)} onDetail={id => { setDetail(id); setPanel(''); }} />) : <div className="hn-card-grid">{data.ownTeam.map(id => <AthleteCard key={id} id={id} readonly onDetail={() => { setDetail(id); setPanel(''); }} />)}</div>}</>}</ResponsiveDialog>}
  </>;
}
