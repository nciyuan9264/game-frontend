import { GameLoadingState, type GameLoadingStateProps } from '@/components/GameUI/GameLoadingState';
export function YinshLoading({ title = '正在摆好圆环。', description = '同步棋室与棋盘状态', ...props }: Omit<GameLoadingStateProps, 'gameType'>) {
 return <GameLoadingState {...props} gameType="yinsh" title={title} description={description} />;
}
