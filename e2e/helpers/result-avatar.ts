import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';

const selfID = 'preview-player';
const peerID = 'preview-rival';
// Deliberately wide source: the avatar must crop it in a fixed square.
export const portrait = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="240" height="80"><rect width="240" height="80" fill="#c9a95f"/><circle cx="120" cy="40" r="32" fill="#285444"/><circle cx="109" cy="33" r="4" fill="#fff"/><circle cx="131" cy="33" r="4" fill="#fff"/><path d="M106 49 Q120 60 134 49" fill="none" stroke="#fff" stroke-width="4"/></svg>');

export function resultFixture(game: string, longNames = false, solo = false) {
  const players = {
    [selfID]: { userID: selfID, playerID: selfID, displayName: longNames ? '一位昵称很长很长很长的玩家 Long Player Name' : 'N次元', avatar: portrait, online: true, ready: true, ai: false, seatIndex: 0 },
    ...(!solo && { [peerID]: { userID: peerID, playerID: peerID, displayName: longNames ? '另一位昵称很长的 AI 对手 Long Bot Name' : '阿岚', avatar: '', online: true, ready: true, ai: true, seatIndex: 1 } }),
  };
  const ids = Object.keys(players), scores = Object.fromEntries(ids.map((id, index) => [id, 190 - index * 40]));
  const ranks = Object.fromEntries(ids.map((id, index) => [id, index + 1]));
  if (['catan', 'tickettoride', 'sevenwonders', 'yahtzee', 'carcassonne'].includes(game)) {
    const fixtures = JSON.parse(readFileSync(new URL(`../../src/features/dev-preview/${game}-fixtures.json`, import.meta.url), 'utf8'));
    const data = structuredClone(fixtures.result);
    const existingIDs: string[] = data.roomData.playerOrder;
    data.roomData.players = Object.fromEntries(existingIDs.map((id, index) => [id, { ...data.roomData.players[id], ...players[index === 0 ? selfID : peerID], playerID: id, userID: id, seatIndex: index }]));
    if (solo) { data.roomData.playerOrder = [data.playerId]; data.roomData.players = { [data.playerId]: data.roomData.players[data.playerId] }; }
    return { data, game: undefined };
  }
  const sidePairs: Record<string, string[]> = { yinsh: ['white', 'black'], othello: ['black', 'white'], hex: ['red', 'teal'], quoridor: ['south', 'north'], onitama: ['blue', 'red'], hive: ['white', 'black'] };
  const sides = sidePairs[game] ?? ['white', 'black'];
  const playerData = Object.fromEntries(ids.map((id, index) => [id, { side: sides[index], role: index === 0 ? 'fugitive' : 'marshal', score: 17 - index, normalCard: [], nobleCard: [], ringsRemoved: 3 - index, discCount: 40 - index * 16, stoneCount: 18 - index, favors: 6 - index, favor: 6 - index, hand: [], totalPenalty: index * 25, roundPenalty: index * 5, takenCount: index * 3, savedProgress: { 2: 3, 4: 7, 12: 3 }, claimedColumns: index === 0 ? [2, 4, 12] : [3], queenPressure: index === 0 ? 2 : 6, breakdown: { city: 70, road: 60, field: 60 } }]));
  const roomData = { players, playerOrder: ids, gameStatus: 'end', roundNo: 5, turnNumber: 13, currentPlayer: selfID, boardCards: {}, blackPlayerID: selfID, whitePlayerID: peerID, bluePlayerID: selfID, redPlayerID: peerID, southPlayerID: selfID, northPlayerID: peerID, walls: [], wallStock: { south: 4, north: 6 }, pawns: { south: { row: 0, column: 4 }, north: { row: 8, column: 4 } }, referencePaths: { south: [], north: [] }, moveLog: [], pieces: [], stacks: [], route: [], goal: 6, claimedBy: { 2: selfID, 4: selfID, 12: selfID }, roundResults: { [selfID]: { bonus: { rows: 1, columns: 1, colors: 1, total: 19 } } }, companyInfo: Object.fromEntries(['American', 'Continental', 'Festival', 'Imperial', 'Sackson', 'Tower', 'Worldwide'].map(name => [name, { stockPrice: 200 }])) };
  let result: Record<string, unknown> = { winnerID: selfID, winnerSide: sides[0], winnerIDs: [selfID], reason: '本局已结束', turnCount: 13, draw: false, blackCount: 40, whiteCount: 24, winnerPieceCount: 4, scores, ranks, finalRanks: ranks, favors: scores, totalPenalties: Object.fromEntries(ids.map((id, index) => [id, index * 25])), claimedColumns: [2, 4, 12], winnerRole: 'fugitive', searches: 8, rounds: 5 };
  if (['acquire', 'splendor', 'forsale'].includes(game)) result = Object.fromEntries(ids.map((id, index) => [id, { money: 6000 - index * 1000, stocks: 8400 - index * 1000, total: 14400 - index * 2000, score: 17 - index, cards: 10 + index, nobles: 2, winner: index === 0, rank: index + 1, coins: 5 - index, chequeTotal: 45 - index * 10 }]));
  const data = { roomID: `PREVIEW-${game}`, matchID: `preview-${game}-result`, playerId: selfID, ownerID: selfID, roomData, playerData: game === 'acquire' ? { money: 6000, stocks: {}, tiles: [] } : playerData, result, turnNumber: 13, cardData: { self: [{ isRevealed: false }], rival: [] } };
  return { data, game: game === 'warchest' ? { selfSide: 0, winner: 0, players: Object.values(players), controls: { a: 0, b: 0, c: 0, d: 0, e: 0, f: 0 }, round: 13, actions: 3 } : undefined };
}

// Render the production Results and AppShell components, without depending on
// a live server or adding a second results implementation to the application.
export async function renderResult(page: Page, game: string, longNames = false, solo = false) {
  await page.goto(`/__dev/game?game=${game}&scene=lobby&controls=0`);
  await page.locator('[data-game-shell]').waitFor();
  const fixture = resultFixture(game, longNames, solo);
  await page.evaluate(async ({ game, fixture, portrait }) => {
    const React = (await import('/@id/react')).default;
    const { createRoot } = (await import('/@id/react-dom/client')).default;
    // Use the same optimized router module as the app. Importing /@id creates
    // a second router context for legacy shells that use navigation hooks.
    const entry = await (await fetch('/src/main.tsx')).text();
    const routerURL = entry.match(/from\s+["']([^"']*react-router-dom[^"']*)["']/)?.[1];
    if (!routerURL) throw new Error('App router import was not found');
    const { BrowserRouter } = await import(routerURL);
    const resultPath = game === 'forsale' ? '/src/features/forsale/pages/Results.tsx' : `/src/features/${game}/pages/Results/index.tsx`;
    const { Results } = await import(resultPath);
    const shellPath = game === 'warchest' ? '/src/features/warchest/components/Shell.tsx' : game === 'forsale' ? '/src/features/forsale/components/AppShell.tsx' : `/src/features/${game}/components/AppShell/index.tsx`;
    const shell = await import(shellPath);
    history.replaceState({}, '', `/game/${game}/match`);
    document.body.innerHTML = '<div id="result-avatar-test-root"></div>';
    const callback = () => {};
    const props = { ...fixture, session: {}, enabled: true, rematchPending: false, restarting: false, canRestart: true, countdown: '', roomName: '头像回归房', onClose: callback, onViewBoard: callback, onReview: callback, onLeave: callback, onExit: callback, onRestart: callback, onRematch: callback, onNextRound: callback };
    const children = React.createElement(Results, props);
    const Shell = game === 'warchest' ? shell.Shell : shell.AppShell;
    const content = React.createElement(Shell, { title: '本局结算', inMatch: true, hideHeader: true, hideRail: true, room: true, profile: { name: 'N次元', avatar: portrait } }, children);
    createRoot(document.querySelector('#result-avatar-test-root')!).render(React.createElement(BrowserRouter, null, content));
  }, { game, fixture, portrait });
  await page.locator('[data-game-final-result]').waitFor({ timeout: 10000 });
  await page.evaluate(() => document.fonts.ready);
}

export async function avatarGeometry(page: Page) {
  return page.locator('[data-game-final-result-standings] [data-game-avatar]').evaluateAll(nodes => nodes.map(node => {
    const bounds = node.getBoundingClientRect(), css = getComputedStyle(node), parent = node.parentElement!.getBoundingClientRect();
    const image = node.querySelector('img'), imageBounds = image?.getBoundingClientRect();
    return { width: bounds.width, height: bounds.height, flexGrow: css.flexGrow, flexShrink: css.flexShrink, leftInset: bounds.left - parent.left, rightInset: parent.right - bounds.right, image: image && imageBounds ? { width: imageBounds.width, height: imageBounds.height, objectFit: getComputedStyle(image).objectFit, complete: image.complete && image.naturalWidth > 0 } : undefined };
  }).filter(avatar => avatar.width > 0 && avatar.height > 0));
}
