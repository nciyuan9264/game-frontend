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
  placement,
  contentLayout,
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
  placement?: 'adaptive' | 'bottom' | 'center';
  contentLayout?: 'default' | 'stack';
  contentSizing?: 'content' | 'stable';
  contentKey?: string;
}) {
  return <ResponsiveDialog
    title={title}
    eyebrow={eyebrow}
    footer={footer}
    onClose={onClose}
    wide={wide}
    className={className}
    placement={placement}
    contentLayout={contentLayout}
    contentSizing={contentSizing}
    contentKey={contentKey}
  >{children}</ResponsiveDialog>;
}
