import type { Board as City } from '../../model/types';
import { buildings, tokens, wonders } from '../../model/catalog';
import { BuildingCard, WonderCard } from '../Artwork';
import { ResourceDetails } from '../Resources';
import { ProgressTokenInfo } from '../ProgressTokenInfo';
export function CityPanel({ city }: { city: City | undefined }) {
 if (!city) return <p>文明资料暂不可用。</p>;
 return <div className="sw-city-panel">
  <section><h3>资源产能</h3><ResourceDetails board={city} /></section>
  <section><h3>奇迹</h3><p className="sw-wonder-note">用一张可取牌作为地基，并满足资源要求。每座奇迹只能建一次，双方最多建成七座；优惠与银行购买按当前报价结算。</p><div className="sw-city-wonders">{city.wonders.map(id => <WonderCard key={id} wonder={wonders[id]} built={city.built.includes(id)} />)}</div></section>
  <section><h3>已建建筑 <small>{city.cards.length} 张</small></h3>{city.cards.length ? <div className="sw-city-cards">{city.cards.map(id => <BuildingCard key={id} card={buildings[id]} age={buildings[id].age} />)}</div> : <p>尚未建造建筑。</p>}</section>
  <section><h3>进步标记 <small>{city.tokens.length} 枚</small></h3>
   {city.tokens.length ? <div className="sw-progress-grid sw-city-progress">{city.tokens.map(id => <ProgressTokenInfo key={id} id={id} />)}</div> : <p>尚未领取进步标记。</p>}
   <details className="sw-progress-reference"><summary>查看全部进步标记与效果</summary><div className="sw-progress-grid">{Object.keys(tokens).map(id => <ProgressTokenInfo key={id} id={id} />)}</div></details>
  </section>
 </div>;
}
