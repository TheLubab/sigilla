"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export interface NodePosition {
	x: number;
	y: number;
}

export type PositionMap = Record<string, NodePosition>;

const LS_KEY = (walletAddress: string | undefined, agencyId: string) =>
	`sigil:positions:${walletAddress ?? "anon"}:${agencyId}`;

/**
 * Persists React Flow node positions in localStorage keyed by the
 * connected wallet + agency id. Multi-device users get the default
 * layout on a fresh device; that's acceptable for v1.
 */
export function useNodePositions(walletAddress: string | undefined, agencyId: string) {
	const key = LS_KEY(walletAddress, agencyId);
	const [positions, setPositions] = useState<PositionMap>({});
	const hydratedRef = useRef(false);

	useEffect(() => {
		try {
			const raw = window.localStorage.getItem(key);
			setPositions(raw ? (JSON.parse(raw) as PositionMap) : {});
		} catch {
			setPositions({});
		}
		hydratedRef.current = true;
	}, [key]);

	const set = useCallback(
		(nodeId: string, pos: NodePosition) => {
			setPositions((prev) => {
				const next = { ...prev, [nodeId]: pos };
				if (hydratedRef.current) {
					try {
						window.localStorage.setItem(key, JSON.stringify(next));
					} catch {}
				}
				return next;
			});
		},
		[key],
	);

	return { positions, set };
}

/** Default deterministic layout: Agency centered up top, permits in a row below. */
export function defaultPositionFor(nodeId: string, permitIndex: number): NodePosition {
	if (nodeId === "agency") return { x: 0, y: 0 };
	const PERMIT_W = 220;
	const ROW_Y = 320;
	return { x: -((PERMIT_W / 2) * 3) + permitIndex * PERMIT_W, y: ROW_Y };
}
