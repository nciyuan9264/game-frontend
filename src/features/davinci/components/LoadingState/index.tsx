import { GameLoadingState, type GameLoadingStateProps } from '@/components/GameUI/GameLoadingState';
export function DavinciLoading({ title = '正在校准密码牌。', description = '同步房间与玩家状态', ...props }: Omit<GameLoadingStateProps, 'gameType'>) {
 return <GameLoadingState {...props} gameType="davinci" title={title} description={description} />;
}
