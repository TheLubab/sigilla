'use client';

import { getSmoothStepPath, type EdgeProps } from '@xyflow/react';

export function FlowEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  selected,
}: EdgeProps) {
  const [edgePath] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    borderRadius: 12,
  });

  return (
    <>
      {/* Wide invisible path for click/hover interaction */}
      <path d={edgePath} fill="none" strokeOpacity={0} strokeWidth={16} />

      {/* Visible animated dashed path */}
      <path
        id={id}
        d={edgePath}
        fill="none"
        className={selected ? 'flow-edge flow-edge--selected' : 'flow-edge'}
      />
    </>
  );
}
