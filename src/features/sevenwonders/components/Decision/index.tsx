import { Feedback } from '@/components/GameUI/Panel';
import { buildings, wonders } from '../../model/catalog';
import { kindNames, resourceNames, scienceNames, type Board, type MoveOption } from '../../model/types';
import { BuildingCard, Cost, ResourceIcon, WonderCard } from '../Artwork';
export type BuildingMode = 'build' | 'discard' | 'wonder';
export function Decision({ cardID, age, city, mode, wonderID, option, wonderCount, onMode, onWonder, readonly = false }: {
 cardID: string; age: number; city: Board; mode: BuildingMode; wonderID: string; option?: MoveOption; wonderCount: number;
 onMode: (mode: BuildingMode) => void; onWonder: (id: string) => void; readonly?: boolean;
}) {
 const card = buildings[cardID];
 if (!card) return <p>选择一张可取建筑，查看费用与效果。</p>;
 const effects = [card.points > 0 && `${card.points} 分`, card.shields > 0 && `${card.shields} 面盾牌`, card.science && `科技：${scienceNames[card.science]}`, card.gain > 0 && `${card.gain} 金币`].filter(Boolean).join(' · ');
 return <div className="sw-decision-copy"><div className="sw-inspect-card"><BuildingCard card={card} age={age} /><div><small>{kindNames[card.kind]} · {card.english}</small><h2>{card.name}</h2><p>{effects || '持续产能 / 商业能力'}</p><Cost cost={card.cost} coins={card.coins} /></div></div>
  <div className="sw-modes" role="tablist" aria-label="建筑用途">{(['build', 'discard', 'wonder'] as const).map(value => <button type="button" role="tab" aria-selected={mode === value} key={value} onClick={() => onMode(value)}>{({ build: '建造建筑', discard: '弃牌换币', wonder: '修建奇迹' })[value]}</button>)}</div>
  {!!card.flex?.length && mode === 'build' && <p>每回合从 {card.flex.map(i => resourceNames[i]).join(' / ')} 中任选 1 份产能。</p>}
  {!!card.discount?.length && mode === 'build' && <p>{card.discount.map(i => resourceNames[i]).join(' / ')}银行购买价固定为 1 金币 / 份。</p>}
  {card.gainKind && mode === 'build' && <p>按已建{card.gainKind === 'wonder' ? '奇迹' : `${({ brown: '棕色', grey: '灰色', red: '红色', yellow: '黄色' } as Record<string, string>)[card.gainKind]}建筑`}数量获得 {card.gainRate} 金币 / 个。</p>}
  {card.guild && mode === 'build' && <p>按两座城市对应元素的较大数量计算行会收益。</p>}
  {mode === 'wonder' && <><p>时代牌仅作地基，只支付奇迹费用并获得奇迹效果；双方最多建成七座。</p><div className="sw-wonder-options">{city.wonders.filter(id => !city.built.includes(id)).map(id => <button type="button" key={id} aria-label={`选择奇迹${wonders[id].name}`} aria-pressed={wonderID === id} disabled={wonderCount >= 7} onClick={() => onWonder(id)}><WonderCard wonder={wonders[id]} /></button>)}</div>{wonderID && <Cost cost={wonders[wonderID].cost} />}</>}
  {mode === 'discard' ? <p>获得 2 + 已建黄色建筑数量，即 {option?.gain ?? 0} 金币。</p> : option && <section className="sw-quote"><h3>{option.quote.chain ? '满足连锁条件 · 免费建造' : '银行报价'}</h3>{resourceNames.map((name, i) => option.quote.missing[i] > 0 && <p key={name}><span><ResourceIcon index={i} />{name} × {option.quote.missing[i]}</span><b>{option.quote.prices[i]} / 份</b></p>)}<p><span>固定金币费用</span><b>{option.quote.fixed}</b></p><p><span>购买资源</span><b>{option.quote.trade}</b></p><p><span>支付后金币</span><b>{city.coins - option.quote.total}</b></p></section>}
  {!option && <Feedback>{readonly ? '当前为只读回合，可查看费用与效果。' : '此牌当前被遮盖，或尚未选择可修建的奇迹。'}</Feedback>}
  {option && !option.affordable && <Feedback error>还差 {option.quote.total - city.coins} 金币。可以改为弃牌换币。</Feedback>}
 </div>;
}
