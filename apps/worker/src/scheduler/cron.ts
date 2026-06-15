import { inArray } from "drizzle-orm";
import { agencyNodes, isAgentActive, type CronNodeConfig } from "@sigil/db";
import {
	cronSchedulerId,
	listCronSchedulerIds,
	removeCronSchedule,
	upsertCronSchedule,
	type FireEvent,
} from "@sigil/queue";
import { db } from "../db";
import { fireQueue } from "../queue";

const RECONCILE_INTERVAL_MS = 30_000;

const UNIT_MS: Record<CronNodeConfig["unit"], number> = {
	minute: 60_000,
	hour: 3_600_000,
	day: 86_400_000,
};

export async function reconcileCronSchedulers(): Promise<void> {
	const rows = await db.query.agencyNodes.findMany({
		where: { kind: "cron" },
		columns: { id: true, config: true },
	});

	// Resolve which target agents are active so we never schedule fires for
	// disabled agents (not yet activated, or revoked). When an agent flips
	// inactive its scheduler drops out of `desiredIds` below and gets removed.
	const targetIds = [
		...new Set(
			rows
				.map((r) => (r.config as CronNodeConfig).agentNodeId)
				.filter((id): id is string => !!id),
		),
	];
	const agentRows = targetIds.length
		? await db
				.select({ id: agencyNodes.id, config: agencyNodes.config })
				.from(agencyNodes)
				.where(inArray(agencyNodes.id, targetIds))
		: [];
	const activeAgents = new Set(
		agentRows.filter((a) => isAgentActive(a.config)).map((a) => a.id),
	);

	const desiredIds = new Set<string>();

	for (const row of rows) {
		const cfg = row.config as CronNodeConfig;
		if (!cfg.agentNodeId || !cfg.every || cfg.every <= 0) continue;
		if (!activeAgents.has(cfg.agentNodeId)) continue;

		const everyMs = cfg.every * UNIT_MS[cfg.unit ?? "minute"];
		const payload: FireEvent = {
			agentNodeId: cfg.agentNodeId,
			triggerNodeId: row.id,
			source: "cron",
			triggeredAt: new Date().toISOString(),
		};

		await upsertCronSchedule(fireQueue, row.id, everyMs, payload);
		desiredIds.add(cronSchedulerId(row.id));
	}

	// Drop schedulers whose backing cron node has been deleted or unwired.
	const existing = await listCronSchedulerIds(fireQueue);
	for (const id of existing) {
		if (desiredIds.has(id)) continue;
		const triggerNodeId = id.slice("cron:".length);
		await removeCronSchedule(fireQueue, triggerNodeId);
	}
}

export function startCronReconciliationLoop(): { stop: () => void } {
	let running = true;
	let timer: ReturnType<typeof setTimeout> | null = null;

	const tick = async (): Promise<void> => {
		if (!running) return;
		try {
			await reconcileCronSchedulers();
		} catch (err) {
			console.error("❌ Cron reconciliation failed", err);
		}
		if (running) timer = setTimeout(tick, RECONCILE_INTERVAL_MS);
	};

	void tick();

	return {
		stop: () => {
			running = false;
			if (timer) clearTimeout(timer);
		},
	};
}
