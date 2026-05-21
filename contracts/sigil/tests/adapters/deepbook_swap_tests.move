// Copyright (c) Lubab LTD.
// SPDX-License-Identifier: Apache-2.0

/// Config-surface tests for `sigil::deepbook_swap_adapter`.
///
/// The agent-side swap functions take a `&mut Pool<Base, Quote>` which
/// Deepbook only exposes through `create_permissionless_pool` (registry + DEEP
/// fee) or its `public(package)` constructor. Neither is reachable from a
/// pure unit test, so the actual trade execution path is exercised by
/// integration tests against testnet (deferred). These tests cover everything
/// upstream of the Deepbook call: registration, policy CRUD, owner gating,
/// events, and view functions.
#[test_only]
module sigil::deepbook_swap_adapter_tests;

use std::unit_test::{Self, assert_eq};
use sui::clock::{Self, Clock};
use sui::event;
use sui::test_scenario::{Self as ts, Scenario};

use sigil::agency::{Self, Agency, AgencyOwnerCap};
use sigil::permit::{Self, Permit, PermitCap};
use sigil::window::Window;
use sigil::deepbook_swap_adapter::{
    Self as swap,
    DeepbookSwapAdapter,
    AdapterRegistered,
    PoolPolicySet,
    PoolPolicyRemoved,
    CoinBudgetSet,
    CoinBudgetRemoved,
    MaxDeepFeeSet,
};

// === Test coin types ===

public struct SUI_T has drop {}
public struct USDC has drop {}

// === Addresses ===

const OWNER: address = @0xA;

const MS_DAY: u64 = 86_400_000;

// === Setup ===

fun setup(expires_at: u64, max_deep: u64, s: &mut Scenario): (
    Agency, AgencyOwnerCap, Permit, PermitCap, Clock,
) {
    let (agency, owner_cap) = agency::new(s.ctx());
    let mut permit = permit::new(&agency, &owner_cap, expires_at, s.ctx());
    swap::register(&mut permit, &owner_cap, max_deep, s.ctx());
    let permit_cap = permit::mint_cap(&permit, &owner_cap, s.ctx());
    let clock = clock::create_for_testing(s.ctx());
    (agency, owner_cap, permit, permit_cap, clock)
}

fun cleanup(
    agency: Agency, owner_cap: AgencyOwnerCap, permit: Permit,
    permit_cap: PermitCap, clock: Clock,
) {
    unit_test::destroy(agency);
    unit_test::destroy(owner_cap);
    unit_test::destroy(permit);
    unit_test::destroy(permit_cap);
    clock::destroy_for_testing(clock);
}

fun w(max: u64, reset_ms: u64): Window { swap::new_window(max, reset_ms) }

fun fake_pool_id(seed: u8, s: &mut Scenario): ID {
    let uid = object::new(s.ctx());
    let id = object::uid_to_inner(&uid);
    object::delete(uid);
    let _ = seed;
    id
}

// === register ===

#[test]
fun register_creates_adapter_slot() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, permit, permit_cap, clock) = setup(0, 1000, &mut s);

    assert_eq!(permit::has_adapter<DeepbookSwapAdapter>(&permit), true);
    assert_eq!(swap::max_deep_fee_per_tx(&permit), 1000);

    cleanup(agency, owner_cap, permit, permit_cap, clock);
    s.end();
}

#[test]
fun register_emits_event() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, permit, permit_cap, clock) = setup(0, 1000, &mut s);

    assert_eq!(event::events_by_type<AdapterRegistered>().length(), 1);

    cleanup(agency, owner_cap, permit, permit_cap, clock);
    s.end();
}

// === set_pool_policy ===

#[test]
fun set_pool_policy_adds_pool() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, mut permit, permit_cap, clock) = setup(0, 1000, &mut s);
    let pid = fake_pool_id(1, &mut s);

    swap::set_pool_policy(&mut permit, &owner_cap, pid, 100);
    assert_eq!(swap::has_pool_policy(&permit, pid), true);
    assert_eq!(event::events_by_type<PoolPolicySet>().length(), 1);

    cleanup(agency, owner_cap, permit, permit_cap, clock);
    s.end();
}

#[test]
fun set_pool_policy_replaces_existing() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, mut permit, permit_cap, clock) = setup(0, 1000, &mut s);
    let pid = fake_pool_id(1, &mut s);

    swap::set_pool_policy(&mut permit, &owner_cap, pid, 100);
    swap::set_pool_policy(&mut permit, &owner_cap, pid, 200);
    assert_eq!(event::events_by_type<PoolPolicySet>().length(), 2);

    cleanup(agency, owner_cap, permit, permit_cap, clock);
    s.end();
}

#[test, expected_failure(abort_code = permit::EAgencyMismatch)]
fun set_pool_policy_with_wrong_owner_aborts() {
    let mut s = ts::begin(OWNER);
    let (agency_a, cap_a) = agency::new(s.ctx());
    let (agency_b, cap_b) = agency::new(s.ctx());
    let mut permit_a = permit::new(&agency_a, &cap_a, 0, s.ctx());
    swap::register(&mut permit_a, &cap_a, 1000, s.ctx());
    let pid = fake_pool_id(1, &mut s);

    swap::set_pool_policy(&mut permit_a, &cap_b, pid, 100);

    unit_test::destroy(agency_a);
    unit_test::destroy(cap_a);
    unit_test::destroy(agency_b);
    unit_test::destroy(cap_b);
    unit_test::destroy(permit_a);
    s.end();
}

// === remove_pool_policy ===

#[test]
fun remove_pool_policy_disallows_pool() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, mut permit, permit_cap, clock) = setup(0, 1000, &mut s);
    let pid = fake_pool_id(1, &mut s);

    swap::set_pool_policy(&mut permit, &owner_cap, pid, 100);
    swap::remove_pool_policy(&mut permit, &owner_cap, pid);

    assert_eq!(swap::has_pool_policy(&permit, pid), false);
    assert_eq!(event::events_by_type<PoolPolicyRemoved>().length(), 1);

    cleanup(agency, owner_cap, permit, permit_cap, clock);
    s.end();
}

#[test, expected_failure(abort_code = swap::ENoPoolPolicyToRemove)]
fun remove_nonexistent_pool_policy_aborts() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, mut permit, permit_cap, clock) = setup(0, 1000, &mut s);
    let pid = fake_pool_id(1, &mut s);

    swap::remove_pool_policy(&mut permit, &owner_cap, pid);

    cleanup(agency, owner_cap, permit, permit_cap, clock);
    s.end();
}

// === set_coin_budget ===

#[test]
fun set_coin_budget_adds_budget() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, mut permit, permit_cap, clock) = setup(0, 1000, &mut s);

    swap::set_coin_budget<SUI_T>(
        &mut permit, &owner_cap, 50, vector[w(100, MS_DAY)],
    );
    assert_eq!(swap::has_coin_budget<SUI_T>(&permit), true);
    assert_eq!(swap::has_coin_budget<USDC>(&permit), false);
    assert_eq!(event::events_by_type<CoinBudgetSet>().length(), 1);

    cleanup(agency, owner_cap, permit, permit_cap, clock);
    s.end();
}

#[test]
fun set_coin_budget_replaces_existing() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, mut permit, permit_cap, clock) = setup(0, 1000, &mut s);

    swap::set_coin_budget<SUI_T>(&mut permit, &owner_cap, 10, vector[]);
    swap::set_coin_budget<SUI_T>(&mut permit, &owner_cap, 999, vector[w(2000, MS_DAY)]);
    assert_eq!(event::events_by_type<CoinBudgetSet>().length(), 2);

    cleanup(agency, owner_cap, permit, permit_cap, clock);
    s.end();
}

#[test]
fun coin_budgets_are_type_isolated() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, mut permit, permit_cap, clock) = setup(0, 1000, &mut s);

    swap::set_coin_budget<SUI_T>(&mut permit, &owner_cap, 50, vector[]);
    swap::set_coin_budget<USDC>(&mut permit, &owner_cap, 200, vector[]);

    assert_eq!(swap::has_coin_budget<SUI_T>(&permit), true);
    assert_eq!(swap::has_coin_budget<USDC>(&permit), true);

    cleanup(agency, owner_cap, permit, permit_cap, clock);
    s.end();
}

// === remove_coin_budget ===

#[test]
fun remove_coin_budget_clears() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, mut permit, permit_cap, clock) = setup(0, 1000, &mut s);

    swap::set_coin_budget<SUI_T>(&mut permit, &owner_cap, 50, vector[]);
    swap::remove_coin_budget<SUI_T>(&mut permit, &owner_cap);

    assert_eq!(swap::has_coin_budget<SUI_T>(&permit), false);
    assert_eq!(event::events_by_type<CoinBudgetRemoved>().length(), 1);

    cleanup(agency, owner_cap, permit, permit_cap, clock);
    s.end();
}

#[test, expected_failure(abort_code = swap::ENoCoinBudgetToRemove)]
fun remove_nonexistent_coin_budget_aborts() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, mut permit, permit_cap, clock) = setup(0, 1000, &mut s);

    swap::remove_coin_budget<SUI_T>(&mut permit, &owner_cap);

    cleanup(agency, owner_cap, permit, permit_cap, clock);
    s.end();
}

// === set_max_deep_fee ===

#[test]
fun set_max_deep_fee_updates_and_emits() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, mut permit, permit_cap, clock) = setup(0, 1000, &mut s);

    swap::set_max_deep_fee(&mut permit, &owner_cap, 5000);
    assert_eq!(swap::max_deep_fee_per_tx(&permit), 5000);
    assert_eq!(event::events_by_type<MaxDeepFeeSet>().length(), 1);

    cleanup(agency, owner_cap, permit, permit_cap, clock);
    s.end();
}

#[test, expected_failure(abort_code = permit::EAgencyMismatch)]
fun set_max_deep_fee_with_wrong_owner_aborts() {
    let mut s = ts::begin(OWNER);
    let (agency_a, cap_a) = agency::new(s.ctx());
    let (_agency_b, cap_b) = agency::new(s.ctx());
    let mut permit_a = permit::new(&agency_a, &cap_a, 0, s.ctx());
    swap::register(&mut permit_a, &cap_a, 1000, s.ctx());

    swap::set_max_deep_fee(&mut permit_a, &cap_b, 9999);

    unit_test::destroy(agency_a);
    unit_test::destroy(cap_a);
    unit_test::destroy(_agency_b);
    unit_test::destroy(cap_b);
    unit_test::destroy(permit_a);
    s.end();
}
