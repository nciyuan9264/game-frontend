import { ArrowLeft, ArrowRight, Check, Flag, Layers, Sparkles, Trophy } from 'lucide-react';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { GameFinalResult, GameFinalResultActions, GameFinalResultHero, GameFinalResultStandings } from '@/components/GameUI/GameFinalResult';
import { Avatar } from './Shell';
import { ResultShareAction } from '@/features/game-core/result-share/ResultShareAction';
import { athlete } from '../model/catalog';
import { playerName, type GameSnapshot } from '../model/session';
import podium from '../assets/podium.webp';
import { useEffect, useRef, useState } from 'react';
import { ResponsiveDialog } from '@/components/GameUI/ResponsiveDialog';
import { EventLog } from './EventLog';
import { useHunaoEffects } from '../motion/Effects';
import { useMobileViewport } from '@/features/game-core/hooks/useMobileViewport';

type RoundResultProps = {
  data: GameSnapshot; writable: boolean; pending: boolean; onLeave: () => void; onReview: () => void; feedback?: string;
} & ({ kind: 'round'; onNext: () => void } | { kind: 'final'; onRestart: () => void; restartPending: boolean });

export function RoundResult(props: RoundResultProps) {
  const { data, writable, pending, onLeave, onReview, feedback } = props;
  const final = props.kind === 'final', result = final ? data.result : undefined;
  const { isMobile } = useMobileViewport();
  const [logOpen, setLogOpen] = useState(false);
  const origin = useRef<HTMLDivElement>(null), effects = useHunaoEffects();
  useEffect(() => { if (origin.current) effects.burst({ element: origin.current, kind: 'finish', count: 60 }); }, [effects]);
  const d = data.roomData, race = d.race!, me = data.playerData[data.playerId], own = race.racers.find(r => d.playerOrder[r.player] === data.playerId);
  const champion = race.racers.find(r => r.awards.includes(1)), awards = own?.awards.includes(1) && own.awards.includes(2) ? '金杯＋银章' : own?.awards.includes(1) ? '金杯' : own?.awards.includes(2) ? '银章' : '能力与赛道积分';
  const ownScore = final ? result!.scores[data.playerId] : me.roundScores[d.lap] ?? 0;
  const ids = [...d.playerOrder].sort((a, b) => {
    if (final) return result!.ranks[a] - result!.ranks[b];
    const left = race.racers.find(r => d.playerOrder[r.player] === a), right = race.racers.find(r => d.playerOrder[r.player] === b);
    return (left?.rank || 99) - (right?.rank || 99) || (data.playerData[b].roundScores[d.lap] ?? 0) - (data.playerData[a].roundScores[d.lap] ?? 0);
  });
  return <><GameFinalResult presentation="standard" mobileInset="self" desktopLayout="columns" heading={final ? '胡闹运动会 · 最终结算' : `第 ${d.lap + 1} / 4 场 · 本场结算`} onBack={onLeave} headerActions={<><ActionButton variant="quiet" aria-label={final ? '回看最后一场赛道' : '回看本场赛道'} onClick={onReview}><Flag size={19} /></ActionButton>{final && <ResultShareAction gameType="hunao" matchID={data.matchID} presentation="icon" />}</>} className={`hn-round-result${final ? ' hn-final-result' : ''}`} hero={<><div className="hn-round-hero" ref={origin}>
    <span className="hn-round-eyebrow">{final ? 'FOUR RACES. ONE WEIRD TEAM.' : 'ONE RACE DOWN. MORE CHAOS AHEAD.'}</span><div className="hn-round-hero-copy"><GameFinalResultHero title={final ? result!.winnerIDs.includes(data.playerId) ? '怪队友，拿下这一局。' : '四场意外，都是好故事。' : champion ? '这一场，跑得漂亮！' : '这场意外，精彩落幕。'} description={final ? result!.winnerIDs.length > 1 ? '最高分并列，一起庆祝。四场积分已经全部结算。' : `${playerName(result!.winnerIDs[0], d.players)}赢得这场运动会。四场积分已经全部结算。` : champion ? `第 ${d.lap + 1} 场结束 · ${playerName(d.playerOrder[champion.player], d.players)}的${athlete(champion.id)?.name}${champion.awards.length > 1 ? '同时拿下金杯与银章。' : '拿下金杯。'}` : '本场没有产生冠军，已获能力与赛道积分保留。'} /></div>
    <img className="hn-round-hero-art" src={podium} alt="运动员庆祝与穿着跑鞋的奖杯" />
    <div className="hn-round-progress" aria-label="四场赛程">{Array.from({ length: 4 }, (_, lap) => <span key={lap} data-complete={lap <= d.lap || undefined}>{lap <= d.lap ? <Check size={12} /> : lap + 1}{d.schedule === 'alternating' && lap % 2 ? '狂野' : '温和'}</span>)}</div>
  </div>
    <div className="hn-round-honors">{own?.awards.length ? <Trophy size={21} /> : <Sparkles size={21} />}<span><strong>{final ? `你 · 最终第 ${result!.ranks[data.playerId]} 名` : `你 · 第 ${d.lap + 1} 场 · ${awards}`}</strong><small>{final ? '金杯、银章、能力与赛道积分已累计完成。' : '本场得分已计入总积分。'}</small></span><b>{!final && ownScore >= 0 ? '+' : ''}{ownScore}<small>{final ? '总积分' : '本场分'}</small></b></div>
  </>} standings={<>
    <GameFinalResultStandings variant="table" title={final ? '最终名次与积分' : '本场名次与积分'} status={final ? 'ALL 4 RACES' : `RACE 0${d.lap + 1}`} columns={Array.from({ length: 4 }, (_, lap) => ({ id: String(lap), label: `0${lap + 1}`, current: lap === d.lap }))} players={ids.map(id => {
      const r = race.racers.find(r => d.playerOrder[r.player] === id)!;
      return { id, rank: final ? result!.ranks[id] : r.rank, name: playerName(id, d.players), value: final ? result!.scores[id] : data.playerData[id].score, avatar: <Avatar name={playerName(id, d.players)} avatar={d.players[id].avatar} ai={d.players[id].ai} size={28} />, self: id === data.playerId, winner: final ? result!.winnerIDs.includes(id) : r.awards.includes(1), scores: Object.fromEntries(data.playerData[id].roundScores.map((score, lap) => [String(lap), score])) };
    })} />
  </>} summary={isMobile ? undefined : final ? <div className="hn-round-next"><span>下一场运动会</span><h2>换一队，再跑一次。</h2><p>四场比赛已经结束。可以回顾最后一场事件、分享战绩，或由房主再开一局。</p>{feedback && <p role="alert">{feedback}</p>}</div> : <div className="hn-round-next"><span>下一场的意外</span><h2>下一场 · {d.schedule === 'alternating' && (d.lap + 1) % 2 ? '狂野' : '温和'}赛道</h2><p>用过的选手已经退场。换一位怪队友，继续争取积分。</p><p><Flag size={16} />下一场由 {playerName(d.playerOrder[d.starter], d.players)} 先手。</p>{race.endReason && <p>{race.endReason}</p>}{feedback && <p role="alert">{feedback}</p>}</div>} footerNote={isMobile && final && feedback ? <p className="hn-round-note" role="alert">{feedback}</p> : isMobile && !final ? <p className="hn-round-note">下一场 · {d.schedule === 'alternating' && (d.lap + 1) % 2 ? '狂野' : '温和'}赛道 · {playerName(d.playerOrder[d.starter], d.players)}先手。{feedback}</p> : undefined} actions={final ? <div className="hn-final-actions"><GameFinalResultActions variant="quiet" mode="live" share={{ gameType: 'hunao', matchID: data.matchID }} onViewBoard={() => setLogOpen(true)} viewBoardLabel="本场回顾" onLeave={onLeave} canRestart={data.ownerID === data.playerId} onRestart={props.onRestart} restartPending={props.restartPending} restartDisabled={!writable} /></div> : <div className="hn-round-actions">
    <ActionButton variant="quiet" onClick={onLeave}><ArrowLeft size={16} />返回大厅</ActionButton>
    <span><ActionButton aria-label="本场回顾" onClick={() => setLogOpen(true)}><Layers size={16} /><span className="hn-round-review-label">本场回顾</span></ActionButton><ActionButton variant="primary" pending={pending} disabled={!writable || me.nextReady} onClick={props.onNext}>{me.nextReady ? '已准备' : '准备下一场'}<ArrowRight size={16} /></ActionButton></span>
  </div>} />{logOpen && <ResponsiveDialog themeClassName="hunao-root" eyebrow="MAGICAL ATHLETE" title="本场事件记录" onClose={() => setLogOpen(false)}><EventLog data={data} /></ResponsiveDialog>}</>;
}
