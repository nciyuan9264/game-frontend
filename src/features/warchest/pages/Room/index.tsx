import { useState } from 'react';
import { Check, Clock3, Flag, Shuffle, Swords } from 'lucide-react';
import { playerDisplayLabel, playerDisplayName } from '@/features/game-core/model/room';
import { StandardGameRoomPage, StandardGameRoomPageDialogs } from '@/components/GameUI/GameRoomPage';


import { warChestRoomInviteURL } from '../../adapters';
import type { WarChestSession } from '../../hooks/useWarChestSession';
import type { MatchSnapshot } from '../../session';
import { matchCanStart, setupModeName } from '../../selectors';
import type { SetupMode, Visibility } from '../../types';
import { UNITS, type UnitId } from '../../model';
import { Coin, Crest, HERO, TroopArt } from '../../visuals';
import { PlayerAvatar } from '../../components/Shell';

const modes: Array<{
  id: SetupMode;
  title: string;
  copy: string;
  icon: typeof Swords;
}> = [
  { id: 'recommended', title: '官方首局推荐', copy: '固定经典八兵种，橡木先手', icon: Check },
  { id: 'random', title: '随机编成', copy: '从 16 兵种随机分配双方各四种', icon: Shuffle },
  { id: 'draft', title: '官方轮抽', copy: '公开八兵种，按 1-2-2-2-1 选择', icon: Swords },
];

const isUnitId = (value: string): value is UnitId =>
  Object.prototype.hasOwnProperty.call(UNITS, value);

function Lineup({
  title,
  units,
  side,
}: {
  title: string;
  units: string[];
  side: 0 | 1;
}) {
  return <section className="warchest-lineup"><h3><Crest side={side} size={31} />{title}</h3>
    <div className="lineup-cards">{units.map(value => {
      const type = isUnitId(value) ? value : undefined;
      const unit = type ? UNITS[type] : undefined;
      return <div key={value}>{type
        ? <><TroopArt type={type} /><Coin type={type} side={side} size={34} /></>
        : <div className="troop-art royal-art"><Swords size={72} /></div>}
        <h3>{unit?.name ?? value}</h3><span>{unit?.role ?? '未知兵种'}</span>
        <small>2 枚入袋 / {(unit?.total ?? 2) - 2} 枚补给</small></div>;
    })}</div></section>;
}

export function Room({
  session,
  data,
  onLeave,
}: {
  session: WarChestSession;
  data: MatchSnapshot;
  onLeave: () => void;
}) {

  const [panel, setPanel] = useState<'invite' | 'settings' | 'remove' | 'start'>();
  const [target, setTarget] = useState('');
  const [copyMessage, setCopyMessage] = useState('');
  const [visibility, setVisibility] = useState<Visibility>(data.visibility);
  const enabled = session.connection.status === 'connected' && !session.pending;
  const owner = data.playerID === data.ownerID;
  const players = Object.entries(data.players);

  const allReady = matchCanStart(data);
  const setup = data.setup;
  const inviteURL = warChestRoomInviteURL(data.roomID);
  const close = () => setPanel(undefined);
  const copy = async (value: string, message: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopyMessage(message);
    } catch {
      setCopyMessage('复制未成功，请选中房间号手动复制');
    }
  };
  const sideOf = (playerID: string) => setup.sides[playerID] === 'falcon' ? 1 : 0;
  const sideName = (playerID: string) => sideOf(playerID) ? '赤隼军团' : '橡木军团';
  const oakID = Object.keys(setup.sides).find(id => setup.sides[id] === 'oak') ?? data.playerOrder[0];
  const falconID = Object.keys(setup.sides).find(id => setup.sides[id] === 'falcon') ?? data.playerOrder[1];
  const draft = setup.draft;
  const draftPool = Array.isArray(draft?.pool) ? draft.pool : [];
  const availableDraftUnits = Array.isArray(draft?.availableUnits) ? draft.availableUnits : [];
  const pickedDraftUnits = Array.isArray(draft?.pickedUnits) ? draft.pickedUnits : [];
  const draftPickerName = draft?.currentPickerID
    ? playerDisplayLabel(data.players[draft.currentPickerID], draft.currentPickerID)
    : '下一位指挥官';
  const getPlayerName = (playerID: string) =>
    playerDisplayName(data.players[playerID], playerID);

  const renderMobileAvatar = (
    player: { name: string; avatar?: string; ai?: boolean },
    size: number,
  ) => <PlayerAvatar name={player.name} avatar={player.avatar} ai={player.ai} size={size} />;


{
    const setupExtension = players.length === 2
      ? <div className="warchest-setup"><div className="small-heading">
        <b>选择本局编成方式</b><span className="status-tag">基础版 16</span>
      </div>
        <div className="roster-presets">{modes.map(item =>
          <button key={item.id} type="button"
            className={setup.mode === item.id ? 'active' : ''}
            disabled={!owner || !enabled}
            onClick={() => session.submit('game_set_setup_mode', {
              mode: item.id,
            })}>
            <item.icon size={14} />{item.title}
          </button>)}</div>
        <p className="roster-intro">
          {modes.find(item => item.id === setup.mode)?.copy}
        </p>
        {setup.mode === 'draft' && <section className="warchest-draft">
          {draft && draftPool.length > 0 ? <>
            <div className="draft-status"><Swords size={19} /><div>
              <b>{draft.complete ? '轮抽完成' : `轮到 ${draftPickerName}`}</b>
              <small>{draft.completedPickCount} / 8 已选择 · 本次连续选择 {
                draft.currentPickCount} 种</small>
            </div>{draft.turnDeadline && <span>
              <Clock3 size={13} />90 秒
            </span>}</div>
            <div className="roster-pool">{draftPool.map(value => {
              const type = isUnitId(value) ? value : undefined;
              const picked = pickedDraftUnits.includes(value);
              const available = availableDraftUnits.includes(value);
              return <button key={value} type="button"
                className={picked ? 'occupied' : ''}
                disabled={!enabled || !available
                  || draft.currentPickerID !== data.playerID || !type}
                onClick={() => type && session.submit('game_draft_unit', {
                  unitType: type,
                })}>
                <Coin type={type ?? 'royal'} size={34} /><span>
                  <b>{type ? UNITS[type].name : value}</b>
                  <small>{picked ? '已被选择'
                    : available ? '可选择' : '等待轮次'}</small>
                </span>{picked && <Check size={13} />}
              </button>;
            })}</div>
          </> : <div className="draft-status"><Swords size={19} /><div>
            <b>正在初始化官方轮抽</b>
            <small>轮抽池会随服务端确认状态自动出现</small>
          </div></div>}
        </section>}
        {setup.rosters[oakID]?.length > 0 && <Lineup
          title={`${getPlayerName(oakID)} · 橡木军团`}
          units={setup.rosters[oakID]} side={0} />}
        {setup.rosters[falconID]?.length > 0
          && <div className="opponent-lineup">
            <b>{getPlayerName(falconID)} · 赤隼军团</b>
            <div>{setup.rosters[falconID].map(value => {
              const type = isUnitId(value) ? value : undefined;
              return <span key={value}>
                <Coin type={type ?? 'royal'} side={1} size={31} />
                {type ? UNITS[type].name : value}
              </span>;
            })}</div>
          </div>}
      </div>
      : undefined;
    return <><StandardGameRoomPage gameType="warchest"
        data={data}
        enabled={enabled}
        pending={!!session.pending}
        canStart={allReady}
        getPlayerName={getPlayerName}
        getPlayerRole={id => `${sideName(id)} · ${
          id === data.ownerID ? '房主'
          : data.players[id]?.ai ? '公平 AI' : '挑战者'}`}
        renderAvatar={renderMobileAvatar}
        renderSeatDecoration={player =>
          <Crest side={sideOf(player.id)} size={36} />}
        copy={{ facts: [
            { icon: <Flag />, label: '获胜目标', value: '6 个据点' },
            { icon: <Clock3 />, label: '行动', value: '90 秒' },
            { icon: <Swords />, label: '编成', value: setupModeName(setup.mode) },
          ], summary: [
            { label: '对局模式', value: '双人完整基础版' },
            { label: '编成方式', value: setupModeName(setup.mode) },
            { label: '初始先手', value: setup.initialPlayerID
              ? getPlayerName(setup.initialPlayerID) : '编成后确定' },
          ], summaryTitle: players.length < 2
            ? '沉着就位，准备出征。'
            : setup.complete ? '知己知彼，落子有方。' : '八兵公开，依序选将。', waitingTitle: players.length < 2
            ? '邀请另一位指挥官入席。'
            : !setup.complete ? '先完成本局编成。' : '等待双方准备。' }}
        media={<img src={HERO} alt="" />}
        extension={setupExtension}
        onLeave={onLeave}
        onSettings={() => {
          setVisibility(data.visibility);
          setPanel('settings');
        }}
        onInvite={() => {
          setCopyMessage('');
          setPanel('invite');
        }}
        onAddAI={seatIndex => session.submit(
          'match_add_ai',
          typeof seatIndex === 'number' ? { seatIndex } : {},
        )}
        onRemove={playerID => {
          setTarget(playerID);
          setPanel('remove');
        }}
        onReady={() => session.submit('match_ready', {
          ready: !data.players[data.playerID]?.ready,
        })}
        onStart={() => setPanel('start')}
      /><StandardGameRoomPageDialogs
        panel={panel}
        data={data}
        targetID={target}
        visibility={visibility}
        copyMessage={copyMessage}
        enabled={enabled}
        getPlayerName={getPlayerName}
        renderAvatar={renderMobileAvatar}
        inviteTitle="一场好局，等你入席。"
        settingsHint="战争之匣真人行动固定为 90 秒。"
        startTitle="让第一枚指令落下？"
        startFacts={[
          { icon: <Swords />, label: '编成', value: setupModeName(setup.mode) },
          { icon: <Clock3 />, label: '行动', value: '90 秒' },
          { icon: <Flag />, label: '获胜', value: '控制 6 处' },
        ]}
        startHint="双方军袋将由服务端初始化并自动抽取首轮指令。开局后编成、阵营与先手锁定。"
        themeClassName="warchest-root"
        onVisibilityChange={setVisibility}
        onCopyRoomID={() => void copy(data.roomID, '房间号已复制')}
        onCopyInviteURL={() => void copy(inviteURL, '邀请链接已复制')}
        onSaveSettings={() => {
          if (session.submit('room_update_settings', {
            visibility,
            turnTimeoutSeconds: 90,
          })) {
            close();
          }
        }}
        onConfirmRemove={() => {
          if (session.submit('match_remove_player', { playerID: target })) close();
        }}
        onConfirmStart={() => {
          if (session.submit('match_begin')) close();
        }}
        onClose={close}
      /></>;
  }
}
