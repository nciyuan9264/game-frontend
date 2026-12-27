import type { ReactNode } from 'react';
import { ResponsiveDialog } from '@/components/GameUI/ResponsiveDialog';

export function Dialog({
  title,
  eyebrow,
  children,
  footer,
  onClose = () => {},
  wide,
  className,
  placement = 'adaptive',
  contentSizing,
  contentKey,
}: {
  title: string;
  eyebrow?: string;
  children: ReactNode;
  footer?: ReactNode;
  onClose?: () => void;
  wide?: boolean;
  className?: string;
  placement?: 'adaptive' | 'center' | 'bottom';
  contentSizing?: 'content' | 'stable';
  contentKey?: string;
}) {
  return <ResponsiveDialog
    title={title}
    eyebrow={eyebrow}
    footer={footer}
    onClose={onClose}
    placement={placement}
    contentSizing={contentSizing}
    contentKey={contentKey}
    wide={wide}
    className={className}
  >{children}</ResponsiveDialog>;
}
