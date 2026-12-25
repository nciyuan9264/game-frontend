import { GameLoadingState, type GameLoadingStateProps } from '@/components/GameUI/GameLoadingState';
export function OthelloLoading({ title = '正在摆好棋盘。', description = '同步棋室与棋盘状态', ...props }: Omit<GameLoadingStateProps, 'gameType'>) {
 return <GameLoadingState {...props} gameType="othello" title={title} description={description} />;
}
