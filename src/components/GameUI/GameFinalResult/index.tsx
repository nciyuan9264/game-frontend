import type { CSSProperties, ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Eye, RotateCcw, Trophy } from 'lucide-react';
import type { GameType } from '@/hooks/useGameType';
import { ResultShareAction } from '@/features/game-core/result-share/ResultShareAction';
import { ActionButton } from '../ActionButton';
import styles from './index.module.less';
import { GameScrollRegion } from '../GameScrollRegion';

const classes = (...values: Array<string | undefined>) =>
  values.filter(Boolean).join(' ');

export interface GameFinalResultProps {
  variant?: 'default' | 'quiet';
  heading?: string;
  onBack?: () => void;
  backLabel?: string;
  headerActions?: ReactNode;
  heroDecoration?: ReactNode;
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
  variant = 'default',
  heading,
  onBack,
  backLabel = '返回游戏大厅',
  headerActions,
  heroDecoration,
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
  const heroRegion = <section className={classes(styles.hero, heroClassName)} data-game-final-result-hero>{hero}{heroDecoration != null && <div className={styles.decoration} aria-hidden="true">{heroDecoration}</div>}</section>;
  const contentRegion = <div className={classes(styles.content, contentClassName)} data-game-final-result-content>
    <section className={classes(styles.standings, standingsClassName)} data-game-final-result-standings>{standings}</section>
    {summary != null && <aside className={classes(styles.summary, summaryClassName)} style={summaryStyle} data-game-final-result-summary>{summary}</aside>}
  </div>;
  const actionRegion = <footer className={classes(styles.actions, actionsClassName)} data-game-final-result-actions>{actions}</footer>;
  const noteRegion = footerNote != null && <div className={classes(styles.footerNote, footerNoteClassName)} data-game-final-result-note>{footerNote}</div>;
  return <main className={classes(styles.page, variant === 'quiet' ? styles.quietPage : undefined, onBack ? styles.headedPage : undefined, className)} data-game-final-result
    data-game-final-result-variant={variant}
    data-game-final-result-inset={mobileInset} data-game-final-result-layout={desktopLayout}
    data-game-final-result-presentation={presentation === 'standard' ? presentation : undefined} data-testid={testId}>
    {(heading || headerActions || onBack) && <header className={styles.heading} data-game-final-result-heading>
      {onBack && <button type="button" aria-label={backLabel} onClick={onBack}><ArrowLeft size={19} /></button>}
      <span><i aria-hidden="true" />{heading}</span>{headerActions}
    </header>}
    {variant === 'quiet' ? <>
      <GameScrollRegion name="final-result-content" aria-label="结算正文" className={styles.scrollContent}>
        {heroRegion}{contentRegion}{noteRegion}
      </GameScrollRegion>{actionRegion}
    </> : presentation === 'standard' ? <>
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
  detail?: ReactNode; badge?: ReactNode; winner?: boolean;
  scores?: Readonly<Record<string, number | undefined>>;
}
export function GameFinalResultStandings({ title, players, status, variant = 'default', columns = [] }: {
  title: string; players: GameFinalResultPlayer[]; status?: ReactNode; variant?: 'default' | 'quiet' | 'table';
  columns?: readonly { id: string; label: string; current?: boolean }[];
}) {
  if (variant === 'table') return <div className={styles.tableStandings}>
    <header className={styles.standingsHeading}><h2>{title}</h2><span>{status}</span></header>
    <table aria-label={title}><thead><tr><th scope="col">选手</th>{columns.map(column => <th scope="col" key={column.id}>{column.label}</th>)}<th scope="col">总分</th></tr></thead>
      <tbody>{players.map(player => <tr key={player.id} data-game-final-result-player data-self={player.self || undefined} data-result-winner={player.winner || undefined}>
        <th scope="row"><div><span className={styles.tableRank}>{player.winner ? <Trophy size={14} /> : player.rank > 0 ? player.rank : '—'}</span>{player.avatar}<strong title={player.name}>{player.name}</strong>{player.self && <small>你</small>}</div></th>
        {columns.map(column => <td key={column.id} data-current={column.current || undefined}>{player.scores?.[column.id] ?? '—'}</td>)}<td><b>{player.value}</b></td>
      </tr>)}</tbody>
    </table>
  </div>;
  if (variant === 'quiet') return <>
    <header className={styles.standingsHeading}>
      <h2>{title}</h2><span>{status}</span>
    </header>
    <ul className={styles.quietPlayerList} aria-label="双方对局结果">
      {players.map(player => <li key={player.id} data-result-winner={player.winner}>
        {player.avatar}
        <div className={styles.quietPlayerIdentity}>
          <div className={styles.quietPlayerName}>
            <strong>{player.name}</strong>
            {player.badge != null && <span className={styles.quietPlayerBadge}>{player.badge}</span>}
            {player.self && <span className={styles.quietSelfLabel}>你</span>}
          </div>
          <div className={styles.quietPlayerDetail}>{player.detail}</div>
        </div>
        <span className={styles.quietOutcome}>
          {player.winner && <Trophy size={13} aria-hidden="true" />}{player.value}
        </span>
      </li>)}
    </ul>
  </>;
  return <div className={styles.playerStandings}><h2>{title}</h2>
    <ol className={styles.playerList} aria-label={title}>{players.map(player => <li key={player.id}
      className={styles.playerRow} data-game-final-result-player data-self={player.self || undefined}>
      <span className={styles.playerRank}>#{player.rank}</span>{player.avatar}
      <span className={styles.playerName}><b title={player.name}>{player.name}</b>{player.self && <small>你</small>}</span>
      <strong className={styles.playerValue}>{player.value}{player.unit && <small>{player.unit}</small>}</strong>
    </li>)}</ol>
  </div>;
}

export function GameFinalResultStats({ items, note }: {
  items: Array<{ label: string; value: ReactNode }>;
  note?: ReactNode;
}) {
  return <div className={styles.quietStatistics}>
    <dl aria-label="本局数据">{items.map(item => <div key={item.label}>
      <dd>{item.value}</dd><dt>{item.label}</dt>
    </div>)}</dl>
    {note != null && <p>{note}</p>}
  </div>;
}

interface ReplayActionsProps {
  variant?: 'default' | 'quiet';
  mode: 'replay';
  onViewBoard: () => void;
  viewBoardLabel: string;
}

interface LiveActionsProps {
  variant?: 'default' | 'quiet';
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
  const quiet = props.variant === 'quiet';
  const viewBoard = <ActionButton
    data-game-final-result-action="view"
    onClick={props.onViewBoard}
    variant={quiet ? 'quiet' : 'secondary'}
  >
    <Eye size={16} />{props.viewBoardLabel}
  </ActionButton>;

  if (props.mode === 'replay') return quiet
    ? <div className={styles.quietActions}>{viewBoard}</div>
    : viewBoard;

  const restartLabel = props.canRestart
    ? props.restartLabel ?? '再来一局'
    : '等待房主再来一局';

  const leave = <ActionButton
      data-game-final-result-action="leave"
      onClick={props.onLeave}
      variant={quiet ? 'quiet' : 'secondary'}
    >
      <ArrowLeft size={16} />回到大厅
    </ActionButton>;
  const restart = <ActionButton
      data-game-final-result-action="restart"
      variant="primary"
      pending={props.restartPending}
      disabled={!props.canRestart || !props.onRestart || props.restartDisabled}
      onClick={() => { void props.onRestart?.(); }}
    >
      <RotateCcw size={16} />{quiet ? <span>{restartLabel}</span> : restartLabel}
      {quiet && <ArrowRight size={17} aria-hidden="true" />}
    </ActionButton>;

  if (quiet) return <div className={styles.quietActions}>
    {restart}
    <div className={styles.secondaryActions}>{viewBoard}{leave}</div>
  </div>;

  return <>
    <ResultShareAction {...props.share} />
    {viewBoard}
    {leave}
    {restart}
  </>;
}
