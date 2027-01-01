import type { ReactNode } from 'react';
import { getGameUIConfig } from '@/features/game-core/ui/registry';
import type { GameUIID } from '@/features/game-core/ui/types';
import { useGameUI } from '@/features/game-core/ui/context';
import { orderGameRoomSeats } from '@/features/game-core/model/room';
import { GameRoomPage } from './Room';
import {
  GameMobileRoomInviteDialog,
  GameMobileRoomRemoveDialog,
  GameMobileRoomStartDialog,
} from '../GameRoomMobile/dialogs';
import { GameRoomSettingsDialog } from '../GameRoomSettingsDialog';
import type {
  GameMobileRoomFact,
  GameMobileRoomPlayer,
  GameMobileRoomSummary,
} from '../GameRoomMobile/types';

export interface StandardRoomPlayerData {
  avatar?: string;
  ai: boolean;
  online: boolean;
  ready: boolean;
  seatIndex?: number;
}

export interface StandardRoomData<
  TPlayer extends StandardRoomPlayerData = StandardRoomPlayerData,
> {
  roomID: string;
  ownerID: string;
  playerID: string;
  players: Record<string, TPlayer>;
  playerOrder: string[];
  visibility: 'public' | 'private';
  maxPlayers: number;
}

export interface StandardRoomCopy {
  kicker: ReactNode;
  gameLabel: ReactNode;
  facts: readonly GameMobileRoomFact[];
  summary: readonly GameMobileRoomSummary[];
  summaryTitle: ReactNode;
  summaryEyebrow?: ReactNode;
  ownerHint: ReactNode;
  memberHint: ReactNode;
  waitingTitle?: ReactNode;
  readyTitle?: ReactNode;
  ownerDescription: ReactNode;
  memberReadyDescription: ReactNode;
  memberWaitingDescription: ReactNode;
  ownerActionLabel?: ReactNode;
  memberReadyLabel?: ReactNode;
  memberCancelReadyLabel?: ReactNode;
}

export interface StandardGameRoomPageProps<
  TPlayer extends StandardRoomPlayerData,
> {
  data: StandardRoomData<TPlayer>;
  gameType?: GameUIID;
  copy: Partial<StandardRoomCopy>;
  enabled: boolean;
  pending?: boolean;
  minPlayers?: number;
  canStart?: boolean;
  denseSeats?: boolean;
  media?: ReactNode;
  mediaPlacement?: 'backdrop' | 'lead';
  extension?: ReactNode;
  getPlayerName: (playerID: string) => string;
  getPlayerRole?: (
    playerID: string,
    player: TPlayer,
    seatIndex: number,
  ) => ReactNode;
  renderAvatar: (player: GameMobileRoomPlayer, size: number) => ReactNode;
  renderSeatDecoration?: (
    player: GameMobileRoomPlayer,
    seatIndex: number,
  ) => ReactNode;
  onLeave: () => void;
  onSettings: () => void;
  onInvite: () => void;
  onAddAI: (seatIndex?: number) => void;
  onRemove: (playerID: string) => void;
  onReady: () => void;
  onStart: () => void;
  classNames?: {
    table?: string;
    summary?: string;
    dock?: string;
    seatGrid?: string;
    seat?: string;
  };
}

export function standardRoomPlayers<
  TPlayer extends StandardRoomPlayerData,
>(
  data: StandardRoomData<TPlayer>,
  getPlayerName: (playerID: string) => string,
  getPlayerRole?: (
    playerID: string,
    player: TPlayer,
    seatIndex: number,
  ) => ReactNode,
) {
  const seatByID = standardRoomSeatIDs(data)
    .reduce<Record<string, number>>((result, playerID, index) => {
      if (playerID) result[playerID] = index;
      return result;
    }, {});
  return Object.entries(data.players).map(([id, player]) => ({
    id,
    name: getPlayerName(id),
    avatar: player.avatar,
    ai: player.ai,
    online: player.online,
    ready: player.ready,
    owner: id === data.ownerID,
    self: id === data.playerID,
    role: getPlayerRole?.(id, player, seatByID[id] ?? 0),
  } satisfies GameMobileRoomPlayer));
}

export function standardRoomSeatIDs<
  TPlayer extends StandardRoomPlayerData,
>(data: StandardRoomData<TPlayer>) {
  return orderGameRoomSeats(
    data.players,
    data.playerOrder,
    data.maxPlayers,
  );
}

export function standardRoomCanStart<
  TPlayer extends StandardRoomPlayerData,
>(data: StandardRoomData<TPlayer>, minPlayers = 2) {
  const players = Object.values(data.players) as TPlayer[];
  return players.length >= minPlayers
    && players.every(player => (player.online || player.ai) && player.ready);
}

export function StandardGameRoomPage<
  TPlayer extends StandardRoomPlayerData,
>({
  data,
  copy: suppliedCopy, gameType,
  enabled,
  pending,
  minPlayers = 2,
  canStart: canStartOverride,
  denseSeats,
  media,
  mediaPlacement,
  extension,
  getPlayerName,
  getPlayerRole,
  renderAvatar,
  renderSeatDecoration,
  onLeave,
  onSettings,
  onInvite,
  onAddAI,
  onRemove,
  onReady,
  onStart,
  classNames,
}: StandardGameRoomPageProps<TPlayer>) {
  const context = useGameUI();
  const config = context ?? (gameType ? getGameUIConfig(gameType) : undefined);
  const copy: StandardRoomCopy = {
    kicker: `${config?.brand ?? ''} · 房间号`, gameLabel: '经典对局', facts: [], summary: [],
    summaryTitle: '准备房', ownerHint: '邀请朋友或添加人机。', memberHint: '准备后等待房主开始。',
    ownerDescription: '由房主开始对局。', memberReadyDescription: '已准备，等待房主。',
    memberWaitingDescription: '准备好后即可开局。', ...config?.presentation?.room, ...suppliedCopy,
  };
  const players = standardRoomPlayers(data, getPlayerName, getPlayerRole);
  const byID = Object.fromEntries(players.map(player => [player.id, player]));
  const seats = standardRoomSeatIDs(data).map(id => id ? byID[id] : undefined);
  const canStart = canStartOverride ?? standardRoomCanStart(data, minPlayers);
  const waitingTitle = copy.waitingTitle
    ?? (players.length < minPlayers
      ? minPlayers - players.length === 1 ? '再来一位，就能开场。' : `还需 ${minPlayers - players.length} 位玩家入座。`
      : '等待所有玩家准备。');

  return <GameRoomPage
    roomID={data.roomID}
    kicker={copy.kicker}
    visibility={data.visibility}
    gameLabel={copy.gameLabel}
    players={players}
    seats={seats}
    facts={copy.facts}
    summary={copy.summary}
    summaryTitle={copy.summaryTitle}
    summaryEyebrow={copy.summaryEyebrow}
    authorityHint={data.playerID === data.ownerID
      ? copy.ownerHint
      : copy.memberHint}
    readinessTitle={canStart ? copy.readyTitle ?? '所有玩家已经就绪。' : waitingTitle}
    readinessDescription={data.playerID === data.ownerID
      ? copy.ownerDescription
      : data.players[data.playerID]?.ready
        ? copy.memberReadyDescription
        : copy.memberWaitingDescription}
    ownerActionLabel={copy.ownerActionLabel}
    memberReadyLabel={copy.memberReadyLabel}
    memberCancelReadyLabel={copy.memberCancelReadyLabel}
    owner={data.playerID === data.ownerID}
    enabled={enabled}
    pending={pending}
    canStart={canStart}
    denseSeats={denseSeats}
    media={media}
    mediaPlacement={mediaPlacement}
    extension={extension}
    renderAvatar={renderAvatar}
    renderSeatDecoration={renderSeatDecoration}
    onLeave={onLeave}
    onSettings={onSettings}
    onInvite={onInvite}
    onAddAI={onAddAI}
    onRemove={onRemove}
    onReady={onReady}
    onStart={onStart}
    classNames={classNames}
  />;
}

export interface StandardGameRoomPageDialogsProps<
  TPlayer extends StandardRoomPlayerData,
> {
  panel?: 'invite' | 'settings' | 'remove' | 'start';
  data: StandardRoomData<TPlayer>;
  targetID?: string;
  copyMessage?: ReactNode;
  enabled: boolean;
  getPlayerName: (playerID: string) => string;
  renderAvatar: (player: GameMobileRoomPlayer, size: number) => ReactNode;
  inviteTitle?: string;
  settingsFields?: ReactNode;
  settingsHint: ReactNode;
  settingsFeedback?: string;
  startTitle?: string;
  startFacts: readonly GameMobileRoomFact[];
  startHint: ReactNode;
  themeClassName?: string;
  onUpdateVisibility: (value: 'public' | 'private') => boolean;
  onCopyRoomID: () => void;
  onCopyInviteURL: () => void;
  onConfirmRemove: () => void;
  onConfirmStart: () => void;
  onClose: () => void;
}

export function StandardGameRoomPageDialogs<
  TPlayer extends StandardRoomPlayerData,
>({
  panel,
  data,
  targetID,
  copyMessage,
  enabled,
  getPlayerName,
  renderAvatar,
  inviteTitle,
  settingsFields,
  settingsHint,
  settingsFeedback,
  startTitle,
  startFacts,
  startHint,
  themeClassName,
  onUpdateVisibility,
  onCopyRoomID,
  onCopyInviteURL,
  onConfirmRemove,
  onConfirmStart,
  onClose,
}: StandardGameRoomPageDialogsProps<TPlayer>) {
  const players = standardRoomPlayers(data, getPlayerName);
  if (panel === 'invite') {
    return <GameMobileRoomInviteDialog
      title={inviteTitle}
      roomID={data.roomID}
      playerCount={players.length}
      maxPlayers={data.maxPlayers}
      visibility={data.visibility}
      players={players}
      renderAvatar={renderAvatar}
      copyMessage={copyMessage}
      themeClassName={themeClassName}
      onCopyRoomID={onCopyRoomID}
      onCopyInviteURL={onCopyInviteURL}
      onClose={onClose}
    />;
  }
  if (panel === 'settings' && data.playerID === data.ownerID) {
    return <GameRoomSettingsDialog
      roomID={data.roomID}
      visibility={data.visibility}
      onVisibilityChange={onUpdateVisibility}
      fields={settingsFields}
      hint={settingsHint}
      feedback={settingsFeedback}
      enabled={enabled}
      themeClassName={themeClassName}
      onClose={onClose}
    />;
  }
  if (panel === 'remove') {
    return <GameMobileRoomRemoveDialog
      playerName={targetID ? getPlayerName(targetID) : '该玩家'}
      enabled={enabled}
      themeClassName={themeClassName}
      onConfirm={onConfirmRemove}
      onClose={onClose}
    />;
  }
  if (panel === 'start') {
    return <GameMobileRoomStartDialog
      title={startTitle}
      players={players}
      renderAvatar={renderAvatar}
      facts={startFacts}
      hint={startHint}
      enabled={enabled}
      themeClassName={themeClassName}
      onConfirm={onConfirmStart}
      onClose={onClose}
    />;
  }
  return null;
}
