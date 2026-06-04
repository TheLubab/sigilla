import type { Queue } from "bullmq";
import { FIRE_JOB_NAME, type FireEvent } from "./fire";

export function cronSchedulerId(triggerNodeId: string): string {
	return `cron:${triggerNodeId}`;
}

export async function upsertCronSchedule(
	queue: Queue<FireEvent>,
	triggerNodeId: string,
	everyMs: number,
	payload: FireEvent,
): Promise<void> {
	await queue.upsertJobScheduler(
		cronSchedulerId(triggerNodeId),
		{ every: everyMs },
		{ name: FIRE_JOB_NAME, data: payload },
	);
}

export async function removeCronSchedule(
	queue: Queue<FireEvent>,
	triggerNodeId: string,
): Promise<void> {
	await queue.removeJobScheduler(cronSchedulerId(triggerNodeId));
}

export async function listCronSchedulerIds(queue: Queue<FireEvent>): Promise<string[]> {
	const schedulers = await queue.getJobSchedulers();
	return schedulers
		.map((s) => s.key)
		.filter((key): key is string => typeof key === "string" && key.startsWith("cron:"));
}
