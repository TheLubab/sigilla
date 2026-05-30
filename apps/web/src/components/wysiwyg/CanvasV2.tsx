'use client';

import { useCallback, useMemo, useState } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  BackgroundVariant,
  type NodeChange,
  type Edge,
} from '@xyflow/react';
import { useCurrentAccount } from '@mysten/dapp-kit-react';

import { FlowEdge } from '@/canvas/ui/FlowEdge';
import { useAgencyLive, type AgencyLive } from '@/canvas/nodes/Agency/hooks/useAgencyLive';
import AgencyNodeV2, { type AgencyNodeV2Type } from './AgencyNodeV2';
import PermitNodeV2, { type PermitNodeV2Type } from './PermitNodeV2';
import { defaultPositionFor, useNodePositions } from './useNodePositions';

type V2Node = AgencyNodeV2Type | PermitNodeV2Type;
const nodeTypes = { 'agency-v2': AgencyNodeV2, 'permit-v2': PermitNodeV2 };
const edgeTypes = { flow: FlowEdge };

/**
 * WYSIWYG canvas: every node on screen mirrors an on-chain object. No
 * draft, no publish, no store. Reads `useAgencyLive(agencyId)` and
 * renders one Agency + N Permit nodes. Positions are localStorage-only.
 */
export function CanvasV2({
  agencyId,
  initialData,
  onAddPermit,
  onDeposit,
  onWithdraw,
}: {
  agencyId: string;
  initialData?: AgencyLive;
  onAddPermit: () => void;
  onDeposit: () => void;
  onWithdraw: () => void;
}) {
  const { data: live, isLoading } = useAgencyLive(
    agencyId,
    initialData ? { initialData } : undefined
  );
  const account = useCurrentAccount();
  const { positions, set: setPosition } = useNodePositions(account?.address, agencyId);

  // Local position overrides during drag — React Flow needs to mutate them
  // in place via applyNodeChanges; we persist on commit (`dragging === false`).
  const [draftPositions, setDraftPositions] = useState<Record<string, { x: number; y: number }>>(
    {}
  );

  const nodes: V2Node[] = useMemo(() => {
    if (!live) return [];
    const list: V2Node[] = [];
    list.push({
      id: 'agency',
      type: 'agency-v2',
      position: draftPositions.agency ?? positions.agency ?? defaultPositionFor('agency', 0),
      deletable: false,
      data: { kind: 'agency', agencyId, onAddPermit, onDeposit, onWithdraw },
    });
    live.permits.forEach((permit, i) => {
      const nodeId = `permit-${permit.permitId}`;
      list.push({
        id: nodeId,
        type: 'permit-v2',
        position: draftPositions[nodeId] ?? positions[nodeId] ?? defaultPositionFor(nodeId, i),
        data: {
          kind: 'permit',
          permit,
          agencyId,
          ownerCapId: live.ownerCapId,
        },
      });
    });
    return list;
  }, [live, positions, draftPositions, agencyId, onAddPermit]);

  const edges: Edge[] = useMemo(() => {
    if (!live) return [];
    return live.permits.map((p) => ({
      id: `auto-agency-${p.permitId}`,
      source: 'agency',
      target: `permit-${p.permitId}`,
      type: 'flow',
      selectable: false,
      deletable: false,
    }));
  }, [live]);

  const onNodesChange = useCallback(
    (changes: NodeChange<V2Node>[]) => {
      // Only act on position changes — selection/dimension events must not
      // update draftPositions or they create an infinite render loop.
      let any = false;
      for (const c of changes) {
        if (c.type === 'position' && c.position) {
          any = true;
          if (c.dragging === false) setPosition(c.id, c.position);
        }
      }
      if (!any) return;
      setDraftPositions((prev) => {
        const next = { ...prev };
        for (const c of changes) {
          if (c.type === 'position' && c.position) next[c.id] = c.position;
        }
        return next;
      });
    },
    [setPosition]
  );

  if (isLoading && !live) {
    return (
      <div className="flex h-full w-full items-center justify-center text-sm text-muted">
        Loading agency…
      </div>
    );
  }

  if (!live) {
    return (
      <div className="flex h-full w-full items-center justify-center text-sm text-muted">
        Indexer hasn't seen this agency yet. Refreshing…
      </div>
    );
  }

  return (
    <ReactFlow<V2Node>
      nodes={nodes}
      edges={edges}
      onNodesChange={onNodesChange}
      defaultEdgeOptions={{ type: 'flow' }}
      edgeTypes={edgeTypes}
      nodeTypes={nodeTypes}
      fitView
    >
      <Background color="gray" gap={25} variant={BackgroundVariant.Dots} />
      <Controls position="bottom-right" showInteractive={true} />
    </ReactFlow>
  );
}
