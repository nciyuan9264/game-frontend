import { GameLoadingState, type GameLoadingStateProps } from '@/components/GameUI/GameLoadingState';
import { useYahtzeeBrowserTheme } from '../../hooks/useYahtzeeBrowserTheme';
export function YahtzeeLoading({ title = '骰桌正在展开。', description = '正在同步房间与同桌玩家', ...props }: Omit<GameLoadingStateProps, 'gameType'>) {
 useYahtzeeBrowserTheme();
 return <GameLoadingState {...props} gameType="yahtzee" title={title} description={description} />;
}
