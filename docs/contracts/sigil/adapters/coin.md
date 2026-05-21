# `coin_adapter`

Scoped coin withdrawals from an `Agency`. Returns `Coin<T>` to the caller
for use later in the PTB.

## Policy per coin type

- `per_tx_max` — max amount per single call.
- `windows: vector<Window>` — stacked rolling caps; all must pass.

## Owner functions

- `register(permit, owner_cap, ctx)` — create empty config.
- `set_policy<T>(permit, owner_cap, per_tx_max, windows)`
- `remove_policy<T>(permit, owner_cap)`
- `new_window(max, reset_ms) → Window` — re-export of `window::new`.

## Agent function

- `take<T>(permit, agency, cap, amount, clock, ctx) → Coin<T>`

Aborts if cap is revoked/expired, no policy exists for `T`, amount exceeds
`per_tx_max`, or any window would overflow.

## Views

- `has_policy<T>(permit) → bool`
- `policy<T>(permit) → &CoinPolicy`

## Errors

| Code | When |
| --- | --- |
| `ECoinNotAllowed` (0) | No policy for `T` |
| `EOverPerTx` (1) | Amount > `per_tx_max` |
| `EOverWindow` (2) | Window cap would be exceeded |
| `ENoPolicy` (3) | `remove_policy` with no entry |

## Events

`AdapterRegistered`, `PolicySet`, `PolicyRemoved`, `CoinTaken`.

## Example

```move
// Owner: allow 50 USDC per call, 100/day, 500/week.
coin_adapter::set_policy<USDC>(
    &mut permit, &owner_cap, 50,
    vector[
        coin_adapter::new_window(100, 86_400_000),
        coin_adapter::new_window(500, 604_800_000),
    ],
);
// Agent:
let c = coin_adapter::take<USDC>(&mut permit, &mut agency, &cap, 50, &clock, ctx);
```
