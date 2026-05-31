'use client';
import { useState, useCallback, useRef, useEffect } from 'react';
import { Handle, Position, type HandleType } from '@xyflow/react';
import { PlusIcon } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';

const COOLDOWN_MS = 1500;

interface Props {
  type: HandleType;
  position: Position;
  id?: string;
  label: string;
  tone?: 'accent' | 'muted';
  addLabel?: string;
  /** Which side to place the add button relative to the handle. Default "right". */
  addSide?: 'left' | 'right';
  onAdd?: () => void;
}

const ADD_POS: Record<Position, Record<'left' | 'right', string>> = {
  [Position.Bottom]: {
    right: 'left-[calc(50%+20px)] -bottom-14',
    left: 'right-[calc(50%+20px)] -bottom-14',
  },
  [Position.Top]: {
    right: 'left-[calc(50%+20px)] -top-14',
    left: 'right-[calc(50%+20px)] -top-14',
  },
  // Left/Right don't shift by side
  [Position.Left]: {
    right: '-left-14 top-[calc(50%+20px)]',
    left: '-left-14 top-[calc(50%+20px)]',
  },
  [Position.Right]: {
    right: 'right-[-56px] top-[calc(50%+20px)]',
    left: 'right-[-56px] top-[calc(50%+20px)]',
  },
};

const WRAPPER: Record<Position, string> = {
  [Position.Top]: 'flex-col-reverse left-1/2 translate-y-full -translate-x-1/2',
  [Position.Bottom]: 'flex-col left-1/2 -translate-y-[6px] -translate-x-1/2',
  [Position.Left]: 'flex-row-reverse top-1/2 -translate-x-full -translate-y-1/2',
  [Position.Right]: 'top-1/2 -translate-y-1/2 translate-x-[6px]',
};

export function ActionHandle({
  type,
  position,
  id,
  label,
  tone = 'accent',
  addLabel,
  addSide = 'right',
  onAdd,
}: Props) {
  const [cooling, setCooling] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);


  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (cooling || !onAdd) return;
      onAdd();
      setCooling(true);
      timer.current = setTimeout(() => setCooling(false), COOLDOWN_MS);
    },
    [cooling, onAdd]
  );

  return (
    <>
      <Handle type={type} position={position} id={id} className="z-30">
        <div className={cn('absolute flex items-center', WRAPPER[position])}>
          <div className="group/dot relative flex h-3.5 w-3.5 items-center justify-center">
            {/* bloom */}
            <span
              className={cn(
                'absolute -inset-1 rounded-full opacity-0 blur-md transition-opacity duration-300 group-hover/dot:opacity-40',
                tone === 'accent' ? 'bg-primary-500' : 'bg-base-400'
              )}
            />
            {/* ring */}
            <span
              className={cn(
                'absolute inset-0 rounded-full border-[1.5px] bg-canvas transition-colors duration-200',
                tone === 'accent'
                  ? 'border-primary-600/80 group-hover/dot:border-primary-500'
                  : 'border-base-500/70 group-hover/dot:border-base-400'
              )}
            />
            {/* inner dot */}
            <span
              className={cn(
                'h-1.5 w-1.5 rounded-full transition-all duration-200 group-hover/dot:scale-[1.6]',
                tone === 'accent' ? 'bg-primary-600' : 'bg-base-500'
              )}
            />
          </div>
        </div>
      </Handle>

      {onAdd && (
        <span
          className={cn('absolute flex flex-col items-center gap-0.5', ADD_POS[position][addSide])}
        >
          <button
            type="button"
            disabled={cooling}
            onClick={handleClick}
            title={cooling ? 'Please wait…' : `Add ${addLabel ?? label}`}
            className={cn(
              'group flex h-7 w-7 items-center justify-center rounded-full ring-2 ring-base-50 transition-all duration-200',
              cooling
                ? 'bg-primary-200 cursor-not-allowed'
                : 'bg-primary-300 hover:bg-primary-200 hover:scale-110 active:scale-95 cursor-pointer'
            )}
          >
            <PlusIcon
              className={cn(
                'h-3.5 w-3.5 transition-all',
                cooling
                  ? 'text-base-700'
                  : 'text-base-900 group-hover:text-base-950 group-hover:rotate-90'
              )}
              weight="bold"
            />
          </button>
          <span className="font-mono text-[9px] uppercase tracking-wider text-node-muted whitespace-nowrap">
            {addLabel ?? label}
          </span>
        </span>
      )}
    </>
  );
}
