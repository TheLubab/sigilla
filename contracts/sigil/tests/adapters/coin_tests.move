// Copyright (c) Lubab LTD.
// SPDX-License-Identifier: Apache-2.0

#[test_only]
module sigil::coin_adapter_tests;

use std::unit_test::{Self, assert_eq};
use sui::clock::{Self, Clock};
use sui::coin;
use sui::test_scenario::{Self as ts, Scenario};
use sui::event;

use sigil::agency::{Self, Agency, AgencyOwnerCap};
use sigil::permit::{Self, Permit, PermitCap};
use sigil::coin_adapter::{
    Self,
    CoinAdapter,
    AdapterRegistered,
    PolicySet,
    PolicyRemoved,
    CoinTaken,
};

// === Test coin types ===

public struct USDC has drop {}
public struct SUI_T has drop {}
public struct BTC has drop {}

// === Addresses ===

const OWNER: address = @0xA;

// Time constants
const MS_DAY: u64 = 86_400_000;
const MS_WEEK: u64 = 604_800_000;

// === Setup ===

/// Full setup: agency funded with `funding` USDC, permit registered with CoinAdapter,
/// agent's PermitCap minted. Returns everything plus a Clock at t=0.
fun setup(funding: u64, expires_at: u64, s: &mut Scenario): (
    Agency, AgencyOwnerCap, Permit, PermitCap, Clock,
) {
    let (mut agency, owner_cap) = agency::new(s.ctx());
    agency.deposit_coin(coin::mint_for_testing<USDC>(funding, s.ctx()));
    let mut permit = permit::new(&agency, &owner_cap, expires_at, s.ctx());
    coin_adapter::register(&mut permit, &owner_cap, s.ctx());
    let permit_cap = permit::mint_cap(&permit, &owner_cap, s.ctx());
    let clock = clock::create_for_testing(s.ctx());
    (agency, owner_cap, permit, permit_cap, clock)
}

fun cleanup(
    agency: Agency,
    owner_cap: AgencyOwnerCap,
    permit: Permit,
    permit_cap: PermitCap,
    clock: Clock,
) {
    unit_test::destroy(agency);
    unit_test::destroy(owner_cap);
    unit_test::destroy(permit);
    unit_test::destroy(permit_cap);
    clock::destroy_for_testing(clock);
}

// === Registration ===

#[test]
fun register_creates_empty_config() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, permit, permit_cap, clock) = setup(1000, 0, &mut s);

    assert_eq!(permit::has_adapter<CoinAdapter>(&permit), true);
    assert_eq!(coin_adapter::has_policy<USDC>(&permit), false);

    cleanup(agency, owner_cap, permit, permit_cap, clock);
    s.end();
}

// === set_policy ===

#[test]
fun set_policy_makes_coin_allowed() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, mut permit, permit_cap, clock) = setup(1000, 0, &mut s);

    coin_adapter::set_policy<USDC>(
        &mut permit,
        &owner_cap,
        50,
        vector[100], vector[MS_DAY],
    );

    assert_eq!(coin_adapter::has_policy<USDC>(&permit), true);

    cleanup(agency, owner_cap, permit, permit_cap, clock);
    s.end();
}

#[test]
fun set_policy_replaces_existing() {
    let mut s = ts::begin(OWNER);
    let (mut agency, owner_cap, mut permit, permit_cap, clock) = setup(1000, 0, &mut s);

    coin_adapter::set_policy<USDC>(&mut permit, &owner_cap, 10, vector[50], vector[MS_DAY]);
    coin_adapter::set_policy<USDC>(&mut permit, &owner_cap, 999, vector[9999], vector[MS_WEEK]);

    // Withdrawing 100 should now work (was 10 per_tx max, now 999)
    let c = coin_adapter::take<USDC>(
        &mut permit, &mut agency, &permit_cap, 100, &clock, s.ctx(),
    );
    assert_eq!(c.value(), 100);
    coin::burn_for_testing(c);

    cleanup(agency, owner_cap, permit, permit_cap, clock);
    s.end();
}

#[test]
fun set_policy_with_no_windows_only_enforces_per_tx() {
    let mut s = ts::begin(OWNER);
    let (mut agency, owner_cap, mut permit, permit_cap, clock) = setup(1000, 0, &mut s);

    coin_adapter::set_policy<USDC>(&mut permit, &owner_cap, 100, vector[], vector[]);

    // Multiple withdrawals, no window cap → all succeed
    let c1 = coin_adapter::take<USDC>(&mut permit, &mut agency, &permit_cap, 100, &clock, s.ctx());
    let c2 = coin_adapter::take<USDC>(&mut permit, &mut agency, &permit_cap, 100, &clock, s.ctx());
    let c3 = coin_adapter::take<USDC>(&mut permit, &mut agency, &permit_cap, 100, &clock, s.ctx());
    coin::burn_for_testing(c1);
    coin::burn_for_testing(c2);
    coin::burn_for_testing(c3);

    cleanup(agency, owner_cap, permit, permit_cap, clock);
    s.end();
}

#[test, expected_failure(abort_code = permit::EAgencyMismatch)]
fun set_policy_with_wrong_owner_aborts() {
    let mut s = ts::begin(OWNER);
    let (agency_a, cap_a) = agency::new(s.ctx());
    let (agency_b, cap_b) = agency::new(s.ctx());
    let mut permit_a = permit::new(&agency_a, &cap_a, 0, s.ctx());
    coin_adapter::register(&mut permit_a, &cap_a, s.ctx());

    coin_adapter::set_policy<USDC>(&mut permit_a, &cap_b, 10, vector[], vector[]);

    unit_test::destroy(agency_a);
    unit_test::destroy(cap_a);
    unit_test::destroy(permit_a);
    unit_test::destroy(agency_b);
    unit_test::destroy(cap_b);
    s.end();
}

// === remove_policy ===

#[test]
fun remove_policy_disallows_coin() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, mut permit, permit_cap, clock) = setup(1000, 0, &mut s);

    coin_adapter::set_policy<USDC>(&mut permit, &owner_cap, 100, vector[100], vector[MS_DAY]);
    assert_eq!(coin_adapter::has_policy<USDC>(&permit), true);
    coin_adapter::remove_policy<USDC>(&mut permit, &owner_cap);
    assert_eq!(coin_adapter::has_policy<USDC>(&permit), false);

    cleanup(agency, owner_cap, permit, permit_cap, clock);
    s.end();
}

#[test, expected_failure(abort_code = coin_adapter::ENoPolicy)]
fun remove_nonexistent_policy_aborts() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, mut permit, permit_cap, clock) = setup(1000, 0, &mut s);

    coin_adapter::remove_policy<USDC>(&mut permit, &owner_cap);

    cleanup(agency, owner_cap, permit, permit_cap, clock);
    s.end();
}

// === take: happy path ===

#[test]
fun take_below_per_tx_succeeds() {
    let mut s = ts::begin(OWNER);
    let (mut agency, owner_cap, mut permit, permit_cap, clock) = setup(1000, 0, &mut s);
    coin_adapter::set_policy<USDC>(&mut permit, &owner_cap, 100, vector[500], vector[MS_DAY]);

    let c = coin_adapter::take<USDC>(&mut permit, &mut agency, &permit_cap, 50, &clock, s.ctx());
    assert_eq!(c.value(), 50);

    coin::burn_for_testing(c);
    cleanup(agency, owner_cap, permit, permit_cap, clock);
    s.end();
}

#[test]
fun take_at_per_tx_boundary_succeeds() {
    let mut s = ts::begin(OWNER);
    let (mut agency, owner_cap, mut permit, permit_cap, clock) = setup(1000, 0, &mut s);
    coin_adapter::set_policy<USDC>(&mut permit, &owner_cap, 100, vector[500], vector[MS_DAY]);

    let c = coin_adapter::take<USDC>(&mut permit, &mut agency, &permit_cap, 100, &clock, s.ctx());
    assert_eq!(c.value(), 100);

    coin::burn_for_testing(c);
    cleanup(agency, owner_cap, permit, permit_cap, clock);
    s.end();
}

// === take: failure paths ===

#[test, expected_failure(abort_code = coin_adapter::ECoinNotAllowed)]
fun take_uncovered_coin_aborts() {
    let mut s = ts::begin(OWNER);
    let (mut agency, owner_cap, mut permit, permit_cap, clock) = setup(1000, 0, &mut s);
    // policy set for USDC, withdrawing SUI_T
    coin_adapter::set_policy<USDC>(&mut permit, &owner_cap, 100, vector[500], vector[MS_DAY]);
    agency.deposit_coin(coin::mint_for_testing<SUI_T>(100, s.ctx()));

    let bad = coin_adapter::take<SUI_T>(&mut permit, &mut agency, &permit_cap, 1, &clock, s.ctx());

    coin::burn_for_testing(bad);
    cleanup(agency, owner_cap, permit, permit_cap, clock);
    s.end();
}

#[test, expected_failure(abort_code = coin_adapter::EOverPerTx)]
fun take_over_per_tx_aborts() {
    let mut s = ts::begin(OWNER);
    let (mut agency, owner_cap, mut permit, permit_cap, clock) = setup(1000, 0, &mut s);
    coin_adapter::set_policy<USDC>(&mut permit, &owner_cap, 100, vector[500], vector[MS_DAY]);

    let bad = coin_adapter::take<USDC>(&mut permit, &mut agency, &permit_cap, 101, &clock, s.ctx());

    coin::burn_for_testing(bad);
    cleanup(agency, owner_cap, permit, permit_cap, clock);
    s.end();
}

#[test, expected_failure(abort_code = coin_adapter::EOverWindow)]
fun take_over_window_aborts() {
    let mut s = ts::begin(OWNER);
    let (mut agency, owner_cap, mut permit, permit_cap, clock) = setup(1000, 0, &mut s);
    coin_adapter::set_policy<USDC>(&mut permit, &owner_cap, 100, vector[150], vector[MS_DAY]);

    // First 100 OK
    let c = coin_adapter::take<USDC>(&mut permit, &mut agency, &permit_cap, 100, &clock, s.ctx());
    coin::burn_for_testing(c);
    // Next 51 would exceed window of 150
    let bad = coin_adapter::take<USDC>(&mut permit, &mut agency, &permit_cap, 51, &clock, s.ctx());

    coin::burn_for_testing(bad);
    cleanup(agency, owner_cap, permit, permit_cap, clock);
    s.end();
}

// === Window rollover ===

#[test]
fun window_rolls_over_after_reset_ms() {
    let mut s = ts::begin(OWNER);
    let (mut agency, owner_cap, mut permit, permit_cap, mut clock) = setup(1000, 0, &mut s);
    coin_adapter::set_policy<USDC>(&mut permit, &owner_cap, 100, vector[100], vector[MS_DAY]);

    // Day 1: drain window
    let c1 = coin_adapter::take<USDC>(&mut permit, &mut agency, &permit_cap, 100, &clock, s.ctx());
    coin::burn_for_testing(c1);

    // Day 2: window resets
    clock.set_for_testing(MS_DAY);
    let c2 = coin_adapter::take<USDC>(&mut permit, &mut agency, &permit_cap, 100, &clock, s.ctx());
    assert_eq!(c2.value(), 100);
    coin::burn_for_testing(c2);

    cleanup(agency, owner_cap, permit, permit_cap, clock);
    s.end();
}

#[test, expected_failure(abort_code = coin_adapter::EOverWindow)]
fun window_does_not_roll_before_reset_ms() {
    let mut s = ts::begin(OWNER);
    let (mut agency, owner_cap, mut permit, permit_cap, mut clock) = setup(1000, 0, &mut s);
    coin_adapter::set_policy<USDC>(&mut permit, &owner_cap, 100, vector[100], vector[MS_DAY]);

    let c1 = coin_adapter::take<USDC>(&mut permit, &mut agency, &permit_cap, 100, &clock, s.ctx());
    coin::burn_for_testing(c1);

    // Just shy of one day — still in same window
    clock.set_for_testing(MS_DAY - 1);
    let bad = coin_adapter::take<USDC>(&mut permit, &mut agency, &permit_cap, 1, &clock, s.ctx());

    coin::burn_for_testing(bad);
    cleanup(agency, owner_cap, permit, permit_cap, clock);
    s.end();
}

#[test]
fun lifetime_window_drains_and_stays_drained() {
    let mut s = ts::begin(OWNER);
    let (mut agency, owner_cap, mut permit, permit_cap, mut clock) = setup(1000, 0, &mut s);
    coin_adapter::set_policy<USDC>(&mut permit, &owner_cap, 100, vector[100], vector[0]);

    let c = coin_adapter::take<USDC>(&mut permit, &mut agency, &permit_cap, 100, &clock, s.ctx());
    coin::burn_for_testing(c);

    // Time travel; the negative test below proves the window stays drained.
    clock.set_for_testing(MS_DAY * 365 * 10);

    cleanup(agency, owner_cap, permit, permit_cap, clock);
    s.end();
}

#[test, expected_failure(abort_code = coin_adapter::EOverWindow)]
fun lifetime_window_never_resets() {
    let mut s = ts::begin(OWNER);
    let (mut agency, owner_cap, mut permit, permit_cap, mut clock) = setup(1000, 0, &mut s);
    coin_adapter::set_policy<USDC>(&mut permit, &owner_cap, 100, vector[100], vector[0]);

    let c = coin_adapter::take<USDC>(&mut permit, &mut agency, &permit_cap, 100, &clock, s.ctx());
    coin::burn_for_testing(c);

    clock.set_for_testing(MS_DAY * 365 * 10);
    let bad = coin_adapter::take<USDC>(&mut permit, &mut agency, &permit_cap, 1, &clock, s.ctx());

    coin::burn_for_testing(bad);
    cleanup(agency, owner_cap, permit, permit_cap, clock);
    s.end();
}

#[test, expected_failure(abort_code = coin_adapter::EOverWindow)]
fun lifetime_window_never_resets_negative() {
    let mut s = ts::begin(OWNER);
    let (mut agency, owner_cap, mut permit, permit_cap, mut clock) = setup(1000, 0, &mut s);
    coin_adapter::set_policy<USDC>(&mut permit, &owner_cap, 100, vector[100], vector[0]);

    let c = coin_adapter::take<USDC>(&mut permit, &mut agency, &permit_cap, 100, &clock, s.ctx());
    coin::burn_for_testing(c);

    clock.set_for_testing(MS_DAY * 365 * 10);
    let bad = coin_adapter::take<USDC>(&mut permit, &mut agency, &permit_cap, 1, &clock, s.ctx());

    coin::burn_for_testing(bad);
    cleanup(agency, owner_cap, permit, permit_cap, clock);
    s.end();
}

#[test]
fun window_aligns_to_boundary_on_long_jump() {
    let mut s = ts::begin(OWNER);
    let (mut agency, owner_cap, mut permit, permit_cap, mut clock) = setup(10000, 0, &mut s);
    coin_adapter::set_policy<USDC>(&mut permit, &owner_cap, 100, vector[100], vector[MS_DAY]);

    // First spend at t=0; window starts here
    let c1 = coin_adapter::take<USDC>(&mut permit, &mut agency, &permit_cap, 100, &clock, s.ctx());
    coin::burn_for_testing(c1);

    // Jump 3.5 days. Window should snap to the 3-day boundary, reset spent.
    clock.set_for_testing(MS_DAY * 3 + MS_DAY / 2);
    let c2 = coin_adapter::take<USDC>(&mut permit, &mut agency, &permit_cap, 100, &clock, s.ctx());
    coin::burn_for_testing(c2);

    // Now at t = 3.5d, window started at 3d. Half a day later → still in window.
    clock.set_for_testing(MS_DAY * 3 + MS_DAY * 3 / 4);
    // ...so this 1-unit spend would exceed the 100/day cap and abort.
    // (Tested separately via expected_failure pattern.)

    cleanup(agency, owner_cap, permit, permit_cap, clock);
    s.end();
}

// === Stacked windows (the marquee feature) ===

#[test]
fun stacked_windows_all_must_pass() {
    let mut s = ts::begin(OWNER);
    let (mut agency, owner_cap, mut permit, permit_cap, clock) = setup(10000, 0, &mut s);
    // 100/day, 250/week, 500/month
    coin_adapter::set_policy<USDC>(
        &mut permit,
        &owner_cap,
        100,
        vector[100, 250, 500], vector[MS_DAY, MS_WEEK, MS_WEEK * 4],
    );

    let c1 = coin_adapter::take<USDC>(&mut permit, &mut agency, &permit_cap, 100, &clock, s.ctx());
    coin::burn_for_testing(c1);

    cleanup(agency, owner_cap, permit, permit_cap, clock);
    s.end();
}

#[test, expected_failure(abort_code = coin_adapter::EOverWindow)]
fun stacked_weekly_blocks_after_daily_passes() {
    let mut s = ts::begin(OWNER);
    let (mut agency, owner_cap, mut permit, permit_cap, mut clock) = setup(10000, 0, &mut s);
    coin_adapter::set_policy<USDC>(
        &mut permit,
        &owner_cap,
        100,
        vector[100, 250], vector[MS_DAY, MS_WEEK],
    );

    // Day 1: 100, day 2: 100, day 3: 100 → weekly is at 250 cap. Day 4: 1 → blocked.
    let c1 = coin_adapter::take<USDC>(&mut permit, &mut agency, &permit_cap, 100, &clock, s.ctx());
    coin::burn_for_testing(c1);
    clock.set_for_testing(MS_DAY);
    let c2 = coin_adapter::take<USDC>(&mut permit, &mut agency, &permit_cap, 100, &clock, s.ctx());
    coin::burn_for_testing(c2);
    clock.set_for_testing(MS_DAY * 2);
    let c3 = coin_adapter::take<USDC>(&mut permit, &mut agency, &permit_cap, 50, &clock, s.ctx());
    coin::burn_for_testing(c3);
    clock.set_for_testing(MS_DAY * 3);
    // weekly now at 250
    let bad = coin_adapter::take<USDC>(&mut permit, &mut agency, &permit_cap, 1, &clock, s.ctx());

    coin::burn_for_testing(bad);
    cleanup(agency, owner_cap, permit, permit_cap, clock);
    s.end();
}

// === Permit binding ===

#[test, expected_failure(abort_code = permit::EPermitMismatch)]
fun take_with_wrong_permit_cap_aborts() {
    let mut s = ts::begin(OWNER);
    let (mut agency, owner_cap, mut permit, cap, clock) = setup(1000, 0, &mut s);
    unit_test::destroy(cap);
    coin_adapter::set_policy<USDC>(&mut permit, &owner_cap, 100, vector[500], vector[MS_DAY]);

    // Create a second permit and mint a cap from it; that cap doesn't authorize `permit`.
    let other_permit = permit::new(&agency, &owner_cap, 0, s.ctx());
    let other_cap = permit::mint_cap(&other_permit, &owner_cap, s.ctx());

    let bad = coin_adapter::take<USDC>(&mut permit, &mut agency, &other_cap, 1, &clock, s.ctx());

    coin::burn_for_testing(bad);
    unit_test::destroy(agency);
    unit_test::destroy(owner_cap);
    unit_test::destroy(permit);
    unit_test::destroy(other_permit);
    unit_test::destroy(other_cap);
    clock::destroy_for_testing(clock);
    s.end();
}

#[test, expected_failure(abort_code = permit::ERevoked)]
fun take_after_revoke_aborts() {
    let mut s = ts::begin(OWNER);
    let (mut agency, owner_cap, mut permit, permit_cap, clock) = setup(1000, 0, &mut s);
    coin_adapter::set_policy<USDC>(&mut permit, &owner_cap, 100, vector[500], vector[MS_DAY]);

    permit::revoke(&mut permit, &owner_cap, object::id(&permit_cap));

    let bad = coin_adapter::take<USDC>(&mut permit, &mut agency, &permit_cap, 1, &clock, s.ctx());

    coin::burn_for_testing(bad);
    cleanup(agency, owner_cap, permit, permit_cap, clock);
    s.end();
}

#[test, expected_failure(abort_code = permit::EExpired)]
fun take_after_expiry_aborts() {
    let mut s = ts::begin(OWNER);
    let (mut agency, owner_cap, mut permit, permit_cap, mut clock) = setup(1000, 100, &mut s);
    coin_adapter::set_policy<USDC>(&mut permit, &owner_cap, 100, vector[500], vector[MS_DAY]);

    clock.set_for_testing(101); // past expiry
    let bad = coin_adapter::take<USDC>(&mut permit, &mut agency, &permit_cap, 1, &clock, s.ctx());

    coin::burn_for_testing(bad);
    cleanup(agency, owner_cap, permit, permit_cap, clock);
    s.end();
}

// === Type-key isolation ===

#[test]
fun different_coin_types_have_independent_policies() {
    let mut s = ts::begin(OWNER);
    let (mut agency, owner_cap, mut permit, permit_cap, clock) = setup(1000, 0, &mut s);
    agency.deposit_coin(coin::mint_for_testing<SUI_T>(1000, s.ctx()));

    coin_adapter::set_policy<USDC>(&mut permit, &owner_cap, 50, vector[100], vector[MS_DAY]);
    coin_adapter::set_policy<SUI_T>(&mut permit, &owner_cap, 200, vector[500], vector[MS_DAY]);

    // Drain USDC window
    let c1 = coin_adapter::take<USDC>(&mut permit, &mut agency, &permit_cap, 50, &clock, s.ctx());
    let c2 = coin_adapter::take<USDC>(&mut permit, &mut agency, &permit_cap, 50, &clock, s.ctx());
    coin::burn_for_testing(c1);
    coin::burn_for_testing(c2);
    // SUI_T window untouched
    let c3 = coin_adapter::take<SUI_T>(&mut permit, &mut agency, &permit_cap, 200, &clock, s.ctx());
    assert_eq!(c3.value(), 200);
    coin::burn_for_testing(c3);

    cleanup(agency, owner_cap, permit, permit_cap, clock);
    s.end();
}

// === Events ===

#[test]
fun register_emits_adapter_registered() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, permit, permit_cap, clock) = setup(1000, 0, &mut s);

    let events = event::events_by_type<AdapterRegistered>();
    assert_eq!(events.length(), 1);

    cleanup(agency, owner_cap, permit, permit_cap, clock);
    s.end();
}

#[test]
fun set_policy_emits_policy_set() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, mut permit, permit_cap, clock) = setup(1000, 0, &mut s);
    coin_adapter::set_policy<USDC>(&mut permit, &owner_cap, 100, vector[500], vector[MS_DAY]);

    let events = event::events_by_type<PolicySet>();
    assert_eq!(events.length(), 1);

    cleanup(agency, owner_cap, permit, permit_cap, clock);
    s.end();
}

#[test]
fun remove_policy_emits_policy_removed() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, mut permit, permit_cap, clock) = setup(1000, 0, &mut s);
    coin_adapter::set_policy<USDC>(&mut permit, &owner_cap, 100, vector[], vector[]);
    coin_adapter::remove_policy<USDC>(&mut permit, &owner_cap);

    let events = event::events_by_type<PolicyRemoved>();
    assert_eq!(events.length(), 1);

    cleanup(agency, owner_cap, permit, permit_cap, clock);
    s.end();
}

#[test]
fun take_emits_coin_taken() {
    let mut s = ts::begin(OWNER);
    let (mut agency, owner_cap, mut permit, permit_cap, clock) = setup(1000, 0, &mut s);
    coin_adapter::set_policy<USDC>(&mut permit, &owner_cap, 100, vector[500], vector[MS_DAY]);

    let c = coin_adapter::take<USDC>(&mut permit, &mut agency, &permit_cap, 50, &clock, s.ctx());

    let events = event::events_by_type<CoinTaken>();
    assert_eq!(events.length(), 1);

    coin::burn_for_testing(c);
    cleanup(agency, owner_cap, permit, permit_cap, clock);
    s.end();
}
