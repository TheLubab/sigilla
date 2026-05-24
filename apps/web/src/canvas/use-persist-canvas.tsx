"use client";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { saveCanvas, createAgency } from "./actions";
import type { AppNode } from "@/canvas/registry";
import type { Edge } from "@xyflow/react";

// FIX: this is bad, need to be recoded
export function usePersistCanvas({
	canvasId,
	isNew,
	nodes,
	edges,
}: {
	canvasId: string | null;
	isNew: boolean;
	nodes: AppNode[];
	edges: Edge[];
}) {
	const router = useRouter();
	const idRef = useRef(canvasId);          // tracks the id once created
	const firstRun = useRef(true);           // skip the initial hydration render
	const creating = useRef(false);          // guard against double-create

	useEffect(() => {
		// don't save the seeded initial state
		if (firstRun.current) {
			firstRun.current = false;
			return;
		}

		const graph = { nodes, edges };
		const timer = setTimeout(async () => {
			if (!idRef.current && isNew) {
				if (creating.current) return;
				creating.current = true;
				const newId = await createAgency(graph);
				idRef.current = newId;
				router.replace(`/app/agency/${newId}`);   // URL becomes real
			} else if (idRef.current) {
				await saveCanvas(idRef.current, graph);
			}
		}, 800); // settle window

		return () => clearTimeout(timer);   // each change resets the debounce
	}, [nodes, edges, isNew, router]);
}
