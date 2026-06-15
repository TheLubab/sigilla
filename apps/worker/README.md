# @sigil/worker

The agent runtime. A Bun process that consumes the `fire` BullMQ queue, runs
the agent tick under a per-agent Postgres advisory lock, and submits
PTB to Sui.

## What it does

```
                  ┌─ fire-queue worker      (BullMQ consumer → dispatch)
Bun process ──────┼─ cron reconciliation    (DB → Redis schedulers, every 30s)
                  ├─ oracle polling         (pyth price feed)
                  └─ HTTP /health
```

Producers (cron, manual, webhook, oracle) write `FireEvent`s into Redis; the
worker pulls them, narrows the run context, and dispatches by agent kind:

| `agency_nodes.kind`                          | Handler                     | Status                                             |
| -------------------------------------------- | --------------------------- | -------------------------------------------------- |
| `strategy-agent` (`dca`)                     | `handlers/strategyAgent.ts` | WIP                                                |
| `strategy-agent` (`grid-maker`, `rebalance`) | same                        | WIP                                                |
| `llm-agent`                                  | `handlers/llmAgent.ts`      | implemented (tools derived from `permit.policies`) |
| `mcp-server`                                 | —                           | not queue-driven                                   |

## Run loop (`handlers/dispatch.ts`)

For each job:

1. `withAgentLock(pool, agentNodeId, …)` — `pg_try_advisory_lock`. If held,
   throws `AgentBusyError` → BullMQ retries with backoff (10 attempts × 2s).
2. `loadRunContext(db, agentNodeId)` → `{agent, wallet, permit, permitCapId}`.
3. `startRun(db, …)` inserts a `runs` row (`status="running"`).
4. Handler runs; `assertPermitActive(ctx)` narrows nullables and checks
   `expiresAtMs`.
5. `completeRun` / `failRun` finalize the row. Errors re-throw so BullMQ
   marks the job failed.

## Schedulers

- **Cron** (`scheduler/cron.ts`): DB is source of truth. Every 30s, reads
  every `kind: "cron"` node, upserts a BullMQ Job Scheduler in Redis, and
  prunes schedulers whose backing node no longer exists.
- **Oracle** (`scheduler/oracles.ts`): polls Pyth (via Hermes,
  `scheduler/pyth.ts`) every 10s for the price pairs used by live oracle
  nodes wired to an *active* agent. Comparators (`above` / `below` /
  `crosses`) are **edge-triggered** — a job fires on the transition into the
  matched state, not every tick it stays true. Baselines are in-memory only,
  so a worker restart re-observes before it can fire (no replay).

## Singletons

`db.ts`, `queue.ts`, `sui.ts`, `custody.ts` — all mounted on `globalThis`
so `bun --watch` reloads don't leak pools/clients. `sui.ts` extends the
JSON-RPC client with `.$extend(sigil())`, exposing
`suiClient.sigil.call/.bcs/.events`.

## Environment

| Var                  | Required                     | Purpose                                 |
| -------------------- | ---------------------------- | --------------------------------------- |
| `DATABASE_URL`       | yes                          | Postgres (Drizzle + advisory lock pool) |
| `REDIS_URL`          | yes                          | BullMQ                                  |
| `CUSTODY_MASTER_KEY` | yes (64-char hex)            | decrypts hot-wallet private keys        |
| `SUI_NETWORK`        | default `testnet`            | fullnode + SDK package selection        |
| `WORKER_PORT`        | default `4100`               | health endpoint                         |
| `OPENROUTER_API_KEY` | only when an llm-agent fires | OpenRouter API (free-tier model routing) |
| `PYTH_HERMES_URL`    | default `https://hermes.pyth.network` | Pyth Hermes endpoint the oracle scheduler reads prices from |

## Commands

```bash
pnpm --filter @sigil/worker dev        # bun --watch
pnpm --filter @sigil/worker start      # production
pnpm --filter @sigil/worker typecheck
```

In docker-compose the service is named `worker`; `pnpm dev` brings it up
alongside `db`, `redis`, and `indexer`.

For debug

```bash
pnpm queue:studio
docker compose logs -f worker
```
