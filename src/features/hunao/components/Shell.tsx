import type { CSSProperties, ReactNode } from 'react';
import { Flag } from 'lucide-react';
import { GameAppShell, GameLoadingState } from '@/components/GameUI/GameUI';
import { GameAvatar } from "@/components/GameUI/GameAvatar";
import root from '@/components/GameUI/styles/root.module.less';
import { athleteArt, athleteColor } from '../model/catalog';
import '../styles/game.css';
import '../styles/motion.css';
import '../styles/polish.css';
import '../styles/cards.css';
export function Avatar({ name, avatar, ai, size = 36 }: { name: string; avatar?: string; ai?: boolean; size?: number }) {
  const known: Record<string, string> = { 阿栗: 'banana', 波波: 'gunk', 小满: 'legs', 团团: 'coach', 米粒: 'hare' };
  const choices = ['banana', 'gunk', 'legs', 'coach', 'hare', 'rocket_scientist'];
  const hash = [...name].reduce((value, character) => (value * 31 + character.charCodeAt(0)) >>> 0, 0);
  const id = known[name] ?? choices[hash % choices.length];
  return <GameAvatar name={name} avatar={avatar} ai={ai} size={size} renderFallback={() => ai
    ? <span className="hn-ai-portrait" data-hunao-ai-portrait={id} style={{ '--athlete-color': athleteColor(id) } as CSSProperties}><img src={athleteArt(id)} alt="" /></span>
    : <Flag size={size * .48} />} />;
}
export function Loading({ fullScreen = false }: { fullScreen?: boolean }) { return <GameLoadingState gameType="hunao" fullScreen={fullScreen} title="正在进入运动会" description="正在同步房间和参赛信息" />; }
export function Shell({ children, title, profile, inMatch = false }: { children: ReactNode; title: string; profile?: { name: string; avatar?: string }; inMatch?: boolean }) {
  return <GameAppShell rootClassName={`hunao-root ${root.root}`} classes={{}} basePath="/game/hunao" navigation={[]} title={title} profile={profile} inMatch={inMatch} showOnlineStatus={false} renderMark={() => <Flag size={28} />} renderBrand={() => <span className="hn-brand"><Flag size={28} /><span><b>胡闹运动会</b><small>THE WEIRD TEAM CLUB</small></span></span>} renderAvatar={props => <Avatar {...props} />} labels={{ home: '运动会大厅', navigation: '运动会导航', mobileNavigation: '运动会手机导航', profile: '我的赛事', currentPlayer: '当前玩家' }}>{children}</GameAppShell>;
}
