import { GameLobbyHero } from '../GameLobbyHero';
import { GameJoinRoomCard } from '../GameJoinRoomCard';
import type { ReactNode } from 'react';
import { Building2, CloudOff } from 'lucide-react';

import { GameLobbyTabs, GameLobbySearch, GameLobbyNoResults } from '../GameLobbyControls';
import { Eyebrow } from '../Panel';
import type { GamePublicFact } from '../GamePublicMobile/types';
import styles from '../GamePublicMobile/index.module.less';
import pageStyles from './index.module.less';

export interface GameLobbyPageProps<TRoom, TFilter extends string> {
  eyebrow: ReactNode;
  title: ReactNode;
  description: ReactNode;
  media: ReactNode;
  caption?: ReactNode;
  facts: readonly GamePublicFact[];
  factsContent?: ReactNode;
  browserEyebrow: ReactNode;
  browserTitle: ReactNode;
  roomCount: ReactNode;
  filters: readonly { value: TFilter; label: ReactNode }[];
  filter: TFilter;
  onFilterChange: (value: TFilter) => void;
  query: string;
  onQueryChange: (value: string) => void;
  rooms: readonly TRoom[];
  renderRoom: (room: TRoom) => ReactNode;
  onCreate: () => void;
  onShare: () => void;
  joinCode: string;
  onJoinCodeChange: (value: string) => void;
  onJoin: () => void;
  joinTitle?: ReactNode;
  joinDescription?: ReactNode;
  emptyTitle?: ReactNode;
  emptyDescription?: ReactNode;
  errorTitle?: ReactNode;
  errorDescription?: ReactNode;
  error?: ReactNode;
  footer?: ReactNode;
  className?: string;
  desktopAside?: ReactNode;
  createDisabled?: boolean;
  shareDisabled?: boolean;
  heroDecoration?: ReactNode;
  joinPending?: boolean;
}

export function GameLobbyPage<TRoom, TFilter extends string>({
  eyebrow,
  title,
  description,
  media,
  caption,
  facts,
  factsContent,
  browserEyebrow,
  browserTitle,
  roomCount,
  filters,
  filter,
  onFilterChange,
  query,
  onQueryChange,
  rooms,
  renderRoom,
  onCreate,
  onShare,
  joinCode,
  onJoinCodeChange,
  onJoin,
  joinTitle = '朋友已经开好房间？',
  joinDescription,
  emptyTitle = '还没有等待中的房间',
  emptyDescription = '创建房间，邀请朋友或添加公平 AI 开始。',
  errorTitle = '大厅暂时无法连接',
  errorDescription = '在线房间暂时不可用，请稍后重试。',
  error,
  footer,
  className = '',
  desktopAside, createDisabled, shareDisabled, joinPending, heroDecoration,
}: GameLobbyPageProps<TRoom, TFilter>) {
  return <div className={`${pageStyles.page} ${pageStyles.lobby} ${styles.lobby} ${className}`}
    data-game-public-mobile="lobby" data-game-public-page="lobby" data-game-mobile-scroll-owner="lobby">
    <GameLobbyHero title={title} description={description} eyebrow={eyebrow} media={media} caption={caption} decoration={heroDecoration} onCreate={onCreate} onShare={onShare} createDisabled={createDisabled} shareDisabled={shareDisabled} />
    {factsContent ?? <div className={styles.lobbyFacts}
      data-game-mobile-lobby-facts>
      {facts.map((fact, index) => <span key={index}>{fact.icon}
        <b>{fact.value}</b><small>{fact.label}</small></span>)}
    </div>}
    <div className={pageStyles.lobbyColumns}><section className={styles.lobbyBrowser} data-game-mobile-lobby-browser data-game-lobby-browser>
      <header><div><Eyebrow>{browserEyebrow}</Eyebrow><h2>{browserTitle}</h2></div>
        <span>{roomCount}</span></header>
      <div className={styles.lobbyFilters}>
        <GameLobbyTabs items={filters} value={filter} onChange={onFilterChange} />
        <GameLobbySearch value={query} onChange={onQueryChange} />
      </div>
      {error
        ? <div className={styles.lobbyError} data-game-mobile-error="lobby">
          <span className={styles.lobbyErrorIcon}><CloudOff size={22} /></span>
          <small>{browserEyebrow}</small>
          <h3>{errorTitle}</h3><p>{errorDescription}</p>
          <div className={styles.lobbyErrorSource}>{error}</div>
        </div>
        : rooms.length
        ? <div className={`${styles.lobbyCards} ${pageStyles.lobbyCards}`} data-game-room-list>{rooms.map(renderRoom)}</div>
        : query.trim() || filter !== filters[0]?.value
        ? <GameLobbyNoResults onReset={() => { onQueryChange(''); if (filters[0]) onFilterChange(filters[0].value); }} />
        : <div className={`${styles.lobbyEmpty} ${pageStyles.lobbyEmpty}`} data-game-lobby-empty><Building2 size={34} />
          <h3>{emptyTitle}</h3><p>{emptyDescription}</p></div>}
    </section>
    <aside className={pageStyles.lobbyAside}>{desktopAside}<GameJoinRoomCard pending={joinPending} code={joinCode} onCodeChange={onJoinCodeChange} onLookup={onJoin} title={joinTitle} detail={typeof joinDescription === 'string' && /^输入完整房间号/.test(joinDescription) ? undefined : joinDescription} /></aside></div>
    {footer && <footer className={styles.lobbyFooter}>{footer}</footer>}
  </div>;
}
