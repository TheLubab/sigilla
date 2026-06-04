import express from "express";
import { createBullBoard } from "@bull-board/api";
import { BullMQAdapter } from "@bull-board/api/bullMQAdapter.js";
import { ExpressAdapter } from "@bull-board/express";

import { makeFireQueue } from "../src/fire";

const PORT = Number(process.env.QUEUE_STUDIO_PORT ?? 4002);
const REDIS_URL = process.env.REDIS_URL ?? "redis://localhost:6379";

const fire = makeFireQueue(REDIS_URL);

const adapter = new ExpressAdapter();
adapter.setBasePath("/");
createBullBoard({
	queues: [new BullMQAdapter(fire)],
	serverAdapter: adapter,
});

const app = express();
app.use("/", adapter.getRouter());
app.listen(PORT, () => {
	console.log(`🐂 Bull Board → http://localhost:${PORT}  (redis=${REDIS_URL})`);
});
