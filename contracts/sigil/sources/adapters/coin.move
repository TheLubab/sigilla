// Copyright (c) Lubab LTD.
// SPDX-License-Identifier: Apache-2.0

/// `CoinAdapter`: scoped coin withdrawals from an `Agency`.
///
/// Lets an `AgencyOwnerCap` holder grant a permit holder the ability to withdraw
/// coins from an `Agency`, bounded by per-coin policies. The withdrawn `Coin<T>`
/// is returned to the caller so it can be composed with other PTB steps
/// (swaps, transfers, deposits into other protocols).
///
/// ## Rules
/// - Per-coin policy: each allowed coin type has a per-transaction max plus zero
///   or more spending windows. A window is a `max` amount over a `reset_ms`
///   interval (use `0` for a lifetime cap). Withdrawals must satisfy the per-tx
///   max AND every window.
/// - Coin types without a policy cannot be withdrawn.
///
/// ## Example use cases
/// - Agent withdraws up to 100 USDC, resets every 24h.
/// - Tiered: 50 USDC/tx, 100/day, 500/week, 2000/month.
/// - SUI lifetime budget, no reset.
module sigil::coin_adapter;

use std::type_name::{Self, TypeName};
use sui::clock::Clock;
use sui::coin::{Coin};
use sui::event;
use sui::table::{Self, Table};

use sigil::agency::{Self, Agency, AgencyOwnerCap};
use sigil::permit::{Self, Permit, PermitCap};

// === Errors ===

const ECoinNotAllowed: u64 = 0;
const EOverPerTx: u64 = 1;
const EOverWindow: u64 = 2;
const ENoPolicy: u64 = 3;

// === Witness ===

public struct CoinAdapter has drop {}

// === Config ===

/// Policy for a single coin type.
public struct CoinPolicy has store {
    /// Maximum per single withdrawal.
    per_tx_max: u64,
    /// Stacked spending windows. All must be satisfied.
    windows: vector<Window>,
}

/// One spending window. Resets `max` worth of spend every `reset_ms`.
/// `reset_ms == 0` means lifetime cap (never resets).
public struct Window has store, copy, drop {
    max: u64,
    spent: u64,
    reset_ms: u64,
    window_start_ms: u64,
}

/// Adapter config stored on the `Permit` as a dynamic field.
public struct Config has store {
    /// Per-coin policies. Coin types without an entry cannot be withdrawn.
    coins: Table<TypeName, CoinPolicy>,
}

// === Events ===

public struct AdapterRegistered has copy, drop {
    permit_id: ID,
}

public struct PolicySet has copy, drop {
    permit_id: ID,
    coin_type: TypeName,
    per_tx_max: u64,
    windows_reset_ms: vector<u64>,
    windows_max: vector<u64>,
}

public struct PolicyRemoved has copy, drop {
    permit_id: ID,
    coin_type: TypeName,
}

public struct CoinTaken has copy, drop {
    permit_id: ID,
    permit_cap_id: ID,
    adapter: TypeName,   // type_name::with_original_ids<CoinAdapter>()
    coin_type: TypeName,
    amount: u64,
}

// === Registration (Owner only) ===

/// Registers the adapter on a `Permit`. Owner-only.
public fun register(
    permit: &mut Permit,
    cap: &AgencyOwnerCap,
    ctx: &mut TxContext,
) {
    let config = Config {
        coins: table::new(ctx),
    };
    permit::register_adapter(permit, cap, CoinAdapter {}, config);
    event::emit(AdapterRegistered { permit_id: object::id(permit) });
}

// === Policy configuration (Owner only) ===

/// Sets or replaces the policy for a coin type. Owner-only.
public fun set_policy<T>(
    permit: &mut Permit,
    cap: &AgencyOwnerCap,
    per_tx_max: u64,
    windows: vector<Window>,
) {
    permit.assert_owner(cap);
    let config: &mut Config = permit::config_mut(permit, CoinAdapter {});
    let key = type_key<T>();
    let policy = CoinPolicy { per_tx_max, windows };

    if (config.coins.contains(key)) {
        let old = config.coins.remove(key);
        let CoinPolicy { .. } = old;
    };
    config.coins.add(key, policy);

    event::emit(PolicySet {
        permit_id: object::id(permit),
        coin_type: key,
        per_tx_max,
        windows_max: windows.map_ref!(|w| w.max),
        windows_reset_ms: windows.map_ref!(|w| w.reset_ms),
    });
}

/// Removes the policy for a coin type, disallowing further withdrawals of it. Owner-only.
public fun remove_policy<T>(permit: &mut Permit, cap: &AgencyOwnerCap) {
    permit.assert_owner(cap);
    let config: &mut Config = permit::config_mut(permit, CoinAdapter {});
    let key = type_key<T>();
    assert!(config.coins.contains(key), ENoPolicy);
    let CoinPolicy { .. } = config.coins.remove(key);
    event::emit(PolicyRemoved {
        permit_id: object::id(permit),
        coin_type: key,
    });
}

// === Agent: withdraw ===

/// Withdraws `amount` of `Coin<T>` from `agency` and returns it to the caller,
/// charging the permit's coin policy. The returned coin can be used freely in
/// the same PTB (e.g. funding a swap, splitting, transferring).
///
/// Aborts if any of the following fail:
/// - Permit is bound to the cap and to the agency.
/// - Permit is not revoked or expired.
/// - A policy exists for `T`.
/// - `amount` does not exceed the per-tx max.
/// - `amount` does not exceed any window's remaining capacity.
public fun take<T>(
    permit: &mut Permit,
    agency: &mut Agency,
    cap: &PermitCap,
    amount: u64,
    clock: &Clock,
    ctx: &mut TxContext,
): Coin<T> {
    permit.assert_agency(agency);
    permit.assert_active(cap, clock);

    let permit_id = object::id(permit);
    let permit_cap_id = object::id(cap);
    let key = type_key<T>();

    let config: &mut Config = permit::config_mut(permit, CoinAdapter {});

    assert!(config.coins.contains(key), ECoinNotAllowed);
    let policy: &mut CoinPolicy = &mut config.coins[key];

    assert!(amount <= policy.per_tx_max, EOverPerTx);

    let now = clock.timestamp_ms();
    let mut i = 0;
    while (i < policy.windows.length()) {
        let w = &mut policy.windows[i];
        roll_window(w, now);
        assert!(w.spent + amount <= w.max, EOverWindow);
        w.spent = w.spent + amount;
        i = i + 1;
    };

    let coin: Coin<T> = agency::take_coin(agency, amount, ctx);

    event::emit(CoinTaken {
        permit_id,
        permit_cap_id,
        coin_type: key,
        amount,
        adapter: type_name::with_original_ids<CoinAdapter>(),
    });

    coin
}

// === Window constructor (public so owners can build them) ===

public fun new_window(max: u64, reset_ms: u64): Window {
    Window {
        max,
        spent: 0,
        reset_ms,
        window_start_ms: 0,
    }
}

// === Read-only views ===

/// Check if a coin have policy set
public fun has_policy<T>(permit: &Permit): bool {
    if (!permit::has_adapter<CoinAdapter>(permit)) return false;
    let config: &Config = permit::config(permit, CoinAdapter {});
    config.coins.contains(type_key<T>())
}

/// Gets policy for coin type
public fun policy<T>(permit: &Permit): &CoinPolicy {
    permit::config<CoinAdapter, Config>(permit, CoinAdapter {}).coins.borrow(type_key<T>())
}

// === Internal ===

fun type_key<T>(): TypeName {
    type_name::with_original_ids<T>()
}

/// Rolls a window forward if its duration has elapsed since `window_start_ms`.
/// Lifetime windows (`reset_ms == 0`) never roll.
fun roll_window(w: &mut Window, now: u64) {
    if (w.reset_ms == 0) return;
    if (now >= w.window_start_ms + w.reset_ms) {
        let elapsed = now - w.window_start_ms;
        let windows_passed = elapsed / w.reset_ms;
        w.window_start_ms = w.window_start_ms + windows_passed * w.reset_ms;
        w.spent = 0;
    };
}
