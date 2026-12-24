import type { ReactNode } from 'react';
import { BookOpen, Bot, LayoutGrid, Trophy, UserRound } from 'lucide-react';
import { GameAppShell } from '@/components/GameUI/GameAppShell';
import { GameAvatar } from '@/components/GameUI/GameAvatar';
import gameRoot from '@/components/GameUI/styles/root.module.less';
import type { AuthProfile } from '@/features/game-core/api/auth';
import { Landmark } from 'lucide-react';
import '../../styles/root.css';
import '../../styles/play.css';
import '../../styles/mobile.css';

export function SevenWondersMark({ size = 32 }: { size?: number }) { return <span className="sw-mark" style={{ width: size, height: size }}><Landmark size={size * .58} /></span>; }
export function PlayerAvatar({ name, avatar, ai, size = 36 }: { name: string; avatar?: string; ai?: boolean; size?: number }) {
  return <GameAvatar className="sw-avatar" name={name} avatar={avatar} ai={ai} size={size} renderFallback={() => ai ? <Bot size={size * .46} /> : <b>{Array.from(name).slice(0, 2).join('')}</b>} />;
}
const navigation = [
  { path: '/game/sevenwonders', title: '文明大厅', desktopLabel: '大厅', mobileLabel: '大厅', icon: <LayoutGrid size={21} /> },
  { path: '/game/sevenwonders/rankings', title: '文明排行', desktopLabel: '排行', mobileLabel: '排行', icon: <Trophy size={21} /> },
  { path: '/game/sevenwonders/guide', title: '玩法指南', desktopLabel: '玩法', mobileLabel: '玩法', icon: <BookOpen size={21} /> },
  { path: '/game/sevenwonders/me', title: '我的文明', desktopLabel: '我的', mobileLabel: '我的', icon: <UserRound size={21} /> },
];
const classes = Object.fromEntries(['shell', 'inMatch', 'hideHeader', 'rail', 'monogram', 'active', 'railBottom', 'main', 'header', 'brand', 'brandLink', 'divider', 'breadcrumb', 'tools', 'environment', 'profile', 'content', 'mobileNav'].map(key => [key, `sw-${key.replace(/[A-Z]/g, char => `-${char.toLowerCase()}`)}`]));
export function AppShell({ children, title, profile, inMatch = false, hideHeader = false, compactMobileFooter = false, tools }: { children: ReactNode; title: string; profile?: Pick<AuthProfile, 'name'> & { avatar?: string }; inMatch?: boolean; hideHeader?: boolean; compactMobileFooter?: boolean; tools?: ReactNode }) {
  return <GameAppShell rootClassName={`sevenwonders-root ${gameRoot.root}`} classes={classes} basePath="/game/sevenwonders" navigation={navigation} title={title} profile={profile} inMatch={inMatch} hideHeader={hideHeader} compactMobileFooter={compactMobileFooter} tools={tools}
    renderMark={() => <SevenWondersMark />} renderBrand={() => <><SevenWondersMark /><span><b>7 Wonders<span> Duel</span></b><small>七 大 奇 迹 · 对 决</small></span></>} renderAvatar={props => <PlayerAvatar {...props} />} showRailInMatch={false} showOnlineStatus={false} labels={{ home: '文明大厅', navigation: 'SevenWonders 导航', mobileNavigation: 'SevenWonders 手机导航', profile: '个人资料', currentPlayer: '当前玩家' }}>{children}</GameAppShell>;
}
