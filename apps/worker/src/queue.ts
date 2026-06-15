import { makeFireQueue, type FireEvent, type Queue } from "@sigil/queue";
import { env } from "./env";

const globalForQueue = globalThis as unknown as { __workerFireQueue?: Queue<FireEvent> };

export const fireQueue: Queue<FireEvent> = globalForQueue.__workerFireQueue ??
	makeFireQueue(env.REDIS_URL);

globalForQueue.__workerFireQueue = fireQueue;
