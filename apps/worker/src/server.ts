import { makeFireWorker } from "@sigil/queue";
import { dispatch } from "./handlers/dispatch";
import { env } from "./env";
import { startCronReconciliationLoop } from "./scheduler/cron";
import { startOraclePollingLoop } from "./scheduler/oracles";

const worker = makeFireWorker(env.REDIS_URL, dispatch);

worker.on("ready", () => {
  console.log("✅ Worker connected to Redis, waiting for jobs.");
});

worker.on("failed", (job, err) => {
  console.error("❌ Job failed", { jobId: job?.id, error: err.message });
});

const cronLoop = startCronReconciliationLoop();
console.log("⏰ Cron reconciliation loop started.");

const oracleLoop = startOraclePollingLoop();
console.log("📊 Oracle polling loop started.");

const server = Bun.serve({
  port: env.WORKER_PORT,
  fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/health") {
      return Response.json({ status: "healthy", timestamp: Date.now() });
    }
    return new Response("Not Found", { status: 404 });
  },
});

console.log(`🚀 Worker health check at http://localhost:${server.port}/health`);

const gracefulShutdown = async (signal: string): Promise<void> => {
  console.log(`\nReceived ${signal}. Draining the worker...`);
  cronLoop.stop();
  oracleLoop.stop();
  await worker.close();
  server.stop();
  console.log("Worker stopped successfully. Exiting.");
  process.exit(0);
};

process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
