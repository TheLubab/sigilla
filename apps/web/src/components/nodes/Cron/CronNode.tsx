'use client';

import { memo } from 'react';
import { type Node, Position, type NodeProps } from '@xyflow/react';
import { TimerIcon, PencilSimpleIcon } from '@phosphor-icons/react/dist/ssr';
import { LabeledHandle } from '@/canvas/ui/shared/LabeledHandle';
import type { CronNodeConfig } from '@sigil/db';
import { cn } from '@/lib/utils';

export interface CronNodeData extends Record<string, unknown> {
  kind: 'cron';
  nodeId: string;
  label: string;
  config: CronNodeConfig;
  onEdit: (() => void) | null;
}

export type CronNodeType = Node<CronNodeData, 'cron'>;

function CronNodeImpl({ data, selected }: NodeProps<CronNodeType>) {
  const { every, unit } = data.config;
  const configured = every > 0;
  const summary = configured ? `Every ${every} ${unit}${every === 1 ? '' : 's'}` : 'Not configured';

  return (
    <div className="flex flex-col gap-2 group">
      <div
        className={cn(
          'relative w-24 aspect-square rounded-full border p-4',
          'flex flex-col items-center justify-center transition-all duration-150',
          'bg-sky-50/90 border-sky-100 shadow-sm'
        )}
        title={summary}
      >
        {configured && (
          <span className="pointer-events-none absolute inset-0 rounded-full border border-sky-300 animate-ping opacity-40" />
        )}

        <TimerIcon className="size-6 text-sky-600" weight="bold" />
        <span className="mt-1 text-xxs text-center leading-tight text-sky-700">{summary}</span>

        <LabeledHandle
          id="fire"
          type="source"
          position={Position.Right}
          label="fire"
          tone="accent"
        />
      </div>

      <div className="flex justify-center items-center gap-1.5">
        <TimerIcon className="h-3.5 w-3.5 shrink-0 text-sky-700" />
        <span className="text-xs font-medium">{data.label}</span>
        {data.onEdit && (
          <button
            type="button"
            onClick={data.onEdit}
            className="-mr-4 cursor-pointer rounded p-0.5 text-node-muted opacity-0 transition-all hover:text-base-700 group-hover:opacity-100"
          >
            <PencilSimpleIcon className="size-3" weight="bold" />
          </button>
        )}
      </div>
    </div>
  );
}

export default memo(CronNodeImpl);
