'use client';
import { memo } from 'react';
import { type Node, Position, type NodeProps } from '@xyflow/react';
import { PencilSimpleIcon, StackSimpleIcon } from '@phosphor-icons/react/dist/ssr';
import Image from 'next/image';
import bg from '@/assets/images/bg5.jpg';
import { LabeledHandle } from '@/canvas/ui/shared/LabeledHandle';
import { AgentGasBadge } from '@/canvas/ui/shared/AgentGasBadge';
import type { McpServerNodeConfig } from '@sigil/db';
import { cn } from '@/lib/utils';

export interface McpServerNodeData extends Record<string, unknown> {
  kind: 'mcp-server';
  nodeId: string;
  label: string;
  config: McpServerNodeConfig;
  onEdit: (() => void) | null;
}
export type McpServerNodeType = Node<McpServerNodeData, 'mcp-server'>;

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

// Folder-tab panel: tab top-left, concave fillet, rounded body. Coords are px
// in the 240×176 card box — the single knob to tweak the silhouette.
const PANEL_CLIP =
  'path("M 0 56 Q 0 40 16 40 L 136 40 Q 150 40 150 54 L 150 60 Q 150 78 168 78 L 220 78 Q 240 78 240 98 L 240 156 Q 240 176 220 176 L 20 176 Q 0 176 0 156 Z")';

function McpServerNodeImpl({ data, selected }: NodeProps<McpServerNodeType>) {
  const deployed = data.config.capIssued;
  const endpoint = shortEndpoint(data.config.endpoint);

  return (
    <>
      <div
        className={cn(
          'overflow-hidden group relative aspect-golden w-60 rounded-3xl border border-base-900/10 shadow-xl transition-all duration-150'
        )}
        title={data.label}
      >
        <Image
          alt=""
          src={bg}
          placeholder="blur"
          fill
          sizes="240px"
          className="object-cover hue-rotate-[270deg]"
        />

        <div
          className="absolute right-3 top-3 flex items-center gap-1 text-white"
          style={{ textShadow: '0 1px 3px rgba(0,0,0,0.55)' }}
        >
          <span className="font-mono text-xxs font-semibold tracking-wider">MCP SERVER</span>
          <StackSimpleIcon className="size-5" />
        </div>

        <div
          className="absolute left-3 top-3 flex items-center gap-1 text-white"
          style={{ textShadow: '0 1px 3px rgba(0,0,0,0.55)' }}
        >
          <span
            className={cn(
              'size-2 rounded-full',
              deployed ? 'bg-primary-400 animate-pulse' : 'bg-slate-300'
            )}
          />
          <span className="text-xxs text-node-muted">{deployed ? 'Active' : 'Inactive'}</span>
        </div>

        <div
          className="absolute inset-0 bg-base-50"
          style={{ clipPath: PANEL_CLIP, filter: 'drop-shadow(0 3px 8px rgba(0,0,0,0.18))' }}
        />

        <div className="absolute inset-0">
          <div className="absolute left-0 top-10 max-w-33 p-3">
            <div className="truncate text-sm font-semibold leading-tight text-base-800">
              {data.label}
            </div>
            <div className="truncate font-mono text-xxs text-node-muted">{endpoint}</div>
          </div>

          <div className="absolute inset-x-3 bottom-3 flex items-end justify-between">
            <AgentGasBadge address={data.config.hotWalletAddress} />
            {data.onEdit && (
              <button
                type="button"
                onClick={data.onEdit}
                aria-label="Edit MCP server"
                className="ml-auto cursor-pointer rounded p-0.5 text-node-muted opacity-0 transition-all hover:text-base-700 group-hover:opacity-100"
              >
                <PencilSimpleIcon className="size-3.5" weight="bold" />
              </button>
            )}
          </div>
        </div>
      </div>

      <LabeledHandle type="target" id="cap" position={Position.Top} label="cap" />
    </>
  );
}

export default memo(McpServerNodeImpl);
