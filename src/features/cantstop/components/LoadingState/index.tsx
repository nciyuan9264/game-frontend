import { GameLoadingState, type GameLoadingStateProps } from '@/components/GameUI/GameLoadingState';
export function CantStopLoading({ title = '正在整理山路。', description = '正在同步骰子、路线与在线玩家', ...props }: Omit<GameLoadingStateProps, 'gameType'>) {
 return <GameLoadingState {...props} gameType="cantstop" title={title} description={description} />;
}
