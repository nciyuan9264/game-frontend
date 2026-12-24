import { ActionButton } from '@/components/GameUI/ActionButton';
import { GameTabs } from '@/components/GameUI/GameTabs';
import { useGuideSteps } from '@/features/game-core/hooks/useGuideSteps';
import { guideSteps } from '../../model/guide';
import { Dialog } from '../Dialog';

export function PlayHelp({ onClose }: { onClose: () => void }) {
  const guide = useGuideSteps(guideSteps);
  const step = guide.current;

  return <Dialog title="对局玩法" eyebrow="AZUL · 快速指南" onClose={onClose} className="az-help-dialog"
    footer={<>
      <ActionButton disabled={guide.isFirst} onClick={guide.previous}>上一步</ActionButton>
      <ActionButton variant="primary" onClick={guide.isLast ? onClose : guide.next}>{guide.isLast ? '回到对局' : '下一步'}</ActionButton>
    </>}>
    <div className="az-play-help">
      <GameTabs items={guideSteps.map((item, index) => ({ value: index, label: item.tab }))}
        value={guide.index} onChange={guide.select} ariaLabel="玩法章节" />
      <section aria-label={step.playTitle} className="az-help-chapter" key={guide.index}>
        <small>第 {guide.index + 1} / {guideSteps.length} 步</small>
        <h3>{step.playTitle}</h3>
        <p>{step.text}</p>
        <ul>{step.points.map(point => <li key={point}>{point}</li>)}</ul>
      </section>
      <p className="az-help-shortcuts">键盘操作：1–5 选行，Enter 确认，Esc 重选。</p>
    </div>
  </Dialog>;
}
