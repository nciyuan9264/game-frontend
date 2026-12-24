import type { ReactNode } from 'react';
import { ResponsiveDialog } from '@/components/GameUI/ResponsiveDialog';

export function Dialog({
  title,
  eyebrow,
  children,
  footer,
  onClose = () => {},
  wide,
  dismissible = true,
  className,
}: {
  title: string;
  eyebrow?: string;
  children: ReactNode;
  footer?: ReactNode;
  onClose?: () => void;
  wide?: boolean;
  dismissible?: boolean;
  className?: string;
}) {
  return <ResponsiveDialog
    dismissible={dismissible}
    title={title}
    eyebrow={eyebrow}
    footer={footer}
    onClose={onClose}
    wide={wide}
    className={className}
  >{children}</ResponsiveDialog>;
}

