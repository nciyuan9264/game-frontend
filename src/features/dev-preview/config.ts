import type { GameType } from '@/hooks/useGameType';

export const previewGames = [
  ['acquire', 'Acquire'],
  ['sevenwonders', '7 Wonders Duel 七大奇迹：对决'],
  ['yahtzee', 'Yahtzee 好运骰桌'],
  ['azul', 'Azul 花砖物语'],
  ['catan', 'Catan 卡坦岛'],
  ['carcassonne', 'Carcassonne 卡卡颂'],
  ['tickettoride', 'Ticket to Ride 铁路之旅'],
  ['davinci', '达芬奇密码'],
  ['splendor', '璀璨宝石'],
  ['yinsh', 'YINSH'],
  ['othello', 'Othello'],
  ['quoridor', '步步为营'],
  ['hex', 'Hex'],
  ['onitama', 'Onitama'],
  ['hive', 'Hive'],
  ['loveletter', '情书'],
  ['sixnimmt', '6 nimmt!'],
  ['cantstop', "Can't Stop"],
  ['forsale', 'For Sale'],
  ['fugitive', 'Fugitive'],
  ['warchest', '战争之匣'],
] as const satisfies ReadonlyArray<readonly [GameType, string]>;

export type PreviewGame = typeof previewGames[number][0];

export const previewScenes = [
  ['lobby', '外层 · 对局大厅'],
  ['rankings', '外层 · 排行榜'],
  ['guide', '外层 · 玩法指南'],
  ['profile', '外层 · 个人页面'],
  ['room-empty', '房间 · 空席位'],
  ['room-ready', '房间 · 双人准备'],
  ['room-ai', '房间 · AI 对手'],
  ['result', '结算 · 最终结果'],
  ['play', 'Azul · 取砖与落位'],
  ['draft', '7 Wonders Duel · 奇迹选秀'],
  ['progress', '7 Wonders Duel · 进步标记'],
  ['starter', '7 Wonders Duel · 时代先手'],
  ['play-four', 'Azul · 四人九工坊'],
  ['round', '回合 · 计分结果'],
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
  if (game === 'carcassonne' && ['play','meeple','round','result'].includes(scene)) return true;
  if (game === 'yahtzee' && ['play','roll','result'].includes(scene)) return true;
  if (scene === 'meeple') return false;
  if (['draft','progress','starter'].includes(scene)) return game === 'sevenwonders';
  if (scene === 'opening' && game === 'sevenwonders') return true;
  if ((scene === 'play' || scene === 'result') && game === 'sevenwonders') return true;
  if (['initial','draw','tickets'].includes(scene)) return game === 'tickettoride';
  if ((scene === 'play' || scene === 'result') && game === 'tickettoride') return true;
  if (['opening', 'roll', 'discard', 'robber', 'development'].includes(scene)) return game === 'catan';
  if (scene === 'play') return game === 'azul' || game === 'catan';
  if (scene === 'play-four' || scene === 'round') return game === 'azul';
  return scene !== 'result' || game === 'acquire' || game === 'azul' || game === 'catan';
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
  const suffix = safeScene === 'rankings'
    ? '/rankings'
    : safeScene === 'guide'
      ? '/guide'
      : safeScene === 'profile'
        ? '/me'
        : (safeScene.startsWith('room-') || game === 'carcassonne' && isCarcassonnePlayScene(safeScene) || game === 'yahtzee' && ['play','roll','result'].includes(safeScene) || game === 'sevenwonders' && isSevenWondersPlayScene(safeScene) || game === 'tickettoride' && isTicketToRidePlayScene(safeScene) || game === 'catan' && isCatanPlayScene(safeScene) || game === 'azul' && (safeScene === 'play' || safeScene === 'play-four' || safeScene === 'round' || safeScene === 'result'))
          ? '/match'
          : '';
  const params = new URLSearchParams({
    __preview: '1',
    game,
    scene: safeScene,
  });
  if ((safeScene.startsWith('room-') || game === 'carcassonne' && isCarcassonnePlayScene(safeScene) || game === 'yahtzee' && ['play','roll','result'].includes(safeScene) || game === 'sevenwonders' && isSevenWondersPlayScene(safeScene) || game === 'tickettoride' && isTicketToRidePlayScene(safeScene) || game === 'catan' && isCatanPlayScene(safeScene) || game === 'azul' && (safeScene === 'play' || safeScene === 'play-four' || safeScene === 'round' || safeScene === 'result'))) {
    params.set('roomID', previewRoomID(game));
  }
  if (!controls) params.set('controls', '0');
  if (safeScene === 'result' && game === 'acquire') {
    return `/__dev/acquire-result?${params.toString()}`;
  }
  return `/game/${game}${suffix}?${params.toString()}`;
}

export function isCatanPlayScene(scene: PreviewScene) { return ['play', 'opening', 'roll', 'discard', 'robber', 'development', 'result'].includes(scene); }

export function isTicketToRidePlayScene(scene: PreviewScene) { return ['play','initial','draw','tickets','result'].includes(scene); }

export function isSevenWondersPlayScene(scene: PreviewScene) {return ['draft','progress','starter','opening','play','result'].includes(scene)}

export function isCarcassonnePlayScene(scene: PreviewScene) { return ['play', 'meeple', 'round', 'result'].includes(scene); }
