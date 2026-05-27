"use client";
import { useEffect, useRef } from "react";
import type { AppNode } from "@/canvas/registry";
import type { Edge } from "@xyflow/react";
import { saveCanvas } from "@/server/actions/save-canvas";

export function usePersistCanvas({
	canvasId,
	nodes,
	edges,
}: {
	canvasId: string | null;
	nodes: AppNode[];
	edges: Edge[];
}) {
	const lastSaved = useRef("");
	const firstRun = useRef(true);
	const latest = useRef({ nodes, edges });
	latest.current = { nodes, edges };

	const flush = () => {
		if (!canvasId) return;
		const sig = JSON.stringify(latest.current);
		if (sig === lastSaved.current) return;
		lastSaved.current = sig;
		console.log("SAVING...")
		saveCanvas(canvasId, latest.current);
	};

	useEffect(() => {
		if (firstRun.current) {
			firstRun.current = false;
			lastSaved.current = JSON.stringify({ nodes, edges }); // baseline
			return;
		}
		if (!canvasId) return;
		const timer = setTimeout(flush, 3000);
		return () => clearTimeout(timer);
	}, [nodes, edges, canvasId]);

	// flush on unmount + tab hide so debounced changes aren't lost
	useEffect(() => {
		const onHide = () => document.visibilityState === "hidden" && flush();
		document.addEventListener("visibilitychange", onHide);
		return () => {
			document.removeEventListener("visibilitychange", onHide);
			flush();
		};
	}, [canvasId]);
}
