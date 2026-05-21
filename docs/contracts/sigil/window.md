# `window`

Reusable rolling-window spending counter. Used by adapters to enforce
caps over a duration (`100 SUI / day`) or a lifetime (`reset_ms == 0`).

## Type

`Window { max, spent, reset_ms, window_start_ms }` — `store + copy + drop`.

## Functions

- `new(max, reset_ms) → Window`
- `try_charge(w, amount, now) → bool` — rolls if due, then either charges
  `amount` and returns `true`, or returns `false` without charging.
- Views: `max(w)`, `spent(w)`, `reset_ms(w)`.

## Pattern

```move
assert!(window::try_charge(w, amount, clock.timestamp_ms()), EOverWindow);
```

Stack multiple windows on the same policy (e.g. daily + weekly + monthly):
each must pass.
