import { Gem } from 'lucide-react';
import { GameFinalResult, GameFinalResultActions, GameFinalResultHero, GameFinalResultStandings } from '@/components/GameUI/GameFinalResult';
import type { GameSnapshot } from '../model/session';
import { nameOf } from '../model/session';
import { Avatar } from './Shell';

export function Result({ data, onViewBoard, onLeave, onRestart, restartPending, restartDisabled }: {
    data: GameSnapshot;
    onViewBoard: () => void;
    onLeave: () => void;
    onRestart: () => void;
    restartPending: boolean;
    restartDisabled: boolean;
}) {
    const d = data.roomData, result = data.result;
    if (!result) return null;
    const cooperative = d.mode === 'cooperative';
    const won = result.winnerIDs.includes(data.playerId);
    const money = result.money[data.playerId] ?? d.miners[data.playerId].money;
    const teamMoney = Object.values(result.money).reduce((sum, value) => sum + value, 0);
    const target = d.roundResults.at(-1)?.target ?? d.target;
    const players = d.playerOrder.map(id => ({
        id, name: nameOf(id, d.players), self: id === data.playerId,
        avatar: <Avatar name={nameOf(id, d.players)} avatar={d.players[id].avatar} ai={d.players[id].ai} size={36} />,
        rank: result.ranks[id], value: `$${result.money[id] ?? d.miners[id].money}`,
    })).sort((a, b) => a.rank - b.rank);
    const title = cooperative ? (won ? '合作达标！' : '未达到团队目标')
        : won ? '你赢下了矿场！' : result.winnerIDs.length ? '本场采矿结束' : '本场无人达标';

    return <GameFinalResult presentation="standard" desktopLayout="columns" mobileInset="self"
        className="gm-final" testId="goldminer-result"
        hero={<GameFinalResultHero mark={<Gem size={36} />} kicker={`黄金矿工 · ${cooperative ? '合作结算' : '对抗结算'}`}
            title={title} description={`${cooperative ? `团队现金 $${teamMoney}` : `你的现金 $${money}`} · 最终目标 $${target} · 完成 ${d.roundResults.length} 回合`} />}
        standings={<><GameFinalResultStandings title="现金排行" players={players} />
            <p className="gm-result-caption">{cooperative ? '合作胜负以团队目标为准，现金名次用于比较个人积累。' : '按服务端最终名次排序，显示每位矿友的累计现金。'}</p></>}
        summary={<section className="gm-result-rounds" aria-label="回合明细">
            <h2>回合明细</h2><p>{cooperative ? '目标为团队目标；入账和结余为你的现金。' : '每回合的目标、你的入账与结束现金。'}</p>
            <table><thead><tr><th scope="col">回合</th><th scope="col">目标</th><th scope="col">入账</th><th scope="col">结余</th></tr></thead>
                <tbody>{d.roundResults.map(round => <tr key={round.round}><th scope="row">{round.round}</th>
                    <td>${round.target}</td><td>${round.earned[data.playerId] ?? 0}</td><td>${round.money[data.playerId] ?? 0}</td></tr>)}</tbody>
            </table>
        </section>}
        actions={<GameFinalResultActions mode="live" share={{ gameType: 'goldminer', matchID: data.matchID }}
            onViewBoard={onViewBoard} viewBoardLabel="回看矿场" onLeave={onLeave}
            canRestart={data.ownerID === data.playerId} onRestart={onRestart}
            restartPending={restartPending} restartDisabled={restartDisabled} />} />;
}
