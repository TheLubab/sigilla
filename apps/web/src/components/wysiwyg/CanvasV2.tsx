'use client';

import { useCallback, useEffect } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  BackgroundVariant,
  useNodesState,
  useEdgesState,
  applyNodeChanges,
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

export function CanvasV2({
  agencyId,
  initialData,
  onAddPermit,
  onDeposit,
  onWithdraw,
  onEditPermit,
}: {
  agencyId: string;
  initialData?: AgencyLive;
  onAddPermit: () => void;
  onDeposit: () => void;
  onWithdraw: () => void;
  onEditPermit: (permit: AgencyLive['permits'][number]) => void;
}) {
  const { data: live, isLoading } = useAgencyLive(
    agencyId,
    initialData ? { initialData } : undefined
  );

  const account = useCurrentAccount();
  const { positions, set: setPosition } = useNodePositions(account?.address, agencyId);

  // 1. Let React Flow manage the active state of nodes and edges
  const [nodes, setNodes] = useNodesState<V2Node>([]);
  const [edges, setEdges] = useEdgesState<Edge>([]);

  // 2. Sync on-chain data into React Flow's state
  useEffect(() => {
    if (!live) return;

    setNodes((currentNodes) => {
      // Create a map of existing nodes to preserve their internal React Flow state (dimensions, selection, live drag position)
      const currentNodesMap = new Map(currentNodes.map((n) => [n.id, n]));
      const nextNodes: V2Node[] = [];

      // Process Agency Node
      const agencyIdNode = 'agency';
      const existingAgency = currentNodesMap.get(agencyIdNode);
      nextNodes.push({
        ...existingAgency, // Spread existing to keep dimensions/selection
        id: agencyIdNode,
        type: 'agency-v2',
        // Fallback chain: Existing local state -> LocalStorage -> Default
        position: existingAgency?.position || positions.agency || defaultPositionFor('agency', 0),
        deletable: false,
        data: { kind: 'agency', agencyId, onAddPermit, onDeposit, onWithdraw },
      } as AgencyNodeV2Type);

      // Process Permit Nodes
      live.permits.forEach((permit, i) => {
        const nodeId = `permit-${permit.permitId}`;
        const existingNode = currentNodesMap.get(nodeId);

        nextNodes.push({
          ...existingNode,
          id: nodeId,
          type: 'permit-v2',
          position:
            existingNode?.position || positions[nodeId] || defaultPositionFor(nodeId, i + 1),
          data: {
            kind: 'permit',
            permit,
            agencyId,
            ownerCapId: live.ownerCapId,
            onEdit: () => onEditPermit(permit),
          },
        } as PermitNodeV2Type);
      });

      return nextNodes;
    });

    // Derive edges purely from the live data
    setEdges(
      live.permits.map((p) => ({
        id: `auto-agency-${p.permitId}`,
        source: 'agency',
        target: `permit-${p.permitId}`,
        type: 'flow',
        selectable: false,
        deletable: false,
      }))
    );
  }, [live, agencyId, onAddPermit, onDeposit, onWithdraw, onEditPermit, positions, setNodes, setEdges]);

  // 3. Handle changes properly
  const onNodesChange = useCallback(
    (changes: NodeChange<V2Node>[]) => {
      // First, apply all changes to the local state so React Flow functions correctly
      setNodes((nds) => applyNodeChanges(changes, nds));

      // Second, intercept drag completion to persist the new coordinates to localStorage
      changes.forEach((c) => {
        if (c.type === 'position' && c.dragging === false && c.position) {
          setPosition(c.id, c.position);
        }
      });
    },
    [setNodes, setPosition]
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
