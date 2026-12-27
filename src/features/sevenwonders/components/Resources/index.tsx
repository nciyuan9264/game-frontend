import { Layers3 } from 'lucide-react';
import { ResourceIcon } from '../Artwork';
import { cityResources } from '../../model/resources';
import { resourceNames, type Board } from '../../model/types';
const shortNames = ['木', '石', '土', '玻', '纸'];
export function Resources({ board, onDetails }: { board?: Board; onDetails: () => void }) {
 const data = cityResources(board);
 return <section className="sw-resource-bar" aria-label="我的每回合资源产能" data-sw-resource-bar>
  <div className="sw-resource-values">{resourceNames.map((name, i) => <span key={name} aria-label={`${name}固定产能 ${data.fixed[i]}`} title={`${name}每回合固定产能 ${data.fixed[i]}`}><ResourceIcon index={i} /><b>{data.fixed[i]}</b><small className="sw-resource-name">{name}</small><small className="sw-resource-short">{shortNames[i]}</small></span>)}</div>
  <button type="button" onClick={onDetails} aria-label={`查看产能详情，任选产能 ${data.flexible.length}`}><Layers3 size={16} /><b>{data.flexible.length}</b><span>任选</span></button>
 </section>;
}
export function ResourceDetails({ board }: { board?: Board }) {
 const data = cityResources(board);
 return <div className="sw-resource-details"><p className="sw-resource-explanation">每回合可重复使用，建造时不会扣除产能。</p><dl>{resourceNames.map((name, i) => <div key={name}><dt><ResourceIcon index={i} />{name}</dt><dd><strong>{data.fixed[i]}</strong><span>份 / 回合</span></dd></div>)}</dl>
  <section><h3>任选产能</h3>{data.flexible.length ? data.flexible.map(source => <p key={source.id}><b>{source.name}</b><span>每回合从 {source.resources.map(i => resourceNames[i]).join(' / ')} 中任选 1 份</span></p>) : <p>尚未建成提供任选资源的建筑或奇迹。</p>}</section>
  <section><h3>银行贸易优惠</h3><p>{data.discounts.length ? `${data.discounts.map(i => resourceNames[i]).join(' / ')}：购买价固定为 1 金币 / 份。` : '尚无固定价格优惠；缺少的资源按银行报价购买。'}</p></section>
 </div>;
}
