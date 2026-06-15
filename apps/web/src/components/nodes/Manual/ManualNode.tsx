'use client';

import { memo, useState } from 'react';
import { type Node, Position, type NodeProps } from '@xyflow/react';
import { CursorClickIcon, PencilSimpleIcon, PlayIcon } from '@phosphor-icons/react/dist/ssr';
import toast from 'react-hot-toast';

import { LabeledHandle } from '@/canvas/ui/shared/LabeledHandle';
import { fireAgent } from '@/server/actions/fireAgent';
import type { ManualNodeConfig } from '@sigil/db';
import { cn } from '@/lib/utils';

export interface ManualNodeData extends Record<string, unknown> {
  kind: 'manual';
  nodeId: string;
  label: string;
  config: ManualNodeConfig;
  onEdit: (() => void) | null;
}

export type ManualNodeType = Node<ManualNodeData, 'manual'>;

function relTime(ts?: number): string {
  if (!ts) return 'Never fired';
  const diff = Date.now() - ts;
  const m = Math.floor(diff / 60_000);
  if (m < 1) return 'Fired just now';
  if (m < 60) return `Fired ${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `Fired ${h}h ago`;
  return `Fired ${Math.floor(h / 24)}d ago`;
}

function ManualNodeImpl({ data, selected }: NodeProps<ManualNodeType>) {
  const [firing, setFiring] = useState(false);

  async function handleFire() {
    setFiring(true);
    try {
      await fireAgent(data.nodeId);
      toast.success('Fired');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Fire failed');
    } finally {
      setFiring(false);
    }
  }

  return (
    <div className="flex flex-col gap-2 group">
      <div
        className={cn(
          'relative w-24 p-4 transition-all duration-150 flex flex-col',
          'bg-sky-50/90 shadow-sm aspect-square rounded-full border border-sky-100'
        )}
        title={data.label}
      >
        <div className="flex mx-auto items-center justify-between gap-1 my-auto">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleFire}
              disabled={firing || !data.config.agentNodeId}
              title={data.config.agentNodeId ? 'Run once' : 'Wire to an agent first'}
              className="cursor-pointer rounded disabled:opacity-30 text-sky-600 hover:text-sky-500 flex flex-col justify-center items-center"
            >
              <PlayIcon className="size-6" weight="bold" />
              <span className="mt-1 text-center text-xxs font-mono text-sky-700">Trigger</span>
            </button>
          </div>
        </div>
        {false && (
          <div className="text-center mt-2">
            <span className="text-xxs">{relTime(data.config.lastFiredAt)}</span>
          </div>
        )}
        <LabeledHandle
          id="fire"
          type="source"
          position={Position.Right}
          label="fire"
          tone="accent"
        />
      </div>
      <div className="flex justify-center items-center gap-1.5">
        <CursorClickIcon className="h-3.5 w-3.5 shrink-0 text-sky-700" />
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

export default memo(ManualNodeImpl);
