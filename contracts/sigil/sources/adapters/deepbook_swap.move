// Copyright (c) Lubab LTD.
// SPDX-License-Identifier: Apache-2.0

/// `DeepbookSwapAdapter`: scoped permissionless Deepbook swaps from an `Agency`.
///
/// Wraps Deepbook v3's taker-only `swap_exact_*` entry points. Funds flow
/// Agency → Pool → Agency atomically. No `BalanceManager` is required.
///
/// ## Rules
/// - Only pools registered in `Config.pools` may be traded against.
/// - Per-pool: optional `max_in_per_tx` ceiling on input size.
/// - Per-input-coin: spending windows (independent budget from `coin_adapter`).
/// - DEEP for fees is pulled from the Agency, clamped by `max_deep_fee_per_tx`
///   and available balance. Pools that don't require DEEP (whitelisted/stable)
///   silently accept a zero `Coin<DEEP>`.
///
/// ## Example use cases
/// - Agent may swap up to 100 SUI per call on the SUI/USDC pool, up to
///   1000 SUI/day, paying at most 1 DEEP per call.
module sigil::deepbook_swap_adapter;

use std::type_name::{Self, TypeName};
use sui::clock::Clock;
use sui::coin::{Self, Coin};
use sui::event;
use sui::table::{Self, Table};

use deepbook::pool::{Self, Pool};
use token::deep::DEEP;

use sigil::agency::{Self, Agency, AgencyOwnerCap};
use sigil::permit::{Self, Permit, PermitCap};
use sigil::window::{Self, Window};

// === Errors ===

const EPoolNotAllowed: u64 = 0;
const EOverPerTxIn: u64 = 1;
const ENoCoinBudget: u64 = 2;
const EOverPerTxCoin: u64 = 3;
const EOverCoinWindow: u64 = 4;
const EOverDeepFee: u64 = 5;
const ENoCoinBudgetToRemove: u64 = 6;
const ENoPoolPolicyToRemove: u64 = 7;
const EZeroAmount: u64 = 8;
const EWindowLensMismatch: u64 = 9;

// === Witness ===

public struct DeepbookSwapAdapter has drop {}

// === Config ===

public struct PoolPolicy has store {
    /// Cap on input size per swap on this pool. `0` = no per-pool cap.
    max_in_per_tx: u64,
}

public struct CoinBudget has store {
    per_tx_max: u64,
    windows: vector<Window>,
}

public struct Config has store {
    pools: Table<ID, PoolPolicy>,
    coin_budgets: Table<TypeName, CoinBudget>,
    /// Hard ceiling on `Coin<DEEP>` the adapter may pull per swap.
    max_deep_fee_per_tx: u64,
}

// === Events ===

public struct AdapterRegistered has copy, drop {
    permit_id: ID,
}

public struct PoolPolicySet has copy, drop {
    permit_id: ID,
    pool_id: ID,
    max_in_per_tx: u64,
}

public struct PoolPolicyRemoved has copy, drop {
    permit_id: ID,
    pool_id: ID,
}

public struct CoinBudgetSet has copy, drop {
    permit_id: ID,
    coin_type: TypeName,
    per_tx_max: u64,
    windows_max: vector<u64>,
    windows_reset_ms: vector<u64>,
}

public struct CoinBudgetRemoved has copy, drop {
    permit_id: ID,
    coin_type: TypeName,
}

public struct MaxDeepFeeSet has copy, drop {
    permit_id: ID,
    max_deep_fee_per_tx: u64,
}

public struct SwapExecuted has copy, drop {
    permit_id: ID,
    permit_cap_id: ID,
    pool_id: ID,
    base_type: TypeName,
    quote_type: TypeName,
    is_base_to_quote: bool,
    amount_in: u64,
    amount_unfilled: u64,
    amount_out: u64,
    deep_paid: u64,
    min_out: u64,
}

// === Registration (Owner only) ===

public fun register(
    permit: &mut Permit,
    cap: &AgencyOwnerCap,
    max_deep_fee_per_tx: u64,
    ctx: &mut TxContext,
) {
    let config = Config {
        pools: table::new(ctx),
        coin_budgets: table::new(ctx),
        max_deep_fee_per_tx,
    };
    permit::register_adapter(permit, cap, DeepbookSwapAdapter {}, config);
    event::emit(AdapterRegistered { permit_id: object::id(permit) });
}

// === Pool policy (Owner only) ===

public fun set_pool_policy(
    permit: &mut Permit,
    cap: &AgencyOwnerCap,
    pool_id: ID,
    max_in_per_tx: u64,
) {
    permit.assert_owner(cap);
    let config: &mut Config = permit::config_mut(permit, DeepbookSwapAdapter {});
    if (config.pools.contains(pool_id)) {
        let PoolPolicy { .. } = config.pools.remove(pool_id);
    };
    config.pools.add(pool_id, PoolPolicy { max_in_per_tx });
    event::emit(PoolPolicySet {
        permit_id: object::id(permit),
        pool_id,
        max_in_per_tx,
    });
}

public fun remove_pool_policy(
    permit: &mut Permit,
    cap: &AgencyOwnerCap,
    pool_id: ID,
) {
    permit.assert_owner(cap);
    let config: &mut Config = permit::config_mut(permit, DeepbookSwapAdapter {});
    assert!(config.pools.contains(pool_id), ENoPoolPolicyToRemove);
    let PoolPolicy { .. } = config.pools.remove(pool_id);
    event::emit(PoolPolicyRemoved { permit_id: object::id(permit), pool_id });
}

// === Coin budget (Owner only) ===

/// Spending budget for one input coin type. `windows_max[i]` is the cap for
/// window `i`, `windows_reset_ms[i]` is its rolling duration (`0` for a
/// lifetime cap). The vectors must have equal length.
public fun set_coin_budget<T>(
    permit: &mut Permit,
    cap: &AgencyOwnerCap,
    per_tx_max: u64,
    windows_max: vector<u64>,
    windows_reset_ms: vector<u64>,
) {
    permit.assert_owner(cap);
    let n = windows_max.length();
    assert!(n == windows_reset_ms.length(), EWindowLensMismatch);

    let mut windows = vector<Window>[];
    let mut i = 0;
    while (i < n) {
        windows.push_back(window::new(
            *windows_max.borrow(i),
            *windows_reset_ms.borrow(i),
        ));
        i = i + 1;
    };

    let config: &mut Config = permit::config_mut(permit, DeepbookSwapAdapter {});
    let key = type_key<T>();
    if (config.coin_budgets.contains(key)) {
        let CoinBudget { .. } = config.coin_budgets.remove(key);
    };
    config.coin_budgets.add(key, CoinBudget { per_tx_max, windows });

    event::emit(CoinBudgetSet {
        permit_id: object::id(permit),
        coin_type: key,
        per_tx_max,
        windows_max,
        windows_reset_ms,
    });
}

public fun remove_coin_budget<T>(permit: &mut Permit, cap: &AgencyOwnerCap) {
    permit.assert_owner(cap);
    let config: &mut Config = permit::config_mut(permit, DeepbookSwapAdapter {});
    let key = type_key<T>();
    assert!(config.coin_budgets.contains(key), ENoCoinBudgetToRemove);
    let CoinBudget { .. } = config.coin_budgets.remove(key);
    event::emit(CoinBudgetRemoved { permit_id: object::id(permit), coin_type: key });
}

public fun set_max_deep_fee(
    permit: &mut Permit,
    cap: &AgencyOwnerCap,
    amount: u64,
) {
    permit.assert_owner(cap);
    let config: &mut Config = permit::config_mut(permit, DeepbookSwapAdapter {});
    config.max_deep_fee_per_tx = amount;
    event::emit(MaxDeepFeeSet {
        permit_id: object::id(permit),
        max_deep_fee_per_tx: amount,
    });
}

// === Agent: swap ===

/// Spend `amount_in` of `Coin<Base>` to receive `Coin<Quote>` from `pool`.
/// Proceeds (received quote, unfilled base, leftover DEEP) are deposited back
/// into the agency.
public fun swap_base_to_quote<Base, Quote>(
    permit: &mut Permit,
    agency: &mut Agency,
    cap: &PermitCap,
    pool: &mut Pool<Base, Quote>,
    amount_in: u64,
    min_quote_out: u64,
    deep_budget: u64,
    clock: &Clock,
    ctx: &mut TxContext,
) {
    permit.assert_agency(agency);
    permit.assert_active(cap, clock);
    assert!(amount_in > 0, EZeroAmount);

    let pool_id = object::id(pool);
    let permit_id = object::id(permit);
    let permit_cap_id = object::id(cap);
    let base_type = type_name::with_original_ids<Base>();
    let quote_type = type_name::with_original_ids<Quote>();

    let deep_in_amount = charge_swap<Base>(
        permit, pool_id, amount_in, deep_budget, agency, clock,
    );

    let base_in = agency::take_coin<Base>(agency, amount_in, ctx);
    let deep_in = take_deep(agency, deep_in_amount, ctx);

    let (base_back, quote_out, deep_back) = pool::swap_exact_base_for_quote(
        pool, base_in, deep_in, min_quote_out, clock, ctx,
    );

    let unfilled = base_back.value();
    let received = quote_out.value();
    let deep_leftover = deep_back.value();

    deposit_or_destroy(agency, base_back);
    deposit_or_destroy(agency, quote_out);
    deposit_or_destroy(agency, deep_back);

    event::emit(SwapExecuted {
        permit_id,
        permit_cap_id,
        pool_id,
        base_type,
        quote_type,
        is_base_to_quote: true,
        amount_in,
        amount_unfilled: unfilled,
        amount_out: received,
        deep_paid: deep_in_amount - deep_leftover,
        min_out: min_quote_out,
    });
}

/// Mirror of `swap_base_to_quote`: spend `Coin<Quote>` to receive `Coin<Base>`.
public fun swap_quote_to_base<Base, Quote>(
    permit: &mut Permit,
    agency: &mut Agency,
    cap: &PermitCap,
    pool: &mut Pool<Base, Quote>,
    amount_in: u64,
    min_base_out: u64,
    deep_budget: u64,
    clock: &Clock,
    ctx: &mut TxContext,
) {
    permit.assert_agency(agency);
    permit.assert_active(cap, clock);
    assert!(amount_in > 0, EZeroAmount);

    let pool_id = object::id(pool);
    let permit_id = object::id(permit);
    let permit_cap_id = object::id(cap);
    let base_type = type_name::with_original_ids<Base>();
    let quote_type = type_name::with_original_ids<Quote>();

    let deep_in_amount = charge_swap<Quote>(
        permit, pool_id, amount_in, deep_budget, agency, clock,
    );

    let quote_in = agency::take_coin<Quote>(agency, amount_in, ctx);
    let deep_in = take_deep(agency, deep_in_amount, ctx);

    let (base_out, quote_back, deep_back) = pool::swap_exact_quote_for_base(
        pool, quote_in, deep_in, min_base_out, clock, ctx,
    );

    let received = base_out.value();
    let unfilled = quote_back.value();
    let deep_leftover = deep_back.value();

    deposit_or_destroy(agency, base_out);
    deposit_or_destroy(agency, quote_back);
    deposit_or_destroy(agency, deep_back);

    event::emit(SwapExecuted {
        permit_id,
        permit_cap_id,
        pool_id,
        base_type,
        quote_type,
        is_base_to_quote: false,
        amount_in,
        amount_unfilled: unfilled,
        amount_out: received,
        deep_paid: deep_in_amount - deep_leftover,
        min_out: min_base_out,
    });
}

// === Internal helpers ===

/// Runs all the swap-time policy checks and budget mutations. Returns the
/// DEEP amount the adapter is allowed to (and must) withdraw from the agency
/// for this swap.
fun charge_swap<In>(
    permit: &mut Permit,
    pool_id: ID,
    amount_in: u64,
    deep_budget: u64,
    agency: &Agency,
    clock: &Clock,
): u64 {
    let config: &mut Config = permit::config_mut(permit, DeepbookSwapAdapter {});

    assert!(config.pools.contains(pool_id), EPoolNotAllowed);
    let policy: &PoolPolicy = &config.pools[pool_id];
    if (policy.max_in_per_tx > 0) {
        assert!(amount_in <= policy.max_in_per_tx, EOverPerTxIn);
    };

    let in_key = type_name::with_original_ids<In>();
    assert!(config.coin_budgets.contains(in_key), ENoCoinBudget);
    let budget: &mut CoinBudget = &mut config.coin_budgets[in_key];
    assert!(amount_in <= budget.per_tx_max, EOverPerTxCoin);
    let now = clock.timestamp_ms();
    let mut i = 0;
    while (i < budget.windows.length()) {
        let w = &mut budget.windows[i];
        assert!(window::try_charge(w, amount_in, now), EOverCoinWindow);
        i = i + 1;
    };

    let max_deep = config.max_deep_fee_per_tx;
    assert!(deep_budget <= max_deep, EOverDeepFee);
    let available = agency::balance<DEEP>(agency);
    if (deep_budget < available) deep_budget else available
}

fun take_deep(
    agency: &mut Agency,
    amount: u64,
    ctx: &mut TxContext,
): Coin<DEEP> {
    if (amount == 0) {
        coin::zero<DEEP>(ctx)
    } else {
        agency::take_coin<DEEP>(agency, amount, ctx)
    }
}

fun deposit_or_destroy<T>(agency: &mut Agency, c: Coin<T>) {
    if (c.value() == 0) {
        coin::destroy_zero(c);
    } else {
        agency::deposit_coin(agency, c);
    };
}

fun type_key<T>(): TypeName {
    type_name::with_original_ids<T>()
}

// === Read-only views ===

public fun has_pool_policy(permit: &Permit, pool_id: ID): bool {
    if (!permit::has_adapter<DeepbookSwapAdapter>(permit)) return false;
    let config: &Config = permit::config(permit, DeepbookSwapAdapter {});
    config.pools.contains(pool_id)
}

public fun pool_policy(permit: &Permit, pool_id: ID): &PoolPolicy {
    let config: &Config = permit::config(permit, DeepbookSwapAdapter {});
    &config.pools[pool_id]
}

public fun has_coin_budget<T>(permit: &Permit): bool {
    if (!permit::has_adapter<DeepbookSwapAdapter>(permit)) return false;
    let config: &Config = permit::config(permit, DeepbookSwapAdapter {});
    config.coin_budgets.contains(type_key<T>())
}

public fun coin_budget<T>(permit: &Permit): &CoinBudget {
    let config: &Config = permit::config(permit, DeepbookSwapAdapter {});
    &config.coin_budgets[type_key<T>()]
}

public fun max_deep_fee_per_tx(permit: &Permit): u64 {
    let config: &Config = permit::config(permit, DeepbookSwapAdapter {});
    config.max_deep_fee_per_tx
}
