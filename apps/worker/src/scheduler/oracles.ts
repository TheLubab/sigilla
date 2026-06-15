import { inArray } from "drizzle-orm";
import { agencyNodes, isAgentActive, type OracleNodeConfig } from "@sigil/db";
import { FIRE_JOB_NAME, type FireEvent } from "@sigil/queue";
import { db } from "../db";
import { fireQueue } from "../queue";
import { fetchPythPrices, type OraclePair } from "./pyth";

const POLL_INTERVAL_MS = 10_000;

// Last observed price per trigger node, used to make the comparators
// edge-triggered (see `shouldFire`). In-memory only: on restart we re-observe a
// baseline before firing, so a worker bounce can't replay an already-true
// condition as a fresh trigger.
const lastPrices = new Map<string, number>();

// Edge-triggered evaluation: we fire on the transition into the matched state,
// not on every poll while it stays true. `prev === undefined` means we have no
// baseline yet (first sight / restart) — record it, don't fire.
function shouldFire(
	comparator: OracleNodeConfig["comparator"],
	threshold: number,
	prev: number | undefined,
	price: number,
): boolean {
	if (prev === undefined) return false;
	switch (comparator) {
		case "above":
			return prev <= threshold && price > threshold;
		case "below":
			return prev >= threshold && price < threshold;
		case "crosses": {
			const a = Math.sign(prev - threshold);
			const b = Math.sign(price - threshold);
			return a !== 0 && b !== 0 && a !== b;
		}
	}
}

async function pollOracles(): Promise<void> {
	const rows = await db.query.agencyNodes.findMany({
		where: { kind: "oracle" },
		columns: { id: true, config: true },
	});
	if (rows.length === 0) {
		lastPrices.clear();
		return;
	}

	// Only consider oracles wired to an *active* agent — mirrors the cron
	// scheduler so we never fetch/fire for disabled (un-issued or revoked)
	// agents.
	const targetIds = [
		...new Set(
			rows
				.map((r) => (r.config as OracleNodeConfig).agentNodeId)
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

	const live = rows.filter((r) => {
		const cfg = r.config as OracleNodeConfig;
		return !!cfg.agentNodeId && activeAgents.has(cfg.agentNodeId);
	});

	// Drop stale baseline state for oracles that are gone or no longer live.
	const liveIds = new Set(live.map((r) => r.id));
	for (const id of lastPrices.keys()) {
		if (!liveIds.has(id)) lastPrices.delete(id);
	}
	if (live.length === 0) return;

	const pairs = [
		...new Set(live.map((r) => (r.config as OracleNodeConfig).pair)),
	] as OraclePair[];
	const prices = await fetchPythPrices(pairs);

	for (const row of live) {
		const cfg = row.config as OracleNodeConfig;
		const price = prices.get(cfg.pair);
		if (price === undefined) continue; // feed missing this round — skip

		const prev = lastPrices.get(row.id);
		const fire = shouldFire(cfg.comparator, cfg.threshold, prev, price);
		lastPrices.set(row.id, price);
		if (!fire) continue;

		console.log(
			`📈 [oracle] ${cfg.pair} ${cfg.comparator} ${cfg.threshold} matched at ${price} — firing`,
		);
		const payload: FireEvent = {
			agentNodeId: cfg.agentNodeId!,
			triggerNodeId: row.id,
			source: "oracle",
			triggeredAt: new Date().toISOString(),
		};
		await fireQueue.add(FIRE_JOB_NAME, payload);
	}
}

export function startOraclePollingLoop(): { stop: () => void } {
	let running = true;
	let timer: ReturnType<typeof setTimeout> | null = null;

	const tick = async (): Promise<void> => {
		if (!running) return;
		try {
			await pollOracles();
		} catch (err) {
			console.error("❌ Oracle polling failed", err);
		}
		if (running) timer = setTimeout(tick, POLL_INTERVAL_MS);
	};

	void tick();

	return {
		stop: () => {
			running = false;
			if (timer) clearTimeout(timer);
		},
	};
}
