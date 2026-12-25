import { GameLoadingState, type GameLoadingStateProps } from '@/components/GameUI/GameLoadingState';
export const ForSaleLoading = ({title='正在准备下一场拍卖。',description='同步房间、玩家与牌桌状态',...props}:Omit<GameLoadingStateProps,'gameType'>) => <GameLoadingState {...props} gameType="forsale" title={title} description={description}/>;
