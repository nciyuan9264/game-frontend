import type { Board as City } from '../../model/types';
import { buildings, tokens, wonders } from '../../model/catalog';
import { BuildingCard, WonderCard } from '../Artwork';
import { ResourceDetails } from '../Resources';
export function CityPanel({ city }: { city: City | undefined }) {
 if (!city) return <p>文明资料暂不可用。</p>;
 return <div className="sw-city-panel">
  <section><h3>资源产能</h3><ResourceDetails board={city} /></section>
  <section><h3>奇迹</h3><div className="sw-city-wonders">{city.wonders.map(id => <WonderCard key={id} wonder={wonders[id]} built={city.built.includes(id)} />)}</div></section>
  <section><h3>已建建筑 <small>{city.cards.length} 张</small></h3>{city.cards.length ? <div className="sw-city-cards">{city.cards.map(id => <BuildingCard key={id} card={buildings[id]} age={buildings[id].age} />)}</div> : <p>尚未建造建筑。</p>}</section>
  <section><h3>进步标记</h3><p>{city.tokens.map(id => tokens[id]?.name).join(' · ') || '尚未领取'}</p></section>
 </div>;
}
