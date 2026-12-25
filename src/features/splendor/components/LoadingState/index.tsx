import { GameLoadingState, type GameLoadingStateProps } from '@/components/GameUI/GameLoadingState';
export function SplendorLoading({ title = '正在陈列珠宝。', description = '同步房间与收藏家状态', ...props }: Omit<GameLoadingStateProps, 'gameType'>) {
 return <GameLoadingState {...props} gameType="splendor" title={title} description={description} />;
}
