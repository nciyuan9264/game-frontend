import { ChevronRight, Ticket } from 'lucide-react';
import { useId, type CSSProperties } from 'react';
import type { RoomPlayer, TicketToRidePublicPlayer } from '@/api/generated/game-platform';
import { GameIconLabel } from '@/components/GameUI/GameIconLabel';
import { PlayerAvatar } from '../AppShell';
import { PLAYER_COLORS } from '../../model/catalog';

export function PlayerCard({ player, stats, name, own, current, mobile, ticketCount, ticketSelectionMinimum, onOpenTickets }: {
  player: RoomPlayer;
  stats?: TicketToRidePublicPlayer;
  name: string;
  own: boolean;
  current: boolean;
  mobile: boolean;
  ticketCount: number;
  ticketSelectionMinimum?: number;
  onOpenTickets: () => void;
}) {
  const factsID = useId();
  const className = `tr-player-card ${current ? 'tr-current' : ''} ${own ? 'tr-own-player' : ''}`;
  const style = { '--player-color': PLAYER_COLORS[player.seatIndex]?.hex } as CSSProperties;
  const content = <>
    <span className="tr-player-avatar"><PlayerAvatar name={name} avatar={player.avatar} ai={player.ai} size={28} /></span>
    <span className="tr-player-name"><span className="tr-player-nickname">{name}</span>{own && <span className="tr-player-you">· 你</span>}{own && !mobile && <>{ticketSelectionMinimum!=null&&<span className="tr-ticket-cue">继续选票</span>}<ChevronRight size={10} /></>}</span>
    <span className="tr-player-score"><b>{stats?.score ?? '—'}</b><small>线路分</small></span>
    <span className="tr-player-facts" id={factsID}>
      {mobile ? <>
        <span>{stats?.trains ?? '—'} 车厢</span>
        <span>{stats?.handCount ?? '—'} 牌</span>
        {own ? <span className={`tr-ticket-cue ${ticketSelectionMinimum!=null?'tr-pending-ticket-cue':''}`}><GameIconLabel icon={<Ticket size={11} />}>{ticketSelectionMinimum!=null?'继续选票':`票夹 ${ticketCount}`}</GameIconLabel><ChevronRight size={11} /></span>
          : <span>{stats?.ticketCount ?? '—'} 票</span>}
      </> : <>{stats?.trains ?? '—'} 节车厢 · {stats?.handCount ?? '—'} 张牌</>}
    </span>
  </>;
  return own
    ? <button type="button" className={className} style={style} data-game-ttr-self-card aria-label={ticketSelectionMinimum!=null?`继续选票，至少保留 ${ticketSelectionMinimum} 张目的地票`:`查看我的票夹，${ticketCount} 张目的地票`} aria-describedby={factsID} aria-current={current ? 'true' : undefined} onClick={onOpenTickets}>{content}</button>
    : <div className={className} style={style} aria-current={current ? 'true' : undefined}>{content}</div>;
}
