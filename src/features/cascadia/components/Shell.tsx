import type { ReactNode } from 'react';
import { BookOpen, Bot, LayoutGrid, Trophy, UserRound } from 'lucide-react';
import { GameAppShell } from '@/components/GameUI/GameAppShell';
import { GameAvatar } from '@/components/GameUI/GameAvatar';
import { GameLoadingState } from '@/components/GameUI/GameLoadingState';
import { ResponsiveDialog, type ResponsiveDialogProps } from '@/components/GameUI/ResponsiveDialog';
import root from '@/components/GameUI/styles/root.module.less';
import type { AuthProfile } from '@/features/game-core/api/auth';
import { CascadiaMark } from './Artwork';
import '../styles/root.css';
import '../styles/play.css';
export function PlayerAvatar({ name, avatar, ai, size = 32 }: { name: string; avatar?: string; ai?: boolean; size?: number }) { return <GameAvatar name={name} avatar={avatar} ai={ai} size={size} renderFallback={() => ai ? <Bot size={size * .46} /> : <b style={{fontSize:size * .46}}>{Array.from(name).slice(0,1)}</b>} />; }
export function Loading({ fullScreen = false, title = '正在走进山野。' }: { fullScreen?: boolean; title?: string }) { return <GameLoadingState gameType="cascadia" fullScreen={fullScreen} title={title} description="正在同步房间与旅程" />; }
export function Dialog(props: Omit<ResponsiveDialogProps, 'themeClassName'>) { return <ResponsiveDialog {...props} themeClassName={`cascadia-root ${root.root}`} />; }
const navigation = [
  { path: '/game/cascadia', title: '探索大厅', desktopLabel: '大厅', mobileLabel: '大厅', icon: <LayoutGrid size={21} /> },
  { path: '/game/cascadia/rankings', title: '旅行者排行', desktopLabel: '排行', mobileLabel: '排行', icon: <Trophy size={21} /> },
  { path: '/game/cascadia/guide', title: '玩法图鉴', desktopLabel: '玩法', mobileLabel: '玩法', icon: <BookOpen size={21} /> },
  { path: '/game/cascadia/me', title: '旅程手记', desktopLabel: '我的', mobileLabel: '我的', icon: <UserRound size={21} /> },
];
export function AppShell({ children, title, profile, inMatch = false, hideHeader = false }: { children: ReactNode; title: string; profile?: Pick<AuthProfile, 'name'> & { avatar?: string }; inMatch?: boolean; hideHeader?: boolean }) {
  return <GameAppShell rootClassName={`cascadia-root ${root.root}`} classes={{}} basePath="/game/cascadia" navigation={navigation} title={title} profile={profile} inMatch={inMatch} hideHeader={hideHeader} renderMark={() => <CascadiaMark />} renderBrand={() => <><CascadiaMark /><span><b>CASCADIA</b><small>卡塞卡地亚之旅</small></span></>} renderAvatar={props => <PlayerAvatar {...props} />} showRailInMatch={false} showOnlineStatus={false} labels={{ home: '探索大厅', navigation: 'Cascadia 导航', mobileNavigation: 'Cascadia 手机导航', profile: '旅行者资料', currentPlayer: '当前旅行者' }}>{children}</GameAppShell>;
}
