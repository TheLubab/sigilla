import { Queue, Worker, type Job, type Processor } from "bullmq";
import { makeRedis } from "./connection";

export type FireSource = "cron" | "manual" | "webhook" | "oracle";

export type FireEvent = {
	agentNodeId: string;
	triggerNodeId: string;
	source: FireSource;
	triggeredAt: string;
};

export const FIRE_QUEUE_NAME = "fire";
export const FIRE_JOB_NAME = "fire";

export function makeFireQueue(redisUrl: string): Queue<FireEvent> {
	return new Queue<FireEvent>(FIRE_QUEUE_NAME, {
		connection: makeRedis(redisUrl),
		// Retries cover two cases: transient errors, and the per-agent advisory
		// lock being held (the AgentBusyError thrown by withAgentLock).
		defaultJobOptions: {
			attempts: 10,
			backoff: { type: "fixed", delay: 2000 },
		},
	});
}

export function makeFireWorker(
	redisUrl: string,
	handler: Processor<FireEvent>,
): Worker<FireEvent> {
	return new Worker<FireEvent>(FIRE_QUEUE_NAME, handler, {
		connection: makeRedis(redisUrl),
	});
}

export type { Job, Queue, Worker };
