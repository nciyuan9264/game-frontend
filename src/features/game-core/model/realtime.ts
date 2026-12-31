import type {
  HunaoActionPayload,
  ClientCommand,
  ClientCommandPayload,
  CommandResult,
  ErrorMessage,
  MatchSync,
  RoomSync,
} from '@/api/generated/game-platform';
import type { GameType } from '@/hooks/useGameType';

export const REALTIME_SCHEMA_VERSION = 2;

type WithNumericSeq<T extends { seq: string }> = Omit<T, 'seq'> & {
  seq: number;
};

export type RealtimeMatchSync = WithNumericSeq<MatchSync> & {
  type: 'MATCH_SYNC';
};

export type RealtimeRoomSync = WithNumericSeq<RoomSync> & {
  type: 'ROOM_SYNC';
};

export type RealtimeCommandResult = WithNumericSeq<CommandResult> & {
  type: 'COMMAND_RESULT';
};

export type RealtimeErrorMessage = WithNumericSeq<ErrorMessage> & {
  type: 'ERROR';
};

export type RealtimeServerEnvelope =
  | RealtimeMatchSync
  | RealtimeRoomSync
  | RealtimeCommandResult
  | RealtimeErrorMessage;

const messageTypes = new Set([
  'MATCH_SYNC',
  'ROOM_SYNC',
  'COMMAND_RESULT',
  'ERROR',
]);

function record(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === 'object'
    ? value as Record<string, unknown>
    : undefined;
}

export function parseRealtimeEnvelope(
  value: string,
): RealtimeServerEnvelope | undefined {
  try {
    const data = record(JSON.parse(value));
    if (
      !data
      || data.schemaVersion !== REALTIME_SCHEMA_VERSION
      || typeof data.type !== 'string'
      || !messageTypes.has(data.type)
      || typeof data.roomID !== 'string'
      || typeof data.matchID !== 'string'
    ) {
      return;
    }
    const seq = Number(data.seq);
    if (!Number.isSafeInteger(seq) || seq < 0) return;

    if (
      data.type === 'MATCH_SYNC'
      && (
        typeof data.playerID !== 'string'
        || !record(data.players)
      )
    ) {
      return;
    }
    if (data.type === 'ROOM_SYNC' && !record(data.view)) return;
    if (
      data.type === 'COMMAND_RESULT'
      && (
        typeof data.commandID !== 'string'
        || typeof data.accepted !== 'boolean'
      )
    ) {
      return;
    }
    if (
      data.type === 'ERROR'
      && (
        typeof data.code !== 'string'
        || typeof data.message !== 'string'
      )
    ) {
      return;
    }
    return { ...data, seq } as RealtimeServerEnvelope;
  } catch {
    return;
  }
}

function commonPayload(
  commandType: string,
  payload: Record<string, unknown>,
): ClientCommandPayload | undefined {
  switch (commandType) {
    case 'match_ready':
      return { common: { matchReady: { ready: payload.ready === true } } };
    case 'match_add_ai':
    case 'match_seat':
      return {
        common: {
          matchSeat: {
            seatIndex: typeof payload.seatIndex === 'number'
              ? payload.seatIndex
              : undefined,
            aiDifficulty: typeof payload.aiDifficulty === 'string'
              ? payload.aiDifficulty
              : undefined,
          },
        },
      };
    case 'match_remove_player':
      return {
        common: {
          removePlayer: { playerID: String(payload.playerID ?? '') },
        },
      };
    case 'room_update_settings':
      return {
        common: {
          roomSettings: {
            visibility: String(payload.visibility ?? ''),
            displayName: typeof payload.displayName === 'string'
              ? payload.displayName
              : undefined,
            turnTimeoutSeconds:
              typeof payload.turnTimeoutSeconds === 'number'
                ? payload.turnTimeoutSeconds
                : undefined,
          },
        },
      };
    case 'match_begin':
    case 'game_ready':
    case 'game_restart_game':
      return { common: { empty: {} } };
    default:
      return;
  }
}

function gamePayload(
  gameType: GameType,
  commandType: string,
  payload: unknown,
): ClientCommandPayload {
  const objectPayload = record(payload) ?? {};
  if (gameType === 'cascadia') {
    if (commandType === 'game_commit_turn') return { cascadia: { commitTurn: objectPayload as unknown as import('@/api/generated/game-platform').CascadiaCommitPayload } };
    if (commandType === 'game_refresh_wildlife') return { cascadia: { refreshWildlife: objectPayload as unknown as import('@/api/generated/game-platform').CascadiaRefreshPayload } };
    if (commandType === 'game_configure') return { cascadia: { configure: objectPayload as unknown as import('@/api/generated/game-platform').CascadiaSetup } };
  }
  if (gameType === "hunao") {
 const action = objectPayload as unknown as HunaoActionPayload;
 switch(commandType){
 case "game_configure": return {hunao:{configure:action}};
 case "game_draft_athlete":return {hunao:{draftAthlete:action}};
 case "game_lock_athlete":return {hunao:{lockAthlete:action}};
 case "game_race_action":return {hunao:{raceAction:action}};
 case "game_next_race":return {hunao:{nextRace:action}};
 }
 }
  if (gameType === 'tickettoride') {
    const action = objectPayload as { turnNumber: number; phaseVersion: number; index?: number; color?: string; routeID?: string; wild?: number; ticketIDs?: string[] };
    switch (commandType) {
      case 'game_draw_train': return { tickettoride: { drawTrain: action } };
      case 'game_claim_route': return { tickettoride: { claimRoute: action } };
      case 'game_draw_tickets': return { tickettoride: { drawTickets: action } };
      case 'game_keep_tickets': return { tickettoride: { keepTickets: action } };
      case 'game_pass': return { tickettoride: { pass: action } };
    }
  }
  if (gameType === 'carcassonne') {
    if (commandType === 'game_place_tile') return { carcassonne: { placeTile: objectPayload as { x: number; y: number; rot: number; turnNumber: number } } };
    if (commandType === 'game_place_meeple') return { carcassonne: { placeMeeple: objectPayload as { feature: string; turnNumber: number } } };
    if (commandType === 'game_next_turn') return { carcassonne: { nextTurn: objectPayload as { turnNumber: number } } };
  }
  if (gameType === 'catan') {
    const action = objectPayload as unknown as import('@/api/generated/game-platform').CatanActionPayload;
    switch (commandType) {
      case 'game_roll_dice': return { catan: { rollDice: action } };
      case 'game_build': return { catan: { build: action } };
      case 'game_buy_development': return { catan: { buyDevelopment: action } };
      case 'game_bank_trade': return { catan: { bankTrade: action } };
      case 'game_offer_trade': return { catan: { offerTrade: action } };
      case 'game_respond_trade': return { catan: { respondTrade: action } };
      case 'game_confirm_trade': return { catan: { confirmTrade: action } };
      case 'game_cancel_trade': return { catan: { cancelTrade: action } };
      case 'game_discard': return { catan: { discard: action } };
      case 'game_move_robber': return { catan: { moveRobber: action } };
      case 'game_steal': return { catan: { steal: action } };
      case 'game_play_development': return { catan: { playDevelopment: action } };
      case 'game_end_turn': return { catan: { endTurn: action } };
    }
  }
  if (gameType === 'sevenwonders') {
    const decision = objectPayload as unknown as import('@/api/generated/game-platform').SevenWondersDecision;
    if (commandType === 'game_draft_wonder') return { sevenwonders: { draftWonder: decision } };
    if (commandType === 'game_play_building') return { sevenwonders: { playBuilding: decision } };
    if (commandType === 'game_choose_progress') return { sevenwonders: { chooseProgress: decision } };
    if (commandType === 'game_choose_starter') return { sevenwonders: { chooseStarter: decision } };
    if (commandType === 'game_resolve_wonder') return { sevenwonders: { resolveWonder: decision } };
  }
  if (gameType === 'goldminer') {
 const action = objectPayload as unknown as import('@/api/generated/game-platform').GoldMinerActionPayload;
 if (commandType === 'game_configure') return { goldminer: { configure: objectPayload as unknown as import('@/api/generated/game-platform').GoldMinerSetup } };
 if (commandType === 'game_drop') return { goldminer: { drop: action } };
 if (commandType === 'game_dynamite') return { goldminer: { dynamite: action } };
 if (commandType === 'game_buy') return { goldminer: { buy: action } };
 if (commandType === 'game_shop_ready') return { goldminer: { shopReady: action } };
 }
  if (gameType === 'yahtzee') {
 const action = objectPayload as { turnNumber: number; phaseVersion: number; index?: number; category?: string };
 if (commandType === 'game_roll_dice') return { yahtzee: { rollDice: action } };
 if (commandType === 'game_hold_die') return { yahtzee: { holdDie: action } };
 if (commandType === 'game_score') return { yahtzee: { score: action } };
 }
  if (gameType === 'azul') {
    if (commandType === 'game_take_tiles') return { azul: { takeTiles: objectPayload as { source: number; color: number; row: number } } };
    if (commandType === 'game_next_round') return { azul: { nextRound: {} } };
  }
  if (gameType === 'acquire') {
    switch (commandType) {
      case 'game_place_tile':
        return { acquire: { placeTile: objectPayload as { tileKey: string } } };
      case 'game_create_company':
        return { acquire: { createCompany: objectPayload as { company: string } } };
      case 'game_merging_selection':
        return {
          acquire: {
            mergingSelection: objectPayload as { mainCompany: string },
          },
        };
      case 'game_merging_settle':
        return {
          acquire: {
            mergingSettle: objectPayload as {
              actions: Array<{
                company: string;
                sellAmount: number;
                exchangeAmount: number;
              }>;
            },
          },
        };
      case 'game_buy_stock':
        return {
          acquire: {
            buyStock: objectPayload as { stocks: Record<string, number> },
          },
        };
      case 'game_end_vote':
        return { acquire: { endVote: objectPayload as { allow: boolean } } };
    }
  }
  if (gameType === 'davinci') {
    switch (commandType) {
      case 'game_get_card':
        return { davinci: { getCard: objectPayload as { id: string } } };
      case 'game_guess_card':
        return {
          davinci: {
            guessCard: objectPayload as { id: string; num: number },
          },
        };
      case 'game_set_card':
        return {
          davinci: {
            setCard: objectPayload as { id: string; index: number },
          },
        };
      case 'game_initialize_hand':
        return {
          davinci: {
            initializeHand: objectPayload as {
              jokerPlacements: Array<{ id: string; index: number }>;
            },
          },
        };
    }
  }
  if (gameType === 'splendor') {
    switch (commandType) {
      case 'game_get_gem':
        return {
          splendor: {
            getGem: objectPayload as {
              take: Record<string, number>;
              returns?: Record<string, number>;
            },
          },
        };
      case 'game_buy_card':
        return {
          splendor: {
            buyCard: {
              cardID: typeof payload === 'number'
                ? payload
                : Number(objectPayload.cardID),
            },
          },
        };
      case 'game_preserve_card':
        return {
          splendor: {
            preserveCard: objectPayload as {
              cardID: number;
              returns?: Record<string, number>;
            },
          },
        };
    }
  }
  if (gameType === 'yinsh') {
    switch (commandType) {
      case 'game_place_ring':
        return {
          yinsh: {
            placeRing: objectPayload as { pointID: string },
          },
        };
      case 'game_move_ring':
        return {
          yinsh: {
            moveRing: objectPayload as { from: string; to: string },
          },
        };
      case 'game_remove_row':
        return {
          yinsh: {
            removeRow: objectPayload as { rowID: string },
          },
        };
      case 'game_remove_ring':
        return {
          yinsh: {
            removeRing: objectPayload as { pointID: string },
          },
        };
      case 'game_resign':
        return { yinsh: { resign: {} } };
    }
  }
  if (gameType === 'othello') {
    switch (commandType) {
      case 'game_place_disc':
        return {
          othello: {
            placeDisc: { index: Number(objectPayload.index) },
          },
        };
      case 'game_pass':
        return { othello: { pass: {} } };
      case 'game_resign':
        return { othello: { resign: {} } };
      case 'game_request_hint':
        return { othello: { requestHint: {} } };
    }
  }
  if (gameType === 'fugitive') {
    switch (commandType) {
      case 'match_select_role':
        return {
          fugitive: {
            selectRole: objectPayload as { role: string },
          },
        };
      case 'game_draw_card':
        return {
          fugitive: {
            drawCard: { deckIndex: Number(objectPayload.deckIndex) },
          },
        };
      case 'game_play_hideout':
        return {
          fugitive: {
            playHideout: objectPayload as {
              hideout: number;
              sprints: number[];
            },
          },
        };
      case 'game_finish_opening':
        return { fugitive: { finishOpening: {} } };
      case 'game_lay_low':
        return { fugitive: { layLow: {} } };
      case 'game_search_hideouts':
        return {
          fugitive: {
            searchHideouts: objectPayload as { numbers: number[] },
          },
        };
    }
  }
  if (gameType === 'warchest') {
    switch (commandType) {
      case 'game_set_setup_mode':
        return { warchest: { setSetupMode: objectPayload as { mode: string } } };
      case 'game_draft_unit':
        return { warchest: { draftUnit: objectPayload as { unitType: string } } };
      case 'game_play_action':
        return { warchest: { playAction: objectPayload as { actionID: string } } };
      case 'game_resign':
        return { warchest: { resign: {} } };
    }
  }
  if (gameType === 'quoridor') {
    switch (commandType) {
      case 'game_move_pawn':
        return {
          quoridor: {
            movePawn: objectPayload as {
              to: { row: number; column: number };
            },
          },
        };
      case 'game_place_wall':
        return {
          quoridor: {
            placeWall: objectPayload as {
              wall: { row: number; column: number; orientation: string };
            },
          },
        };
      case 'game_resign':
        return { quoridor: { resign: {} } };
    }
  }
  if (gameType === 'loveletter') {
    switch (commandType) {
      case 'game_draw_card':
        return { loveletter: { drawCard: {} } };
      case 'game_play_card':
        return {
          loveletter: {
            playCard: {
              cardID: String(objectPayload.cardID ?? ''),
              targetPlayerID: typeof objectPayload.targetPlayerID === 'string'
                ? objectPayload.targetPlayerID
                : undefined,
              guessRank: typeof objectPayload.guessRank === 'number'
                ? objectPayload.guessRank
                : undefined,
            },
          },
        };
      case 'game_settle_chancellor':
        return {
          loveletter: {
            settleChancellor: {
              keepCardID: String(objectPayload.keepCardID ?? ''),
              bottomCardIDs: Array.isArray(objectPayload.bottomCardIDs)
                ? objectPayload.bottomCardIDs.map(String)
                : [],
            },
          },
        };
      case 'game_next_round':
        return { loveletter: { nextRound: {} } };
    }
  }
  if (gameType === 'sixnimmt') {
    switch (commandType) {
      case 'game_lock_card':
        return {
          sixnimmt: {
            lockCard: { card: Number(objectPayload.card) },
          },
        };
      case 'game_unlock_card':
        return { sixnimmt: { unlockCard: {} } };
      case 'game_choose_row':
        return {
          sixnimmt: {
            chooseRow: { rowIndex: Number(objectPayload.rowIndex) },
          },
        };
      case 'game_next_round':
        return { sixnimmt: { nextRound: {} } };
    }
  }
  if (gameType === 'cantstop') {
    switch (commandType) {
      case 'game_roll_dice':
        return { cantstop: { rollDice: {} } };
      case 'game_advance':
        return {
          cantstop: {
            advance: { actionID: String(objectPayload.actionID ?? '') },
          },
        };
      case 'game_bank':
        return { cantstop: { bank: {} } };
      case 'game_next_turn':
        return { cantstop: { nextTurn: {} } };
    }
  }
  if (gameType === 'hex') {
    switch (commandType) {
      case 'game_place_stone':
        return { hex: { placeStone: objectPayload as { cell: { row: number; column: number } } } };
      case 'game_swap':
        return { hex: { swap: {} } };
      case 'game_resign':
        return { hex: { resign: {} } };
    }
  }
  if (gameType === 'forsale') {
    switch (commandType) {
      case 'game_bid':
        return {
          forSale: {
            bid: { amount: Number(objectPayload.amount) },
          },
        };
      case 'game_pass':
        return { forSale: { pass: {} } };
      case 'game_lock_sale':
        return {
          forSale: {
            lockSale: { property: Number(objectPayload.property) },
          },
        };
      case 'game_reveal_sale':
        return { forSale: { revealSale: {} } };
      case 'game_next_round':
        return { forSale: { nextRound: {} } };
      case 'game_start_selling':
        return { forSale: { startSelling: {} } };
    }
  }
  if (gameType === 'onitama') {
    switch (commandType) {
      case 'game_move_piece':
        return {
          onitama: {
            movePiece: objectPayload as {
              cardID: string;
              pieceID: string;
              to: { row: number; column: number };
            },
          },
        };
      case 'game_pass':
        return {
          onitama: {
            pass: objectPayload as { cardID: string },
          },
        };
      case 'game_resign':
        return { onitama: { resign: {} } };
    }
  }
  if (gameType === 'hive') {
    switch (commandType) {
      case 'game_place_piece':
        return {
          hive: {
            placePiece: objectPayload as {
              pieceID: string;
              to: { q: number; r: number };
            },
          },
        };
      case 'game_move_piece':
        return {
          hive: {
            movePiece: objectPayload as {
              pieceID: string;
              to: { q: number; r: number };
            },
          },
        };
      case 'game_resign':
        return { hive: { resign: {} } };
    }
  }
  throw new Error(`不支持的实时命令: ${gameType}/${commandType}`);
}

export function createClientCommand(
  gameType: GameType,
  matchID: string,
  commandID: string,
  commandType: string,
  payload: unknown,
): ClientCommand {
  const objectPayload = record(payload) ?? {};
  return {
    schemaVersion: REALTIME_SCHEMA_VERSION,
    commandID,
    matchID,
    type: commandType,
    payload: commonPayload(commandType, objectPayload)
      ?? gamePayload(gameType, commandType, payload),
  };
}

export function createGameWebSocketURL(
  baseURL: string,
  roomID: string,
  matchID: string,
): string {
  if (!roomID || !matchID) return '';
  const url = new URL(baseURL);
  url.searchParams.set('roomID', roomID);
  url.searchParams.set('matchID', matchID);
  return url.toString();
}
