import { GameSessionTerminal } from '@/components/GameUI/GameSessionTerminal';
import { CircleAlert } from 'lucide-react';

export function SessionExitState({ title, message, onLeave }: { title: string; message: string; onLeave: () => void }) {
 return <GameSessionTerminal title={title} message={message} onLeave={onLeave} icon={CircleAlert} />;
}
