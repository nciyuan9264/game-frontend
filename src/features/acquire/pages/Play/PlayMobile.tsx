import { MobileMarket } from './parts';
import type { PlayLayoutProps } from './PlayDesktop';
import styles from './index.module.less';

export function PlayMobile(props: PlayLayoutProps) {
  const { data } = props;
  return <div className={styles.mobile} data-game-match-body data-game-match-block>
    {data.roomData.gameStatus === 'end' && props.resultsAction && <div className={styles.mobileResultsAction}>{props.resultsAction}</div>}
    <MobileMarket data={data} onCompany={props.onCompany} onActivity={props.onActivity} collapsed={props.collapseMarket} onDetails={props.onMarket} />
    <section className={styles.city}><header className={styles.boardHeading}><span>城市棋盘 <b>12 × 9</b></span>{props.boardTools}</header>{props.board}
      <div className={styles.legend}><span><i />空地</span><span><i />独立地块</span><span><i />可落手牌</span><small>点高亮地块选择</small></div>

    </section>
  </div>;
}
