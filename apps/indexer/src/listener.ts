import type { BcsType } from "@mysten/sui/bcs";
import { client } from "./_common/client";
import { loadCursor, saveCursor } from "./cursor";

export interface EventCtx {
	eventType: string;
	sender: string;
	txDigest: string;
	eventIndex: number;
	checkpoint: bigint;
	timestampMs: bigint;
}

export interface EventConfig<T = any> {
	struct: BcsType<any, T>;
	onEvent: (parsed: T, ctx: EventCtx) => void | Promise<void>;
}

export class EventRegistry {
	private configs = new Map<string, EventConfig>();
	set<T>(eventType: string, config: EventConfig<T>) {
		this.configs.set(eventType, config as EventConfig);
		return this;
	}
	get(eventType: string) { return this.configs.get(eventType); }
	get size() { return this.configs.size; }
}


type Response =
	Awaited<ReturnType<typeof client.ledgerService.getCheckpoint>> extends {
		response: infer Res
	}
	? Res
	: never


const processCheckpoint = async (response: Response, registry: EventRegistry): Promise<void> => {
	const checkpoint = response.checkpoint;
	if (!checkpoint?.transactions?.length) return;

	const seq = checkpoint.sequenceNumber ?? 0n;
	// Checkpoint timestamp comes as { seconds: bigint, nanos: number } from
	// google.protobuf.Timestamp.
	const ts = checkpoint.summary?.timestamp;
	const timestampMs = ts
		? BigInt(ts.seconds ?? 0n) * 1000n + BigInt(Math.floor((ts.nanos ?? 0) / 1_000_000))
		: 0n;

	for (const transaction of checkpoint.transactions) {
		const events = transaction.events?.events;
		if (!events?.length) continue;
		const txDigest = transaction.digest ?? "";
		for (let i = 0; i < events.length; i++) {
			const event = events[i]!;
			if (!event.eventType || !event.contents?.value) continue;
			const config = registry.get(event.eventType);
			if (!config) continue;
			try {
				const parsed = config.struct.parse(event.contents.value);
				await config.onEvent(parsed, {
					eventType: event.eventType,
					sender: event.sender ?? "",
					txDigest,
					eventIndex: i,
					checkpoint: seq,
					timestampMs,
				});
			} catch (error) {
				console.error(`❌ Failed to handle event [${event.eventType}]:`, error);
			}
		}
	}
};

export const startMultiEventsListener = async (
	registry: EventRegistry,
	options?: { signal?: AbortSignal },
) => {
	const signal = options?.signal;
	console.log(`📡 Polling checkpoints. Tracking ${registry.size} events...`);

	let cursor = await loadCursor();

	// Cold start: begin at current tip rather than replaying all of history.
	if (cursor === null) {
		const { response } = await client.ledgerService.getServiceInfo({});
		if (!response.checkpointHeight) return;
		cursor = BigInt(response.checkpointHeight);
		await saveCursor(cursor);
		console.log(`Starting from tip checkpoint ${cursor}`);
	}

	const IDLE_MS = 250; // wait when caught up to tip

	while (!signal?.aborted) {
		// Find the current tip.
		const { response: info } = await client.ledgerService.getServiceInfo({});
		if (!info.checkpointHeight || !cursor) continue;
		const tip = BigInt(info.checkpointHeight);

		if (cursor >= tip) {
			await Bun.sleep(IDLE_MS);
			continue;
		}

		// Drain from cursor+1 up to tip, one checkpoint at a time.
		for (let seq: bigint = cursor + 1n; seq <= tip; seq++) {
			if (signal?.aborted) return;

			const { response: cp } = await client.ledgerService.getCheckpoint({
				checkpointId: { oneofKind: "sequenceNumber", sequenceNumber: seq },
				readMask: { paths: [
					"sequence_number",
					"summary.timestamp",
					"transactions.digest",
					"transactions.events",
				] },
			});

			await processCheckpoint(cp, registry);
			await saveCursor(seq); // advance only after successful processing
			cursor = seq;
		}
	}
};
