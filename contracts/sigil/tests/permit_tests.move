// Copyright (c) Lubab LTD.
// SPDX-License-Identifier: Apache-2.0

#[test_only]
module sigil::permit_tests;

use std::unit_test::{Self, assert_eq};
use std::{u64};
use sui::clock::{Self, Clock};
use sui::test_scenario::{Self as ts, Scenario};
use sui::event;

use sigil::agency::{Self, Agency, AgencyOwnerCap};
use sigil::permit::{
    Self,
    Permit,
    PermitCap,
    PermitCreated,
    PermitCapMinted,
    PermitCapRevoked,
    PermitExpiryUpdated,
};

// === Test witnesses (stand in for real adapter witnesses) ===

public struct AdapterA has drop {}
public struct AdapterB has drop {}

public struct ConfigA has store, drop { value: u64 }
public struct ConfigB has store, drop { label: vector<u8> }

// === Addresses ===

const OWNER: address = @0xA;

// === Builders ===

fun fresh_agency(s: &mut Scenario): (Agency, AgencyOwnerCap) {
    agency::new(s.ctx())
}

fun fresh_permit(
    agency: &Agency,
    cap: &AgencyOwnerCap,
    expires_at: u64,
    s: &mut Scenario,
): Permit {
    permit::new(agency, cap, expires_at, s.ctx())
}

/// Complete setup: agency + permit + owner cap + agent's permit cap, no expiry.
fun setup_no_expiry(s: &mut Scenario): (Agency, AgencyOwnerCap, Permit, PermitCap) {
    let (agency, owner_cap) = fresh_agency(s);
    let permit = fresh_permit(&agency, &owner_cap, 0, s);
    let permit_cap = permit::mint_cap(&permit, &owner_cap, s.ctx());
    (agency, owner_cap, permit, permit_cap)
}

fun cleanup(agency: Agency, owner_cap: AgencyOwnerCap, permit: Permit) {
    unit_test::destroy(agency);
    unit_test::destroy(owner_cap);
    unit_test::destroy(permit);
}

fun mk_clock(time_ms: u64, s: &mut Scenario): Clock {
    let mut c = clock::create_for_testing(s.ctx());
    c.set_for_testing(time_ms);
    c
}

// === Creation ===

#[test]
fun new_binds_permit_to_agency() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap) = fresh_agency(&mut s);
    let permit = fresh_permit(&agency, &owner_cap, 0, &mut s);

    assert_eq!(permit.agency_id(), object::id(&agency));
    assert_eq!(permit.expires_at(), 0);

    cleanup(agency, owner_cap, permit);
    s.end();
}

#[test]
fun new_stores_provided_expiry() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap) = fresh_agency(&mut s);
    let permit = fresh_permit(&agency, &owner_cap, 1_000_000, &mut s);

    assert_eq!(permit.expires_at(), 1_000_000);

    cleanup(agency, owner_cap, permit);
    s.end();
}

#[test, expected_failure(abort_code = agency::ENotOwner)]
fun new_with_wrong_cap_aborts() {
    let mut s = ts::begin(OWNER);
    let (agency_a, cap_a) = fresh_agency(&mut s);
    let (agency_b, cap_b) = fresh_agency(&mut s);

    // cap_b does not authorize agency_a
    let bad = fresh_permit(&agency_a, &cap_b, 0, &mut s);

    cleanup(agency_a, cap_a, bad);
    unit_test::destroy(agency_b);
    unit_test::destroy(cap_b);
    s.end();
}

// === Cap minting ===

#[test]
fun mint_cap_links_to_permit() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, permit, permit_cap) = setup_no_expiry(&mut s);

    assert_eq!(permit_cap.permit_id(), object::id(&permit));

    unit_test::destroy(permit_cap);
    cleanup(agency, owner_cap, permit);
    s.end();
}

#[test]
fun mint_multiple_caps_produces_distinct_ids() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, permit, cap1) = setup_no_expiry(&mut s);
    let cap2 = permit::mint_cap(&permit, &owner_cap, s.ctx());

    assert!(object::id(&cap1) != object::id(&cap2), 99);

    unit_test::destroy(cap1);
    unit_test::destroy(cap2);
    cleanup(agency, owner_cap, permit);
    s.end();
}

#[test, expected_failure(abort_code = permit::EAgencyMismatch)]
fun mint_cap_with_wrong_owner_aborts() {
    let mut s = ts::begin(OWNER);
    let (agency_a, cap_a) = fresh_agency(&mut s);
    let (agency_b, cap_b) = fresh_agency(&mut s);
    let permit_a = fresh_permit(&agency_a, &cap_a, 0, &mut s);

    // cap_b cannot mint caps on permit_a
    let bad = permit::mint_cap(&permit_a, &cap_b, s.ctx());

    unit_test::destroy(bad);
    cleanup(agency_a, cap_a, permit_a);
    unit_test::destroy(agency_b);
    unit_test::destroy(cap_b);
    s.end();
}

// === Revocation ===

#[test]
fun revoke_marks_cap_as_revoked() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, mut permit, permit_cap) = setup_no_expiry(&mut s);
    let cap_id = object::id(&permit_cap);

    assert_eq!(permit.is_revoked(cap_id), false);
    permit::revoke(&mut permit, &owner_cap, cap_id);
    assert_eq!(permit.is_revoked(cap_id), true);

    unit_test::destroy(permit_cap);
    cleanup(agency, owner_cap, permit);
    s.end();
}

#[test]
fun revoke_is_idempotent() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, mut permit, permit_cap) = setup_no_expiry(&mut s);
    let cap_id = object::id(&permit_cap);

    permit::revoke(&mut permit, &owner_cap, cap_id);
    permit::revoke(&mut permit, &owner_cap, cap_id); // must not abort
    assert_eq!(permit.is_revoked(cap_id), true);

    unit_test::destroy(permit_cap);
    cleanup(agency, owner_cap, permit);
    s.end();
}

#[test]
fun revoke_unknown_id_is_noop() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, mut permit, permit_cap) = setup_no_expiry(&mut s);
    let fake_id = object::id_from_address(@0xDEAD);

    permit::revoke(&mut permit, &owner_cap, fake_id);
    assert_eq!(permit.is_revoked(fake_id), true); // we just added it
    // (intentional: revoke is a setter, not a validator)

    unit_test::destroy(permit_cap);
    cleanup(agency, owner_cap, permit);
    s.end();
}

#[test, expected_failure(abort_code = permit::EAgencyMismatch)]
fun revoke_with_wrong_owner_aborts() {
    let mut s = ts::begin(OWNER);
    let (agency_a, cap_a) = fresh_agency(&mut s);
    let (agency_b, cap_b) = fresh_agency(&mut s);
    let mut permit_a = fresh_permit(&agency_a, &cap_a, 0, &mut s);
    let permit_cap = permit::mint_cap(&permit_a, &cap_a, s.ctx());
    let cap_id = object::id(&permit_cap);

    permit::revoke(&mut permit_a, &cap_b, cap_id);

    unit_test::destroy(permit_cap);
    cleanup(agency_a, cap_a, permit_a);
    unit_test::destroy(agency_b);
    unit_test::destroy(cap_b);
    s.end();
}

// === Expiry ===

#[test]
fun set_expiry_updates_value() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, mut permit, permit_cap) = setup_no_expiry(&mut s);

    permit::set_expiry(&mut permit, &owner_cap, 500);
    assert_eq!(permit.expires_at(), 500);
    permit::set_expiry(&mut permit, &owner_cap, 0);
    assert_eq!(permit.expires_at(), 0);

    unit_test::destroy(permit_cap);
    cleanup(agency, owner_cap, permit);
    s.end();
}

#[test, expected_failure(abort_code = permit::EAgencyMismatch)]
fun set_expiry_with_wrong_owner_aborts() {
    let mut s = ts::begin(OWNER);
    let (agency_a, cap_a) = fresh_agency(&mut s);
    let (agency_b, cap_b) = fresh_agency(&mut s);
    let mut permit_a = fresh_permit(&agency_a, &cap_a, 0, &mut s);

    permit::set_expiry(&mut permit_a, &cap_b, 1000);

    cleanup(agency_a, cap_a, permit_a);
    unit_test::destroy(agency_b);
    unit_test::destroy(cap_b);
    s.end();
}

// === assert_active ===

#[test]
fun assert_active_passes_for_fresh_cap() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, permit, permit_cap) = setup_no_expiry(&mut s);
    let clock = mk_clock(0, &mut s);

    permit.assert_active(&permit_cap, &clock); // does not abort

    clock::destroy_for_testing(clock);
    unit_test::destroy(permit_cap);
    cleanup(agency, owner_cap, permit);
    s.end();
}

#[test, expected_failure(abort_code = permit::EPermitMismatch)]
fun assert_active_with_wrong_cap_aborts() {
    let mut s = ts::begin(OWNER);
    let (agency_a, cap_a) = fresh_agency(&mut s);
    let (agency_b, cap_b) = fresh_agency(&mut s);
    let permit_a = fresh_permit(&agency_a, &cap_a, 0, &mut s);
    let permit_b = fresh_permit(&agency_b, &cap_b, 0, &mut s);
    let cap_for_b = permit::mint_cap(&permit_b, &cap_b, s.ctx());
    let clock = mk_clock(0, &mut s);

    // cap belongs to permit_b but we check it against permit_a
    permit_a.assert_active(&cap_for_b, &clock);

    clock::destroy_for_testing(clock);
    unit_test::destroy(cap_for_b);
    cleanup(agency_a, cap_a, permit_a);
    cleanup(agency_b, cap_b, permit_b);
    s.end();
}

#[test, expected_failure(abort_code = permit::ERevoked)]
fun assert_active_after_revoke_aborts() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, mut permit, permit_cap) = setup_no_expiry(&mut s);
    let clock = mk_clock(0, &mut s);

    permit::revoke(&mut permit, &owner_cap, object::id(&permit_cap));
    permit.assert_active(&permit_cap, &clock);

    clock::destroy_for_testing(clock);
    unit_test::destroy(permit_cap);
    cleanup(agency, owner_cap, permit);
    s.end();
}

#[test]
fun assert_active_passes_before_expiry() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap) = fresh_agency(&mut s);
    let permit = fresh_permit(&agency, &owner_cap, 1000, &mut s);
    let permit_cap = permit::mint_cap(&permit, &owner_cap, s.ctx());
    let clock = mk_clock(999, &mut s);

    permit.assert_active(&permit_cap, &clock); // 999 < 1000

    clock::destroy_for_testing(clock);
    unit_test::destroy(permit_cap);
    cleanup(agency, owner_cap, permit);
    s.end();
}

#[test, expected_failure(abort_code = permit::EExpired)]
fun assert_active_at_expiry_aborts() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap) = fresh_agency(&mut s);
    let permit = fresh_permit(&agency, &owner_cap, 1000, &mut s);
    let permit_cap = permit::mint_cap(&permit, &owner_cap, s.ctx());
    let clock = mk_clock(1000, &mut s); // boundary: clock >= expires_at => expired

    permit.assert_active(&permit_cap, &clock);

    clock::destroy_for_testing(clock);
    unit_test::destroy(permit_cap);
    cleanup(agency, owner_cap, permit);
    s.end();
}

#[test, expected_failure(abort_code = permit::EExpired)]
fun assert_active_after_expiry_aborts() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap) = fresh_agency(&mut s);
    let permit = fresh_permit(&agency, &owner_cap, 1000, &mut s);
    let permit_cap = permit::mint_cap(&permit, &owner_cap, s.ctx());
    let clock = mk_clock(5000, &mut s);

    permit.assert_active(&permit_cap, &clock);

    clock::destroy_for_testing(clock);
    unit_test::destroy(permit_cap);
    cleanup(agency, owner_cap, permit);
    s.end();
}

#[test]
fun zero_expiry_ignores_clock() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, permit, permit_cap) = setup_no_expiry(&mut s);
    let clock = mk_clock(u64::max_value!(), &mut s);

    permit.assert_active(&permit_cap, &clock); // never expires

    clock::destroy_for_testing(clock);
    unit_test::destroy(permit_cap);
    cleanup(agency, owner_cap, permit);
    s.end();
}

// === Adapter slots ===

#[test]
fun register_adapter_makes_it_present() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, mut permit, permit_cap) = setup_no_expiry(&mut s);

    assert_eq!(permit.has_adapter<AdapterA>(), false);
    permit::register_adapter(&mut permit, &owner_cap, AdapterA {}, ConfigA { value: 42 });
    assert_eq!(permit.has_adapter<AdapterA>(), true);

    unit_test::destroy(permit_cap);
    cleanup(agency, owner_cap, permit);
    s.end();
}

#[test]
fun register_two_adapters_are_isolated() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, mut permit, permit_cap) = setup_no_expiry(&mut s);

    permit::register_adapter(&mut permit, &owner_cap, AdapterA {}, ConfigA { value: 1 });
    permit::register_adapter(&mut permit, &owner_cap, AdapterB {}, ConfigB { label: b"hi" });

    assert_eq!(permit.has_adapter<AdapterA>(), true);
    assert_eq!(permit.has_adapter<AdapterB>(), true);

    let a: &ConfigA = permit::config(&permit, AdapterA {});
    let b: &ConfigB = permit::config(&permit, AdapterB {});
    assert_eq!(a.value, 1);
    assert_eq!(b.label, b"hi");

    unit_test::destroy(permit_cap);
    cleanup(agency, owner_cap, permit);
    s.end();
}

#[test, expected_failure(abort_code = permit::EAdapterAlreadyRegistered)]
fun register_same_adapter_twice_aborts() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, mut permit, permit_cap) = setup_no_expiry(&mut s);

    permit::register_adapter(&mut permit, &owner_cap, AdapterA {}, ConfigA { value: 1 });
    permit::register_adapter(&mut permit, &owner_cap, AdapterA {}, ConfigA { value: 2 });

    unit_test::destroy(permit_cap);
    cleanup(agency, owner_cap, permit);
    s.end();
}

#[test, expected_failure(abort_code = permit::EAgencyMismatch)]
fun register_with_wrong_owner_aborts() {
    let mut s = ts::begin(OWNER);
    let (agency_a, cap_a) = fresh_agency(&mut s);
    let (agency_b, cap_b) = fresh_agency(&mut s);
    let mut permit_a = fresh_permit(&agency_a, &cap_a, 0, &mut s);

    permit::register_adapter(&mut permit_a, &cap_b, AdapterA {}, ConfigA { value: 1 });

    cleanup(agency_a, cap_a, permit_a);
    unit_test::destroy(agency_b);
    unit_test::destroy(cap_b);
    s.end();
}

#[test]
fun unregister_removes_and_returns_config() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, mut permit, permit_cap) = setup_no_expiry(&mut s);

    permit::register_adapter(&mut permit, &owner_cap, AdapterA {}, ConfigA { value: 7 });
    let config: ConfigA = permit::unregister_adapter(&mut permit, &owner_cap, AdapterA {});

    assert_eq!(config.value, 7);
    assert_eq!(permit.has_adapter<AdapterA>(), false);

    unit_test::destroy(config);
    unit_test::destroy(permit_cap);
    cleanup(agency, owner_cap, permit);
    s.end();
}

#[test]
fun unregister_then_re_register_is_allowed() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, mut permit, permit_cap) = setup_no_expiry(&mut s);

    permit::register_adapter(&mut permit, &owner_cap, AdapterA {}, ConfigA { value: 1 });
    let old: ConfigA = permit::unregister_adapter(&mut permit, &owner_cap, AdapterA {});
    permit::register_adapter(&mut permit, &owner_cap, AdapterA {}, ConfigA { value: 2 });

    let cur: &ConfigA = permit::config(&permit, AdapterA {});
    assert_eq!(cur.value, 2);

    unit_test::destroy(old);
    unit_test::destroy(permit_cap);
    cleanup(agency, owner_cap, permit);
    s.end();
}

#[test, expected_failure(abort_code = permit::EAdapterMissing)]
fun unregister_missing_aborts() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, mut permit, permit_cap) = setup_no_expiry(&mut s);

    let _: ConfigA = permit::unregister_adapter(&mut permit, &owner_cap, AdapterA {});

    unit_test::destroy(permit_cap);
    cleanup(agency, owner_cap, permit);
    s.end();
}

#[test, expected_failure(abort_code = permit::EAdapterMissing)]
fun config_missing_aborts() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, permit, permit_cap) = setup_no_expiry(&mut s);

    let _: &ConfigA = permit::config(&permit, AdapterA {});

    unit_test::destroy(permit_cap);
    cleanup(agency, owner_cap, permit);
    s.end();
}

#[test]
fun config_mut_updates_persist() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, mut permit, permit_cap) = setup_no_expiry(&mut s);

    permit::register_adapter(&mut permit, &owner_cap, AdapterA {}, ConfigA { value: 1 });
    {
        let c: &mut ConfigA = permit::config_mut(&mut permit, AdapterA {});
        c.value = 99;
    };
    let after: &ConfigA = permit::config(&permit, AdapterA {});
    assert_eq!(after.value, 99);

    unit_test::destroy(permit_cap);
    cleanup(agency, owner_cap, permit);
    s.end();
}

// === Events ===

#[test]
fun new_emits_permit_created() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap) = fresh_agency(&mut s);
    let permit = fresh_permit(&agency, &owner_cap, 1234, &mut s);

    let events = event::events_by_type<PermitCreated>();
    assert_eq!(events.length(), 1);

    cleanup(agency, owner_cap, permit);
    s.end();
}

#[test]
fun mint_emits_permit_cap_minted() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, permit, permit_cap) = setup_no_expiry(&mut s);

    let events = event::events_by_type<PermitCapMinted>();
    assert_eq!(events.length(), 1);

    unit_test::destroy(permit_cap);
    cleanup(agency, owner_cap, permit);
    s.end();
}

#[test]
fun revoke_emits_once_even_when_called_twice() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, mut permit, permit_cap) = setup_no_expiry(&mut s);
    let cap_id = object::id(&permit_cap);

    permit::revoke(&mut permit, &owner_cap, cap_id);
    permit::revoke(&mut permit, &owner_cap, cap_id);

    let events = event::events_by_type<PermitCapRevoked>();
    assert_eq!(events.length(), 1);

    unit_test::destroy(permit_cap);
    cleanup(agency, owner_cap, permit);
    s.end();
}

#[test]
fun set_expiry_emits_each_time() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, mut permit, permit_cap) = setup_no_expiry(&mut s);

    permit::set_expiry(&mut permit, &owner_cap, 1);
    permit::set_expiry(&mut permit, &owner_cap, 2);
    permit::set_expiry(&mut permit, &owner_cap, 0);

    let events = event::events_by_type<PermitExpiryUpdated>();
    assert_eq!(events.length(), 3);

    unit_test::destroy(permit_cap);
    cleanup(agency, owner_cap, permit);
    s.end();
}

// === Cross-module sanity (no adapter required) ===

#[test]
fun assert_agency_matches_correct_pair() {
    let mut s = ts::begin(OWNER);
    let (agency, owner_cap, permit, permit_cap) = setup_no_expiry(&mut s);

    permit.assert_agency(&agency); // does not abort

    unit_test::destroy(permit_cap);
    cleanup(agency, owner_cap, permit);
    s.end();
}

#[test, expected_failure(abort_code = permit::EAgencyMismatch)]
fun assert_agency_aborts_for_wrong_pair() {
    let mut s = ts::begin(OWNER);
    let (agency_a, cap_a) = fresh_agency(&mut s);
    let (agency_b, cap_b) = fresh_agency(&mut s);
    let permit_a = fresh_permit(&agency_a, &cap_a, 0, &mut s);

    permit_a.assert_agency(&agency_b);

    cleanup(agency_a, cap_a, permit_a);
    unit_test::destroy(agency_b);
    unit_test::destroy(cap_b);
    s.end();
}
