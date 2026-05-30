import { startMultiEventsListener } from "./listener";
import { registry } from "./handlers";
import { env } from "./_common/env";

// =========================================================================
// Lifecycle & abort management
// =========================================================================
const abortController = new AbortController();

async function runWithReconnect() {
	let backoff = 1000;
	while (!abortController.signal.aborted) {
		try {
			await startMultiEventsListener(registry, { signal: abortController.signal });
			backoff = 1000;
		} catch (error) {
			if (abortController.signal.aborted) return;
			console.error(
				"⚠️ Stream dropped, reconnecting:",
				error instanceof Error ? error.message : error,
			);
			await Bun.sleep(backoff);
			backoff = Math.min(backoff * 2, 30_000); // cap at 30s
		}
	}
}

const gracefulShutdown = async (signal: string) => {
	console.log(`\nReceived ${signal}. Draining the indexer...`);
	abortController.abort();
	server.stop();
	try {
		await runner; // wait for the in-flight checkpoint to finish
	} catch {
		// swallow — we're shutting down anyway
	}
	console.log("Indexer stopped successfully. Exiting.");
	process.exit(0);
};

process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));

// =========================================================================
// Bun health check server
// =========================================================================
const server = Bun.serve({
	port: env.PORT,
	fetch(request) {
		const url = new URL(request.url);
		if (url.pathname === "/health") {
			return new Response(
				JSON.stringify({
					status: "healthy",
					tracked_events: registry.size,
					timestamp: Date.now(),
				}),
				{ status: 200, headers: { "Content-Type": "application/json" } },
			);
		}
		return new Response("Not Found", { status: 404 });
	},
});
console.log(`🚀 Live health checks active at http://localhost:${server.port}/health`);

// =========================================================================
// Execution pipeline
// =========================================================================
if (registry.size === 0) {
	console.error("⚠️ No events registered. Stopping initialization.");
	process.exit(1);
}

const runner = runWithReconnect();
