# `deepbook_swap_adapter`

Scoped Deepbook v3 **permissionless swaps**. No `BalanceManager` required.
Funds flow Agency → Pool → Agency atomically.

## Policies

- **Per-pool**: `max_in_per_tx` (`0` = no per-pool cap).
- **Per-input-coin**: `per_tx_max` + stacked windows. Independent of
  `coin_adapter`'s budgets.
- **DEEP fee cap**: `max_deep_fee_per_tx`. DEEP is pulled from the agency,
  clamped to this cap and to available balance. Whitelisted pools tolerate
  a zero `Coin<DEEP>`.

## Owner functions

- `register(permit, owner_cap, max_deep_fee_per_tx, ctx)`
- `set_pool_policy(permit, owner_cap, pool_id, max_in_per_tx)`
- `remove_pool_policy(permit, owner_cap, pool_id)`
- `set_coin_budget<T>(permit, owner_cap, per_tx_max, windows_max, windows_reset_ms)`
  — spending windows are described by two parallel `vector<u64>`s of equal
  length; entry `i` is the cap and the rolling duration for window `i`
  (`reset_ms == 0` for a lifetime cap).
- `remove_coin_budget<T>(permit, owner_cap)`
- `set_max_deep_fee(permit, owner_cap, amount)`

## Agent functions

- `swap_base_to_quote<Base, Quote>(permit, agency, cap, pool, amount_in,
   min_quote_out, deep_budget, clock, ctx)`
- `swap_quote_to_base<Base, Quote>(...)` — mirror.

Proceeds (received quote, unfilled input, leftover DEEP) are deposited back
into the agency. Nothing is returned.

## Views

- `has_pool_policy(permit, pool_id) → bool`
- `pool_policy(permit, pool_id) → &PoolPolicy`
- `has_coin_budget<T>(permit) → bool`
- `coin_budget<T>(permit) → &CoinBudget`
- `max_deep_fee_per_tx(permit) → u64`

## Errors

| Code | When |
| --- | --- |
| `EPoolNotAllowed` (0) | Pool not in policy |
| `EOverPerTxIn` (1) | Amount > per-pool cap |
| `ENoCoinBudget` (2) | No budget for input coin |
| `EOverPerTxCoin` (3) | Amount > per-tx coin cap |
| `EOverCoinWindow` (4) | Coin window would overflow |
| `EOverDeepFee` (5) | `deep_budget` > `max_deep_fee_per_tx` |
| `ENoCoinBudgetToRemove` (6) | Remove called on missing budget |
| `ENoPoolPolicyToRemove` (7) | Remove called on missing pool |
| `EZeroAmount` (8) | `amount_in == 0` |
| `EWindowLensMismatch` (9) | `set_coin_budget` got `windows_max` / `windows_reset_ms` of differing length |

## Events

`AdapterRegistered`, `PoolPolicySet`, `PoolPolicyRemoved`,
`CoinBudgetSet`, `CoinBudgetRemoved`, `MaxDeepFeeSet`, `SwapExecuted`.

`SwapExecuted` carries pool, both coin types, direction, input, unfilled,
output, DEEP paid, and the requested `min_out` — the canonical activity-log
record for this adapter.
