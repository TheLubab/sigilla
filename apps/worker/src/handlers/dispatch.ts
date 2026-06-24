import { isAgentActive } from "@sigil/db";
import { UnrecoverableError, type FireEvent, type Job } from "@sigil/queue";
import { db, pool } from "../db";
import { loadRunContext, type RunContext } from "../context";
import { withAgentLock } from "../lock";
import { completeRun, failRun, startRun } from "../runs";
import { OnChainTxError } from "./errors";
import { handleStrategyAgent, type HandlerResult } from "./strategyAgent";
import { handleLlmAgent } from "./llmAgent";

export async function dispatch(job: Job<FireEvent>): Promise<void> {
	const event = job.data;
	console.log("🔥 FireEvent received", { jobId: job.id, ...event });

	await withAgentLock(pool, event.agentNodeId, async () => {
		const ctx = await loadRunContext(db, event.agentNodeId);

		// Final guard: a trigger may have slipped through (or the agent was
		// revoked after this job was enqueued). Skip cleanly rather than spend a
		// run failing on a dead/missing cap.
		if (!isAgentActive(ctx.agent.config)) {
			console.log("⏭️  Agent inactive — skipping fire", {
				jobId: job.id,
				agentNodeId: event.agentNodeId,
			});
			return;
		}

		const run = await startRun(db, event, job.id ?? null);
		try {
			const result = await runHandler(ctx);
			await completeRun(db, run.id, result.txDigest, result.summary);
		} catch (err) {
			await failRun(db, run.id, err);
			// On-chain failures are deterministic — don't retry. Everything else
			// (LLM blips, RPC hiccups before submission, AgentBusyError) re-throws
			// as a normal Error so BullMQ retries with backoff.
			if (err instanceof OnChainTxError) {
				throw new UnrecoverableError(err.message);
			}
			throw err;
		}
	});
}

async function runHandler(ctx: RunContext): Promise<HandlerResult> {
	switch (ctx.agent.kind) {
		case "strategy-agent":
			return await handleStrategyAgent(ctx);
		case "llm-agent":
			return await handleLlmAgent(ctx);
		case "mcp-server":
			throw new Error("MCP server agents are not consumed via the fire queue");
		case "cron":
		case "manual":
		case "oracle":
		case "webhook":
			throw new Error(`Cannot fire a ${ctx.agent.kind} node directly`);
	}
}
