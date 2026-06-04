import IORedis, { type Redis } from "ioredis";

let cached: Redis | undefined;

export function makeRedis(url: string): Redis {
	if (cached) return cached;
	cached = new IORedis(url, { maxRetriesPerRequest: null });
	return cached;
}
