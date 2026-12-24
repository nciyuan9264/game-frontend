import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';
import { GameMobileTopbarCountdown } from '@/components/GameUI/GameMobileTopbar';

export function TurnCountdown({ deadline }: { deadline?: string | null }) {
  const [now, setNow] = useState(Date.now);
  const end = deadline ? Date.parse(deadline) : NaN;

  useEffect(() => {
    if (!Number.isFinite(end)) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [end]);

  if (!Number.isFinite(end)) return null;
  const remaining = Math.max(0, Math.ceil((end - now) / 1000));
  return <span className="az-turn-countdown" title={remaining ? `本回合剩余 ${remaining} 秒` : '等待服务端推进'}>
    <GameMobileTopbarCountdown><Clock size={13} aria-hidden="true" />{remaining ? `${remaining}s` : '等待推进'}</GameMobileTopbarCountdown>
  </span>;
}
