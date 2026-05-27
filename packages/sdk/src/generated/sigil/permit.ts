/**************************************************************
 * THIS FILE IS GENERATED AND SHOULD NOT BE MANUALLY MODIFIED *
 **************************************************************/


/**
 * `Permit` is a shared object attached to an `Agency`. The holder of an
 * `AgencyOwnerCap` configures it with rules and mints one or more `PermitCap`
 * objects that can be transferred to third-party addresses (for example, AI
 * agents), granting permission to act on balances and objects held by the `Agency`
 * according to the configured policies.
 * 
 * A `Permit` does not define rules by itself. Instead, it relies on adapter
 * modules, where each adapter defines its own configurable policies and
 * enforcement logic. `Permit` only provides the shared structure and coordination
 * layer.
 */

import { MoveStruct, normalizeMoveArguments, type RawTransactionArgument } from '../utils/index.js';
import { bcs, type BcsType } from '@mysten/sui/bcs';
import { type Transaction } from '@mysten/sui/transactions';
import * as vec_set from './deps/sui/vec_set.js';
const $moduleName = '@local-pkg/sigil::permit';
export const Permit = new MoveStruct({ name: `${$moduleName}::Permit`, fields: {
        id: bcs.Address,
        /** The `Agency` this permit governs. Immutable after creation. */
        agency_id: bcs.Address,
        /**
         * Unix milliseconds past which all agent actions are rejected. `0` means no
         * expiry.
         */
        expires_at: bcs.u64(),
        /** Revoked `PermitCap` IDs. An entry here blocks the cap from authorizing actions. */
        revoked: vec_set.VecSet(bcs.Address)
    } });
export const PermitCap = new MoveStruct({ name: `${$moduleName}::PermitCap`, fields: {
        id: bcs.Address,
        permit_id: bcs.Address
    } });
export const AdapterKey = new MoveStruct({ name: `${$moduleName}::AdapterKey<phantom W>`, fields: {
        dummy_field: bcs.bool()
    } });
export const PermitCreated = new MoveStruct({ name: `${$moduleName}::PermitCreated`, fields: {
        permit_id: bcs.Address,
        agency_id: bcs.Address,
        expires_at: bcs.u64()
    } });
export const PermitCapMinted = new MoveStruct({ name: `${$moduleName}::PermitCapMinted`, fields: {
        permit_id: bcs.Address,
        permit_cap_id: bcs.Address
    } });
export const PermitCapRevoked = new MoveStruct({ name: `${$moduleName}::PermitCapRevoked`, fields: {
        permit_id: bcs.Address,
        permit_cap_id: bcs.Address
    } });
export const PermitExpiryUpdated = new MoveStruct({ name: `${$moduleName}::PermitExpiryUpdated`, fields: {
        permit_id: bcs.Address,
        expires_at: bcs.u64()
    } });
export interface NewArguments {
    agency: RawTransactionArgument<string>;
    cap: RawTransactionArgument<string>;
    expiresAt: RawTransactionArgument<number | bigint>;
}
export interface NewOptions {
    package?: string;
    arguments: NewArguments | [
        agency: RawTransactionArgument<string>,
        cap: RawTransactionArgument<string>,
        expiresAt: RawTransactionArgument<number | bigint>
    ];
}
/**
 * Creates a new `Permit` bound to the given `Agency`.
 *
 * `expires_at` is in milliseconds since epoch, matching `Clock`. Pass `0` for no
 * expiry. The `Permit` is returned unshared so it can be composed with adapter
 * registrations in the same PTB. It must be shared via `share` before the
 * transaction ends.
 */
export function _new(options: NewOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        null,
        'u64'
    ] satisfies (string | null)[];
    const parameterNames = ["agency", "cap", "expiresAt"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'permit',
        function: 'new',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface ShareArguments {
    permit: RawTransactionArgument<string>;
}
export interface ShareOptions {
    package?: string;
    arguments: ShareArguments | [
        permit: RawTransactionArgument<string>
    ];
}
/**
 * Shares a freshly-created `Permit`. Required as the final step of any PTB that
 * calls `new` (the new permit must be shared before the tx ends).
 */
export function share(options: ShareOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null
    ] satisfies (string | null)[];
    const parameterNames = ["permit"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'permit',
        function: 'share',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface MintCapArguments {
    permit: RawTransactionArgument<string>;
    cap: RawTransactionArgument<string>;
}
export interface MintCapOptions {
    package?: string;
    arguments: MintCapArguments | [
        permit: RawTransactionArgument<string>,
        cap: RawTransactionArgument<string>
    ];
}
/** Mints a new `PermitCap` for this permit. Owner-only. */
export function mintCap(options: MintCapOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        null
    ] satisfies (string | null)[];
    const parameterNames = ["permit", "cap"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'permit',
        function: 'mint_cap',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface RevokeArguments {
    permit: RawTransactionArgument<string>;
    cap: RawTransactionArgument<string>;
    permitCapId: RawTransactionArgument<string>;
}
export interface RevokeOptions {
    package?: string;
    arguments: RevokeArguments | [
        permit: RawTransactionArgument<string>,
        cap: RawTransactionArgument<string>,
        permitCapId: RawTransactionArgument<string>
    ];
}
/**
 * Revokes a previously-issued `PermitCap` by ID. Owner-only. Subsequent calls
 * using that cap will abort with `ERevoked`. In case of revoking an
 * already-revoked cap, no event will be emitted.
 */
export function revoke(options: RevokeOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        null,
        '0x2::object::ID'
    ] satisfies (string | null)[];
    const parameterNames = ["permit", "cap", "permitCapId"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'permit',
        function: 'revoke',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface SetExpiryArguments {
    permit: RawTransactionArgument<string>;
    cap: RawTransactionArgument<string>;
    expiresAt: RawTransactionArgument<number | bigint>;
}
export interface SetExpiryOptions {
    package?: string;
    arguments: SetExpiryArguments | [
        permit: RawTransactionArgument<string>,
        cap: RawTransactionArgument<string>,
        expiresAt: RawTransactionArgument<number | bigint>
    ];
}
/** Updates the expiry. Pass `0` to disable expiry. Owner-only. */
export function setExpiry(options: SetExpiryOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        null,
        'u64'
    ] satisfies (string | null)[];
    const parameterNames = ["permit", "cap", "expiresAt"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'permit',
        function: 'set_expiry',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface AgencyIdArguments {
    permit: RawTransactionArgument<string>;
}
export interface AgencyIdOptions {
    package?: string;
    arguments: AgencyIdArguments | [
        permit: RawTransactionArgument<string>
    ];
}
export function agencyId(options: AgencyIdOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null
    ] satisfies (string | null)[];
    const parameterNames = ["permit"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'permit',
        function: 'agency_id',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface PermitIdArguments {
    cap: RawTransactionArgument<string>;
}
export interface PermitIdOptions {
    package?: string;
    arguments: PermitIdArguments | [
        cap: RawTransactionArgument<string>
    ];
}
export function permitId(options: PermitIdOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null
    ] satisfies (string | null)[];
    const parameterNames = ["cap"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'permit',
        function: 'permit_id',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface ExpiresAtArguments {
    permit: RawTransactionArgument<string>;
}
export interface ExpiresAtOptions {
    package?: string;
    arguments: ExpiresAtArguments | [
        permit: RawTransactionArgument<string>
    ];
}
export function expiresAt(options: ExpiresAtOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null
    ] satisfies (string | null)[];
    const parameterNames = ["permit"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'permit',
        function: 'expires_at',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface IsRevokedArguments {
    permit: RawTransactionArgument<string>;
    permitCapId: RawTransactionArgument<string>;
}
export interface IsRevokedOptions {
    package?: string;
    arguments: IsRevokedArguments | [
        permit: RawTransactionArgument<string>,
        permitCapId: RawTransactionArgument<string>
    ];
}
export function isRevoked(options: IsRevokedOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        '0x2::object::ID'
    ] satisfies (string | null)[];
    const parameterNames = ["permit", "permitCapId"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'permit',
        function: 'is_revoked',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface AssertOwnerArguments {
    permit: RawTransactionArgument<string>;
    cap: RawTransactionArgument<string>;
}
export interface AssertOwnerOptions {
    package?: string;
    arguments: AssertOwnerArguments | [
        permit: RawTransactionArgument<string>,
        cap: RawTransactionArgument<string>
    ];
}
export function assertOwner(options: AssertOwnerOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        null
    ] satisfies (string | null)[];
    const parameterNames = ["permit", "cap"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'permit',
        function: 'assert_owner',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface AssertCapArguments {
    permit: RawTransactionArgument<string>;
    cap: RawTransactionArgument<string>;
}
export interface AssertCapOptions {
    package?: string;
    arguments: AssertCapArguments | [
        permit: RawTransactionArgument<string>,
        cap: RawTransactionArgument<string>
    ];
}
export function assertCap(options: AssertCapOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        null
    ] satisfies (string | null)[];
    const parameterNames = ["permit", "cap"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'permit',
        function: 'assert_cap',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface AssertAgencyArguments {
    permit: RawTransactionArgument<string>;
    agency: RawTransactionArgument<string>;
}
export interface AssertAgencyOptions {
    package?: string;
    arguments: AssertAgencyArguments | [
        permit: RawTransactionArgument<string>,
        agency: RawTransactionArgument<string>
    ];
}
export function assertAgency(options: AssertAgencyOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        null
    ] satisfies (string | null)[];
    const parameterNames = ["permit", "agency"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'permit',
        function: 'assert_agency',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface AssertActiveArguments {
    permit: RawTransactionArgument<string>;
    cap: RawTransactionArgument<string>;
}
export interface AssertActiveOptions {
    package?: string;
    arguments: AssertActiveArguments | [
        permit: RawTransactionArgument<string>,
        cap: RawTransactionArgument<string>
    ];
}
/**
 * IMPORTANT: Full check an adapter should perform before authorizing any agent
 * action: permit/cap binding, not revoked, not expired. `clock` may be ignored
 * (`expires_at == 0`) but must always be passed so callers can't opt out of the
 * expiry check.
 */
export function assertActive(options: AssertActiveOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        null,
        '0x2::clock::Clock'
    ] satisfies (string | null)[];
    const parameterNames = ["permit", "cap"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'permit',
        function: 'assert_active',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface RegisterAdapterArguments<W extends BcsType<any>, Config extends BcsType<any>> {
    permit: RawTransactionArgument<string>;
    cap: RawTransactionArgument<string>;
    Witness: RawTransactionArgument<W>;
    config: RawTransactionArgument<Config>;
}
export interface RegisterAdapterOptions<W extends BcsType<any>, Config extends BcsType<any>> {
    package?: string;
    arguments: RegisterAdapterArguments<W, Config> | [
        permit: RawTransactionArgument<string>,
        cap: RawTransactionArgument<string>,
        Witness: RawTransactionArgument<W>,
        config: RawTransactionArgument<Config>
    ];
    typeArguments: [
        string,
        string
    ];
}
/**
 * Registers an adapter's config slot. Owner-only. `W` is the adapter's witness
 * type; passing it ensures only the adapter itself can register and access its
 * slot.
 */
export function registerAdapter<W extends BcsType<any>, Config extends BcsType<any>>(options: RegisterAdapterOptions<W, Config>) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        null,
        `${options.typeArguments[0]}`,
        `${options.typeArguments[1]}`
    ] satisfies (string | null)[];
    const parameterNames = ["permit", "cap", "Witness", "config"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'permit',
        function: 'register_adapter',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
        typeArguments: options.typeArguments
    });
}
export interface UnregisterAdapterArguments<W extends BcsType<any>> {
    permit: RawTransactionArgument<string>;
    cap: RawTransactionArgument<string>;
    Witness: RawTransactionArgument<W>;
}
export interface UnregisterAdapterOptions<W extends BcsType<any>> {
    package?: string;
    arguments: UnregisterAdapterArguments<W> | [
        permit: RawTransactionArgument<string>,
        cap: RawTransactionArgument<string>,
        Witness: RawTransactionArgument<W>
    ];
    typeArguments: [
        string,
        string
    ];
}
/** Removes an adapter's config slot, returning its config. Owner-only. */
export function unregisterAdapter<W extends BcsType<any>>(options: UnregisterAdapterOptions<W>) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        null,
        `${options.typeArguments[0]}`
    ] satisfies (string | null)[];
    const parameterNames = ["permit", "cap", "Witness"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'permit',
        function: 'unregister_adapter',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
        typeArguments: options.typeArguments
    });
}
export interface HasAdapterArguments {
    permit: RawTransactionArgument<string>;
}
export interface HasAdapterOptions {
    package?: string;
    arguments: HasAdapterArguments | [
        permit: RawTransactionArgument<string>
    ];
    typeArguments: [
        string
    ];
}
export function hasAdapter(options: HasAdapterOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null
    ] satisfies (string | null)[];
    const parameterNames = ["permit"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'permit',
        function: 'has_adapter',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
        typeArguments: options.typeArguments
    });
}
export interface ConfigArguments<W extends BcsType<any>> {
    permit: RawTransactionArgument<string>;
    Witness: RawTransactionArgument<W>;
}
export interface ConfigOptions<W extends BcsType<any>> {
    package?: string;
    arguments: ConfigArguments<W> | [
        permit: RawTransactionArgument<string>,
        Witness: RawTransactionArgument<W>
    ];
    typeArguments: [
        string,
        string
    ];
}
/**
 * Borrows an adapter's config immutably. The witness ensures only the adapter
 * module can call this for its own slot.
 */
export function config<W extends BcsType<any>>(options: ConfigOptions<W>) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        `${options.typeArguments[0]}`
    ] satisfies (string | null)[];
    const parameterNames = ["permit", "Witness"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'permit',
        function: 'config',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
        typeArguments: options.typeArguments
    });
}
export interface ConfigMutArguments<W extends BcsType<any>> {
    permit: RawTransactionArgument<string>;
    Witness: RawTransactionArgument<W>;
}
export interface ConfigMutOptions<W extends BcsType<any>> {
    package?: string;
    arguments: ConfigMutArguments<W> | [
        permit: RawTransactionArgument<string>,
        Witness: RawTransactionArgument<W>
    ];
    typeArguments: [
        string,
        string
    ];
}
/**
 * Borrows an adapter's config mutably. The witness ensures only the adapter module
 * can call this for its own slot.
 */
export function configMut<W extends BcsType<any>>(options: ConfigMutOptions<W>) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        `${options.typeArguments[0]}`
    ] satisfies (string | null)[];
    const parameterNames = ["permit", "Witness"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'permit',
        function: 'config_mut',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
        typeArguments: options.typeArguments
    });
}