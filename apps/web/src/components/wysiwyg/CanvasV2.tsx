'use client';

import { useCallback, useEffect, useRef } from 'react';
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  Controls,
  BackgroundVariant,
  useNodesState,
  useEdgesState,
  useNodesInitialized,
  useReactFlow,
  applyNodeChanges,
  type NodeChange,
  type Edge,
} from '@xyflow/react';
import { FlowEdge } from '@/canvas/ui/FlowEdge';
import { useAgencyLive, type AgencyLive } from '@/canvas/nodes/Agency/hooks/useAgencyLive';
import AgencyNodeV2, { type AgencyNodeV2Type } from './AgencyNodeV2';
import PermitNodeV2, { type PermitNodeV2Type } from './PermitNodeV2';
import LlmAgentNode, { type LlmAgentNodeType } from '@/components/nodes/LlmAgent/LlmAgentNode';
import StrategyAgentNode, {
  type StrategyAgentNodeType,
} from '@/components/nodes/StrategyAgent/StrategyAgentNode';
import McpServerNode, { type McpServerNodeType } from '@/components/nodes/McpServer/McpServerNode';
import CronNode, { type CronNodeType } from '@/components/nodes/Cron/CronNode';
import ManualNode, { type ManualNodeType } from '@/components/nodes/Manual/ManualNode';
import OracleNode, { type OracleNodeType } from '@/components/nodes/Oracle/OracleNode';
import WebhookNode, { type WebhookNodeType } from '@/components/nodes/Webhook/WebhookNode';
import { ExportPngButton } from './ExportPngButton'; // DEMO-ONLY: remove with the file
import { defaultPositionFor } from './useNodePositions';
import { layoutTopDown } from './autoLayout';
import type { AgencyLiveNode } from '@/server/queries/getAgencyLive';

type V2Node =
  | AgencyNodeV2Type
  | PermitNodeV2Type
  | LlmAgentNodeType
  | StrategyAgentNodeType
  | McpServerNodeType
  | CronNodeType
  | ManualNodeType
  | OracleNodeType
  | WebhookNodeType;

const nodeTypes = {
  'agency-v2': AgencyNodeV2,
  'permit-v2': PermitNodeV2,
  'llm-agent': LlmAgentNode,
  'strategy-agent': StrategyAgentNode,
  'mcp-server': McpServerNode,
  cron: CronNode,
  manual: ManualNode,
  oracle: OracleNode,
  webhook: WebhookNode,
};
const edgeTypes = { flow: FlowEdge };
const ONCHAIN_NODE_SLOTS = 2;

interface CanvasV2Props {
  agencyId: string;
  initialData?: AgencyLive;
  onAddPermit: () => void;
  onDeposit: () => void;
  onWithdraw: () => void;
  onEditPermit: (permit: AgencyLive['permits'][number]) => void;
  onEditNode: (node: AgencyLiveNode) => void;
}

export function CanvasV2(props: CanvasV2Props) {
  return (
    <ReactFlowProvider>
      <CanvasV2Inner {...props} />
    </ReactFlowProvider>
  );
}

function CanvasV2Inner({
  agencyId,
  initialData,
  onAddPermit,
  onDeposit,
  onWithdraw,
  onEditPermit,
  onEditNode,
}: CanvasV2Props) {
  const { data: live, isLoading } = useAgencyLive(
    agencyId,
    initialData ? { initialData } : undefined
  );

  const stableRef = useRef({
    onAddPermit,
    onDeposit,
    onWithdraw,
    onEditPermit,
    onEditNode,
  });

  stableRef.current = {
    onAddPermit,
    onDeposit,
    onWithdraw,
    onEditPermit,
    onEditNode,
  };

  const [nodes, setNodes] = useNodesState<V2Node>([]);
  const [edges, setEdges] = useEdgesState<Edge>([]);

  useEffect(() => {
    if (!live) return;
    const { onAddPermit, onDeposit, onWithdraw, onEditPermit, onEditNode } = stableRef.current;

    // 1. Build Edges
    const nextEdges: Edge[] = [
      // Agency -> Permits
      ...live.permits.map((p) => ({
        id: `auto-agency-${p.permitId}`,
        source: 'agency',
        target: `permit-${p.permitId}`,
        type: 'flow',
        selectable: false,
        deletable: false,
      })),

      // Dynamic Node Connections
      ...live.nodes.flatMap((n) => {
        const cfg = n.config as any;
        const isAgent = ['llm-agent', 'strategy-agent', 'mcp-server'].includes(n.kind);

        if (isAgent && cfg.permitId) {
          return [
            {
              id: `auto-permit-agent-${n.id}`,
              source: `permit-${cfg.permitId}`,
              target: `node-${n.id}`,
              sourceHandle: 'cap',
              targetHandle: 'cap',
              type: 'flow',
              selectable: false,
              deletable: false,
            },
          ];
        }
        if (!isAgent && cfg.agentNodeId) {
          return [
            {
              id: `auto-trigger-agent-${n.id}`,
              source: `node-${n.id}`,
              target: `node-${cfg.agentNodeId}`,
              targetHandle: 'trigger',
              type: 'flow',
              selectable: false,
              deletable: false,
            },
          ];
        }
        return [];
      }),
    ];

    setEdges(nextEdges);

    // 2. Build Nodes
    setNodes((currentNodes) => {
      const currentMap = new Map(currentNodes.map((n) => [n.id, n]));

      // Helper: Merges new data with existing React Flow state (like x/y coordinates)
      const preserveNode = (id: string, defaultPos: any, newData: any) => {
        const existing = currentMap.get(id);
        return {
          ...existing,
          ...newData,
          id,
          position: existing?.position || defaultPos,
        } as any;
      };

      // Construct UI Arrays
      const agencyNode = preserveNode('agency', defaultPositionFor('agency', 0), {
        type: 'agency-v2',
        deletable: false,
        data: { kind: 'agency', agencyId, onAddPermit, onDeposit, onWithdraw },
      });

      const permitNodes = live.permits.map((permit, i) =>
        preserveNode(
          `permit-${permit.permitId}`,
          defaultPositionFor(`permit-${permit.permitId}`, i + 1),
          {
            type: 'permit-v2',
            data: {
              kind: 'permit',
              permit,
              agencyId,
              ownerCapId: live.ownerCapId,
              onEdit: () => onEditPermit(permit),
            },
          }
        )
      );

      const actionNodes = live.nodes.map((n, i) => {
        const id = `node-${n.id}`;
        const slot = live.permits.length + ONCHAIN_NODE_SLOTS + i;
        const cfg = n.config as any;

        // Activation (provision wallet + issue cap) now lives in NodeConfigModal.
        // The node's switch reflects cap state and opens that modal to activate.
        return preserveNode(id, defaultPositionFor(id, slot), {
          type: n.kind,
          deletable: true,
          data: {
            kind: n.kind,
            nodeId: n.id,
            label: n.label,
            config: cfg,
            onEdit: () => onEditNode(n),
          },
        });
      });

      return [agencyNode, ...permitNodes, ...actionNodes];
    });

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live, agencyId]);

  const onNodesChange = useCallback(
    (changes: NodeChange<V2Node>[]) => {
      setNodes((nds) => applyNodeChanges(changes, nds));
    },
    [setNodes]
  );

  const nodesInitialized = useNodesInitialized();
  const { fitView } = useReactFlow();

  const layoutKey = nodes
    .map((n) => n.id)
    .sort()
    .join('|');
  const laidOutKeyRef = useRef('');

  useEffect(() => {
    laidOutKeyRef.current = '';
  }, [agencyId]);

  useEffect(() => {
    if (!nodesInitialized || nodes.length === 0) return;
    if (laidOutKeyRef.current === layoutKey) return;
    laidOutKeyRef.current = layoutKey;

    setNodes((nds) => layoutTopDown(nds, edges));
    requestAnimationFrame(() => fitView({ padding: 0.2, duration: 300 }));
  }, [nodesInitialized, layoutKey, edges, setNodes, fitView]);

  if (isLoading && !live) {
    return (
      <div className="flex h-full w-full items-center justify-center text-sm text-base-500">
        Loading agency…
      </div>
    );
  }

  if (!live) {
    return (
      <div className="flex h-full w-full items-center justify-center text-sm text-base-500">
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
      {/* DEMO-ONLY: remove with the file */}
      <ExportPngButton />
    </ReactFlow>
  );
}
