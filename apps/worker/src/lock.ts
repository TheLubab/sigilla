// Postgres advisory lock keyed by agentNodeId. Holds one pool connection
// for the lifetime of the run; the handler uses other connections for its work.
// If the lock isn't free, we throw — BullMQ retries with backoff, which is
// our "wait for the previous run of this agent to finish" mechanism.

type LockClient = {
	query: <T>(text: string, params?: unknown[]) => Promise<{ rows: T[] }>;
	release: () => void;
};

type LockPool = {
	connect: () => Promise<LockClient>;
};

export class AgentBusyError extends Error {
	constructor(agentNodeId: string) {
		super(`Agent ${agentNodeId} is already running; will retry`);
		this.name = "AgentBusyError";
	}
}

export async function withAgentLock<T>(
	pool: LockPool,
	agentNodeId: string,
	fn: () => Promise<T>,
): Promise<T> {
	const client = await pool.connect();
	try {
		const acquired = await client.query<{ got: boolean }>(
			`SELECT pg_try_advisory_lock(hashtextextended($1, 0)) AS got`,
			[agentNodeId],
		);
		if (!acquired.rows[0]?.got) throw new AgentBusyError(agentNodeId);
		try {
			return await fn();
		} finally {
			await client.query(`SELECT pg_advisory_unlock(hashtextextended($1, 0))`, [
				agentNodeId,
			]);
		}
	} finally {
		client.release();
	}
}
