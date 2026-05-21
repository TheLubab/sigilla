# Sigil

Sui-native delegation: hold assets in a shared `Agency`, hand out scoped
`Permit`s that let third parties (AI agents, services, co-signers) act on
those assets within rules **you** define.

## Mental model

```
Agency  ──┬──  AgencyOwnerCap   (you keep this; full authority)
          │
          └──  Permit  ──┬──  adapters (coin, deepbook_swap, deepbook_orders, …)
                         └──  PermitCap (you hand this to the agent)
```

- **Agency** holds coins and objects.
- **AgencyOwnerCap** is the only key to the agency; never share it.
- **Permit** attaches to an Agency. It carries adapter slots (policies) and
  a revocation list.
- **PermitCap** is a bearer cap given to the agent. It can do *only* what
  the adapters on its Permit allow.
- **Adapter** is a pluggable policy module. Each adapter wraps a specific
  surface (raw coin withdrawals, Deepbook swaps, …) with owner-defined
  limits.

Revoke any `PermitCap` at any time; set an expiry on the `Permit`; or
unregister an adapter to kill a whole class of actions at once.

## Modules

| Module | Purpose |
| --- | --- |
| [`agency`](./agency.md) | Holds assets, gates withdrawals |
| [`permit`](./permit.md) | Per-agent policy container + revocation |
| [`window`](./window.md) | Reusable rolling spending window |
| [`coin_adapter`](./adapters/coin.md) | Scoped coin withdrawals |
| [`deepbook_swap_adapter`](./adapters/deepbook_swap.md) | Scoped Deepbook v3 swaps |
| [`deepbook_orders_adapter`](./adapters/deepbook_orders.md) | Scoped Deepbook v3 order book |