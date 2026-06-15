import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getFireQueue } from "@/lib/queue";
import { FIRE_JOB_NAME, type FireEvent } from "@sigil/queue";

export async function POST(
	_request: Request,
	{ params }: { params: Promise<{ triggerNodeId: string }> },
) {
	const { triggerNodeId } = await params;

	const trigger = await db.query.agencyNodes.findFirst({
		where: { id: triggerNodeId, kind: "webhook" },
		columns: { id: true, config: true },
	});
	if (!trigger) return NextResponse.json({ error: "not_found" }, { status: 404 });

	const cfg = trigger.config as { agentNodeId?: string };
	if (!cfg.agentNodeId) {
		return NextResponse.json({ error: "trigger_not_wired" }, { status: 409 });
	}

	const event: FireEvent = {
		agentNodeId: cfg.agentNodeId,
		triggerNodeId,
		source: "webhook",
		triggeredAt: new Date().toISOString(),
	};
	await getFireQueue().add(FIRE_JOB_NAME, event);

	return NextResponse.json({ enqueued: true });
}
