import { GameLoadingState, type GameLoadingStateProps } from '@/components/GameUI/GameLoadingState';
export function SixNimmtLoading({ title = '正在整理这片牧场。', description = '正在同步牌桌与在线玩家', ...props }: Omit<GameLoadingStateProps, 'gameType'>) {
 return <GameLoadingState {...props} gameType="sixnimmt" title={title} description={description} />;
}
