import { env } from '@/env';
import { makeFireQueue, type FireEvent, type Queue } from '@sigil/queue';

const globalForQueue = globalThis as unknown as { __fireQueue?: Queue<FireEvent> };

export function getFireQueue(): Queue<FireEvent> {
  if (globalForQueue.__fireQueue) return globalForQueue.__fireQueue;
  const q = makeFireQueue(env.REDIS_URL);
  globalForQueue.__fireQueue = q;
  return q;
}
