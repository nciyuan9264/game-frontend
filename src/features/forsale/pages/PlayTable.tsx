import { Home, Check, LockKeyhole } from 'lucide-react';
import type { CSSProperties } from 'react';
import { useGameElementSize } from '@/components/GameUI/GameViewport';
import { PlayArtwork } from './PlayArtwork';
import { playProperty } from './play-properties';
import styles from './play.module.css';

export function PlayTable({ values, selected, highest, owners, fresh, hiddenCount, canChoose, sale, sold, onChoose, onInspect, ownerName }: {
  values: number[]; selected?: number; highest?: number; owners: Map<number,string>; fresh: Set<number>;
  hiddenCount: number; canChoose: boolean; sale: boolean; sold: boolean;
  onChoose: (value:number) => void; onInspect: (value:number) => void; ownerName: (id:string) => string;
}) {
  const { ref, size } = useGameElementSize<HTMLDivElement>();
  const count = hiddenCount || values.length;
  const width = size?.width || 320, height = size?.height || 240;
  const minimumFanWidth = 32 + 80 + Math.max(0, count - 1) * 44;
  const dense = count > 6 || count > 1 && width < minimumFanWidth;
  const columns = count > 6 ? height < 240 ? 5 : 4 : 3, rows = Math.ceil(count/columns);
  const cardHeight = dense ? Math.max(60, Math.min(200,(height-22-(rows-1)*6)/rows)) : Math.min(216, Math.max(100, height-26));
  const maxFanWidth = width-32-Math.max(0,count-1)*48;
  const cardWidth = dense ? (width-32-(columns-1)*6)/columns : Math.min(144,Math.max(80,Math.min(Math.max(96,cardHeight*.64),maxFanWidth)));
  const gap = count > 1 ? (width-32-cardWidth)/(count-1) : 0;
  // The inspected card is placed at the front/right so every printed rank stays exposed.
  const visible = selected != null && values.includes(selected) && !dense
    ? [...values.filter(value => value !== selected), selected] : values;
  const cards: Array<number | undefined> = hiddenCount ? Array.from({length:hiddenCount}) : visible;
  return <div ref={ref} className={styles.felt} data-fs-hero data-fs-table data-table-layout={dense?'grid':'fan'} data-reveal-stage={hiddenCount?'sealed':'revealed'}>
    <div className={styles.feltStitch} aria-hidden="true" />
    <span className={styles.tableBrand}>THE SUNDAY AUCTION</span>
    {!count && <div className={styles.emptyHero}><Home size={40}/><b>正在准备本轮房产</b></div>}
    {cards.map((value,index)=>{
      const active = value != null && value === selected;
      const x = dense ? 16 + index % columns * (cardWidth+6) : count === 1 ? (width-cardWidth)/2 : 16+index*gap;
      const y = dense ? 8 + Math.floor(index/columns)*(cardHeight+6) : Math.max(14,(height-cardHeight)/2)+(active?-10:0);
      const rotate = dense || active || count>=6 ? 0 : (index-(count-1)/2)*1.25;
      const style = {width:cardWidth,height:cardHeight,transform:`translate(${x}px,${y}px) rotate(${rotate}deg)`,zIndex:active?count+1:index+1} as CSSProperties;
      const owner = value == null ? undefined : owners.get(value);
      return <button key={value??`sealed-${index}`} type="button" style={style}
        className={`${styles.paperCard} ${active?styles.focusedCard:''} ${dense?styles.denseCard:''} ${dense&&cardHeight<110?styles.tinyCard:''}`}
        data-fs-property={value} data-fs-paper-card aria-pressed={active}
        aria-label={value==null?'已锁定的房产暗牌':sale?`选择${value}号房产`:`预览${value}号房产，${playProperty(value).name}`}
        disabled={value==null||!canChoose} data-click-sound="false"
        onClick={()=>{if(value!=null){if(active&&!sale)onInspect(value);else onChoose(value);}}}>
        {value==null?<div className={styles.cardBack}><LockKeyhole size={24}/><b>FOR SALE</b></div>:<>
          <header data-fs-protected><b>{String(value).padStart(2,'0')}</b><Home size={13}/></header>
          {active&&<span className={styles.cardFocusBadge}>{sale?'已选待售':value===highest?'本轮最高':'正在查看'}</span>}
          <div className={styles.cardPicture}><PlayArtwork value={value} small/></div>
          <strong data-fs-protected>{playProperty(value).name}</strong>
          {owner&&<span data-fs-protected className={`${styles.cardStamp} ${fresh.has(value)?styles.freshStamp:''}`}><Check size={11}/><span title={`${ownerName(owner)}${sold?'已售出':'已获得'}`}>{ownerName(owner)}{sold?'已售出':'已获得'}</span></span>}
        </>}
      </button>;
    })}
  </div>;
}
