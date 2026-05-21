"use client";

import { getSmoothStepPath, type EdgeProps } from "@xyflow/react";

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

	const gradId = `flow-fade-${id}`;
	const maskId = `flow-mask-${id}`;

	return (
		<>
			<defs>
				{/* Gradient fades in from source, fades out toward target */}
				<linearGradient
					id={gradId}
					gradientUnits="userSpaceOnUse"
					x1={sourceX} y1={sourceY}
					x2={targetX} y2={targetY}
				>
					<stop offset="0%"   stopColor="white" stopOpacity={0} />
					<stop offset="8%"   stopColor="white" stopOpacity={1} />
					<stop offset="92%"  stopColor="white" stopOpacity={1} />
					<stop offset="100%" stopColor="white" stopOpacity={0} />
				</linearGradient>
				{/* Mask: stroke the path with the gradient — white = show, transparent = hide */}
				<mask id={maskId}>
					<path d={edgePath} stroke={`url(#${gradId})`} strokeWidth={8} fill="none" />
				</mask>
			</defs>

			{/* Wide invisible path for click/hover interaction */}
			<path d={edgePath} fill="none" strokeOpacity={0} strokeWidth={16} />

			{/* Visible animated dashed path, faded at both ends via mask */}
			<path
				id={id}
				d={edgePath}
				fill="none"
				mask={`url(#${maskId})`}
				className={selected ? "flow-edge flow-edge--selected" : "flow-edge"}
			/>
		</>
	);
}
