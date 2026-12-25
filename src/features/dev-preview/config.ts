import { gameCatalog } from '@/features/home/model/gameCatalog';

export const previewGames = gameCatalog.map(game => [game.key, game.title] as const);

export type PreviewGame = typeof previewGames[number][0];

export const previewScenes = [
  ['ui-replay', 'UI 契约 · 回放'],
  ['ui-state', 'UI 契约 · 全阶段'],
  ['ui-play', 'UI 契约 · 真实引擎初始状态'],
  ['lobby', '外层 · 对局大厅'],
  ['rankings', '外层 · 排行榜'],
  ['guide', '外层 · 玩法指南'],
  ['profile', '外层 · 个人页面'],
  ['room-empty', '房间 · 空席位'],
  ['room-ready', '房间 · 双人准备'],
  ['room-ai', '房间 · AI 对手'],
  ['result', '结算 · 最终结果'],
  ['play', 'Azul · 取砖与落位'],
  ['play-four', 'Azul · 四人九工坊'],
  ['round', '回合 · 计分结果'],
  ['draft', '7 Wonders Duel · 奇迹选秀'],
  ['progress', '7 Wonders Duel · 进步标记'],
  ['starter', '7 Wonders Duel · 时代先手'],
  ['meeple', 'Carcassonne · 随从选择'],
  ['initial', 'Ticket to Ride · 初始选票'],
  ['draw', 'Ticket to Ride · 抽第二张'],
  ['tickets', 'Ticket to Ride · 保留新票'],
  ['opening', 'Catan · 起始放置'],
  ['roll', 'Catan · 掷骰产出'],
  ['discard', 'Catan · 强制弃牌'],
  ['robber', 'Catan · 移动强盗'],
  ['development', 'Catan · 发展卡'],
] as const;

export type PreviewScene = typeof previewScenes[number][0];

const gameSet = new Set<string>(previewGames.map(([value]) => value));
const sceneSet = new Set<string>(previewScenes.map(([value]) => value));

export function isPreviewGame(value: string | null): value is PreviewGame {
  return !!value && gameSet.has(value);
}

export function isPreviewScene(value: string | null): value is PreviewScene {
  return !!value && sceneSet.has(value);
}

export function supportsPreviewScene(
  game: PreviewGame,
  scene: PreviewScene,
) {
  if (scene === 'ui-play' || scene === 'ui-state' || scene === 'ui-replay') return true;
  if (['initial','draw','tickets'].includes(scene)) return game === 'tickettoride';
  if (scene === 'play' || scene === 'result') { if (game === 'tickettoride') return true; }
  if (scene === 'roll' && game === 'yahtzee') return true;
  if (['draft','progress','starter'].includes(scene)) return game === 'sevenwonders';
  if (scene === 'opening' && game === 'sevenwonders') return true;
  if (['opening', 'roll', 'discard', 'robber', 'development'].includes(scene)) return game === 'catan';
  if (scene === 'meeple') return game === 'carcassonne';
  if (scene === 'round' && game === 'carcassonne') return true;
  if (scene === 'play') return game === 'yahtzee' || game === 'sevenwonders' || game === 'azul' || game === 'catan' || game === 'carcassonne';
  if (scene === 'play-four' || scene === 'round') return game === 'azul';
  return scene !== 'result' || game === 'acquire' || game === 'yahtzee' || game === 'sevenwonders' || game === 'azul' || game === 'catan' || game === 'carcassonne';
}

export function previewScenesForGame(game: PreviewGame) {
  return previewScenes.filter(([scene]) =>
    supportsPreviewScene(game, scene));
}

export function previewRoomID(game: PreviewGame) {
  return `PREVIEW-${game.toUpperCase()}`;
}

export function previewPath(
  game: PreviewGame,
  scene: PreviewScene,
  controls = true,
) {
  const safeScene = supportsPreviewScene(game, scene) ? scene : 'lobby';
  const suffix = safeScene === 'ui-replay' ? '/replay/1001' : safeScene === 'rankings'
    ? '/rankings'
    : safeScene === 'guide'
      ? '/guide'
      : safeScene === 'profile'
        ? '/me'
        : (safeScene === 'ui-state' || safeScene === 'ui-play' || safeScene.startsWith('room-') || game === 'yahtzee' && ['play', 'roll', 'result'].includes(safeScene) || game === 'tickettoride' && isTicketToRidePlayScene(safeScene) || game === 'carcassonne' && isCarcassonnePlayScene(safeScene) || game === 'catan' && isCatanPlayScene(safeScene) || game === 'sevenwonders' && isSevenWondersPlayScene(safeScene) || game === 'azul' && (safeScene === 'play' || safeScene === 'play-four' || safeScene === 'round' || safeScene === 'result'))
          ? '/match'
          : '';
  const params = new URLSearchParams({
    __preview: '1',
    game,
    scene: safeScene,
  });
  if ((safeScene === 'ui-state' || safeScene === 'ui-play' || safeScene.startsWith('room-') || game === 'yahtzee' && ['play', 'roll', 'result'].includes(safeScene) || game === 'tickettoride' && isTicketToRidePlayScene(safeScene) || game === 'carcassonne' && isCarcassonnePlayScene(safeScene) || game === 'catan' && isCatanPlayScene(safeScene) || game === 'sevenwonders' && isSevenWondersPlayScene(safeScene) || game === 'azul' && (safeScene === 'play' || safeScene === 'play-four' || safeScene === 'round' || safeScene === 'result'))) {
    params.set('roomID', previewRoomID(game));
  }
  if (!controls) params.set('controls', '0');
  if (safeScene === 'result' && game === 'acquire') {
    return `/__dev/acquire-result?${params.toString()}`;
  }
  return `/game/${game}${suffix}?${params.toString()}`;
}

export function isCatanPlayScene(scene: PreviewScene) { return ['play', 'opening', 'roll', 'discard', 'robber', 'development', 'result'].includes(scene); }

export function isCarcassonnePlayScene(scene: PreviewScene) { return ['play', 'meeple', 'round', 'result'].includes(scene); }

export function isTicketToRidePlayScene(scene: PreviewScene) { return ['play','initial','draw','tickets','result'].includes(scene); }

export function isSevenWondersPlayScene(scene: PreviewScene) { return ['draft','progress','starter','opening','play','result'].includes(scene); }

export function statePreviewPath(game: PreviewGame, state: string) {
  return previewPath(game, 'ui-state', false) + '&state=' + encodeURIComponent(state);
}
