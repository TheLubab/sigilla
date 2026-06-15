'use client';

import { memo } from 'react';
import { type Node, Position, type NodeProps } from '@xyflow/react';
import { LinkSimpleIcon, PencilSimpleIcon } from '@phosphor-icons/react/dist/ssr';
import { LabeledHandle } from '@/canvas/ui/shared/LabeledHandle';
import type { WebhookNodeConfig } from '@sigil/db';
import { cn } from '@/lib/utils';

export interface WebhookNodeData extends Record<string, unknown> {
  kind: 'webhook';
  nodeId: string;
  label: string;
  config: WebhookNodeConfig;
  onEdit: (() => void) | null;
}

export type WebhookNodeType = Node<WebhookNodeData, 'webhook'>;

function shortEndpoint(endpoint?: string): string {
  if (!endpoint) return 'Endpoint pending';
  try {
    const u = new URL(endpoint);
    const last = u.pathname.split('/').filter(Boolean).pop() ?? '';
    return `${u.host}${last ? `/…/${last.slice(-4)}` : ''}`;
  } catch {
    return endpoint;
  }
}

function hostOnly(endpoint?: string): string {
  if (!endpoint) return 'pending';
  try {
    return new URL(endpoint).host;
  } catch {
    return endpoint;
  }
}

function WebhookNodeImpl({ data, selected }: NodeProps<WebhookNodeType>) {
  const { endpoint } = data.config;
  const configured = Boolean(endpoint);
  const full = shortEndpoint(endpoint);

  return (
    <div className="flex flex-col gap-2 group">
      <div
        className={cn(
          'relative w-24 aspect-square rounded-full border p-4',
          'flex flex-col items-center justify-center transition-all duration-150',
          'bg-sky-50/90 border-sky-100 shadow-sm'
        )}
        title={full}
      >
        {configured && (
          <span className="pointer-events-none absolute inset-0 rounded-full border border-sky-300 animate-ping opacity-40" />
        )}

        <LinkSimpleIcon className="size-6 text-sky-600" weight="bold" />
        <span className="mt-1 w-full truncate text-center text-xxs font-mono text-sky-700">
          {hostOnly(endpoint)}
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
        <LinkSimpleIcon className="h-3.5 w-3.5 shrink-0 text-sky-700" />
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

export default memo(WebhookNodeImpl);
