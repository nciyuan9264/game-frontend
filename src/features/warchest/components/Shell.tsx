import { GameLoadingState } from '@/components/GameUI/GameLoadingState';
import { Feedback } from '@/components/GameUI/Panel';
import { GameAppShell } from '@/components/GameUI/GameAppShell';
import type { ReactNode } from 'react';

import { Bot } from 'lucide-react';
import { GameAvatar } from '@/components/GameUI/GameAvatar';
import type { AuthProfile } from '@/features/game-core/api/auth';
import { Brand, Crest } from '../visuals';
import '../styles/base.css';
import '../styles/mobile.css';
import '../styles/complete-base.css';
import '../styles/battle-motion.css';
import '../styles/product.css';
import '../styles/public-shell.css';



export function PlayerAvatar({
  name,
  avatar,
  ai,
  size = 36,
  className = '',
}: {
  name: string;
  avatar?: string;
  ai?: boolean;
  size?: number;
  className?: string;
}) {
  const initial = Array.from(name.trim() || '将').slice(0, 1).join('');
  return <GameAvatar
    className={`crest user-avatar ${className}`.trim()}
    name={name}
    avatar={avatar}
    ai={ai}
    size={size}
    renderFallback={({ ai: isAI }) => isAI
      ? <Bot size={Math.max(15, Math.round(size * 0.52))} />
      : initial}
  />;
}

export function Shell({ children, title, profile, inMatch = false, compactMobileFooter = false }: { children: ReactNode; title: string; profile?: Pick<AuthProfile, 'name' | 'avatar'>; inMatch?: boolean; compactMobileFooter?: boolean }) {
 return <GameAppShell rootClassName="warchest-root" classes={{shell:'app-shell',rail:'sidebar',monogram:'side-emblem',railBottom:'side-tail',header:'app-header',brand:'warchest-shell-brand',brandLink:'warchest-shell-brand',breadcrumb:'breadcrumb',divider:'header-divider',profile:'header-profile',profileName:'warchest-shell-profile-name',active:'active',mobileNav:'warchest-shell-navigation'}} basePath="/game/warchest" title={title} profile={profile} navigation={[]} inMatch={inMatch} compactMobileFooter={compactMobileFooter} renderMark={()=><Crest size={28}/>} renderBrand={()=><Brand/>} renderAvatar={p=><PlayerAvatar {...p}/>} labels={{home:'战争之匣大厅',navigation:'战争之匣导航',mobileNavigation:'战争之匣手机导航',profile:'个人资料',currentPlayer:'当前玩家'}}>{children}</GameAppShell>;
}

export function Loading({text='正在进入战争之匣。'}:{text?:string}) {return <GameLoadingState gameType="warchest" title={text}/>;}
export function Notice({children,error=false}:{children:ReactNode;error?:boolean}) {return <Feedback error={error}>{children}</Feedback>;}
