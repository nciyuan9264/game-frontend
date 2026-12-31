import { GameSelect } from '@/components/GameUI/GameSelect';
import { useState } from 'react';
import { Clock3, Leaf, Users } from 'lucide-react';
import { ActionButton } from '@/components/GameUI/ActionButton';
import { StandardGameRoomPage, StandardGameRoomPageDialogs } from '@/components/GameUI/GameRoomPage';
import { useGameRoomPage } from '@/features/game-core/hooks/useGameRoomPage';
import { CascadiaMark } from '../components/Artwork';
import { Dialog, PlayerAvatar } from '../components/Shell';
import type { CascadiaSession } from '../hooks/useCascadiaSession';
import { playerName, type MatchSnapshot } from '../model/session';
import { ANIMALS, animalNames } from '../model/types';
import { cardRules } from '../model/cards';
export function Room({ data, session, onLeave }: { data: MatchSnapshot; session: CascadiaSession; onLeave: () => void }) {
  const room = useGameRoomPage({ ...data, inviteURL: `${window.location.origin}/game/cascadia/match?roomID=${encodeURIComponent(data.roomID)}` });
  const [cardsOpen, setCardsOpen] = useState(false); const [cards, setCards] = useState(data.cards);
  const enabled = session.connection.status === 'connected' && !session.pending;
  const getName = (id: string) => playerName(id, data.players); const avatar = (player: { name: string; avatar?: string; ai: boolean }, size: number) => <PlayerAvatar {...player} size={size} />;
  const facts = [{ icon: <Users />, label: '人数', value: '1–4 人' }, { icon: <Leaf />, label: '每人', value: '20 手' }, { icon: <Clock3 />, label: '每手', value: '60 秒' }];
  return <><StandardGameRoomPage gameType="cascadia" data={data} minPlayers={1} enabled={enabled} pending={!!session.pending} getPlayerName={getName} renderAvatar={avatar} media={<CascadiaMark size={88} />} copy={{ facts, summary: [{ label: '栖地', value: '经典基础版' }, { label: '目标', value: ANIMALS.map(animal => `${animalNames[animal]} ${data.cards[animal]}`).join(' · ') }, { label: '席位', value: `${data.playerOrder.length} / ${data.maxPlayers}` }] }} onLeave={onLeave} onSettings={() => room.open('settings')} onInvite={() => room.open('invite')} onAddAI={seatIndex => session.submit('match_add_ai', { seatIndex })} onRemove={id => room.open('remove', id)} onReady={() => session.submit('match_ready', { ready: !data.players[data.playerID]?.ready })} onStart={() => room.open('start')} />
    <StandardGameRoomPageDialogs themeClassName="cascadia-root" panel={room.panel} data={data} targetID={room.targetID} copyMessage={room.copyMessage} enabled={enabled} getPlayerName={getName} renderAvatar={avatar} inviteTitle="给朋友，留一段同行的旅程。" settingsFields={<ActionButton onClick={() => { setCards(data.cards); setCardsOpen(true); }}>选择动物计分卡</ActionButton>} settingsHint={undefined} startTitle="走进这片山野？" startFacts={facts} startHint="每位旅行者从三块起始栖地开始，完成二十手。" onCopyRoomID={() => void room.copyRoomID()} onCopyInviteURL={() => void room.copyInviteURL()} onUpdateVisibility={visibility => session.submit('room_update_settings', { visibility })} onConfirmRemove={() => { if (session.submit('match_remove_player', { playerID: room.targetID })) room.close(); }} onConfirmStart={() => { if (session.submit('match_begin')) room.close(); }} onClose={room.close} />
    {cardsOpen && <Dialog title="本局动物计分卡" onClose={() => setCardsOpen(false)} footer={<ActionButton variant="primary" disabled={!enabled || data.playerID !== data.ownerID} onClick={() => { if (session.submit('game_configure', { cards })) setCardsOpen(false); }}>确认计分卡</ActionButton>}><div className="cascadia-cards">{ANIMALS.map(animal => <section key={animal}><label>{animalNames[animal]}<GameSelect label={`${animalNames[animal]}计分卡`} value={cards[animal]} options={['A', 'B', 'C', 'D'].map(card => ({value:card,label:card}))} onChange={card => setCards(current => ({...current,[animal]:card}))} disabled={!enabled || data.playerID !== data.ownerID} /></label><p>{cardRules[animal][cards[animal]]}</p></section>)}</div></Dialog>}
  </>;
}
