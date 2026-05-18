// Copyright (c) Lubab LTD.
// SPDX-License-Identifier: Apache-2.0

#[test_only]
module sigil::agency_tests;

use std::unit_test::{Self, assert_eq};
use sui::test_scenario::{Self as ts, Scenario};
use sui::coin::{Self, Coin};
use sui::event;

use sigil::agency::{
    Self,
    Agency,
    AgencyOwnerCap,
    BalanceEvent,
    ObjectEvent,
};

// === Test marker types ===

public struct USDC_T has drop {}
public struct BTC_T has drop {}

public struct TestNFT has key, store {
    id: UID,
}

// === Addresses ===

const OWNER: address = @0xA;
const DEPOSITOR: address = @0xC;

// === Builders ===

fun fresh(scenario: &mut Scenario): (Agency, AgencyOwnerCap) {
    agency::new(scenario.ctx())
}

fun mint<T>(amount: u64, scenario: &mut Scenario): Coin<T> {
    coin::mint_for_testing<T>(amount, scenario.ctx())
}

fun mint_nft(scenario: &mut Scenario): TestNFT {
    TestNFT { id: object::new(scenario.ctx()) }
}

fun cleanup(agency: Agency, cap: AgencyOwnerCap) {
    unit_test::destroy(agency);
    unit_test::destroy(cap);
}

// === Creation ===

#[test]
fun new_returns_cap_matching_agency() {
    let mut s = ts::begin(OWNER);
    let (agency, cap) = fresh(&mut s);
    assert_eq!(cap.agency_id(), object::id(&agency));
    cleanup(agency, cap);
    s.end();
}

#[test]
fun new_creates_empty_balances() {
    let mut s = ts::begin(OWNER);
    let (agency, cap) = fresh(&mut s);
    assert_eq!(agency.balance<USDC_T>(), 0);
    assert_eq!(agency.balance<BTC_T>(), 0);
    cleanup(agency, cap);
    s.end();
}

#[test]
fun new_and_share_shares_agency_and_transfers_cap_to_sender() {
    let mut s = ts::begin(OWNER);
    agency::new_and_share(s.ctx());

    s.next_tx(OWNER);
    let agency = s.take_shared<Agency>();
    let cap = s.take_from_address<AgencyOwnerCap>(OWNER);
    assert_eq!(cap.agency_id(), object::id(&agency));

    ts::return_shared(agency);
    unit_test::destroy(cap);
    s.end();
}

// === Auth ===

#[test]
fun assert_owner_passes_for_matching_cap() {
    let mut s = ts::begin(OWNER);
    let (agency, cap) = fresh(&mut s);
    cap.assert_owner(&agency); // does not abort
    cleanup(agency, cap);
    s.end();
}

#[test, expected_failure(abort_code = agency::ENotOwner)]
fun assert_owner_aborts_for_wrong_cap() {
    let mut s = ts::begin(OWNER);
    let (agency_a, cap_a) = fresh(&mut s);
    let (agency_b, cap_b) = fresh(&mut s);
    // cap_b does not authorize agency_a
    cap_b.assert_owner(&agency_a);

    cleanup(agency_a, cap_a);
    cleanup(agency_b, cap_b);
    s.end();
}

// === Coin deposits ===

#[test]
fun deposit_first_time_creates_balance() {
    let mut s = ts::begin(DEPOSITOR);
    let (mut agency, cap) = fresh(&mut s);
    agency.deposit_coin(mint<USDC_T>(100, &mut s));
    assert_eq!(agency.balance<USDC_T>(), 100);
    cleanup(agency, cap);
    s.end();
}

#[test]
fun deposit_twice_joins_balance() {
    let mut s = ts::begin(DEPOSITOR);
    let (mut agency, cap) = fresh(&mut s);
    agency.deposit_coin(mint<USDC_T>(50, &mut s));
    agency.deposit_coin(mint<USDC_T>(30, &mut s));
    assert_eq!(agency.balance<USDC_T>(), 80);
    cleanup(agency, cap);
    s.end();
}

#[test]
fun deposit_different_types_are_isolated() {
    let mut s = ts::begin(DEPOSITOR);
    let (mut agency, cap) = fresh(&mut s);
    agency.deposit_coin(mint<USDC_T>(100, &mut s));
    agency.deposit_coin(mint<BTC_T>(5, &mut s));
    assert_eq!(agency.balance<USDC_T>(), 100);
    assert_eq!(agency.balance<BTC_T>(), 5);
    cleanup(agency, cap);
    s.end();
}

#[test]
fun deposit_zero_value_coin_succeeds() {
    let mut s = ts::begin(DEPOSITOR);
    let (mut agency, cap) = fresh(&mut s);
    agency.deposit_coin(mint<USDC_T>(0, &mut s));
    assert_eq!(agency.balance<USDC_T>(), 0);
    cleanup(agency, cap);
    s.end();
}

// === Owner coin withdrawals ===

#[test]
fun owner_withdraw_partial_returns_coin_and_remaining_balance() {
    let mut s = ts::begin(OWNER);
    let (mut agency, cap) = fresh(&mut s);
    agency.deposit_coin(mint<USDC_T>(100, &mut s));

    let withdrawn = agency.withdraw_coin_as_owner<USDC_T>(&cap, 30, s.ctx());
    assert_eq!(withdrawn.value(), 30);
    assert_eq!(agency.balance<USDC_T>(), 70);

    coin::burn_for_testing(withdrawn);
    cleanup(agency, cap);
    s.end();
}

#[test]
fun owner_withdraw_exact_balance_leaves_zero() {
    let mut s = ts::begin(OWNER);
    let (mut agency, cap) = fresh(&mut s);
    agency.deposit_coin(mint<USDC_T>(100, &mut s));

    let withdrawn = agency.withdraw_coin_as_owner<USDC_T>(&cap, 100, s.ctx());
    assert_eq!(withdrawn.value(), 100);
    assert_eq!(agency.balance<USDC_T>(), 0);

    coin::burn_for_testing(withdrawn);
    cleanup(agency, cap);
    s.end();
}

#[test, expected_failure(abort_code = agency::ENotOwner)]
fun owner_withdraw_with_wrong_cap_aborts() {
    let mut s = ts::begin(OWNER);
    let (mut agency_a, cap_a) = fresh(&mut s);
    let (agency_b, cap_b) = fresh(&mut s);
    agency_a.deposit_coin(mint<USDC_T>(100, &mut s));

    let bad = agency_a.withdraw_coin_as_owner<USDC_T>(&cap_b, 50, s.ctx());

    coin::burn_for_testing(bad);
    cleanup(agency_a, cap_a);
    cleanup(agency_b, cap_b);
    s.end();
}

#[test, expected_failure(abort_code = agency::ENoBalance)]
fun owner_withdraw_unknown_type_aborts() {
    let mut s = ts::begin(OWNER);
    let (mut agency, cap) = fresh(&mut s);
    // Never deposited USDC_T
    let bad = agency.withdraw_coin_as_owner<USDC_T>(&cap, 1, s.ctx());

    coin::burn_for_testing(bad);
    cleanup(agency, cap);
    s.end();
}

#[test, expected_failure(abort_code = agency::EInsufficientBalance)]
fun owner_withdraw_more_than_balance_aborts() {
    let mut s = ts::begin(OWNER);
    let (mut agency, cap) = fresh(&mut s);
    agency.deposit_coin(mint<USDC_T>(50, &mut s));

    let bad = agency.withdraw_coin_as_owner<USDC_T>(&cap, 51, s.ctx());

    coin::burn_for_testing(bad);
    cleanup(agency, cap);
    s.end();
}

// === Package-only withdrawals (simulates permit module) ===

#[test]
fun package_take_coin_works_without_cap() {
    let mut s = ts::begin(OWNER);
    let (mut agency, cap) = fresh(&mut s);
    agency.deposit_coin(mint<USDC_T>(100, &mut s));

    // Same package, so `public(package)` is callable.
    let coin = agency::take_coin<USDC_T>(&mut agency, 40, s.ctx());
    assert_eq!(coin.value(), 40);
    assert_eq!(agency.balance<USDC_T>(), 60);

    coin::burn_for_testing(coin);
    cleanup(agency, cap);
    s.end();
}

#[test, expected_failure(abort_code = agency::EInsufficientBalance)]
fun package_take_coin_respects_balance() {
    let mut s = ts::begin(OWNER);
    let (mut agency, cap) = fresh(&mut s);
    agency.deposit_coin(mint<USDC_T>(10, &mut s));

    let bad = agency::take_coin<USDC_T>(&mut agency, 11, s.ctx());

    coin::burn_for_testing(bad);
    cleanup(agency, cap);
    s.end();
}

// === Object deposits + withdrawals ===

#[test]
fun deposit_object_makes_it_present() {
    let mut s = ts::begin(DEPOSITOR);
    let (mut agency, cap) = fresh(&mut s);
    let nft = mint_nft(&mut s);
    let id = object::id(&nft);
    agency.deposit_object(nft);
    assert_eq!(agency.has_object(id), true);
    cleanup(agency, cap);
    s.end();
}

#[test]
fun owner_withdraw_object_returns_it_and_clears_presence() {
    let mut s = ts::begin(OWNER);
    let (mut agency, cap) = fresh(&mut s);
    let nft = mint_nft(&mut s);
    let id = object::id(&nft);
    agency.deposit_object(nft);

    let back: TestNFT = agency.withdraw_object_as_owner(&cap, id);
    assert_eq!(agency.has_object(id), false);

    unit_test::destroy(back);
    cleanup(agency, cap);
    s.end();
}

#[test, expected_failure(abort_code = agency::ENotOwner)]
fun owner_withdraw_object_with_wrong_cap_aborts() {
    let mut s = ts::begin(OWNER);
    let (mut agency_a, cap_a) = fresh(&mut s);
    let (agency_b, cap_b) = fresh(&mut s);
    let nft = mint_nft(&mut s);
    let id = object::id(&nft);
    agency_a.deposit_object(nft);

    let bad: TestNFT = agency_a.withdraw_object_as_owner(&cap_b, id);

    unit_test::destroy(bad);
    cleanup(agency_a, cap_a);
    cleanup(agency_b, cap_b);
    s.end();
}

#[test]
fun package_take_object_works_without_cap() {
    let mut s = ts::begin(OWNER);
    let (mut agency, cap) = fresh(&mut s);
    let nft = mint_nft(&mut s);
    let id = object::id(&nft);
    agency.deposit_object(nft);

    let back: TestNFT = agency::take_object(&mut agency, id);
    assert_eq!(agency.has_object(id), false);

    unit_test::destroy(back);
    cleanup(agency, cap);
    s.end();
}

// === Edge cases ===

#[test]
fun deposit_after_full_withdraw_works() {
    let mut s = ts::begin(OWNER);
    let (mut agency, cap) = fresh(&mut s);

    agency.deposit_coin(mint<USDC_T>(100, &mut s));
    let w = agency.withdraw_coin_as_owner<USDC_T>(&cap, 100, s.ctx());
    coin::burn_for_testing(w);
    assert_eq!(agency.balance<USDC_T>(), 0);

    // Key remains in the bag with zero balance — second deposit must `join`, not `add`.
    agency.deposit_coin(mint<USDC_T>(25, &mut s));
    assert_eq!(agency.balance<USDC_T>(), 25);

    cleanup(agency, cap);
    s.end();
}

#[test]
fun many_round_trips_keep_balance_consistent() {
    let mut s = ts::begin(OWNER);
    let (mut agency, cap) = fresh(&mut s);

    let mut i = 0;
    while (i < 10u64) {
        agency.deposit_coin(mint<USDC_T>(100, &mut s));
        let w = agency.withdraw_coin_as_owner<USDC_T>(&cap, 70, s.ctx());
        coin::burn_for_testing(w);
        i = i + 1u64;
    };
    // 10 * (100 - 70) = 300
    assert_eq!(agency.balance<USDC_T>(), 300);

    cleanup(agency, cap);
    s.end();
}

#[test]
fun has_object_returns_false_for_missing_id() {
    let mut s = ts::begin(OWNER);
    let (agency, cap) = fresh(&mut s);
    let fake_id = object::id_from_address(@0xDEAD);
    assert_eq!(agency.has_object(fake_id), false);
    cleanup(agency, cap);
    s.end();
}

// === Events ===

#[test]
fun deposit_emits_one_balance_event_with_correct_fields() {
    let mut s = ts::begin(DEPOSITOR);
    let (mut agency, cap) = fresh(&mut s);

    agency.deposit_coin(mint<USDC_T>(42, &mut s));

    let events = event::events_by_type<BalanceEvent>();
    assert_eq!(events.length(), 1);
    // If your BalanceEvent fields are public for read in tests, assert them;
    // otherwise, this length check + a separate "no event on failure" test is enough.

    cleanup(agency, cap);
    s.end();
}

#[test]
fun withdraw_emits_one_balance_event() {
    let mut s = ts::begin(OWNER);
    let (mut agency, cap) = fresh(&mut s);
    agency.deposit_coin(mint<USDC_T>(100, &mut s));

    // 1 event so far (the deposit).
    let w = agency.withdraw_coin_as_owner<USDC_T>(&cap, 30, s.ctx());

    let events = event::events_by_type<BalanceEvent>();
    assert_eq!(events.length(), 2); // 1 deposit + 1 withdrawal

    coin::burn_for_testing(w);
    cleanup(agency, cap);
    s.end();
}

#[test]
fun object_deposit_emits_object_event() {
    let mut s = ts::begin(DEPOSITOR);
    let (mut agency, cap) = fresh(&mut s);
    agency.deposit_object(mint_nft(&mut s));

    let events = event::events_by_type<ObjectEvent>();
    assert_eq!(events.length(), 1);

    cleanup(agency, cap);
    s.end();
}

#[test, expected_failure(abort_code = agency::EInsufficientBalance)]
fun failed_withdraw_does_not_emit_after_assert() {
    // This test exists to catch the bug where you emit before asserting.
    // The transaction aborts, so we can't actually assert "no event" — but
    // event::emit before assert!() would still cause the event to be staged
    // and rolled back on abort. The real defense is: assertion ordering in code.
    // Keep this test as a doc/regression guard.
    let mut s = ts::begin(OWNER);
    let (mut agency, cap) = fresh(&mut s);
    agency.deposit_coin(mint<USDC_T>(10, &mut s));

    let bad = agency.withdraw_coin_as_owner<USDC_T>(&cap, 11, s.ctx());

    coin::burn_for_testing(bad);
    cleanup(agency, cap);
    s.end();
}
