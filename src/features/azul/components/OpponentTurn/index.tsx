import { Dialog } from '../Dialog';
import { PlayerBoard } from '../PlayerBoard';
import { TurnSummary } from '../TurnSummary';
import { ObservePreference } from '../ObservePreference';
import { RoundScore } from '../RoundScore';
import { playerName, type GameSnapshot } from '../../model/session';

export function OpponentTurn({ data, playerID, labels, onClose, autoObserve, onAutoObserve }: { data: GameSnapshot; playerID: string; labels: boolean; onClose: () => void; autoObserve: boolean; onAutoObserve: (value: boolean) => void }) {
  const d = data.roomData;
  const name = playerName(playerID, d.players);
  const action = d.lastAction?.playerID === playerID && d.lastAction.round === d.round ? d.lastAction : undefined;
  return <Dialog title={`${name}的本回合`} eyebrow={`第 ${d.round} 轮 · ${action ? '刚刚落位' : '正在选择'}`} placement="bottom" contentLayout="stack" onClose={onClose} className="az-opponent-turn-dialog"
    footer={<ObservePreference enabled={autoObserve} onChange={onAutoObserve} />}>
    <PlayerArtwork data={data} playerID={playerID} labels={labels} />
  </Dialog>;
}

export function PlayerArtwork({ data, playerID, labels }: { data: GameSnapshot; playerID: string; labels: boolean }) {
  const d = data.roomData, board = data.playerData[playerID];
  const action = d.lastAction?.playerID === playerID && d.lastAction.round === d.round ? d.lastAction : undefined;
  const showTurn = d.gameStatus === 'drafting' && (action || d.currentPlayer === playerID);
  return <div className="az-opponent-turn">
    {showTurn ? <TurnSummary data={data} playerID={playerID} action={action} className="az-observed-action" /> : <RoundScore data={data} playerID={playerID} />}
    {board && <PlayerBoard board={board} playerID={playerID} name={playerName(playerID, d.players)} labels={labels} observedAction={action} motionMoves={d.roundResults[playerID]?.moves} />}
  </div>;
}
