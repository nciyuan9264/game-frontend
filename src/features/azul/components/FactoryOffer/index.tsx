import { Tile } from '../Artwork';
import { colorNames, sourceName } from '../../model/types';
import type { TakePhase } from '../PlayMotion';
import '../../styles/table.css';

interface FactoryOfferProps {
  factories: number[][];
  center: number[];
  firstAvailable: boolean;
  selection?: { source: number; color: number };
  enabled: boolean;
  mobile: boolean;
  onPick: (source: number, color: number) => void;
  onInspect: (source: number) => void;
  departingSource?: number;
  takePhase?: TakePhase;
}

export function FactoryOffer({ factories, center, firstAvailable, selection, enabled, onInspect, departingSource, takePhase }: FactoryOfferProps) {
  const offers = factories.map((tiles, source) => ({ tiles, source })).filter(offer => offer.tiles.length > 0);
  return <section className="az-source-panel az-compact-sources" aria-label="公共花砖来源" data-azul-active-factories={offers.length}>
    <div className="az-factories" data-azul-factory-columns={3}>
      {offers.map(({ tiles, source }) => <button type="button" key={source} data-azul-factory={source}
        className={'az-factory-card ' + (selection?.source === source ? 'az-source-selected' : '')}
        style={{ gridColumn: source % 3 + 1, gridRow: Math.floor(source / 3) + 1 }}
        disabled={!enabled} aria-label={'查看工坊 ' + (source + 1)} title={tiles.map(color => colorNames[color]).join('、')}
        onClick={() => onInspect(source)}>
        <span className="az-factory-tiles">{tiles.map((color, index) => <Tile key={index} color={color}
          selected={selection?.source === source && selection.color === color}
          arriving={departingSource === source && takePhase === 'placing'} />)}</span>
      </button>)}
      {!offers.length && <span className="az-sources-empty">本轮工坊花砖已取完</span>}
    </div>
    <button type="button" className={'az-center ' + (selection?.source === -1 ? 'az-source-selected' : '')}
      disabled={!enabled || !center.length} aria-label="查看中央区" onClick={() => onInspect(-1)}>
      <span className="az-center-label">中央区</span>
      <span className="az-center-groups">{[...new Set(center)].sort().map(color => <span key={color} data-azul-color={color}>
        <Tile color={color} selected={selection?.source === -1 && selection.color === color} /><b>×{center.filter(value => value === color).length}</b>
      </span>)}</span>
      {firstAvailable ? <span className="az-first-token" aria-label="先手标记尚未领取"><Tile first /></span>
        : !center.length && <span className="az-center-empty">暂无花砖</span>}
    </button>
  </section>;
}

export function FactoryPicker({ source, tiles, onPick }: { source: number; tiles: number[]; onPick: (source: number, color: number) => void }) {
  return <div className="az-factory-picker"><p>选择一种颜色，{sourceName(source)}的同色砖会全部拿走。</p>
    <div>{tiles.map((color, index) => <Tile color={color} key={index} />)}</div>
    {[...new Set(tiles)].sort().map(color => <button type="button" key={color} onClick={() => onPick(source, color)} aria-label={sourceName(source) + ' 拿' + colorNames[color]}>
      <Tile color={color} /><b>{colorNames[color]}</b><span>×{tiles.filter(value => value === color).length}</span>
    </button>)}
  </div>;
}
