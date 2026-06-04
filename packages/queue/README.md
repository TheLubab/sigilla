This package is a thin abstraction over BullMQ: a single Redis-backed queue where every job means "fire this agent now."

```ts
producer (web API / worker loops)
│ enqueues a FireEvent
▼
Redis (BullMQ "fire" queue)
│
▼
consumer (the worker process)
│ calls dispatch(job) → handleStrategyAgent / handleLlmAgent
```

The 4 fire sources

┌─────────┬─────────────────────────────────────────────────────────────────────────────────────────────────────────┬──────────────────────────────────────────────────────────────────────────────────────┐
│ Source │ Who enqueues it │ When │
├─────────┼─────────────────────────────────────────────────────────────────────────────────────────────────────────┼──────────────────────────────────────────────────────────────────────────────────────┤
│ cron │ BullMQ's job scheduler itself, configured by the worker's cron reconciliation loop (upsertCronSchedule) │ Every N ms, forever, based on the user's Cron node config (every: 5, unit: 'minute') │
├─────────┼─────────────────────────────────────────────────────────────────────────────────────────────────────────┼──────────────────────────────────────────────────────────────────────────────────────┤
│ manual │ The web app, when a user clicks "Run once" on a Manual node │ One-shot, on demand │
├─────────┼─────────────────────────────────────────────────────────────────────────────────────────────────────────┼──────────────────────────────────────────────────────────────────────────────────────┤
│ webhook │ The route /api/webhooks/[triggerNodeId] when an external system POSTs │ One-shot, per HTTP request │
├─────────┼─────────────────────────────────────────────────────────────────────────────────────────────────────────┼──────────────────────────────────────────────────────────────────────────────────────┤
│ oracle │ The worker's startOraclePollingLoop when a price crosses a threshold │ One-shot, when condition met (poll-based, ~10s tick) │
└─────────┴─────────────────────────────────────────────────────────────────────────────────────────────────────────┴──────────────────────────────────────────────────────────────────────────────────────┘

- cron = the package's "set and forget" mode (its only built-in scheduler primitive).
- manual / webhook / oracle = "enqueue one job right now" — they all just call queue.add(FIRE_JOB_NAME, payload), no scheduler involved.
