import { Dialog } from '../Dialog';
import { PlayerBoard } from '../PlayerBoard';
import { TurnSummary } from '../TurnSummary';
import { ObservePreference } from '../ObservePreference';
import { RoundScore } from '../RoundScore';
import { playerName, type GameSnapshot } from '../../model/session';
import { useContext } from 'react';
import { PlayMotionContext } from '../PlayMotion';

function playerAction(data: GameSnapshot, id: string) {
  const d = data.roomData;
  if (d.currentPlayer === id && d.lastAction?.playerID !== id) return undefined;
  return d.lastAction?.playerID === id && d.lastAction.round === d.round ? d.lastAction
    : [...d.activityLog].reverse().find(action => action.playerID === id && action.round === d.round);
}

export function OpponentTurn({ data, playerID, labels, onClose, autoObserve, onAutoObserve, manual = false }: { data: GameSnapshot; playerID: string; labels: boolean; onClose: () => void; autoObserve: boolean; onAutoObserve: (value: boolean) => void; manual?: boolean }) {
  const d = data.roomData;
  const name = playerName(playerID, d.players);
  const action = playerAction(data, playerID), motion = useContext(PlayMotionContext);
  const staged = motion?.enabled && motion.scene?.kind === 'take' && motion.scene.action?.playerID === playerID && motion.scene.action.id === action?.id ? motion.takePhase : undefined;
  const phase = staged === 'selected' ? '选砖' : staged === 'placing' ? '正在落位' : action ? '刚刚落位' : d.currentPlayer === playerID ? '正在选择' : '作品';
  return <Dialog title={manual ? '同桌的作品' : `${name}的本回合`} eyebrow={`第 ${d.round} 轮 · ${phase}`} placement={manual ? 'adaptive' : 'bottom'} contentLayout="stack" contentSizing="stable" contentKey={playerID} onClose={onClose} className="az-opponent-turn-dialog"
    footer={<ObservePreference enabled={autoObserve} onChange={onAutoObserve} />}>
    <PlayerArtwork data={data} playerID={playerID} labels={labels} alwaysShowTurn={!manual} />
  </Dialog>;
}

export function PlayerArtwork({ data, playerID, labels, alwaysShowTurn = false }: { data: GameSnapshot; playerID: string; labels: boolean; alwaysShowTurn?: boolean }) {
  const d = data.roomData;
  const action = playerAction(data, playerID), motion = useContext(PlayMotionContext);
  const scene = motion?.enabled && motion.scene?.kind === 'take' && motion.scene.action?.playerID === playerID && motion.scene.action.id === action?.id ? motion.scene : undefined;
  const phase = scene?.pickDelay ? motion?.takePhase : undefined;
  const board = scene?.visualBoard ?? data.playerData[playerID];
  const scoreData = scene && phase && phase !== 'landed' ? scene.before : data;
  const showTurn = scene?.roundEnding || d.gameStatus === 'drafting' && (alwaysShowTurn || action || d.currentPlayer === playerID);
  return <div className="az-opponent-turn">
    {board && <PlayerBoard key={playerID} board={board} playerID={playerID} name={playerName(playerID, d.players)} labels={labels} observedAction={action} motionMoves={d.roundResults[playerID]?.moves} takePhase={phase} floorStart={scene?.before.playerData[playerID]?.floor.length} />}
    {showTurn ? <TurnSummary data={scoreData} playerID={playerID} action={action} className="az-observed-action" phase={phase} idleLabel={d.currentPlayer === playerID ? '正在选砖' : '等待下一手'} /> : <RoundScore data={data} playerID={playerID} />}
  </div>;
}
