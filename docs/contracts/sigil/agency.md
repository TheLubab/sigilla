# `agency`

A shared object that holds an owner's coins and objects. Only the
`AgencyOwnerCap` holder can withdraw directly; adapters can withdraw under
scoped policies through a `Permit`.

## Types

| Type | What it is |
| --- | --- |
| `Agency` | Shared object. `balances: Bag`, `objects: ObjectBag`. |
| `AgencyOwnerCap` | Owned cap. One per agency, full authority. |

## Functions

### Construction

- `new(ctx) → (Agency, AgencyOwnerCap)` — caller shares the `Agency`.
- `new_and_share(ctx)` — convenience entry: shares the agency and sends the
  cap to `ctx.sender()`.

### Deposits (permissionless)

- `deposit_coin<T>(agency, coin: Coin<T>)`
- `deposit_object<T: key + store>(agency, obj: T)`

### Withdrawals (owner only)

- `withdraw_coin_as_owner<T>(agency, cap, amount, ctx) → Coin<T>`
- `withdraw_object_as_owner<T>(agency, cap, id) → T`

### Adapter hooks (`public(package)`)

- `take_coin<T>(agency, amount, ctx) → Coin<T>`
- `take_object<T>(agency, id) → T`

### Views

- `balance<T>(agency) → u64`
- `has_object(agency, id) → bool`

## Errors

| Code | When |
| --- | --- |
| `ENotOwner` (0) | `AgencyOwnerCap` not for this agency |
| `ENoBalance` (1) | No entry for coin type `T` |
| `EInsufficientBalance` (2) | Withdrawal amount exceeds balance |

## Events

`AgencyCreated`, `BalanceEvent` (deposit/withdraw), `ObjectEvent`
(deposit/withdraw).
