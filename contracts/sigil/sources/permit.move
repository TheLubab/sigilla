// Copyright (c) Lubab LTD.
// SPDX-License-Identifier: Apache-2.0

/// `Permit` is a shared object attached to an `Agency`. The holder of an
/// `AgencyOwnerCap` configures it with rules and mints one or more `PermitCap`
/// objects that can be transferred to third-party addresses (for example, AI agents),
/// granting permission to act on balances and objects held by the `Agency` according
/// to the configured policies.
///
/// A `Permit` does not define rules by itself. Instead, it relies on adapter
/// modules, where each adapter defines its own configurable policies and
/// enforcement logic. `Permit` only provides the shared structure and coordination layer.
module sigil::permit;

use sui::clock::Clock;
use sui::dynamic_field as df;
use sui::event;
use sui::vec_set::{Self, VecSet};

use sigil::agency::{Agency, AgencyOwnerCap};

// === Errors ===

const EAgencyMismatch: u64 = 0;
const EPermitMismatch: u64 = 1;
const ERevoked: u64 = 2;
const EExpired: u64 = 3;
const EAdapterMissing: u64 = 4;
const EAdapterAlreadyRegistered: u64 = 5;

// === Structs ===

/// A shared policy object attached to a single `Agency`.
/// Adapter configurations are stored as dynamic fields keyed by `AdapterKey<W>`.
public struct Permit has key {
    id: UID,
    /// The `Agency` this permit governs. Immutable after creation.
    agency_id: ID,
    /// Unix milliseconds past which all agent actions are rejected. `0` means no expiry.
    expires_at: u64,
    /// Revoked `PermitCap` IDs. An entry here blocks the cap from authorizing actions.
    revoked: VecSet<ID>,
}

/// Bearer capability for a `Permit`. Held by agents (e.g. AI agent wallets).
/// Has `store` so it can be transferred, revocation enforced by the `Permit`.
public struct PermitCap has key, store {
    id: UID,
    permit_id: ID,
}

/// Dynamic field key for an adapter's config slot on a `Permit`.
/// `W` is the adapter's witness type, uniquely identifying the adapter.
public struct AdapterKey<phantom W> has copy, drop, store {}

// === Events ===

public struct PermitCreated has copy, drop {
    permit_id: ID,
    agency_id: ID,
    expires_at: u64,
}

public struct PermitCapMinted has copy, drop {
    permit_id: ID,
    permit_cap_id: ID,
}

public struct PermitCapRevoked has copy, drop {
    permit_id: ID,
    permit_cap_id: ID,
}

public struct PermitExpiryUpdated has copy, drop {
    permit_id: ID,
    expires_at: u64,
}

// === Construction ===

/// Creates a new `Permit` bound to the given `Agency`.
///
/// `expires_at` is in milliseconds since epoch, matching `Clock`. Pass `0` for no expiry.
/// The `Permit` is returned unshared so it can be composed with adapter registrations
/// in the same PTB. It must be shared via `share` before the transaction ends.
public fun new(
    agency: &Agency,
    cap: &AgencyOwnerCap,
    expires_at: u64,
    ctx: &mut TxContext,
): Permit {
    cap.assert_owner(agency);
    let permit = Permit {
        id: object::new(ctx),
        agency_id: object::id(agency),
        expires_at,
        revoked: vec_set::empty(),
    };
    event::emit(PermitCreated {
        permit_id: object::id(&permit),
        agency_id: permit.agency_id,
        expires_at,
    });
    permit
}

/// Shares a freshly-created `Permit`. Required as the final step of any PTB
/// that calls `new` (the new permit must be shared before the tx ends).
public fun share(permit: Permit) {
    transfer::share_object(permit);
}

// === Cap lifecycle ===

/// Mints a new `PermitCap` for this permit. Owner-only.
public fun mint_cap(
    permit: &Permit,
    cap: &AgencyOwnerCap,
    ctx: &mut TxContext,
): PermitCap {
    permit.assert_owner(cap);
    let permit_cap = PermitCap {
        id: object::new(ctx),
        permit_id: object::id(permit),
    };
    event::emit(PermitCapMinted {
        permit_id: object::id(permit),
        permit_cap_id: object::id(&permit_cap),
    });
    permit_cap
}

/// Revokes a previously-issued `PermitCap` by ID. Owner-only.
/// Subsequent calls using that cap will abort with `ERevoked`.
/// In case of revoking an already-revoked cap, no event will be emitted.
public fun revoke(
    permit: &mut Permit,
    cap: &AgencyOwnerCap,
    permit_cap_id: ID,
) {
    permit.assert_owner(cap);
    if (permit.revoked.contains(&permit_cap_id)) return;
    permit.revoked.insert(permit_cap_id);
    event::emit(PermitCapRevoked {
        permit_id: object::id(permit),
        permit_cap_id,
    });
}

/// Updates the expiry. Pass `0` to disable expiry. Owner-only.
public fun set_expiry(
    permit: &mut Permit,
    cap: &AgencyOwnerCap,
    expires_at: u64,
) {
    permit.assert_owner(cap);
    permit.expires_at = expires_at;
    event::emit(PermitExpiryUpdated {
        permit_id: object::id(permit),
        expires_at,
    });
}

// === Auth helpers ===

public fun agency_id(permit: &Permit): ID { permit.agency_id }
public fun permit_id(cap: &PermitCap): ID { cap.permit_id }
public fun expires_at(permit: &Permit): u64 { permit.expires_at }
public fun is_revoked(permit: &Permit, permit_cap_id: ID): bool {
    permit.revoked.contains(&permit_cap_id)
}

public fun assert_owner(permit: &Permit, cap: &AgencyOwnerCap) {
    assert!(cap.agency_id() == permit.agency_id, EAgencyMismatch);
}

public fun assert_cap(permit: &Permit, cap: &PermitCap) {
    assert!(cap.permit_id == object::id(permit), EPermitMismatch);
}

public fun assert_agency(permit: &Permit, agency: &Agency) {
    assert!(permit.agency_id == object::id(agency), EAgencyMismatch);
}

/// IMPORTANT: Full check an adapter should perform before authorizing any agent action:
/// permit/cap binding, not revoked, not expired.
/// `clock` may be ignored (`expires_at == 0`) but must always be passed so
/// callers can't opt out of the expiry check.
public fun assert_active(
    permit: &Permit,
    cap: &PermitCap,
    clock: &Clock,
) {
    permit.assert_cap(cap);
    assert!(!permit.revoked.contains(&object::id(cap)), ERevoked);
    if (permit.expires_at != 0) {
        assert!(clock.timestamp_ms() < permit.expires_at, EExpired);
    };
}

// === Adapter slots (called from adapter modules) ===

/// Registers an adapter's config slot. Owner-only.
/// `W` is the adapter's witness type; passing it ensures only the adapter
/// itself can register and access its slot.
public fun register_adapter<W: drop, Config: store>(
    permit: &mut Permit,
    cap: &AgencyOwnerCap,
    _witness: W,
    config: Config,
) {
    permit.assert_owner(cap);
    let key = AdapterKey<W> {};
    assert!(!df::exists(&permit.id, key), EAdapterAlreadyRegistered);
    df::add(&mut permit.id, key, config);
}

/// Removes an adapter's config slot, returning its config. Owner-only.
public fun unregister_adapter<W: drop, Config: store>(
    permit: &mut Permit,
    cap: &AgencyOwnerCap,
    _witness: W,
): Config {
    permit.assert_owner(cap);
    let key = AdapterKey<W> {};
    assert!(df::exists(&permit.id, key), EAdapterMissing);
    df::remove(&mut permit.id, key)
}

public fun has_adapter<W: drop>(permit: &Permit): bool {
    df::exists(&permit.id, AdapterKey<W> {})
}

/// Borrows an adapter's config immutably. The witness ensures only the
/// adapter module can call this for its own slot.
public fun config<W: drop, Config: store>(
    permit: &Permit,
    _witness: W,
): &Config {
    let key = AdapterKey<W> {};
    assert!(df::exists(&permit.id, key), EAdapterMissing);
    df::borrow(&permit.id, key)
}

/// Borrows an adapter's config mutably. The witness ensures only the
/// adapter module can call this for its own slot.
public fun config_mut<W: drop, Config: store>(
    permit: &mut Permit,
    _witness: W,
): &mut Config {
    let key = AdapterKey<W> {};
    assert!(df::exists(&permit.id, key), EAdapterMissing);
    df::borrow_mut(&mut permit.id, key)
}
