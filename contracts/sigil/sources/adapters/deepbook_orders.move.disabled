// Copyright (c) Lubab LTD.
// SPDX-License-Identifier: Apache-2.0

/// `DeepbookOrdersAdapter`: scoped Deepbook v3 order-book actions for an
/// agent, using a `BalanceManager` the owner already controls.
///
/// The owner mints a `TradeCap` from their `BalanceManager` and hands it to
/// the adapter on registration. The adapter mints a fresh `TradeProof` per
/// agent call. Funds flow Owner → BalanceManager (out of band). The agent
/// never touches the Agency for this adapter — settled funds and rebates
/// land back in the `BalanceManager`.
///
/// ## Rules
/// - Only the `BalanceManager` whose ID was bound at registration is accepted.
/// - Pools without a `PoolPolicy` cannot be traded against.
/// - Per pool: max order quantity, optional price band, allowed sides,
///   optional POST_ONLY-only, optional `pay_with_deep=true` requirement.
/// - Optional global cap on concurrent open orders, tracked with a counter.
///   The counter is naive: see `cancel_all_orders` and the lifecycle notes.
/// - Cancels and claims/settlements are always allowed (they only ever
///   reduce risk or pull funds owed to the BM).
///
/// ## Out of scope
/// Staking, governance, flash loans, pool creation, referrals, BalanceManager
/// deposits/withdrawals. Those remain owner-direct on the BM.
module sigil::deepbook_orders_adapter;

use sui::clock::Clock;
use sui::event;
use sui::table::{Self, Table};

use deepbook::balance_manager::{BalanceManager, TradeCap};
use deepbook::constants;
use deepbook::order_info;
use deepbook::pool::{Self, Pool};

use sigil::agency::AgencyOwnerCap;
use sigil::permit::{Self, Permit, PermitCap};

// === Errors ===

const EBalanceManagerMismatch: u64 = 0;
const EPoolNotAllowed: u64 = 1;
const EOverMaxQuantity: u64 = 2;
const EPriceOutOfRange: u64 = 3;
const ESideNotAllowed: u64 = 4;
const EPostOnlyRequired: u64 = 5;
const EDeepRequired: u64 = 6;
const EOverMaxOpenOrders: u64 = 7;
const ENoPoolPolicyToRemove: u64 = 8;
const EConfigNotEmpty: u64 = 9;

// === Side constants ===

const SIDE_BOTH: u8 = 0;
const SIDE_BID_ONLY: u8 = 1;
const SIDE_ASK_ONLY: u8 = 2;

// === Witness ===

public struct DeepbookOrdersAdapter has drop {}

// === Config ===

public struct PoolPolicy has store {
    /// Max quantity per single order (base units, both bid and ask).
    max_order_quantity: u64,
    /// Inclusive price bound. `price_max == 0` means no bound.
    price_min: u64,
    price_max: u64,
    /// 0 = both, 1 = bid only, 2 = ask only.
    allowed_sides: u8,
    /// If true, only POST_ONLY orders may be placed (no taker behavior).
    require_post_only: bool,
    /// If true, agent must pass `pay_with_deep = true`.
    require_pay_with_deep: bool,
}

public struct Config has store {
    balance_manager_id: ID,
    trade_cap: TradeCap,
    pools: Table<ID, PoolPolicy>,
    /// Global cap on concurrent open orders. `0` disables tracking.
    max_open_orders: u64,
    /// Live counter. See §9 of impl_deepbook_orders.md for staleness model.
    open_orders: u64,
}

// === Events ===

public struct AdapterRegistered has copy, drop {
    permit_id: ID,
    balance_manager_id: ID,
}

public struct AdapterUnregistered has copy, drop {
    permit_id: ID,
    balance_manager_id: ID,
}

public struct PoolPolicySet has copy, drop {
    permit_id: ID,
    pool_id: ID,
    max_order_quantity: u64,
    price_min: u64,
    price_max: u64,
    allowed_sides: u8,
    require_post_only: bool,
    require_pay_with_deep: bool,
}

public struct PoolPolicyRemoved has copy, drop {
    permit_id: ID,
    pool_id: ID,
}

public struct MaxOpenOrdersSet has copy, drop {
    permit_id: ID,
    max_open_orders: u64,
}

public struct OpenOrdersReset has copy, drop {
    permit_id: ID,
    open_orders: u64,
}

public struct LimitOrderPlaced has copy, drop {
    permit_id: ID,
    permit_cap_id: ID,
    pool_id: ID,
    order_id: u128,
    client_order_id: u64,
    is_bid: bool,
    price: u64,
    quantity: u64,
    order_type: u8,
    pay_with_deep: bool,
    inserted: bool,
}

public struct MarketOrderPlaced has copy, drop {
    permit_id: ID,
    permit_cap_id: ID,
    pool_id: ID,
    client_order_id: u64,
    is_bid: bool,
    quantity: u64,
    pay_with_deep: bool,
}

public struct OrderModified has copy, drop {
    permit_id: ID,
    permit_cap_id: ID,
    pool_id: ID,
    order_id: u128,
    new_quantity: u64,
}

public struct OrderCanceled has copy, drop {
    permit_id: ID,
    permit_cap_id: ID,
    pool_id: ID,
    order_id: u128,
}

public struct OrdersCanceled has copy, drop {
    permit_id: ID,
    permit_cap_id: ID,
    pool_id: ID,
    count: u64,
}

public struct AllOrdersCanceled has copy, drop {
    permit_id: ID,
    permit_cap_id: ID,
    pool_id: ID,
}

public struct SettledAmountsWithdrawn has copy, drop {
    permit_id: ID,
    permit_cap_id: ID,
    pool_id: ID,
}

public struct RebatesClaimed has copy, drop {
    permit_id: ID,
    permit_cap_id: ID,
    pool_id: ID,
}

// === Registration (Owner only) ===

/// Register the adapter against an existing `BalanceManager`, taking
/// ownership of a `TradeCap` minted from that manager.
public fun register(
    permit: &mut Permit,
    cap: &AgencyOwnerCap,
    balance_manager: &BalanceManager,
    trade_cap: TradeCap,
    max_open_orders: u64,
    ctx: &mut TxContext,
) {
    let bm_id = object::id(balance_manager);
    let config = Config {
        balance_manager_id: bm_id,
        trade_cap,
        pools: table::new(ctx),
        max_open_orders,
        open_orders: 0,
    };
    permit::register_adapter(permit, cap, DeepbookOrdersAdapter {}, config);
    event::emit(AdapterRegistered {
        permit_id: object::id(permit),
        balance_manager_id: bm_id,
    });
}

/// Unregister the adapter and return the `TradeCap` to the caller. All pool
/// policies must be removed first (the underlying `Table` requires emptiness).
public fun unregister(
    permit: &mut Permit,
    cap: &AgencyOwnerCap,
): TradeCap {
    let config: Config = permit::unregister_adapter(
        permit, cap, DeepbookOrdersAdapter {},
    );
    let Config {
        balance_manager_id,
        trade_cap,
        pools,
        max_open_orders: _,
        open_orders: _,
    } = config;
    assert!(pools.is_empty(), EConfigNotEmpty);
    pools.destroy_empty();
    event::emit(AdapterUnregistered {
        permit_id: object::id(permit),
        balance_manager_id,
    });
    trade_cap
}

// === Pool policy (Owner only) ===

public fun set_pool_policy(
    permit: &mut Permit,
    cap: &AgencyOwnerCap,
    pool_id: ID,
    max_order_quantity: u64,
    price_min: u64,
    price_max: u64,
    allowed_sides: u8,
    require_post_only: bool,
    require_pay_with_deep: bool,
) {
    permit.assert_owner(cap);
    let config: &mut Config = permit::config_mut(permit, DeepbookOrdersAdapter {});
    if (config.pools.contains(pool_id)) {
        let PoolPolicy { .. } = config.pools.remove(pool_id);
    };
    config.pools.add(pool_id, PoolPolicy {
        max_order_quantity,
        price_min,
        price_max,
        allowed_sides,
        require_post_only,
        require_pay_with_deep,
    });
    event::emit(PoolPolicySet {
        permit_id: object::id(permit),
        pool_id,
        max_order_quantity,
        price_min,
        price_max,
        allowed_sides,
        require_post_only,
        require_pay_with_deep,
    });
}

public fun remove_pool_policy(
    permit: &mut Permit,
    cap: &AgencyOwnerCap,
    pool_id: ID,
) {
    permit.assert_owner(cap);
    let config: &mut Config = permit::config_mut(permit, DeepbookOrdersAdapter {});
    assert!(config.pools.contains(pool_id), ENoPoolPolicyToRemove);
    let PoolPolicy { .. } = config.pools.remove(pool_id);
    event::emit(PoolPolicyRemoved { permit_id: object::id(permit), pool_id });
}

public fun set_max_open_orders(
    permit: &mut Permit,
    cap: &AgencyOwnerCap,
    n: u64,
) {
    permit.assert_owner(cap);
    let config: &mut Config = permit::config_mut(permit, DeepbookOrdersAdapter {});
    config.max_open_orders = n;
    event::emit(MaxOpenOrdersSet {
        permit_id: object::id(permit),
        max_open_orders: n,
    });
}

/// Owner-only escape hatch: reset the open-order counter after it drifts due
/// to fills, expiries, or `cancel_all_orders`. Pass the corrected value (use
/// 0 if all orders are known to be flat).
public fun reset_open_orders_count(
    permit: &mut Permit,
    cap: &AgencyOwnerCap,
    n: u64,
) {
    permit.assert_owner(cap);
    let config: &mut Config = permit::config_mut(permit, DeepbookOrdersAdapter {});
    config.open_orders = n;
    event::emit(OpenOrdersReset {
        permit_id: object::id(permit),
        open_orders: n,
    });
}

// === Agent: place_limit_order ===

public fun place_limit_order<Base, Quote>(
    permit: &mut Permit,
    cap: &PermitCap,
    pool: &mut Pool<Base, Quote>,
    balance_manager: &mut BalanceManager,
    client_order_id: u64,
    order_type: u8,
    self_matching_option: u8,
    price: u64,
    quantity: u64,
    is_bid: bool,
    pay_with_deep: bool,
    expire_timestamp: u64,
    clock: &Clock,
    ctx: &TxContext,
) {
    permit.assert_active(cap, clock);

    let pool_id = object::id(pool);
    let permit_id = object::id(permit);
    let permit_cap_id = object::id(cap);

    let config: &mut Config = permit::config_mut(permit, DeepbookOrdersAdapter {});
    assert_bm(config, balance_manager);

    assert!(config.pools.contains(pool_id), EPoolNotAllowed);
    let policy: &PoolPolicy = &config.pools[pool_id];

    assert!(quantity <= policy.max_order_quantity, EOverMaxQuantity);
    assert_side(policy.allowed_sides, is_bid);
    assert_price(policy, price);
    if (policy.require_post_only) {
        assert!(order_type == constants::post_only(), EPostOnlyRequired);
    };
    if (policy.require_pay_with_deep) {
        assert!(pay_with_deep, EDeepRequired);
    };

    let tracking = config.max_open_orders > 0;
    if (tracking) {
        assert!(config.open_orders < config.max_open_orders, EOverMaxOpenOrders);
    };

    let proof = balance_manager.generate_proof_as_trader(&config.trade_cap, ctx);
    let order_info = pool::place_limit_order(
        pool,
        balance_manager,
        &proof,
        client_order_id,
        order_type,
        self_matching_option,
        price,
        quantity,
        is_bid,
        pay_with_deep,
        expire_timestamp,
        clock,
        ctx,
    );

    let inserted = order_info::order_inserted(&order_info);
    if (tracking && inserted) {
        config.open_orders = config.open_orders + 1;
    };

    event::emit(LimitOrderPlaced {
        permit_id,
        permit_cap_id,
        pool_id,
        order_id: order_info::order_id(&order_info),
        client_order_id,
        is_bid,
        price,
        quantity,
        order_type,
        pay_with_deep,
        inserted,
    });
}

// === Agent: place_market_order ===

public fun place_market_order<Base, Quote>(
    permit: &mut Permit,
    cap: &PermitCap,
    pool: &mut Pool<Base, Quote>,
    balance_manager: &mut BalanceManager,
    client_order_id: u64,
    self_matching_option: u8,
    quantity: u64,
    is_bid: bool,
    pay_with_deep: bool,
    clock: &Clock,
    ctx: &TxContext,
) {
    permit.assert_active(cap, clock);

    let pool_id = object::id(pool);
    let permit_id = object::id(permit);
    let permit_cap_id = object::id(cap);

    let config: &mut Config = permit::config_mut(permit, DeepbookOrdersAdapter {});
    assert_bm(config, balance_manager);

    assert!(config.pools.contains(pool_id), EPoolNotAllowed);
    let policy: &PoolPolicy = &config.pools[pool_id];

    assert!(quantity <= policy.max_order_quantity, EOverMaxQuantity);
    assert_side(policy.allowed_sides, is_bid);
    // POST_ONLY-required pools cannot host market orders by definition.
    assert!(!policy.require_post_only, EPostOnlyRequired);
    if (policy.require_pay_with_deep) {
        assert!(pay_with_deep, EDeepRequired);
    };

    let proof = balance_manager.generate_proof_as_trader(&config.trade_cap, ctx);
    pool::place_market_order(
        pool,
        balance_manager,
        &proof,
        client_order_id,
        self_matching_option,
        quantity,
        is_bid,
        pay_with_deep,
        clock,
        ctx,
    );

    // Market orders never rest, so the open-orders counter is untouched.

    event::emit(MarketOrderPlaced {
        permit_id,
        permit_cap_id,
        pool_id,
        client_order_id,
        is_bid,
        quantity,
        pay_with_deep,
    });
}

// === Agent: modify_order ===

public fun modify_order<Base, Quote>(
    permit: &mut Permit,
    cap: &PermitCap,
    pool: &mut Pool<Base, Quote>,
    balance_manager: &mut BalanceManager,
    order_id: u128,
    new_quantity: u64,
    clock: &Clock,
    ctx: &TxContext,
) {
    permit.assert_active(cap, clock);
    let pool_id = object::id(pool);
    let permit_id = object::id(permit);
    let permit_cap_id = object::id(cap);

    let config: &mut Config = permit::config_mut(permit, DeepbookOrdersAdapter {});
    assert_bm(config, balance_manager);

    assert!(config.pools.contains(pool_id), EPoolNotAllowed);
    let policy: &PoolPolicy = &config.pools[pool_id];
    assert!(new_quantity <= policy.max_order_quantity, EOverMaxQuantity);

    let proof = balance_manager.generate_proof_as_trader(&config.trade_cap, ctx);
    pool::modify_order(pool, balance_manager, &proof, order_id, new_quantity, clock, ctx);

    event::emit(OrderModified {
        permit_id,
        permit_cap_id,
        pool_id,
        order_id,
        new_quantity,
    });
}

// === Agent: cancel ===

public fun cancel_order<Base, Quote>(
    permit: &mut Permit,
    cap: &PermitCap,
    pool: &mut Pool<Base, Quote>,
    balance_manager: &mut BalanceManager,
    order_id: u128,
    clock: &Clock,
    ctx: &TxContext,
) {
    permit.assert_active(cap, clock);
    let pool_id = object::id(pool);
    let permit_id = object::id(permit);
    let permit_cap_id = object::id(cap);

    let config: &mut Config = permit::config_mut(permit, DeepbookOrdersAdapter {});
    assert_bm(config, balance_manager);

    let proof = balance_manager.generate_proof_as_trader(&config.trade_cap, ctx);
    pool::cancel_order(pool, balance_manager, &proof, order_id, clock, ctx);

    if (config.max_open_orders > 0) {
        config.open_orders = sat_sub(config.open_orders, 1);
    };

    event::emit(OrderCanceled {
        permit_id,
        permit_cap_id,
        pool_id,
        order_id,
    });
}

public fun cancel_orders<Base, Quote>(
    permit: &mut Permit,
    cap: &PermitCap,
    pool: &mut Pool<Base, Quote>,
    balance_manager: &mut BalanceManager,
    order_ids: vector<u128>,
    clock: &Clock,
    ctx: &TxContext,
) {
    permit.assert_active(cap, clock);
    let pool_id = object::id(pool);
    let permit_id = object::id(permit);
    let permit_cap_id = object::id(cap);
    let count = order_ids.length();

    let config: &mut Config = permit::config_mut(permit, DeepbookOrdersAdapter {});
    assert_bm(config, balance_manager);

    let proof = balance_manager.generate_proof_as_trader(&config.trade_cap, ctx);
    pool::cancel_orders(pool, balance_manager, &proof, order_ids, clock, ctx);

    if (config.max_open_orders > 0) {
        config.open_orders = sat_sub(config.open_orders, count);
    };

    event::emit(OrdersCanceled {
        permit_id,
        permit_cap_id,
        pool_id,
        count,
    });
}

public fun cancel_live_order<Base, Quote>(
    permit: &mut Permit,
    cap: &PermitCap,
    pool: &mut Pool<Base, Quote>,
    balance_manager: &mut BalanceManager,
    order_id: u128,
    clock: &Clock,
    ctx: &TxContext,
) {
    permit.assert_active(cap, clock);
    let pool_id = object::id(pool);
    let permit_id = object::id(permit);
    let permit_cap_id = object::id(cap);

    let config: &mut Config = permit::config_mut(permit, DeepbookOrdersAdapter {});
    assert_bm(config, balance_manager);

    let proof = balance_manager.generate_proof_as_trader(&config.trade_cap, ctx);
    pool::cancel_live_order(pool, balance_manager, &proof, order_id, clock, ctx);

    // No-op on dead orders; saturate so we don't underflow.
    if (config.max_open_orders > 0) {
        config.open_orders = sat_sub(config.open_orders, 1);
    };

    event::emit(OrderCanceled {
        permit_id,
        permit_cap_id,
        pool_id,
        order_id,
    });
}

public fun cancel_live_orders<Base, Quote>(
    permit: &mut Permit,
    cap: &PermitCap,
    pool: &mut Pool<Base, Quote>,
    balance_manager: &mut BalanceManager,
    order_ids: vector<u128>,
    clock: &Clock,
    ctx: &TxContext,
) {
    permit.assert_active(cap, clock);
    let pool_id = object::id(pool);
    let permit_id = object::id(permit);
    let permit_cap_id = object::id(cap);
    let count = order_ids.length();

    let config: &mut Config = permit::config_mut(permit, DeepbookOrdersAdapter {});
    assert_bm(config, balance_manager);

    let proof = balance_manager.generate_proof_as_trader(&config.trade_cap, ctx);
    pool::cancel_live_orders(pool, balance_manager, &proof, order_ids, clock, ctx);

    if (config.max_open_orders > 0) {
        config.open_orders = sat_sub(config.open_orders, count);
    };

    event::emit(OrdersCanceled {
        permit_id,
        permit_cap_id,
        pool_id,
        count,
    });
}

/// Cancel every open order this BalanceManager has in the pool. The counter
/// is left untouched (we don't know how many were actually canceled vs.
/// already filled/expired); owner should follow up with
/// `reset_open_orders_count`.
public fun cancel_all_orders<Base, Quote>(
    permit: &mut Permit,
    cap: &PermitCap,
    pool: &mut Pool<Base, Quote>,
    balance_manager: &mut BalanceManager,
    clock: &Clock,
    ctx: &TxContext,
) {
    permit.assert_active(cap, clock);
    let pool_id = object::id(pool);
    let permit_id = object::id(permit);
    let permit_cap_id = object::id(cap);

    let config: &mut Config = permit::config_mut(permit, DeepbookOrdersAdapter {});
    assert_bm(config, balance_manager);

    let proof = balance_manager.generate_proof_as_trader(&config.trade_cap, ctx);
    pool::cancel_all_orders(pool, balance_manager, &proof, clock, ctx);

    event::emit(AllOrdersCanceled {
        permit_id,
        permit_cap_id,
        pool_id,
    });
}

// === Agent: claim / settle ===

public fun withdraw_settled_amounts<Base, Quote>(
    permit: &mut Permit,
    cap: &PermitCap,
    pool: &mut Pool<Base, Quote>,
    balance_manager: &mut BalanceManager,
    clock: &Clock,
    ctx: &TxContext,
) {
    permit.assert_active(cap, clock);
    let pool_id = object::id(pool);
    let permit_id = object::id(permit);
    let permit_cap_id = object::id(cap);

    let config: &Config = permit::config(permit, DeepbookOrdersAdapter {});
    assert_bm(config, balance_manager);

    let proof = balance_manager.generate_proof_as_trader(&config.trade_cap, ctx);
    pool::withdraw_settled_amounts(pool, balance_manager, &proof);

    event::emit(SettledAmountsWithdrawn {
        permit_id,
        permit_cap_id,
        pool_id,
    });
}

public fun claim_rebates<Base, Quote>(
    permit: &mut Permit,
    cap: &PermitCap,
    pool: &mut Pool<Base, Quote>,
    balance_manager: &mut BalanceManager,
    clock: &Clock,
    ctx: &TxContext,
) {
    permit.assert_active(cap, clock);
    let pool_id = object::id(pool);
    let permit_id = object::id(permit);
    let permit_cap_id = object::id(cap);

    let config: &Config = permit::config(permit, DeepbookOrdersAdapter {});
    assert_bm(config, balance_manager);

    let proof = balance_manager.generate_proof_as_trader(&config.trade_cap, ctx);
    pool::claim_rebates(pool, balance_manager, &proof, ctx);

    event::emit(RebatesClaimed {
        permit_id,
        permit_cap_id,
        pool_id,
    });
}

// === Internal ===

fun assert_bm(config: &Config, bm: &BalanceManager) {
    assert!(object::id(bm) == config.balance_manager_id, EBalanceManagerMismatch);
}

fun assert_side(allowed: u8, is_bid: bool) {
    if (allowed == SIDE_BOTH) return;
    if (allowed == SIDE_BID_ONLY) {
        assert!(is_bid, ESideNotAllowed);
    } else {
        assert!(allowed == SIDE_ASK_ONLY, ESideNotAllowed);
        assert!(!is_bid, ESideNotAllowed);
    };
}

fun assert_price(policy: &PoolPolicy, price: u64) {
    if (policy.price_max == 0) return;
    assert!(price >= policy.price_min && price <= policy.price_max, EPriceOutOfRange);
}

fun sat_sub(a: u64, b: u64): u64 {
    if (a <= b) 0 else a - b
}

// === Read-only views ===

public fun balance_manager_id(permit: &Permit): ID {
    let config: &Config = permit::config(permit, DeepbookOrdersAdapter {});
    config.balance_manager_id
}

public fun has_pool_policy(permit: &Permit, pool_id: ID): bool {
    if (!permit::has_adapter<DeepbookOrdersAdapter>(permit)) return false;
    let config: &Config = permit::config(permit, DeepbookOrdersAdapter {});
    config.pools.contains(pool_id)
}

public fun pool_policy(permit: &Permit, pool_id: ID): &PoolPolicy {
    let config: &Config = permit::config(permit, DeepbookOrdersAdapter {});
    &config.pools[pool_id]
}

public fun max_open_orders(permit: &Permit): u64 {
    let config: &Config = permit::config(permit, DeepbookOrdersAdapter {});
    config.max_open_orders
}

public fun open_orders(permit: &Permit): u64 {
    let config: &Config = permit::config(permit, DeepbookOrdersAdapter {});
    config.open_orders
}

