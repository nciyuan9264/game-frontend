import type { ReactNode } from 'react';
import { Gem, BookOpen, LayoutGrid, Trophy, UserRound } from 'lucide-react';
import { GameAppShell } from '@/components/GameUI/GameAppShell';
import { GameAvatar } from '@/components/GameUI/GameAvatar';
import { GameLoadingState } from '@/components/GameUI/GameLoadingState';
import { ResponsiveDialog, type ResponsiveDialogProps } from '@/components/GameUI/ResponsiveDialog';
import rootStyles from '@/components/GameUI/styles/root.module.less';
import '../styles.css';
export const Avatar = ({ name, avatar, ai, size = 32 }: {
    name: string;
    avatar?: string;
    ai?: boolean;
    size?: number;
}) => <GameAvatar name={name} avatar={avatar} ai={ai} size={size} renderFallback={() => <Gem size={size * .5}/>}/>;
export const Mark = ({ size = 30 }: {
    size?: number;
}) => <Gem size={size} strokeWidth={1.7}/>;
export const Loading = ({ title = '正在同步矿场…' }: {
    title?: string;
}) => <GameLoadingState gameType="goldminer" title={title}/>;
export const Dialog = (props: Omit<ResponsiveDialogProps, 'gameType'>) => <ResponsiveDialog {...props} gameType="goldminer" themeClassName="goldminer-root"/>;
const nav = [{ path: '/game/goldminer', title: '矿友营地', icon: <LayoutGrid /> }, { path: '/game/goldminer/rankings', title: '矿场排行', icon: <Trophy /> }, { path: '/game/goldminer/guide', title: '采矿手册', icon: <BookOpen /> }, { path: '/game/goldminer/me', title: '我的采矿', icon: <UserRound /> }];
export function Shell({ children, title, profile, inMatch = false, hideHeader = false }: {
    children: ReactNode;
    title: string;
    profile?: {
        name: string;
        avatar?: string;
    };
    inMatch?: boolean;
    hideHeader?: boolean;
}) { return <GameAppShell rootClassName={`goldminer-root ${rootStyles.root}`} classes={{}} basePath="/game/goldminer" navigation={nav} title={title} profile={profile} inMatch={inMatch} hideHeader={hideHeader} renderMark={() => <Mark />} renderBrand={() => <><Mark /><span>黄金矿工</span></>} renderAvatar={props => <Avatar {...props}/>} showRailInMatch={false} showOnlineStatus={false} labels={{ home: '矿友营地', navigation: '黄金矿工导航', mobileNavigation: '黄金矿工导航', profile: '个人资料', currentPlayer: '当前玩家' }}>{children}</GameAppShell>; }
