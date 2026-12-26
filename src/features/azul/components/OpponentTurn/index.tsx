import { Dialog } from '../Dialog';
import { PlayerBoard } from '../PlayerBoard';
import { RoundScore } from '../RoundScore';
import { Tile } from '../Artwork';
import { colorNames, sourceName } from '../../model/types';
import { playerName, type GameSnapshot } from '../../model/session';

export function OpponentTurn({ data, playerID, labels, onClose }: { data: GameSnapshot; playerID: string; labels: boolean; onClose: () => void }) {
  const d = data.roomData;
  const name = playerName(playerID, d.players);
  const action = d.lastAction?.playerID === playerID && d.lastAction.round === d.round ? d.lastAction : undefined;
  const board = data.playerData[playerID];
  return <Dialog title={`${name}的本回合`} eyebrow={`第 ${d.round} 轮 · ${action ? '刚刚落位' : '正在选择'}`} placement="bottom" onClose={onClose} className="az-opponent-turn-dialog">
    <div className="az-opponent-turn">
      <div className="az-observed-action" role="status" aria-live="polite">
        {action ? <><Tile color={action.color} /><div><strong>{sourceName(action.source)} · {colorNames[action.color]} ×{action.count}</strong><p>{action.row < 0 ? '全部放入地板行' : `放入第 ${action.row + 1} 条花纹行 · ${action.placed} 块`}{action.overflow > 0 && `，溢出 ${action.overflow} 块`}</p></div></> : <p>{name}正在选砖，确认后会在这里显示落位。</p>}
      </div>
      <RoundScore data={data} playerID={playerID} />
      {board && <PlayerBoard board={board} playerID={playerID} name={name} labels={labels} observedAction={action} />}
    </div>
  </Dialog>;
}
