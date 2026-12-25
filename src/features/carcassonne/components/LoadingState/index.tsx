import { GameLoadingState, type GameLoadingStateProps } from '@/components/GameUI/GameLoadingState';
export function CarcassonneLoading({ title = '风景正在展开。', description = '正在同步牌桌与同桌玩家', ...props }: Omit<GameLoadingStateProps, 'gameType'>) {
 return <GameLoadingState {...props} gameType="carcassonne" title={title} description={description} />;
}
