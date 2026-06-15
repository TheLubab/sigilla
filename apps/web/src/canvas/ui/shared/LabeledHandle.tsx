'use client';

import { Handle, Position, type HandleType } from '@xyflow/react';
import { cn } from '@/lib/utils';

interface Props {
  type: HandleType;
  position: Position;
  id?: string;
  label: string;
  tone?: 'accent' | 'muted';
}

export function LabeledHandle({ type, position, id, label, tone = 'accent' }: Props) {
  const isHorizontal = position === Position.Left || position === Position.Right;

  return (
    <>
      <Handle className="z-50" type={type} position={position} id={id}></Handle>
      <span
        className={cn(
          'pointer-events-none absolute select-none',
          'font-mono text-[9px] uppercase tracking-wider text-node-muted',
          isHorizontal
            ? position === Position.Right
              ? 'right-0 translate-x-[calc(100%+6px)] top-1/2 -translate-y-full'
              : 'left-0 -translate-x-[calc(100%+6px)] top-1/2 -translate-y-full'
            : position === Position.Bottom
              ? 'left-1/2 -translate-x-1/2 -bottom-4'
              : 'left-1/2 -translate-x-1/2 -top-4'
        )}
      >
        {label}
      </span>
    </>
  );
}
