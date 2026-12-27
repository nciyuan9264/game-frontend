import { GameCircleContent } from '@/components/GameUI/GameCircleContent';
import { tokens } from '../../model/catalog';
import { TokenIcon } from '../Artwork';

export function ProgressTokenInfo({ id }: { id: string }) {
 const token = tokens[id];
 if (!token) return <span>进步标记信息暂不可用。</span>;
 return <div className="sw-token-info">
  <GameCircleContent diameter={44} className="sw-progress-icon" icon={<TokenIcon id={id} />} />
  <div><strong>{token.name}</strong><p>{token.description}</p></div>
 </div>;
}
