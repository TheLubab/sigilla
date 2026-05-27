"use server";
import type { AppNode } from "@/canvas/registry";
import { requireSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { agencyCanvases } from "@sigil/db";
import type { Edge } from "@xyflow/react";

export async function createCanvas(graph: {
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
