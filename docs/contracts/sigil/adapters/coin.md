# `coin_adapter`

Scoped coin withdrawals from an `Agency`. Returns `Coin<T>` to the caller
for use later in the PTB.

## Policy per coin type

- `per_tx_max` — max amount per single call.
- `windows: vector<Window>` — stacked rolling caps; all must pass.

## Owner functions

- `register(permit, owner_cap, ctx)` — create empty config.
- `set_policy<T>(permit, owner_cap, per_tx_max, windows_max, windows_reset_ms)`
  — spending windows are described by two parallel `vector<u64>`s; entry `i`
  is the cap and the rolling duration for window `i` (`reset_ms == 0` for a
  lifetime cap). Both vectors must have equal length.
- `remove_policy<T>(permit, owner_cap)`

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
| `EWindowLensMismatch` (4) | `set_policy` got `windows_max` / `windows_reset_ms` of differing length |

## Events

`AdapterRegistered`, `PolicySet`, `PolicyRemoved`, `CoinTaken`.

## Example

```move
// Owner: allow 50 USDC per call, 100/day, 500/week.
coin_adapter::set_policy<USDC>(
    &mut permit, &owner_cap, 50,
    vector[100, 500],
    vector[86_400_000, 604_800_000],
);
// Agent:
let c = coin_adapter::take<USDC>(&mut permit, &mut agency, &cap, 50, &clock, ctx);
```
