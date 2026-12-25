import { GameLoadingState, type GameLoadingStateProps } from '@/components/GameUI/GameLoadingState';
export function AzulLoading({ title = '花砖正在铺开。', description = '正在同步工坊与同桌玩家', ...props }: Omit<GameLoadingStateProps, 'gameType'>) {
 return <GameLoadingState {...props} gameType="azul" title={title} description={description} />;
}
