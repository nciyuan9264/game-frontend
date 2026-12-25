import type { ReactNode } from 'react';
import {
  ArrowRight,
  Building2,
  CloudOff,
  Plus,
  Search,
  Share2,
} from 'lucide-react';
import { GameLobbyJoin, GameLobbySearch, GameLobbyTabs } from '../GameLobbyControls';
import { ActionButton } from '../ActionButton';
import { Eyebrow } from '../Panel';
import type { GamePublicFact } from './types';
import styles from './index.module.less';

export interface GameMobileLobbyProps<TRoom, TFilter extends string> {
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
}

export function GameMobileLobby<TRoom, TFilter extends string>({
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
  joinDescription = '输入完整房间号，找到朋友的桌。',
  emptyTitle = '还没有等待中的房间',
  emptyDescription = '创建房间，邀请朋友或添加公平 AI 开始。',
  errorTitle = '大厅暂时无法连接',
  errorDescription = '在线房间暂时不可用，请稍后重试。',
  error,
  footer,
  className = '',
}: GameMobileLobbyProps<TRoom, TFilter>) {
  return <div className={`${styles.mobileOnly} ${styles.lobby} ${className}`}
    data-game-public-mobile="lobby" data-game-mobile-scroll-owner="lobby">
    <section className={styles.lobbyHero} data-game-mobile-lobby-hero>
      <div className={styles.heroMedia}>{media}</div>
      <div className={styles.heroShade} />
      <div className={styles.heroCopy}><Eyebrow>{eyebrow}</Eyebrow><h1>{title}</h1>
        <p>{description}</p><div className={styles.heroActions}>
          <ActionButton variant="primary" onClick={onCreate}>
            <Plus size={17} />创建房间<ArrowRight size={16} />
          </ActionButton>
          <ActionButton onClick={onShare}>
            <Share2 size={16} />分享游戏
          </ActionButton>
        </div></div>
      {caption && <span className={styles.heroCaption}>{caption}</span>}
    </section>
    {factsContent ?? <div className={styles.lobbyFacts}
      data-game-mobile-lobby-facts>
      {facts.map((fact, index) => <span key={index}>{fact.icon}
        <b>{fact.value}</b><small>{fact.label}</small></span>)}
    </div>}
    <section className={styles.lobbyBrowser} data-game-mobile-lobby-browser>
      <header><div><Eyebrow>{browserEyebrow}</Eyebrow><h2>{browserTitle}</h2></div>
        <span>{roomCount}</span></header>
      <div className={styles.lobbyFilters}>
        <GameLobbyTabs items={filters} value={filter} onChange={onFilterChange} className={styles.lobbyTabs} />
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
        ? <div className={styles.lobbyCards}>{rooms.map(renderRoom)}</div>
        : <div className={styles.lobbyEmpty}>{query.trim() || filter !== filters[0]?.value ? <><Search size={34} />
          <h3>没有匹配的房间</h3><p>调整搜索或状态筛选；私密房间请通过完整房间号查找。</p>
          <ActionButton onClick={() => { onQueryChange(''); if (filters[0]) onFilterChange(filters[0].value); }}>清除筛选</ActionButton></>
          : <><Building2 size={34} /><h3>{emptyTitle}</h3><p>{emptyDescription}</p></>}</div>}
    </section>
    <GameLobbyJoin code={joinCode} onCodeChange={onJoinCodeChange} onFind={onJoin} title={joinTitle} description={joinDescription} mobile />
    {footer && <footer className={styles.lobbyFooter}>{footer}</footer>}
  </div>;
}
