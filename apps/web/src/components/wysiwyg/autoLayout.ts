import dagre from '@dagrejs/dagre';
import type { Edge } from '@xyflow/react';

import type { NodePosition } from './useNodePositions';

// Fallback box sizes used only until React Flow has measured a node.
const FALLBACK_W = 240;
const FALLBACK_H = 220;

// Horizontal gap between a trigger and the agent it fires into, and the
// vertical gap between two triggers stacked against the same agent.
const TRIGGER_GAP_X = 80;
const TRIGGER_STACK_Y = 24;

interface LayoutNode {
  id: string;
  position: NodePosition;
  measured?: { width?: number; height?: number };
}

const widthOf = (n: LayoutNode) => n.measured?.width ?? FALLBACK_W;
const heightOf = (n: LayoutNode) => n.measured?.height ?? FALLBACK_H;

/**
 * Top-to-bottom auto layout for the canvas graph.
 *
 * Uses a "Proxy Bounding Box" strategy. We calculate the total space required
 * for an Agent AND its Triggers, pass that combined size to Dagre to prevent
 * overlaps, and then unpack the positions manually within that reserved space.
 */
export function layoutTopDown<N extends LayoutNode>(nodes: N[], edges: Edge[]): N[] {
  const triggerEdges = edges.filter((e) => e.targetHandle === 'trigger');
  const spineEdges = edges.filter((e) => e.targetHandle !== 'trigger');

  const triggerNodeIds = new Set(triggerEdges.map((e) => e.source));
  const spineNodes = nodes.filter((n) => !triggerNodeIds.has(n.id));

  // 1. Group triggers by their target agent
  const triggersByTarget = new Map<string, LayoutNode[]>();
  const byId = new Map(nodes.map((n) => [n.id, n]));

  for (const e of triggerEdges) {
    const src = byId.get(e.source);
    if (src) {
      const existing = triggersByTarget.get(e.target) || [];
      triggersByTarget.set(e.target, [...existing, src]);
    }
  }

  const g = new dagre.graphlib.Graph();
  g.setGraph({ rankdir: 'TB', nodesep: 60, ranksep: 110 });
  g.setDefaultEdgeLabel(() => ({}));

  // 2. Register nodes with Dagre using the Combined Bounding Box
  for (const n of spineNodes) {
    const triggers = triggersByTarget.get(n.id) || [];

    let combinedW = widthOf(n);
    let combinedH = heightOf(n);

    if (triggers.length > 0) {
      // Calculate the footprint needed for all stacked triggers
      const maxTriggerW = Math.max(...triggers.map(widthOf));
      const totalTriggerH =
        triggers.reduce((sum, t) => sum + heightOf(t), 0) + (triggers.length - 1) * TRIGGER_STACK_Y;

      // Expand the agent's footprint so Dagre reserves space on the left
      combinedW = maxTriggerW + TRIGGER_GAP_X + widthOf(n);
      combinedH = Math.max(combinedH, totalTriggerH);
    }

    g.setNode(n.id, { width: combinedW, height: combinedH });
  }

  // 3. Register spine edges
  for (const e of spineEdges) {
    if (g.hasNode(e.source) && g.hasNode(e.target)) {
      g.setEdge(e.source, e.target);
    }
  }

  dagre.layout(g);

  const next = new Map<string, NodePosition>();

  // 4. Unpack the Dagre layout and assign exact XY coordinates
  for (const n of spineNodes) {
    const p = g.node(n.id);
    const triggers = triggersByTarget.get(n.id) || [];

    // Dagre returns the CENTER of our bounding box. Get top-left corner:
    const boxLeft = p.x - p.width / 2;
    const boxTop = p.y - p.height / 2;

    if (triggers.length === 0) {
      // Standard node with no triggers, place normally
      next.set(n.id, { x: boxLeft, y: boxTop });
    } else {
      // Node has triggers. Unpack them within the reserved box.
      const maxTriggerW = Math.max(...triggers.map(widthOf));

      // Place the Agent on the far right of the reserved box
      next.set(n.id, {
        x: boxLeft + maxTriggerW + TRIGGER_GAP_X,
        y: boxTop,
      });

      // Stack the Triggers on the left side of the reserved box
      let currentY = boxTop;
      for (const t of triggers) {
        next.set(t.id, {
          x: boxLeft,
          y: currentY,
        });
        currentY += heightOf(t) + TRIGGER_STACK_Y;
      }
    }
  }

  // Apply the computed positions and return
  return nodes.map((n) => {
    const p = next.get(n.id);
    return p ? { ...n, position: p } : n;
  });
}
