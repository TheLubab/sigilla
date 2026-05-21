// Copyright (c) Lubab LTD.
// SPDX-License-Identifier: Apache-2.0

/// `Agency` is a shared object that holds user objects and coin balances. Creating an `Agency`
/// returns an `AgencyOwnerCap` object that allows asset withdrawals and management of `Permit`
/// objects related to the `Agency`.
///
/// Only the owner can withdraw assets. Agents with `Permit` capabilities can perform actions
/// according to policies defined in the permit.
module sigil::agency;

use std::type_name::{Self, TypeName};
use sui::event;
use sui::bag::{Self, Bag};
use sui::balance::{Balance};
use sui::coin::{Self, Coin};
use sui::object_bag::{Self, ObjectBag};

// === Errors ===

const ENotOwner: u64 = 0;
const ENoBalance: u64 = 1;
const EInsufficientBalance: u64 = 2;

// === Structs ===

/// A shared object that holds user objects and coin balances on behalf of an owner.
/// Access is gated by `AgencyOwnerCap` (full control) and `PermitCap` (scoped, via `Permit`).
public struct Agency has key {
    id: UID,
    /// Coin balances, keyed by the coin type `TypeName`.
    balances: Bag,
    /// Arbitrary `key + store` objects (NFTs, kiosks, capabilities, etc.).
    objects: ObjectBag,
}

/// Grants full authority over an `Agency`: withdraw balances and objects,
/// issue and revoke `Permit`s, and configure adapters.
/// One cap per agency, Transferring the cap transfers ownership.
public struct AgencyOwnerCap has key, store {
    id: UID,
    agency_id: ID,
}

/// Key for `Balance<T>` entries in `Agency.balances`.
public struct BalanceKey<phantom T> has copy, drop, store {}

// === Events ===

/// Event emitted an `Agency` creation.
public struct AgencyCreated has copy, drop {
    agency_id: ID,
    owner_cap_id: ID,
}

/// Event emitted on deposit or withdrawal of coins.
public struct BalanceEvent  has copy, drop {
    agency_id: ID,
    coin_type: TypeName,
    amount: u64,
    deposit: bool,
}

/// Event emitted on deposit or withdrawal of objects.
public struct ObjectEvent  has copy, drop {
    agency_id: ID,
    object_id: ID,
    object_type: TypeName,
    deposit: bool,
}

// === Constructor ===

/// Creates a new `Agency` and its matching `AgencyOwnerCap`.
///
/// The `Agency` is returned unshared so the caller can compose with other
/// operations (e.g. initial deposits) in the same PTB. It must be shared
/// via `share` before the transaction ends, or the transaction aborts.
/// The `AgencyOwnerCap` is the sole authority over the agency and should
/// be transferred to the intended owner.
public fun new(ctx: &mut TxContext): (Agency, AgencyOwnerCap) {
    let agency = Agency {
        id: object::new(ctx),
        balances: bag::new(ctx),
        objects: object_bag::new(ctx),
    };
    let cap = AgencyOwnerCap {
        id: object::new(ctx),
        agency_id: object::id(&agency),
    };
    event::emit(AgencyCreated {
        agency_id: object::id(&agency),
        owner_cap_id: object::id(&cap),
    });
    (agency, cap)
}


/// Convenience wrapper around `new()` for creating an `Agency` with default state.
entry fun new_and_share(ctx: &mut TxContext) {
    let (agency, cap) = new(ctx);
    transfer::transfer(cap, ctx.sender());
    transfer::share_object(agency);
}

/// Shares a freshly-created `Agency`. Used by PTBs that want to compose
/// `new()` with other steps (e.g. initial deposits) before sharing.
public fun share(agency: Agency) {
    transfer::share_object(agency);
}

// === Auth ===

public fun agency_id(cap: &AgencyOwnerCap): ID { cap.agency_id }

public fun assert_owner(cap: &AgencyOwnerCap, agency: &Agency) {
    assert!(cap.agency_id == object::id(agency), ENotOwner);
}

// === Deposits (permissionless) ===

/// Anyone can deposit a coin into the agency.
public fun deposit_coin<T>(agency: &mut Agency, coin: Coin<T>) {
    let amount = coin.value();
    let key = BalanceKey<T>{};
    let incoming = coin.into_balance();
    if (agency.balances.contains(key)) {
        let bal: &mut Balance<T> = &mut agency.balances[key];
        bal.join(incoming);
    } else {
        agency.balances.add(key, incoming);
    };
    emit_coin_in<T>(object::id(agency), amount);
}

/// Anyone can deposit an object into the agency.
public fun deposit_object<T: key + store>(agency: &mut Agency, obj: T) {
    let id = object::id(&obj);
    agency.objects.add(id, obj);
    emit_object_in<T>(object::id(agency), id);
}

// === Withdrawals (owner only) ===

public fun withdraw_coin_as_owner<T>(
    agency: &mut Agency,
    cap: &AgencyOwnerCap,
    amount: u64,
    ctx: &mut TxContext,
): Coin<T> {
    cap.assert_owner(agency);
    take_coin_internal<T>(agency, amount, ctx)
}

public fun withdraw_object_as_owner<T: key + store>(
    agency: &mut Agency,
    cap: &AgencyOwnerCap,
    id: ID,
): T {
    cap.assert_owner(agency);
    take_object_internal<T>(agency, id)
}

// === Package-internal withdrawals (used by permit module) ===

/// Permit module calls this after its rule checks pass.
public(package) fun take_coin<T>(
    agency: &mut Agency,
    amount: u64,
    ctx: &mut TxContext,
): Coin<T> {
    take_coin_internal<T>(agency, amount, ctx)
}

public(package) fun take_object<T: key + store>(
    agency: &mut Agency,
    id: ID,
): T {
    take_object_internal<T>(agency, id)
}

// === Internal ===

fun take_coin_internal<T>(
    agency: &mut Agency,
    amount: u64,
    ctx: &mut TxContext,
): Coin<T> {
    let agency_id = object::id(agency);
    let key = BalanceKey<T>{};
    assert!(agency.balances.contains(key), ENoBalance);
    let bal: &mut Balance<T> = &mut agency.balances[key];
    assert!(bal.value() >= amount, EInsufficientBalance);
    emit_coin_out<T>(agency_id, amount);
    coin::from_balance(bal.split(amount), ctx)
}

fun take_object_internal<T: key + store>(agency: &mut Agency, id: ID): T {
    let obj = agency.objects.remove(id);
    emit_object_out<T>(object::id(agency), id);
    obj
}

fun emit_coin_in<T>(agency_id: ID, amount: u64) {
    event::emit(BalanceEvent {
        agency_id,
        coin_type: type_name::with_original_ids<T>(),
        amount,
        deposit: true,
    });
}

fun emit_coin_out<T>(agency_id: ID, amount: u64) {
    event::emit(BalanceEvent {
        agency_id,
        coin_type: type_name::with_original_ids<T>(),
        amount,
        deposit: false,
    });
}

fun emit_object_in<T>(agency_id: ID, object_id: ID) {
    event::emit(ObjectEvent {
        agency_id,
        object_id,
        object_type: type_name::with_original_ids<T>(),
        deposit: true,
    });
}

fun emit_object_out<T>(agency_id: ID, object_id: ID) {
    event::emit(ObjectEvent {
        agency_id,
        object_id,
        object_type: type_name::with_original_ids<T>(),
        deposit: false,
    });
}

// === Read-only views ===

public fun balance<T>(agency: &Agency): u64 {
    let key = BalanceKey<T>{};
    if (agency.balances.contains(key)) {
        let bal: &Balance<T> = &agency.balances[key];
        bal.value()
    } else {
        0
    }
}

public fun has_object(agency: &Agency, id: ID): bool {
    agency.objects.contains(id)
}
