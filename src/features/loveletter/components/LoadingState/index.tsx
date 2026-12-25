import { GameLoadingState, type GameLoadingStateProps } from '@/components/GameUI/GameLoadingState';
export function LoveLetterLoading({ title = '正在整理这封信。', description = '正在同步宫廷与在线玩家', ...props }: Omit<GameLoadingStateProps, 'gameType'>) {
 return <GameLoadingState {...props} gameType="loveletter" title={title} description={description} />;
}
