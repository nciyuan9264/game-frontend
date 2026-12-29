import { UNITS, ACTION_NAMES, cellLabel, type Log, type Game as BattleGame, type Piece } from '../../model';
import { CELL, type Effect, type Game, type Side, type Unit } from './model';

const side = (value: number): Side => value === 0 ? 'you' : 'enemy';
const unit = (piece: Piece): Unit => ({id:piece.id,kind:piece.type,side:side(piece.side),cell:piece.cell,stack:piece.n});
export function sceneGame(game: BattleGame, actorSide = game.selfSide): Game {
  return {
    units:Object.values(game.board).map(unit),
    controls:Object.fromEntries(Object.entries(game.controls).map(([key,owner])=>[key,side(owner)])),
    // Only the local player's visible orders are available; opponent draw never reveals faces.
    hand:actorSide===game.selfSide ? game.players[game.selfSide].hand.flatMap(coin=>coin.type ? [{kind:coin.type,used:false}] : []) : [],
  };
}
export function confirmedEffects(before: BattleGame, next: BattleGame): Effect[] {
  const last = before.log[0]?.id ?? 0;
  const additions = next.log.filter(log => log.id > last);
  // A reconnect or missed batch has no reliable intermediate board. Show the current state.
  if (additions.length !== 1 || next.round < before.round) return [];
  const entry = additions[0].event;
  if (!entry) return [];
  const actorSide = entry.side === 'falcon' ? 1 : 0;
  const actor = Object.values(before.board).find(piece => piece.id === entry.actorUnitID)
    ?? Object.values(next.board).find(piece => piece.id === entry.actorUnitID);
  const defender = Object.values(before.board).find(piece => piece.id === entry.targetUnitID);
  const afterDefender = defender && Object.values(next.board).find(piece => piece.id === defender.id);
  const to = entry.to || actor?.cell || entry.from || '0,0';
  const effect: Effect = {id:entry.id,kind:entry.maneuver || entry.action,side:side(actorSide),
    from:entry.from || actor?.cell || to,to,unit:actor?.id,
    unitKind:actor?.type || (entry.unitType && entry.unitType in UNITS ? entry.unitType as Unit['kind'] : undefined),
    path:entry.path,round:next.round};
  const effects: Effect[] = [];
  if (actor && defender && (!afterDefender || afterDefender.n < defender.n)) {
    const origin=entry.action==='tactic' && entry.to && entry.to!==defender.cell ? entry.to : actor.cell;
    if(origin!==actor.cell) effects.push({...effect,id:entry.id,kind:'move',from:actor.cell,to:origin,keep:[unit(defender)]});
    effects.push({...effect,id:entry.id+.1,kind:'attack',from:origin,to:defender.cell,
      attack:{attacker:unit({...actor,cell:origin}),defender:unit(defender),destroyed:!afterDefender}});
    const moved = Object.values(next.board).find(piece=>piece.id===actor.id);
    if (moved && moved.cell!==origin) effects.push({...effect,id:entry.id+.2,kind:'move',from:origin,to:moved.cell,path:[moved.cell]});
  } else if (effect.kind==='move' || effect.kind==='tactic') {
    const moved = Object.values(next.board).find(piece=>piece.id===actor?.id);
    if (actor && moved && actor.cell!==moved.cell) effects.push({...effect,kind:'move',from:actor.cell,to:moved.cell});
  } else if (effect.kind==='deploy') {
    const deployed = next.board[to];
    if (deployed && !before.board[to]) effects.push({...effect,unit:deployed.id,unitKind:deployed.type});
  } else if (effect.kind==='bolster') {
    const boosted = next.board[to];
    const previous = before.board[to];
    if (boosted && previous && boosted.n>previous.n) effects.push({...effect,unit:boosted.id,unitKind:boosted.type,before:previous.n,count:boosted.n});
  } else if (effect.kind==='control') {
    if (next.controls[to]===actorSide && before.controls[to]!==actorSide)
      effects.push({...effect,count:Object.values(next.controls).filter(owner=>owner===actorSide).length});
  } else if (effect.kind==='recruit') {
    const kind=entry.recruitUnit;
    if (kind && kind in UNITS && (next.players[actorSide].supply[kind as Unit['kind']]??0)<(before.players[actorSide].supply[kind as Unit['kind']]??0))
      effects.push({...effect,unitKind:kind as Unit['kind'],count:1});
  }
  // A royal-guard supply decision must never display a fictitious lost board coin.
  if (!effects.length && ['pass','initiative','defend','finish'].includes(entry.action)) effects.push(effect);
  if (next.round>before.round) effects.push({...effect,id:entry.id+.8,kind:'round',count:next.players[next.selfSide].hand.length,side:side(next.selfSide)});
  if (next.phase==='end' && before.phase!=='end' && next.winner!==null)
    effects.push({...effect,id:entry.id+.9,kind:'victory',side:side(next.winner),count:Object.values(next.controls).filter(owner=>owner===next.winner).length});
  return effects.filter(value=>CELL[value.from] && CELL[value.to]);
}

/** Older server logs carry a JSON summary; gameplay renders their public meaning. */
export function dispatchText(log:Log | undefined) {
  if(!log)return '双方已经就位，等待第一道军令。';
  if(!log.text.trim().startsWith('{') || !log.event)return log.text;
  const e=log.event,kind=e.recruitUnit || e.unitType;
  const name=kind && kind in UNITS ? UNITS[kind as keyof typeof UNITS].name : '军令';
  const action=ACTION_NAMES[e.action as keyof typeof ACTION_NAMES] ?? '调遣';
  if(e.action==='recruit')return `招募${name} · 新币进入弃置区`;
  if(e.action==='initiative')return '争夺先手 · 下一轮生效';
  if(e.action==='pass')return '背面弃置军令 · 跳过本次行动';
  if(e.action==='finish')return '结束追加调遣';
  if(e.action==='defend')return e.defense==='supply' ? '皇家卫队以补给抵挡攻击' : '皇家卫队承受棋盘损失';
  const target=e.targetUnitType && e.targetUnitType in UNITS ? UNITS[e.targetUnitType as keyof typeof UNITS].name : '';
  return `${name} · ${action}${e.from ? ` ${cellLabel(e.from)}` : ''}${e.to ? ` → ${cellLabel(e.to)}` : ''}${target ? ` · 目标${target}` : ''}`;
}
