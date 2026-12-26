import type { CSSProperties, ReactNode } from 'react';
import { ArrowLeft, Eye, RotateCcw } from 'lucide-react';
import type { GameType } from '@/hooks/useGameType';
import { ResultShareAction } from '@/features/game-core/result-share/ResultShareAction';
import { ActionButton } from '../ActionButton';
import styles from './index.module.less';
import { GameScrollRegion } from '../GameScrollRegion';

const classes = (...values: Array<string | undefined>) =>
  values.filter(Boolean).join(' ');

export interface GameFinalResultProps {
  hero: ReactNode;
  standings: ReactNode;
  summary?: ReactNode;
  actions: ReactNode;
  footerNote?: ReactNode;
  mobileInset: 'self' | 'host';
  desktopLayout?: 'columns';
  presentation?: 'standard' | 'legacy';
  className?: string;
  heroClassName?: string;
  contentClassName?: string;
  standingsClassName?: string;
  summaryClassName?: string;
  summaryStyle?: CSSProperties;
  actionsClassName?: string;
  footerNoteClassName?: string;
  testId?: string;
}

export function GameFinalResult({
  hero,
  standings,
  summary,
  actions,
  footerNote,
  mobileInset,
  desktopLayout,
  presentation = 'legacy',
  className,
  heroClassName,
  contentClassName,
  standingsClassName,
  summaryClassName,
  summaryStyle,
  actionsClassName,
  footerNoteClassName,
  testId,
}: GameFinalResultProps) {
  const heroRegion = <section className={classes(styles.hero, heroClassName)} data-game-final-result-hero>{hero}</section>;
  const contentRegion = <div className={classes(styles.content, contentClassName)} data-game-final-result-content>
    <section className={classes(styles.standings, standingsClassName)} data-game-final-result-standings>{standings}</section>
    {summary != null && <aside className={classes(styles.summary, summaryClassName)} style={summaryStyle} data-game-final-result-summary>{summary}</aside>}
  </div>;
  const actionRegion = <footer className={classes(styles.actions, actionsClassName)} data-game-final-result-actions>{actions}</footer>;
  const noteRegion = footerNote != null && <div className={classes(styles.footerNote, footerNoteClassName)} data-game-final-result-note>{footerNote}</div>;
  return <main className={classes(styles.page, className)} data-game-final-result
    data-game-final-result-inset={mobileInset} data-game-final-result-layout={desktopLayout}
    data-game-final-result-presentation={presentation === 'standard' ? presentation : undefined} data-testid={testId}>
    {presentation === 'standard' ? <>
      <GameScrollRegion name="final-result-body" aria-label="结算详情" className={styles.standardScroll}>
        <div className={styles.standardBody}>{heroRegion}{contentRegion}{noteRegion}</div>
      </GameScrollRegion>{actionRegion}
    </> : <>{heroRegion}{contentRegion}{actionRegion}{noteRegion}</>}
  </main>;
}

export function GameFinalResultHero({ mark, kicker, title, description }: {
  mark?: ReactNode; kicker?: ReactNode; title: ReactNode; description?: ReactNode;
}) {
  return <div className={styles.heroLayout}>
    {mark && <span className={styles.heroMark} aria-hidden="true">{mark}</span>}
    <div className={styles.heroCopy}>{kicker && <small>{kicker}</small>}<h1>{title}</h1></div>
    {description && <p>{description}</p>}
  </div>;
}

export interface GameFinalResultPlayer {
  id: string; rank: number; name: string; value: number | string;
  avatar: ReactNode; unit?: string; self?: boolean;
}
export function GameFinalResultStandings({ title, players }: { title: string; players: GameFinalResultPlayer[] }) {
  return <div className={styles.playerStandings}><h2>{title}</h2>
    <ol className={styles.playerList} aria-label={title}>{players.map(player => <li key={player.id}
      className={styles.playerRow} data-game-final-result-player data-self={player.self || undefined}>
      <span className={styles.playerRank}>#{player.rank}</span>{player.avatar}
      <span className={styles.playerName}><b title={player.name}>{player.name}</b>{player.self && <small>你</small>}</span>
      <strong className={styles.playerValue}>{player.value}{player.unit && <small>{player.unit}</small>}</strong>
    </li>)}</ol>
  </div>;
}

interface ReplayActionsProps {
  mode: 'replay';
  onViewBoard: () => void;
  viewBoardLabel: string;
}

interface LiveActionsProps {
  mode: 'live';
  share: {
    gameType: GameType;
    matchID: string;
  };
  onViewBoard: () => void;
  viewBoardLabel: string;
  onLeave: () => void;
  canRestart: boolean;
  onRestart?: () => void | Promise<unknown>;
  restartPending?: boolean;
  restartDisabled?: boolean;
  restartLabel?: string;
}

export type GameFinalResultActionsProps =
  | ReplayActionsProps
  | LiveActionsProps;

export function GameFinalResultActions(props: GameFinalResultActionsProps) {
  const viewBoard = <ActionButton
    data-game-final-result-action="view"
    onClick={props.onViewBoard}
  >
    <Eye size={16} />{props.viewBoardLabel}
  </ActionButton>;

  if (props.mode === 'replay') return viewBoard;

  const restartLabel = props.canRestart
    ? props.restartLabel ?? '再来一局'
    : '等待房主再来一局';

  return <>
    <ResultShareAction {...props.share} />
    {viewBoard}
    <ActionButton
      data-game-final-result-action="leave"
      onClick={props.onLeave}
    >
      <ArrowLeft size={16} />回到大厅
    </ActionButton>
    <ActionButton
      data-game-final-result-action="restart"
      variant="primary"
      pending={props.restartPending}
      disabled={!props.canRestart || !props.onRestart || props.restartDisabled}
      onClick={() => { void props.onRestart?.(); }}
    >
      <RotateCcw size={16} />{restartLabel}
    </ActionButton>
  </>;
}
