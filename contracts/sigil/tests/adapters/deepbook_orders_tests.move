// Copyright (c) Lubab LTD.
// SPDX-License-Identifier: Apache-2.0

/// Config-surface tests for `sigil::deepbook_orders_adapter`.
///
/// See the note in `deepbook_swap_adapter_tests`: Deepbook `Pool`
/// construction is `public(package)`, so the agent-side `place_*`, `cancel_*`,
/// `withdraw_settled_amounts`, and `claim_rebates` calls are exercised by
/// integration tests against testnet (deferred). These tests cover
/// registration, unregister + TradeCap roundtrip, pool policy CRUD, the
/// max-open-orders counter, owner gating, and view functions.
#[test_only]
module sigil::deepbook_orders_adapter_tests;

use std::unit_test::{Self, assert_eq};
use sui::clock::{Self, Clock};
use sui::event;
use sui::test_scenario::{Self as ts, Scenario};

use deepbook::balance_manager::{Self, BalanceManager, TradeCap};

use sigil::agency::{Self, Agency, AgencyOwnerCap};
use sigil::permit::{Self, Permit, PermitCap};
use sigil::deepbook_orders_adapter::{
    Self as orders,
    DeepbookOrdersAdapter,
    AdapterRegistered,
    AdapterUnregistered,
    PoolPolicySet,
    PoolPolicyRemoved,
    MaxOpenOrdersSet,
    OpenOrdersReset,
};

// === Addresses ===

const OWNER: address = @0xA;

// === Setup helpers ===

fun new_bm_and_cap(s: &mut Scenario): (BalanceManager, TradeCap) {
    let mut bm = balance_manager::new(s.ctx());
    let cap = balance_manager::mint_trade_cap(&mut bm, s.ctx());
    (bm, cap)
}

fun setup(expires_at: u64, max_open_orders: u64, s: &mut Scenario): (
    Agency, AgencyOwnerCap, Permit, PermitCap, BalanceManager, Clock,
) {
    let (agency, owner_cap) = agency::new(s.ctx());
    let mut permit = permit::new(&agency, &owner_cap, expires_at, s.ctx());
    let (bm, trade_cap) = new_bm_and_cap(s);
    orders::register(&mut permit, &owner_cap, &bm, trade_cap, max_open_orders, s.ctx());
    let permit_cap = permit::mint_cap(&permit, &owner_cap, s.ctx());
    let clock = clock::create_for_testing(s.ctx());
    (agency, owner_cap, permit, permit_cap, bm, clock)
}

fun cleanup(
    agency: Agency, owner_cap: AgencyOwnerCap, permit: Permit,
    permit_cap: PermitCap, bm: BalanceManager, clock: Clock,
) {
    unit_test::destroy(agency);
    unit_test::destroy(owner_cap);
    unit_test::destroy(permit);
    unit_test::destroy(permit_cap);
    unit_test::destroy(bm);
    clock::destroy_for_testing(clock);
}

fun fake_pool_id(seed: u8, s: &mut Scenario): ID {
    let uid = object::new(s.ctx());
    let id = object::uid_to_inner(&uid);
    object::delete(uid);
    let _ = seed;
    id
}

// === register ===

#[test]
fun register_binds_balance_manager_and_emits() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, permit, permit_cap, bm, clock) = setup(0, 0, &mut s);

    assert_eq!(permit::has_adapter<DeepbookOrdersAdapter>(&permit), true);
    assert_eq!(orders::balance_manager_id(&permit), object::id(&bm));
    assert_eq!(orders::max_open_orders(&permit), 0);
    assert_eq!(orders::open_orders(&permit), 0);
    assert_eq!(event::events_by_type<AdapterRegistered>().length(), 1);

    cleanup(agency, owner_cap, permit, permit_cap, bm, clock);
    s.end();
}

// === unregister ===

#[test]
fun unregister_returns_trade_cap_and_emits() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, mut permit, permit_cap, bm, clock) = setup(0, 0, &mut s);

    let returned_cap = orders::unregister(&mut permit, &owner_cap);

    assert_eq!(permit::has_adapter<DeepbookOrdersAdapter>(&permit), false);
    assert_eq!(event::events_by_type<AdapterUnregistered>().length(), 1);

    unit_test::destroy(returned_cap);
    cleanup(agency, owner_cap, permit, permit_cap, bm, clock);
    s.end();
}

#[test, expected_failure(abort_code = orders::EConfigNotEmpty)]
fun unregister_with_remaining_pool_policies_aborts() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, mut permit, permit_cap, bm, clock) = setup(0, 0, &mut s);
    let pid = fake_pool_id(1, &mut s);
    orders::set_pool_policy(&mut permit, &owner_cap, pid, 100, 0, 0, 0, false, true);

    let returned_cap = orders::unregister(&mut permit, &owner_cap);

    unit_test::destroy(returned_cap);
    cleanup(agency, owner_cap, permit, permit_cap, bm, clock);
    s.end();
}

#[test]
fun unregister_after_clearing_policies_succeeds() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, mut permit, permit_cap, bm, clock) = setup(0, 0, &mut s);
    let pid = fake_pool_id(1, &mut s);
    orders::set_pool_policy(&mut permit, &owner_cap, pid, 100, 0, 0, 0, false, true);
    orders::remove_pool_policy(&mut permit, &owner_cap, pid);

    let returned_cap = orders::unregister(&mut permit, &owner_cap);

    unit_test::destroy(returned_cap);
    cleanup(agency, owner_cap, permit, permit_cap, bm, clock);
    s.end();
}

// === set_pool_policy ===

#[test]
fun set_pool_policy_adds_pool() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, mut permit, permit_cap, bm, clock) = setup(0, 0, &mut s);
    let pid = fake_pool_id(1, &mut s);

    orders::set_pool_policy(&mut permit, &owner_cap, pid, 100, 1, 99, 0, true, true);

    assert_eq!(orders::has_pool_policy(&permit, pid), true);
    assert_eq!(event::events_by_type<PoolPolicySet>().length(), 1);

    cleanup(agency, owner_cap, permit, permit_cap, bm, clock);
    s.end();
}

#[test]
fun set_pool_policy_replaces_existing() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, mut permit, permit_cap, bm, clock) = setup(0, 0, &mut s);
    let pid = fake_pool_id(1, &mut s);

    orders::set_pool_policy(&mut permit, &owner_cap, pid, 100, 0, 0, 0, false, true);
    orders::set_pool_policy(&mut permit, &owner_cap, pid, 999, 1, 9999, 1, true, false);
    assert_eq!(event::events_by_type<PoolPolicySet>().length(), 2);

    cleanup(agency, owner_cap, permit, permit_cap, bm, clock);
    s.end();
}

#[test, expected_failure(abort_code = permit::EAgencyMismatch)]
fun set_pool_policy_with_wrong_owner_aborts() {
    let mut s = ts::begin(OWNER);
    let (agency_a, cap_a) = agency::new(s.ctx());
    let (agency_b, cap_b) = agency::new(s.ctx());
    let mut permit_a = permit::new(&agency_a, &cap_a, 0, s.ctx());
    let (bm, trade_cap) = new_bm_and_cap(&mut s);
    orders::register(&mut permit_a, &cap_a, &bm, trade_cap, 0, s.ctx());
    let pid = fake_pool_id(1, &mut s);

    orders::set_pool_policy(&mut permit_a, &cap_b, pid, 100, 0, 0, 0, false, true);

    unit_test::destroy(agency_a);
    unit_test::destroy(cap_a);
    unit_test::destroy(agency_b);
    unit_test::destroy(cap_b);
    unit_test::destroy(permit_a);
    unit_test::destroy(bm);
    s.end();
}

#[test, expected_failure(abort_code = orders::ENoPoolPolicyToRemove)]
fun remove_nonexistent_pool_policy_aborts() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, mut permit, permit_cap, bm, clock) = setup(0, 0, &mut s);
    let pid = fake_pool_id(1, &mut s);

    orders::remove_pool_policy(&mut permit, &owner_cap, pid);

    cleanup(agency, owner_cap, permit, permit_cap, bm, clock);
    s.end();
}

#[test]
fun remove_pool_policy_emits_event() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, mut permit, permit_cap, bm, clock) = setup(0, 0, &mut s);
    let pid = fake_pool_id(1, &mut s);
    orders::set_pool_policy(&mut permit, &owner_cap, pid, 100, 0, 0, 0, false, true);
    orders::remove_pool_policy(&mut permit, &owner_cap, pid);

    assert_eq!(orders::has_pool_policy(&permit, pid), false);
    assert_eq!(event::events_by_type<PoolPolicyRemoved>().length(), 1);

    cleanup(agency, owner_cap, permit, permit_cap, bm, clock);
    s.end();
}

// === max_open_orders & reset_open_orders_count ===

#[test]
fun set_max_open_orders_updates_and_emits() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, mut permit, permit_cap, bm, clock) = setup(0, 0, &mut s);

    orders::set_max_open_orders(&mut permit, &owner_cap, 5);
    assert_eq!(orders::max_open_orders(&permit), 5);
    assert_eq!(event::events_by_type<MaxOpenOrdersSet>().length(), 1);

    cleanup(agency, owner_cap, permit, permit_cap, bm, clock);
    s.end();
}

#[test]
fun reset_open_orders_count_overwrites() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, mut permit, permit_cap, bm, clock) = setup(0, 0, &mut s);

    orders::reset_open_orders_count(&mut permit, &owner_cap, 7);
    assert_eq!(orders::open_orders(&permit), 7);
    orders::reset_open_orders_count(&mut permit, &owner_cap, 0);
    assert_eq!(orders::open_orders(&permit), 0);
    assert_eq!(event::events_by_type<OpenOrdersReset>().length(), 2);

    cleanup(agency, owner_cap, permit, permit_cap, bm, clock);
    s.end();
}

#[test, expected_failure(abort_code = permit::EAgencyMismatch)]
fun reset_open_orders_with_wrong_owner_aborts() {
    let mut s = ts::begin(OWNER);
    let (agency_a, cap_a) = agency::new(s.ctx());
    let (agency_b, cap_b) = agency::new(s.ctx());
    let mut permit_a = permit::new(&agency_a, &cap_a, 0, s.ctx());
    let (bm, trade_cap) = new_bm_and_cap(&mut s);
    orders::register(&mut permit_a, &cap_a, &bm, trade_cap, 0, s.ctx());

    orders::reset_open_orders_count(&mut permit_a, &cap_b, 0);

    unit_test::destroy(agency_a);
    unit_test::destroy(cap_a);
    unit_test::destroy(agency_b);
    unit_test::destroy(cap_b);
    unit_test::destroy(permit_a);
    unit_test::destroy(bm);
    s.end();
}
