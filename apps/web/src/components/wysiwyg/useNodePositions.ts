export interface NodePosition {
	x: number;
	y: number;
}

/**
 * Provisional position a node is mounted at before auto-layout runs. Once
 * React Flow has measured the freshly-mounted node, `layoutTopDown` repositions
 * everything via dagre, so these coordinates are only ever seen for a frame.
 * Positions are not persisted — a reload always re-runs auto-layout.
 */
export function defaultPositionFor(nodeId: string, permitIndex: number): NodePosition {
	if (nodeId === "agency") return { x: 0, y: 0 };
	const PERMIT_W = 220;
	const ROW_Y = 320;
	return { x: -((PERMIT_W / 2) * 3) + permitIndex * PERMIT_W, y: ROW_Y };
}
