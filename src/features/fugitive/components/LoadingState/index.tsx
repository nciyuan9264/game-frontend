import { GameLoadingState, type GameLoadingStateProps } from '@/components/GameUI/GameLoadingState';
export function FugitiveLoading({ title = '正在铺开逃亡路线。', description = '同步房间与最新对局状态', ...props }: Omit<GameLoadingStateProps, 'gameType'>) {
 return <GameLoadingState {...props} gameType="fugitive" title={title} description={description} />;
}
