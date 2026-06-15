'use client';

import type { ReactNode } from 'react';
import type { Icon } from '@phosphor-icons/react';
import { cn } from '@/lib/utils';
import { StatusDot } from '@/components/ui/status';

type Variant = 'principal' | 'trigger';

type StatusVariant = 'success' | 'warning' | 'danger' | 'info' | 'neutral';
type StatusState = 'static' | 'pulse' | 'loading' | 'offline';

interface Props {
  /** Visual variant. Principals are tall white cards with an external chip;
   *  triggers are slimmer warm-tinted pills with the icon inline. */
  variant?: Variant;
  /** Text shown in the external chip (principals) or as the kind tooltip. */
  kindLabel: string;
  icon: Icon;
  label: string;
  selected?: boolean;
  statusVariant?: StatusVariant;
  statusState?: StatusState;
  /** Summary line below the header. */
  children?: ReactNode;
  /** Handles slot. */
  handles?: ReactNode;
}

export function NodeCard({
  variant = 'principal',
  kindLabel,
  icon: IconComp,
  label,
  selected,
  statusVariant = 'neutral',
  statusState = 'offline',
  children,
  handles,
}: Props) {
  if (variant === 'trigger') {
    return (
      <div className="flex flex-col gap-2">
        <div
          className={cn(
            'relative w-26 p-4 transition-all duration-150 flex flex-col',
            'bg-amber-50 shadow-sm aspect-square rounded-full border border-amber-100',
            selected && 'ring-1 ring-accent ring-offset-2'
          )}
          title={kindLabel}
        >
          {children}
          {handles}
        </div>
        <div className="flex justify-center items-center gap-1.5">
          <IconComp className="h-3.5 w-3.5 shrink-0 text-amber-700" />
          <span className="text-xs font-medium">{label}</span>
        </div>
      </div>
    );
  }

  // Principal (default)
  return (
    <div
      className={cn(
        'relative w-52 rounded-2xl bg-base-50 p-3 transition-all duration-150',
        'shadow-[0_8px_24px_-12px_rgba(0,0,0,0.18),0_2px_6px_-2px_rgba(0,0,0,0.08)]',
        selected && 'ring-2 ring-accent ring-offset-2'
      )}
    >
      {/* External kind chip (above the card, top-left) */}
      <div className="absolute -top-6 left-0 flex h-6 items-center gap-1 px-2">
        <IconComp className="h-4 w-4 text-ink-soft" />
        <h3 className="truncate text-xs font-medium text-ink-soft">{kindLabel}</h3>
      </div>

      {/* Inner header: label + status */}
      <div className="flex items-center justify-between gap-2">
        <span className="min-w-0 flex-1 truncate text-xs font-medium text-ink">{label}</span>
        <StatusDot variant={statusVariant} state={statusState} />
      </div>

      {children && <div className="mt-2 text-[11px] leading-snug text-muted">{children}</div>}

      {handles}
    </div>
  );
}
