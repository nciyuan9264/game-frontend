import { GameLoadingState, type GameLoadingStateProps } from '@/components/GameUI/GameLoadingState';
export function SevenWondersLoading({ title = '文明牌桌正在展开。', description = '正在同步牌桌与同桌玩家', ...props }: Omit<GameLoadingStateProps, 'gameType'>) {
 return <GameLoadingState {...props} gameType="sevenwonders" title={title} description={description} />;
}
