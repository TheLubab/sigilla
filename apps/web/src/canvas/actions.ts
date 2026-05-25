"use server";
import type { AppNode } from "@/canvas/registry";
import { requireSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { agencyCanvases } from "@sigil/db";
import type { Edge } from "@xyflow/react";
import { and, eq } from "drizzle-orm";

export async function saveCanvas(
	id: string,
	graph: { nodes: AppNode[]; edges: Edge[] },
) {
	const user = await requireSession();
	await db
		.update(agencyCanvases)
		.set({ graph, updatedAt: new Date() })
		.where(and(eq(agencyCanvases.id, id), eq(agencyCanvases.userId, user.id)));
}

export async function createAgency(graph: {
	nodes: AppNode[];
	edges: Edge[];
	name?: string;
}) {
	const user = await requireSession();
	const [row] = await db
		.insert(agencyCanvases)
		.values({ userId: user.id, name: graph.name || "Untitled Agency", graph })
		.returning();
	return row!.id;
}
