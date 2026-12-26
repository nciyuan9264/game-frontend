import { GameMatchLayout } from '@/components/GameUI/GameMatchLayout';
import type { CSSProperties, ReactNode } from 'react';
import { useGameElementSize } from '@/components/GameUI/GameViewport';
import { MarketTable } from '../../components/MarketTable';
import type { AcquireInteraction } from '../../hooks/useAcquireInteraction';
import type { GameSnapshot } from '../../model/session';
import type { Company } from '../../model/types';
import { Activity, Portfolio } from './parts';
import styles from './index.module.less';

export interface PlayLayoutProps {
  data: GameSnapshot; interaction: AcquireInteraction; board: ReactNode; boardTools: ReactNode;
  activity: string[]; pending: boolean; resultsAction?: ReactNode;
  onCompany: (company: Company) => void; onActivity: () => void; onMarket?: () => void; collapseMarket?: boolean;
}
export function PlayDesktop(props: PlayLayoutProps) {
  const { data } = props;
  const city = useGameElementSize<HTMLElement>();
  // Reserve the heading, legend, board axis/engraving and shadow before fitting 12 × 9 cells.
  const boardStyle = city.size ? { '--acq-board-max-width': `${Math.max(0, Math.min(city.size.width, (city.size.height - 100) * 4 / 3))}px` } as CSSProperties : undefined;
  return <GameMatchLayout variant="board-with-two-rails" preserve><div className={styles.desktop}><aside className={styles.marketColumn} data-game-scroll-region="acquire-market" aria-label="公司行情" data-game-layout-region="secondary" data-game-region-priority="secondary" data-game-region-label="玩家与局面信息"><MarketTable data={data} onCompany={props.onCompany} /></aside>
    <section ref={city.ref} style={boardStyle} className={styles.city} data-game-layout-region="board" data-game-region-priority="essential" data-game-region-label="棋盘"><header className={styles.boardHeading}><span>THE CITY <b>城市棋盘</b></span>{props.boardTools}</header>{props.board}
      <div className={styles.legend}><span><i />空地</span><span><i />独立地块</span><span><i />可落手牌</span><small>直接点选棋盘中的高亮地块</small></div>
    </section>
    <aside className={styles.playerColumn} data-game-layout-region="secondary" data-game-region-priority="secondary" data-game-region-label="玩家与局面信息"><div className={styles.playerColumnInner}><Portfolio data={data} /><Activity items={props.activity} /></div></aside>
  </div></GameMatchLayout>;
}
