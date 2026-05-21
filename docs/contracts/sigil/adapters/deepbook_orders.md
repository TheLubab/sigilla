# `deepbook_orders_adapter`

Scoped Deepbook v3 **order-book** actions: limit, market, modify, cancel,
claim. Uses an external `BalanceManager` the owner controls.

## Setup model

1. Owner creates (or already owns) a `BalanceManager`. Funds DEEP and any
   trading coins into it directly.
2. Owner mints a `TradeCap` from the BM.
3. Owner calls `register(...)`, handing the `TradeCap` to the adapter. The
   adapter stores it; agents use it to mint per-tx `TradeProof`s.
4. Owner calls `unregister(...)` to get the `TradeCap` back, then revokes it
   on the BM directly if desired.

Settled funds and rebates land in the BM, **not** in the Agency.

## Per-pool policy

- `max_order_quantity`
- `price_min`, `price_max` (`price_max == 0` = no bound)
- `allowed_sides`: `0` both, `1` bid only, `2` ask only
- `require_post_only`: force `order_type == POST_ONLY`
- `require_pay_with_deep`: force `pay_with_deep = true`

## Global policy

- `max_open_orders` (`0` disables tracking). Counter is naive:
  incremented when `OrderInfo::order_inserted()`, decremented on cancel
  (saturating). `cancel_all_orders` leaves it stale — owner runs
  `reset_open_orders_count` to fix drift.

## Owner functions

- `register(permit, owner_cap, balance_manager, trade_cap, max_open_orders, ctx)`
- `unregister(permit, owner_cap) → TradeCap` — fails if any pool policy
  remains; remove them first.
- `set_pool_policy(...)`, `remove_pool_policy(...)`
- `set_max_open_orders(...)`, `reset_open_orders_count(...)`

## Agent functions

| Function | Notes |
| --- | --- |
| `place_limit_order<Base,Quote>` | Gated by full policy + counter |
| `place_market_order<Base,Quote>` | No price gates; counter untouched |
| `modify_order<Base,Quote>` | Gates `new_quantity` |
| `cancel_order` / `cancel_orders` | Counter `-1` / `-len` (saturating) |
| `cancel_live_order` / `cancel_live_orders` | Same; Deepbook no-ops on dead |
| `cancel_all_orders` | Counter left stale, see above |
| `withdraw_settled_amounts` | Pulls owed funds into the BM |
| `claim_rebates` | Pulls maker rebates into the BM |

All take `(permit, cap, pool, balance_manager, …, clock, ctx)`.

## Views

`balance_manager_id`, `has_pool_policy`, `pool_policy`, `max_open_orders`,
`open_orders`.

## Errors

| Code | When |
| --- | --- |
| `EBalanceManagerMismatch` (0) | BM passed ≠ registered BM |
| `EPoolNotAllowed` (1) | Pool not in policy |
| `EOverMaxQuantity` (2) | `quantity` > policy cap |
| `EPriceOutOfRange` (3) | Outside `[price_min, price_max]` |
| `ESideNotAllowed` (4) | Side mismatch |
| `EPostOnlyRequired` (5) | `require_post_only` violated |
| `EDeepRequired` (6) | `require_pay_with_deep` violated |
| `EOverMaxOpenOrders` (7) | Counter at cap |
| `ENoPoolPolicyToRemove` (8) | Remove with no entry |
| `EConfigNotEmpty` (9) | `unregister` with pools still set |

## Events

`AdapterRegistered`, `AdapterUnregistered`, `PoolPolicySet`,
`PoolPolicyRemoved`, `MaxOpenOrdersSet`, `OpenOrdersReset`,
`LimitOrderPlaced`, `MarketOrderPlaced`, `OrderModified`, `OrderCanceled`,
`OrdersCanceled`, `AllOrdersCanceled`, `SettledAmountsWithdrawn`,
`RebatesClaimed`.

## Out of scope

`stake`, `unstake`, `submit_proposal`, `vote`, flash loans, pool creation,
referrals, BalanceManager deposits/withdrawals. Owner uses Deepbook directly
for these.

## Limitations

- Agent-side flows aren't unit-tested (Deepbook's `Pool` has no
  test-only constructor); covered by integration tests against testnet
  when those land.
- Live orders survive `unregister` — cancel them first if you need a clean
  shutdown.
