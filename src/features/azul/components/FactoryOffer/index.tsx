import { Check, Layers3 } from 'lucide-react';
import { Tile } from '../Artwork';
import { colorNames, sourceName } from '../../model/types';

export function FactoryOffer({ factories, center, firstAvailable, selection, enabled, mobile, onPick, onInspect }: { factories: number[][]; center: number[]; firstAvailable: boolean; selection?: { source: number; color: number }; enabled: boolean; mobile: boolean; onPick: (source: number, color: number) => void; onInspect: (source: number) => void }) {
  return <section className="az-source-panel" aria-label="公共花砖来源"><header><div className="az-source-heading"><h2><Layers3 size={17} />工坊供应</h2><small className="az-factory-hint">{mobile ? '点击工坊选颜色' : '点击花砖选同色'}</small></div><small>{factories.filter(value => value.length).length}/{factories.length} 间有砖</small></header>
    <div className="az-factories">{factories.map((tiles, source) => <div className="az-factory" key={source} data-azul-factory={source}>
      {mobile ? <button type="button" className="az-factory-circle" disabled={!enabled || !tiles.length} aria-label={`查看工坊 ${source + 1}`} onClick={() => onInspect(source)}>
        {tiles.length ? <span className="az-factory-tiles">{tiles.map((color, index) => <Tile key={index} color={color} selected={selection?.source === source && selection.color === color} />)}</span> : <Check size={25} />}
      </button> : <div className="az-factory-circle">
        {tiles.length ? <span className="az-factory-tiles">{tiles.map((color, index) => <button type="button" key={index} disabled={!enabled} aria-label={`工坊 ${source + 1} 拿${colorNames[color]}`} onClick={() => onPick(source, color)}><Tile color={color} selected={selection?.source === source && selection.color === color} /></button>)}</span> : <Check size={25} />}
      </div>}
      <small>工坊 {source + 1}</small></div>)}</div>
    <div className="az-center"><header><h3>中央区</h3><span>{firstAvailable ? <><Tile first />先手标记 · 占一格地板</> : '先手已领取'}</span></header>
      {center.length ? <div className="az-center-groups">{[...new Set(center)].sort().map(color => <button type="button" key={color} data-azul-color={color} disabled={!enabled} aria-label={`中央区 拿${colorNames[color]}`} onClick={() => onPick(-1, color)}><Tile color={color} selected={selection?.source === -1 && selection.color === color} /><b>×{center.filter(value => value === color).length}</b></button>)}</div>
        : <p>暂无花砖，工坊剩余花砖会移到这里。</p>}
    </div>
  </section>;
}
export function FactoryPicker({ source, tiles, onPick }: { source: number; tiles: number[]; onPick: (source: number, color: number) => void }) {
  return <div className="az-factory-picker"><p>选择一种颜色，{sourceName(source)}的同色砖会全部拿走。</p><div>{tiles.map((color, index) => <Tile color={color} key={index} />)}</div>
    {[...new Set(tiles)].sort().map(color => <button type="button" key={color} onClick={() => onPick(source, color)} aria-label={`${sourceName(source)} 拿${colorNames[color]}`}><Tile color={color} /><b>{colorNames[color]}</b><span>×{tiles.filter(value => value === color).length}</span></button>)}
  </div>;
}
