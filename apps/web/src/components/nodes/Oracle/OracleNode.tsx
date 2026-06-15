'use client';

import { memo } from 'react';
import { type Node, Position, type NodeProps } from '@xyflow/react';
import { PresentationChartIcon, PencilSimpleIcon } from '@phosphor-icons/react/dist/ssr';
import { LabeledHandle } from '@/canvas/ui/shared/LabeledHandle';
import type { OracleNodeConfig } from '@sigil/db';
import { cn } from '@/lib/utils';

export interface OracleNodeData extends Record<string, unknown> {
  kind: 'oracle';
  nodeId: string;
  label: string;
  config: OracleNodeConfig;
  onEdit: (() => void) | null;
}

export type OracleNodeType = Node<OracleNodeData, 'oracle'>;

const COMPARATOR_SYMBOL: Record<OracleNodeConfig['comparator'], string> = {
  above: '>',
  below: '<',
  crosses: '↕',
};

function OracleNodeImpl({ data, selected }: NodeProps<OracleNodeType>) {
  const { pair, comparator, threshold } = data.config;
  const base = pair.split('/')[0];
  const configured = threshold > 0;
  const summary = `${base} ${COMPARATOR_SYMBOL[comparator]} $${threshold}`;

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
        {/* pulsing ring conveys an armed price watch */}
        {configured && (
          <span className="pointer-events-none absolute inset-0 rounded-full border border-sky-300 animate-ping opacity-40" />
        )}

        <PresentationChartIcon className="size-6 text-sky-600" weight="bold" />
        <span className="mt-1 text-xxs text-center leading-tight font-mono text-sky-700">
          {summary}
        </span>

        <LabeledHandle
          id="fire"
          type="source"
          position={Position.Right}
          label="fire"
          tone="accent"
        />
      </div>

      <div className="flex justify-center items-center gap-1.5">
        <PresentationChartIcon className="h-3.5 w-3.5 shrink-0 text-sky-700" />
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

export default memo(OracleNodeImpl);
