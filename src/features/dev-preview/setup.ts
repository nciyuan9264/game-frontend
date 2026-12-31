import goldminerStates from './goldminer-fixtures.json';
import goldminerSingle from './goldminer-single-fixture.json';
import gameUIStates from './game-ui-states.json';
import gameUIFixtures from './game-ui-fixtures.json';
import type { SevenWondersRoomView } from '@/api/generated/game-platform';
import sevenWondersFixtures from './sevenwonders-fixtures.json';
import { isSevenWondersPlayScene } from './config';
import yahtzeeFixtures from './yahtzee-fixtures.json';
import type { YahtzeeRoomView } from '@/api/generated/game-platform';
import type { TicketToRideRoomView } from '@/api/generated/game-platform';
import ticketToRideFixtures from './tickettoride-fixtures.json';
import { isTicketToRidePlayScene } from './config';
import type { CarcassonneRoomView } from '@/api/generated/game-platform';
import carcassonneFixtures from './carcassonne-fixtures.json';
import { isCarcassonnePlayScene } from './config';
import type { CatanRoomView } from '@/api/generated/game-platform';
import catanFixtures from './catan-fixtures.json';
import { isCatanPlayScene } from './config';
import type { AzulAction } from '@/api/generated/game-platform';
import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { apiInstance } from '@/api/request';
import {
  isPreviewGame,
  isPreviewScene,
  previewRoomID,
  type PreviewGame,
  type PreviewScene,
} from './config';

const profile = {
  user_id: 'preview-player',
  email: 'player@gamebus.online',
  display_name: '预览玩家',
  avatar: '',
  roles: ['player'],
};

const maxPlayers: Record<PreviewGame, number> = {
 cascadia: 4,
  sevenwonders: 2,
  acquire: 6,
  yahtzee: 4,
  hunao: 4,
 goldminer: 8,
  azul: 4,
  catan: 4,
  tickettoride: 5,
  carcassonne: 5,
  davinci: 2,
  splendor: 4,
  yinsh: 2,
  othello: 2,
  quoridor: 2,
  hex: 2,
  onitama: 2,
  hive: 2,
  loveletter: 6,
  sixnimmt: 10,
  cantstop: 4,
  forsale: 6,
  fugitive: 2,
  warchest: 2,
};

function player(
  userID: string,
  displayName: string,
  seatIndex: number,
  game: PreviewGame,
  ai = false,
) {
  return {
    userID,
    playerID: userID,
    displayName,
    avatar: '',
    seatIndex,
    online: true,
    ai,
    aiDifficulty: ai ? 'hard' : undefined,
    ready: true,
    gameRole: game === 'fugitive'
      ? seatIndex === 0 ? 'fugitive' : 'marshal'
      : undefined,
  };
}

function roomMetrics(game: PreviewGame) {
  if (game === 'tickettoride') return { tickettoride: { progressCurrent: 0, progressTotal: 0 } };
  if (game === 'catan') return { catan: { progressCurrent: 0, progressTotal: 0 } };
  const metrics = {
 cascadia: {progressCurrent:0,progressTotal:80},
    hunao:{progressCurrent:0,progressTotal:4},
    goldminer:{progressCurrent:0,progressTotal:8},
    yahtzee: { progressCurrent: 8, progressTotal: 52 },
    sevenwonders: { progressCurrent: 8, progressTotal: 60 },
    catan: {},
    tickettoride: {},
    carcassonne: { progressCurrent: 25, progressTotal: 71 },
    azul: { progressCurrent: 0, progressTotal: 0 },
    acquire: { emptyTileCount: 108, progressCurrent: 0, progressTotal: 108 },
    davinci: { boardCardCount: 26, progressCurrent: 0, progressTotal: 0 },
    splendor: { maxScore: 0, progressCurrent: 0, progressTotal: 15 },
    yinsh: { ringsRemoved: 0, progressCurrent: 0, progressTotal: 3 },
    othello: { occupiedCount: 4, progressCurrent: 0, progressTotal: 60 },
    quoridor: { turnCount: 0 },
    hex: { turnCount: 0 },
    onitama: { turnCount: 0 },
    hive: {
      turnCount: 0,
      placedPieceCount: 0,
      progressCurrent: 0,
      progressTotal: 22,
    },
    loveletter: {
      currentRound: 1,
      maxFavor: 0,
      targetFavor: 6,
      progressCurrent: 0,
      progressTotal: 6,
    },
    sixnimmt: {
      currentRound: 1,
      maxPenalty: 0,
      targetPenalty: 66,
      progressCurrent: 0,
      progressTotal: 66,
    },
    cantstop: {
      maxClaimedColumns: 0,
      targetColumns: 3,
      progressCurrent: 0,
      progressTotal: 3,
    },
    forsale: { progressCurrent: 0, progressTotal: 8 },
    fugitive: {
      highestRevealed: 0,
      hiddenHideoutCount: 0,
      progressCurrent: 0,
      progressTotal: 42,
    },
    warchest: {
      maxControlledLocations: 0,
      progressCurrent: 0,
      progressTotal: 6,
    },
  };
  const key = game === 'forsale' ? 'forSale' : game;
  return { [key]: metrics[game] };
}

function room(
  game: PreviewGame,
  roomID: string,
  status: 'match' | 'playing',
  players: ReturnType<typeof player>[],
) {
  return {
    roomID,
    gameType: game,
    status,
    visibility: 'public',
    ownerUserID: players[0].userID,
    ownerPlayerID: players[0].playerID,
    maxPlayers: maxPlayers[game],
    playerCount: players.length,
    currentMatchID: `${roomID.toLowerCase()}-r1`,
    currentMatchStatus: status === 'match' ? 'preparing' : 'playing',
    nextRoundNo: 2,
    createdAt: '2026-11-10T08:05:00Z',
    updatedAt: '2026-11-10T08:20:00Z',
    players,
    metrics: roomMetrics(game),
  };
}

function rooms(game: PreviewGame, scene: PreviewScene) {
  const me = player(profile.user_id, profile.display_name, 0, game);
  const rival = player('preview-rival', '远山对手', 1, game);
  const ai = player('preview-ai', '困难 AI', 1, game, true);
  const targetPlayers = (game === 'carcassonne' || game === 'tickettoride') && scene !== 'room-empty' ? [me, scene === 'room-ai' ? ai : rival, ...['阿麦', '小蓝', '山丘'].map((name, index) => player(`preview-peer-${index + 2}`, name, index + 2, game, scene === 'room-ai'))] : game === 'catan' && scene !== 'room-empty' ? [me, scene === 'room-ai' ? ai : rival, player('preview-third', '海岛船员', 2, game, scene === 'room-ai')] : game === 'azul' && scene === 'play-four' ? [me, rival, player('preview-third', '南风工匠', 2, game), player('preview-fourth', '阿禾工匠', 3, game)] : scene === 'room-empty'
    ? [{ ...me, ready: false }]
    : scene === 'room-ai'
      ? [me, ai]
      : [me, rival];
  return [
    room(game, previewRoomID(game), 'match', targetPlayers),
    room(game, `${game.toUpperCase()}-OPEN`, 'match', [rival]),
    room(game, `${game.toUpperCase()}-LIVE`, 'playing', [rival, me]),
  ];
}

const rankGames = new Set<PreviewGame>([
 'cascadia',
 'hunao',
 'goldminer',
  'sevenwonders',
  'yahtzee',
  'acquire',
  'azul',
  'catan',
  'tickettoride',
  'carcassonne',
  'splendor',
  'loveletter',
  'sixnimmt',
  'forsale',
]);

function rankingMetric(game: PreviewGame, index: number) {
  if (rankGames.has(game)) {
    return { rank: { avgRank: 1 + index / 10 } };
  }
  return {
    [game]: {
      wins: 18 - index,
      winRate: .72 - index * .035,
    },
  };
}

function rankings(game: PreviewGame) {
  return Array.from({ length: 8 }, (_, index) => ({
    userID: index === 2 ? profile.user_id : `preview-rank-${index}`,
    playerID: index === 2 ? profile.user_id : `preview-rank-${index}`,
    displayName: index === 2 ? profile.display_name : `预览棋手 ${index + 1}`,
    avatar: '',
    totalGames: 28 - index,
    metric: rankingMetric(game, index),
  }));
}

function historyGames(game: PreviewGame) {
  return Array.from({ length: 5 }, (_, index) => {
    const id = `preview-${game}-${index}`;
    const startedAt = `2026-11-0${9 - index}T12:18:00Z`;
    return {
      id,
      roomID: `${game.toUpperCase()}-${String(index + 1).padStart(4, '0')}`,
      gameType: game,
      startedAt,
      endedAt: startedAt,
      durationSeconds: 900 + index * 120,
      winnerUserID: index % 2 ? 'preview-rival' : profile.user_id,
      winnerPlayerID: index % 2 ? 'preview-rival' : profile.user_id,
      endReason: '正常结算',
      maxPlayers: maxPlayers[game],
      createdAt: startedAt,
      updatedAt: startedAt,
      players: [{
        id: `${id}-self`,
        gameID: id,
        userID: profile.user_id,
        playerID: profile.user_id,
        displayName: profile.display_name,
        gameRole: game === 'fugitive' ? 'fugitive' : undefined,
        seatIndex: 0,
        isAI: false,
        finalScore: 20 - index,
        finalStocks: 4,
        finalRank: index % 2 ? 2 : 1,
        isWinner: index % 2 === 0,
        createdAt: startedAt,
      }, {
        id: `${id}-rival`,
        gameID: id,
        userID: 'preview-rival',
        playerID: 'preview-rival',
        displayName: '远山对手',
        gameRole: game === 'fugitive' ? 'marshal' : undefined,
        seatIndex: 1,
        isAI: false,
        finalScore: 12 + index,
        finalStocks: 2,
        finalRank: index % 2 ? 1 : 2,
        isWinner: index % 2 === 1,
        createdAt: startedAt,
      }],
    };
  });
}

const envelope = (data: unknown) => ({
  status_code: 0,
  message: 'ok',
  data,
});

function fixture(
  config: InternalAxiosRequestConfig,
  game: PreviewGame,
  scene: PreviewScene,
): unknown {
  const path = new URL(config.url ?? '/', window.location.origin)
    .pathname
    .replace(/^\/pam-api/, '');
  const previewRooms = rooms(game, scene);
  if (path === '/platform/auth/profile') return envelope(profile);
  if (path === '/platform/auth/logout') return envelope({});
  if (path === '/platform/auth/acquisition-survey') {
    return envelope({ completed: true, options: [] });
  }
  if (scene === 'ui-replay' && /^\/platform\/history\/games\/\d+/.test(path)) {
    const samples = (gameUIStates as unknown as Record<string, { replay?: Record<string, unknown> }[]>)[game].filter(sample => sample.replay).map(sample => sample.replay!);
    const id = 1001, totalEvents = Math.max(0,samples.length-1);
    const offset = Number(config.params?.offset ?? 0), limit = Number(config.params?.limit ?? 20);
    const key = game === 'forsale' ? 'forSale' : game;
    if (path.endsWith('/snapshots')) return envelope({ snapshots: samples.slice(offset,offset+limit).map(snapshot => ({[key]:snapshot})), totalEvents, totalSnapshots:samples.length, page:{limit,offset,total:samples.length,hasMore:offset+limit<samples.length} });
    if (path.endsWith('/snapshot')) { const seq=Number(config.params?.seq ?? -1); return envelope({[key]:samples[Math.max(0,seq+1)]}); }
    const record = { ...historyGames(game)[0], id, roomID:previewRoomID(game) };
    return envelope({game:record,players:record.players,events:samples.slice(1).map((_,index)=>({seq:index,playerID:profile.user_id,cmdType:'turn_timeout',displayName:profile.display_name}))});
  }
  if (game === 'sevenwonders' && path.includes('/result-card')) {
    const res = sevenWondersFixtures.result.result!;
    return envelope({ game_type: 'sevenwonders', started_at: '2026-12-24T08:00:00Z', ended_at: '2026-12-24T08:30:00Z', duration_seconds: 1800, players: sevenWondersFixtures.result.roomData.playerOrder.map((id,seat) => ({ display_name: id === profile.user_id ? profile.display_name : '文明对手', seat_index: seat, is_ai: id !== profile.user_id, final_score: res.scores[id as keyof typeof res.scores], final_stocks: 0, final_rank: res.ranks[id as keyof typeof res.ranks], is_winner: res.winnerIDs.includes(id), is_self: id === profile.user_id })) });
  }
  if (game === 'carcassonne' && path.includes('/result-card')) {
    const result = carcassonneFixtures.result.result!;
    return envelope({ game_type: 'carcassonne', started_at: '2026-12-24T08:00:00Z', ended_at: '2026-12-24T09:00:00Z', duration_seconds: 3600, players: carcassonneFixtures.result.roomData.playerOrder.map((id, seat) => ({ display_name: id === profile.user_id ? profile.display_name : '同桌建筑师', seat_index: seat, is_ai: id !== profile.user_id, final_score: result.scores[id as keyof typeof result.scores], final_stocks: 0, final_rank: result.ranks[id as keyof typeof result.ranks], is_winner: result.winnerIDs.includes(id), is_self: id === profile.user_id })) });
  }
  if (game === 'tickettoride' && path.includes('/result-card')) {
    const result = ticketToRideFixtures.result.result!;
    return envelope({ game_type: 'tickettoride', started_at: '2026-12-24T08:00:00Z', ended_at: '2026-12-24T09:00:00Z', duration_seconds: 3600, players: ticketToRideFixtures.result.roomData.playerOrder.map((id, seat) => ({ display_name: id === profile.user_id ? profile.display_name : '同桌旅人', seat_index: seat, is_ai: id !== profile.user_id, final_score: result.scores[id as keyof typeof result.scores], final_stocks: 0, final_rank: result.ranks[id as keyof typeof result.ranks], is_winner: result.winnerIDs.includes(id), is_self: id === profile.user_id })) });
  }  if (game === 'catan' && path.includes('/result-card')) {
    const result = catanFixtures.result.result!;
    return envelope({ game_type: 'catan', started_at: '2026-12-24T08:00:00Z', ended_at: '2026-12-24T09:00:00Z', duration_seconds: 3600, players: catanFixtures.result.roomData.playerOrder.map((id, seat) => ({ display_name: id === profile.user_id ? profile.display_name : '海岛船员', seat_index: seat, is_ai: id !== profile.user_id, final_score: result.scores[id as keyof typeof result.scores], final_stocks: 0, final_rank: result.ranks[id as keyof typeof result.ranks], is_winner: result.winnerIDs.includes(id), is_self: id === profile.user_id })) });
  }
  if (path === '/platform/history/stats') {
    return envelope({
      totalGames: 32,
      wins: 20,
      winRate: .625,
      avgScore: game === 'catan' ? 8.5 : 24.5,
      gamesByRole: { fugitive: 16, marshal: 16 },
      winsByRole: { fugitive: 11, marshal: 9 },
    });
  }
  if (game === 'sevenwonders' && /^\/platform\/history\/games\/\d+/.test(path)) {
    const views = [sevenWondersFixtures.play, sevenWondersFixtures.result];
    const snapshots = views.map((view, index) => ({ seq: index - 1, totalEvents: 1, roomData: view.roomData, playersData: view.playerData, result: 'result' in view ? view.result : undefined }));
    if (path.endsWith('/snapshots')) return envelope({ snapshots: snapshots.map(view => ({ sevenwonders: view })), totalEvents: 1, totalSnapshots: 2, page: { limit: 20, offset: 0, total: 2, hasMore: false } });
    if (path.endsWith('/snapshot')) return envelope({ sevenwonders: snapshots[0] });
    const record = { ...historyGames(game)[0], id: path.split('/').at(-1)!, roomID: previewRoomID(game) };
    return envelope({ game: record, players: record.players, events: [{ seq: 0, playerID: profile.user_id, cmdType: 'game_play_building', displayName: profile.display_name }] });
  }
  if (game === 'carcassonne' && /^\/platform\/history\/games\/\d+/.test(path)) {
    const views = [carcassonneFixtures.play, carcassonneFixtures.result];
    const snapshots = views.map((view, index) => ({ seq: index - 1, totalEvents: 1, roomData: view.roomData, playersData: view.playerData, result: 'result' in view ? view.result : undefined }));
    if (path.endsWith('/snapshots')) return envelope({ snapshots: snapshots.map(view => ({ carcassonne: view })), totalEvents: 1, totalSnapshots: 2, page: { limit: 20, offset: 0, total: 2, hasMore: false } });
    if (path.endsWith('/snapshot')) return envelope({ carcassonne: snapshots[0] });
    const record = { ...historyGames(game)[0], id: path.split('/').at(-1)!, roomID: previewRoomID(game) };
    return envelope({ game: record, players: record.players, events: [{ seq: 0, playerID: profile.user_id, cmdType: 'game_place_tile', displayName: profile.display_name }] });
  }
  if (game === 'tickettoride' && /^\/platform\/history\/games\/\d+/.test(path)) {
    const views = [ticketToRideFixtures.play, ticketToRideFixtures.result];
    const snapshots = views.map((view, index) => ({ seq: index - 1, totalEvents: 1, roomData: view.roomData, playersData: view.playerData, result: view.result ?? undefined }));
    const page = { limit: 20, offset: 0, total: 2, hasMore: false };
    if (path.endsWith('/snapshots')) return envelope({ snapshots: snapshots.map(view => ({ tickettoride: view })), totalEvents: 1, totalSnapshots: 2, page });
    if (path.endsWith('/snapshot')) return envelope({ tickettoride: snapshots[0] });
    const id = path.split('/').at(-1)!;
    const gameRecord = { ...historyGames(game)[0], id, roomID: previewRoomID('tickettoride') };
    return envelope({ game: gameRecord, players: gameRecord.players, events: [{ seq: 0, playerID: profile.user_id, cmdType: 'game_claim_route', displayName: profile.display_name }] });
  }
  if (game === 'catan' && /^\/platform\/history\/games\/\d+/.test(path)) {
    const views = [catanFixtures.play, catanFixtures.result];
    const snapshots = views.map((view, index) => ({ seq: index - 1, totalEvents: 1, roomData: view.roomData, playersData: view.playerData, result: view.result ?? undefined }));
    const page = { limit: 20, offset: 0, total: 2, hasMore: false };
    if (path.endsWith('/snapshots')) return envelope({ snapshots: snapshots.map(view => ({ catan: view })), totalEvents: 1, totalSnapshots: 2, page });
    if (path.endsWith('/snapshot')) return envelope({ catan: snapshots[0] });
    const id = path.split('/').at(-1)!;
    const gameRecord = { ...historyGames(game)[0], id, roomID: previewRoomID('catan') };
    return envelope({ game: gameRecord, players: gameRecord.players, events: [{ seq: 0, playerID: profile.user_id, cmdType: 'game_build', displayName: profile.display_name }] });
  }
  if (path === '/platform/history/games') {
    return envelope({ games: historyGames(game) });
  }
  if (path === '/platform/rankings') {
    return envelope({ gameType: game, entries: rankings(game) });
  }
  if (path === '/platform/rooms' && config.method === 'post') {
    return envelope(previewRooms[0]);
  }
  if (path === '/platform/rooms') return envelope({ rooms: previewRooms });
  if (path.startsWith('/platform/rooms/')) {
    const roomID = decodeURIComponent(path.slice('/platform/rooms/'.length));
    return envelope(
      previewRooms.find(item => item.roomID === roomID) ?? previewRooms[0],
    );
  }
  return undefined;
}

function response(
  config: InternalAxiosRequestConfig,
  data: unknown,
): AxiosResponse {
  return { data, status: 200, statusText: 'OK', headers: {}, config };
}

function warChestSetup(players: ReturnType<typeof player>[]) {
  const first = players[0];
  const second = players[1];
  return {
    warchest: {
      mode: 'recommended',
      sides: {
        [first.playerID]: 'oak',
        ...(second ? { [second.playerID]: 'falcon' } : {}),
      },
      rosters: {
        [first.playerID]: ['sword', 'pike', 'crossbow', 'light'],
        ...(second
          ? { [second.playerID]: ['archer', 'cavalry', 'lancer', 'scout'] }
          : {}),
      },
      complete: !!second,
      initialPlayerID: first.playerID,
      initialSide: 'oak',
    },
  };
}

function matchSnapshot(game: PreviewGame, scene: PreviewScene) {
  const current = rooms(game, scene)[0];
  const players = Object.fromEntries(
    current.players.map(item => [item.playerID, item]),
  );
  return {
    schemaVersion: 2,
    type: 'MATCH_SYNC',
    roomID: current.roomID,
    matchID: current.currentMatchID,
    seq: 1,
    phaseVersion: 1,
    turnNumber: 0,
    ownerID: current.ownerPlayerID,
    playerID: profile.user_id,
    visibility: 'private',
    status: 'match',
    maxPlayers: current.maxPlayers,
    playerOrder: current.players.map(item => item.playerID),
    players,
    setup: game === 'goldminer' ? (goldminerStates.find(s=>s.key==='room')?.view as {setup?:unknown})?.setup : game === 'warchest'
      ? warChestSetup(current.players)
      : undefined,
  };
}

function azulSnapshot(scene: PreviewScene) {
  const current = rooms('azul', scene === 'play-four' ? 'play-four' : 'room-ready')[0];
  const players = Object.fromEntries(current.players.map(value => [value.playerID, value]));
  const board = () => ({ score: scene === 'result' ? 63 : scene === 'round' ? 4 : 0, lines: Array.from({ length: 5 }, () => ({ color: -1, count: 0 })), wall: Array.from({ length: 5 }, (_, row) => Array.from({ length: 5 }, (_, col) => scene === 'result' && row === 0 || scene === 'round' && row < 4 && col === row)), floor: [] as number[] });
  const factories = [[0, 0, 1, 2], [0, 2, 3, 4], [1, 1, 3, 4], [0, 1, 4, 4], [2, 2, 3, 3], ...(scene === 'play-four' ? [[0, 1, 2, 3], [1, 2, 4, 4], [0, 0, 3, 4], [1, 1, 2, 3]] : [])];
  const legalMoves = factories.flatMap((tiles, source) => [...new Set(tiles)].flatMap(color => [-1, 0, 1, 2, 3, 4].map(row => {
    const count = tiles.filter(value => value === color).length;
    const placed = row < 0 ? 0 : Math.min(count, row + 1);
    const overflow = count - placed;
    const penalty = [1, 1, 2, 2, 2, 3, 3].slice(0, overflow).reduce((sum, value) => sum + value, 0);
    return { source, color, row, count, placed, overflow, first: false, penalty, points: placed === row + 1 && row >= 0 ? 1 : 0, complete: placed === row + 1 && row >= 0, horizontal: 1, vertical: 1 };
  })));
  const roundResult = () => scene === 'round' ? { before: 0, gain: 4, penalty: 0, after: 4, moves: Array.from({ length: 4 }, (_, row) => ({ row, col: row, color: 0, points: 1, horizontal: 1, vertical: 1 })), bonus: { rows: 0, columns: 0, colors: 0, total: 0 } } : { before: 44, gain: 0, penalty: 0, after: 63, moves: [], bonus: { rows: 1, columns: 1, colors: 1, total: 19 } };
  return { schemaVersion: 2, type: 'ROOM_SYNC', roomID: current.roomID, matchID: current.currentMatchID, seq: 2, view: { azul: { playerId: profile.user_id, ownerID: profile.user_id, visibility: 'public', playerData: Object.fromEntries(current.players.map(value => [value.playerID, board()])), roomData: { gameStatus: scene === 'result' ? 'end' : scene === 'round' ? 'round_result' : 'drafting', currentPlayer: scene === 'round' ? '' : profile.user_id, nextStarter: profile.user_id, round: 1, turnNumber: 1, factories: scene === 'round' ? factories.map(() => []) : factories, center: [] as number[], firstAvailable: true, bagCount: 100 - factories.length * 4, legalMoves: scene === 'result' || scene === 'round' ? [] : legalMoves, roundResults: scene === 'result' || scene === 'round' ? Object.fromEntries(current.players.map(value => [value.playerID, roundResult()])) : {}, activityLog: [] as AzulAction[], lastAction: undefined as AzulAction | undefined, players, playerOrder: current.players.map(value => value.playerID) }, result: scene === 'result' ? { winnerIDs: [profile.user_id], scores: { [profile.user_id]: 63, 'preview-rival': 52 }, ranks: { [profile.user_id]: 1, 'preview-rival': 2 }, rounds: 5, reason: 'completed_row' } : undefined } } };
}

function ticketToRideSnapshot(scene: PreviewScene) {
  const key = scene in ticketToRideFixtures ? scene as keyof typeof ticketToRideFixtures : 'play';
  const view = structuredClone(ticketToRideFixtures[key]) as unknown as TicketToRideRoomView;
  view.roomData.turnDeadline = new Date(Date.now() + (scene === 'discard' ? 60 : 120) * 1000).toISOString();
  return { schemaVersion: 2, type: 'ROOM_SYNC' as const, roomID: previewRoomID('tickettoride'), matchID: 'preview-tickettoride-r1', seq: 2, view: { tickettoride: view } };
}
function catanSnapshot(scene: PreviewScene) {
  const key = scene in catanFixtures ? scene as keyof typeof catanFixtures : 'play';
  const view = structuredClone(catanFixtures[key]) as unknown as CatanRoomView;
  view.roomData.turnDeadline = new Date(Date.now() + (scene === 'discard' ? 60 : 120) * 1000).toISOString();
  return { schemaVersion: 2, type: 'ROOM_SYNC' as const, roomID: previewRoomID('catan'), matchID: 'preview-catan-r1', seq: 2, view: { catan: view } };
}

function carcassonneSnapshot(scene: PreviewScene) {
  if (!isCarcassonnePlayScene(scene)) { const value = matchSnapshot('carcassonne', scene); return value; }
  const view = structuredClone(carcassonneFixtures[scene as 'play' | 'meeple' | 'round' | 'result']) as unknown as CarcassonneRoomView;
  view.roomData.turnDeadline = new Date(Date.now() + 60000).toISOString();
  return { schemaVersion: 2, type: 'ROOM_SYNC' as const, roomID: previewRoomID('carcassonne'), matchID: 'preview-carcassonne-r1', seq: 2, view: { carcassonne: view } };
}

function sevenWondersSnapshot(scene: PreviewScene) {
 const fixtures = sevenWondersFixtures as unknown as Record<string, SevenWondersRoomView>;
 const view = structuredClone(fixtures[scene] ?? fixtures.play);
 view.roomData.turnDeadline = undefined;
 return { schemaVersion: 2, type: 'ROOM_SYNC' as const, roomID: previewRoomID('sevenwonders'), matchID: 'preview-sevenwonders-r1', seq: 2, view: { sevenwonders: view } };
}
function installPreviewWebSocket(game: PreviewGame, scene: PreviewScene) {
  const NativeWebSocket = window.WebSocket;
  const engine = new URLSearchParams(window.location.search).get('engine');
  if ((game === 'hunao'||game === 'goldminer'||game === 'yahtzee') && engine && /^ws:\/\/127\.0\.0\.1:\d+\/ws$/.test(engine)) {
    class YahtzeeEngineWebSocket extends NativeWebSocket {
      constructor(_url: string | URL) { const url = new URL(engine!); url.searchParams.set('scene',scene);const player=new URLSearchParams(location.search).get('player');if(player)url.searchParams.set('player',player);super(url); }
    }
    window.WebSocket = YahtzeeEngineWebSocket;
    return () => { window.WebSocket = NativeWebSocket; };
  }
  if ((game === 'sevenwonders' || game === 'catan' || game === 'carcassonne' || game === 'tickettoride') && engine && /^ws:\/\/127\.0\.0\.1:\d+\/ws$/.test(engine)) {
    class CatanEngineWebSocket extends NativeWebSocket {
      constructor(_url: string | URL) { const url = new URL(engine!); url.searchParams.set('scene', scene); super(url); }
    }
    window.WebSocket = CatanEngineWebSocket;
    return () => { window.WebSocket = NativeWebSocket; };
  }
  const yahtzeeView = game === 'yahtzee' && ['play', 'roll', 'result'].includes(scene) ? structuredClone(yahtzeeFixtures[scene as 'play' | 'roll' | 'result']) as unknown as YahtzeeRoomView : undefined;
  if (yahtzeeView && yahtzeeView.roomData.gameStatus !== 'end') yahtzeeView.roomData.turnDeadline = new Date(Date.now() + 120000).toISOString();
  const selectedState = (gameUIStates as unknown as Record<string, { key: string; view: unknown }[]>)[game]?.find(value => value.key === new URLSearchParams(window.location.search).get('state'));
  const goldminerFixture=game==='goldminer' ? new URLSearchParams(location.search).get('miners')==='1'?structuredClone(goldminerSingle):structuredClone((goldminerStates as {key:string;view:unknown}[]).find(s=>s.key===(new URLSearchParams(location.search).get('state')||'play-1'))?.view):undefined;
  const uiFixture=game==='goldminer'&&(scene==='ui-play'||scene==='ui-state')?goldminerFixture:scene==='ui-state' && selectedState ? structuredClone(selectedState.view) : (scene==='ui-play'||scene==='ui-state')?structuredClone((gameUIFixtures as unknown as Record<string,unknown>)[game]):undefined;
  const refreshDeadlines=(value:unknown):void=>{if(!value||typeof value!=='object')return;for(const [key,v]of Object.entries(value)){if(/deadline$/i.test(key)&&typeof v==='string')(value as Record<string,unknown>)[key]=new Date(Date.now()+120000).toISOString();else refreshDeadlines(v)}};if(uiFixture){if(game==='goldminer'){const room=(uiFixture as {view?:{goldminer?:{roomData?:{serverTime:string;roundStart:string;turnDeadline?:string}}}}).view?.goldminer?.roomData;if(room){const shift=Date.now()-Date.parse(room.serverTime);for(const key of ['serverTime','roundStart','turnDeadline']as const){const value=room[key];if(value&&Number.isFinite(Date.parse(value)))room[key]=new Date(Date.parse(value)+shift).toISOString()}}}else refreshDeadlines(uiFixture);}
  if(uiFixture && new URLSearchParams(window.location.search).get('long')==='1') {
   const names=(value:unknown):void=>{if(!value||typeof value!=='object')return;for(const [key,item]of Object.entries(value)){if((key==='displayName'||key==='name')&&typeof item==='string')(value as Record<string,unknown>)[key]='很长的玩家名字用于验证头像与文字布局';else names(item);}};names(uiFixture);
  }
  let snapshot: unknown = uiFixture ?? ( game === 'sevenwonders' && isSevenWondersPlayScene(scene) ? sevenWondersSnapshot(scene) : yahtzeeView ? { schemaVersion: 2, type: 'ROOM_SYNC', roomID: previewRoomID('yahtzee'), matchID: 'preview-yahtzee-r1', seq: 2, view: { yahtzee: yahtzeeView } } : game === "tickettoride" && isTicketToRidePlayScene(scene) ? ticketToRideSnapshot(scene) : game === "carcassonne" ? carcassonneSnapshot(scene) : game === "catan" && isCatanPlayScene(scene) ? catanSnapshot(scene) : game === "azul" && (scene === "play" || scene === "play-four" || scene === "round" || scene === "result") ? azulSnapshot(scene) : matchSnapshot(game, scene));

  class PreviewWebSocket {
    static readonly CONNECTING = 0;
    static readonly OPEN = 1;
    static readonly CLOSING = 2;
    static readonly CLOSED = 3;

    readonly url: string;
    readonly protocol = '';
    readonly extensions = '';
    binaryType: BinaryType = 'blob';
    bufferedAmount = 0;
    readyState = PreviewWebSocket.CONNECTING;
    onopen: ((event: Event) => void) | null = null;
    onmessage: ((event: MessageEvent) => void) | null = null;
    onclose: ((event: CloseEvent) => void) | null = null;
    onerror: ((event: Event) => void) | null = null;

    constructor(url: string | URL) {
      this.url = String(url);
      window.setTimeout(() => {
        if (this.readyState !== PreviewWebSocket.CONNECTING) return;
        this.readyState = PreviewWebSocket.OPEN;
        this.onopen?.(new Event('open'));
        this.onmessage?.(new MessageEvent('message', {
          data: JSON.stringify(snapshot),
        }));
      });
    }

    send(message: string) {
      // Development-only room metadata response; gameplay stays engine-backed/read-only.
      const common = JSON.parse(message) as { type: string; commandID: string; payload?: { common?: { roomSettings?: { visibility?: 'public' | 'private' } } } };
      if (common.type === 'room_update_settings') {
        const state = snapshot as { type: string; seq: number; roomID: string; matchID: string; visibility?: 'public' | 'private' };
        const visibility = common.payload?.common?.roomSettings?.visibility;
        if (state.type === 'MATCH_SYNC' && (visibility === 'public' || visibility === 'private')) {
          snapshot = { ...state, seq: state.seq + 1, visibility };
          window.setTimeout(() => {
            this.onmessage?.(new MessageEvent('message', { data: JSON.stringify(snapshot) }));
            this.onmessage?.(new MessageEvent('message', { data: JSON.stringify({ schemaVersion: 2, type: 'COMMAND_RESULT', roomID: state.roomID, matchID: state.matchID, seq: state.seq + 1, commandID: common.commandID, accepted: true }) }));
          });
          return;
        }
      }
      if((scene==='ui-play'||scene==='ui-state')){const command=JSON.parse(message)as{commandID:string};const state=snapshot as{seq:number;roomID:string;matchID:string};window.setTimeout(()=>this.onmessage?.(new MessageEvent('message',{data:JSON.stringify({...state,schemaVersion:2,type:'COMMAND_RESULT',view:undefined,commandID:command.commandID,accepted:false,message:'布局场景为只读，交互验证请连接真实引擎'})})));return;}
      if (game === 'yahtzee') {
        const command = JSON.parse(message) as { commandID: string };
        const state = snapshot as { seq: number; roomID: string; matchID: string };
        const data = { schemaVersion: 2, type: 'COMMAND_RESULT', roomID: state.roomID, matchID: state.matchID, seq: state.seq, commandID: command.commandID, accepted: false, message: '此场景为只读预览，请连接本地引擎进行对局。' };
        window.setTimeout(() => this.onmessage?.(new MessageEvent('message', { data: JSON.stringify(data) })));
        return;
      }
      if (game === 'sevenwonders' || game === 'catan' || game === 'carcassonne' || game === 'tickettoride') {
        const command = JSON.parse(message) as { type: string; commandID: string };
        const state = snapshot as { seq: number; roomID: string; matchID: string };
        const data = { schemaVersion: 2, type: 'COMMAND_RESULT', roomID: state.roomID, matchID: state.matchID, seq: state.seq, commandID: command.commandID, accepted: false, message: '此场景为只读预览，请连接本地引擎进行对局。' };
        window.setTimeout(() => this.onmessage?.(new MessageEvent('message', { data: JSON.stringify(data) })));
        return;
      }
      if (game !== 'azul' || (scene !== 'play' && scene !== 'play-four' && scene !== 'result')) return;
      const command = JSON.parse(message) as { type: string; commandID: string; payload: { azul?: { takeTiles?: { source: number; color: number; row: number } } } };
      if (command.type !== 'game_take_tiles') return;
      const state = snapshot as ReturnType<typeof azulSnapshot>;
      const move = command.payload.azul?.takeTiles;
      if (!move) return;
      const option = state.view.azul.roomData.legalMoves.find(value => value.source === move.source && value.color === move.color && value.row === move.row);
      if (!option) return;
      state.seq += 1;
      state.view.azul.roomData.lastAction = { id: 1, round: 1, playerID: profile.user_id, kind: 'take', source: move.source, color: move.color, row: move.row, count: option.count, placed: option.placed, overflow: option.overflow, first: false, automatic: false };
      state.view.azul.roomData.activityLog.push(state.view.azul.roomData.lastAction);
      state.view.azul.roomData.currentPlayer = 'preview-rival';
      state.view.azul.roomData.legalMoves = [];
      if (move.row >= 0) state.view.azul.playerData[profile.user_id].lines[move.row] = { color: move.color, count: option.placed };
      state.view.azul.playerData[profile.user_id].floor = Array<number>(option.overflow).fill(move.color);
      const rest = state.view.azul.roomData.factories[move.source].filter(value => value !== move.color);
      state.view.azul.roomData.center.push(...rest);
      state.view.azul.roomData.factories[move.source] = [];
      window.setTimeout(() => this.onmessage?.(new MessageEvent('message', { data: JSON.stringify(state) })));
    }

    close() {
      if (this.readyState === PreviewWebSocket.CLOSED) return;
      this.readyState = PreviewWebSocket.CLOSED;
      this.onclose?.(new CloseEvent('close', {
        code: 1000,
        reason: 'preview closed',
        wasClean: true,
      }));
    }
  }

  window.WebSocket = PreviewWebSocket as unknown as typeof WebSocket;
  return () => {
    window.WebSocket = NativeWebSocket;
  };
}

export function installGamePreviewEnvironment() {
  const params = new URLSearchParams(window.location.search);
  const game = isPreviewGame(params.get('game'))
    ? params.get('game') as PreviewGame
    : 'othello';
  const scene = isPreviewScene(params.get('scene'))
    ? params.get('scene') as PreviewScene
    : 'lobby';
  const interceptor = apiInstance.interceptors.request.use(config => {
    const data = fixture(config, game, scene);
    if (data !== undefined) {
      config.adapter = async requestConfig =>
        response(requestConfig, fixture(requestConfig, game, scene));
    }
    return config;
  });
  const restoreSocket = installPreviewWebSocket(game, scene);
  return () => {
    apiInstance.interceptors.request.eject(interceptor);
    restoreSocket();
  };
}
