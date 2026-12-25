import type { CSSProperties, ReactNode } from 'react';

export interface GameAvatarProps {
  name: string;
  avatar?: string;
  ai?: boolean;
  size?: number;
  className?: string;
  renderFallback: (props: {
    name: string;
    ai?: boolean;
    size: number;
  }) => ReactNode;
}

export function GameAvatar({
  name,
  avatar,
  ai,
  size = 36,
  className,
  renderFallback,
}: GameAvatarProps) {
  const style: CSSProperties = {
    width: size, height: size, minWidth: size, minHeight: size, aspectRatio: '1',
    flex: '0 0 auto', display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden', borderRadius: '50%', fontSize: Math.max(7, Math.round(size * .3)), lineHeight: 1,
  };
  return <span className={className} style={style} aria-hidden="true" data-game-avatar>
    {avatar
      ? <img src={avatar} alt="" referrerPolicy="no-referrer" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
      : renderFallback({ name, ai, size })}
  </span>;
}
