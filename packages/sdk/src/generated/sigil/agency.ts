/**************************************************************
 * THIS FILE IS GENERATED AND SHOULD NOT BE MANUALLY MODIFIED *
 **************************************************************/


/**
 * `Agency` is a shared object that holds user objects and coin balances. Creating
 * an `Agency` returns an `AgencyOwnerCap` object that allows asset withdrawals and
 * management of `Permit` objects related to the `Agency`.
 * 
 * Only the owner can withdraw assets. Agents with `Permit` capabilities can
 * perform actions according to policies defined in the permit.
 */

import { MoveStruct, normalizeMoveArguments, type RawTransactionArgument } from '../utils/index.js';
import { bcs, type BcsType } from '@mysten/sui/bcs';
import { type Transaction } from '@mysten/sui/transactions';
import * as bag from './deps/sui/bag.js';
import * as object_bag from './deps/sui/object_bag.js';
import * as type_name from './deps/std/type_name.js';
const $moduleName = '@local-pkg/sigil::agency';
export const Agency = new MoveStruct({ name: `${$moduleName}::Agency`, fields: {
        id: bcs.Address,
        /** Coin balances, keyed by the coin type `TypeName`. */
        balances: bag.Bag,
        /** Arbitrary `key + store` objects (NFTs, kiosks, capabilities, etc.). */
        objects: object_bag.ObjectBag
    } });
export const AgencyOwnerCap = new MoveStruct({ name: `${$moduleName}::AgencyOwnerCap`, fields: {
        id: bcs.Address,
        agency_id: bcs.Address
    } });
export const BalanceKey = new MoveStruct({ name: `${$moduleName}::BalanceKey<phantom T>`, fields: {
        dummy_field: bcs.bool()
    } });
export const AgencyCreated = new MoveStruct({ name: `${$moduleName}::AgencyCreated`, fields: {
        agency_id: bcs.Address,
        owner_cap_id: bcs.Address
    } });
export const BalanceEvent = new MoveStruct({ name: `${$moduleName}::BalanceEvent`, fields: {
        agency_id: bcs.Address,
        coin_type: type_name.TypeName,
        amount: bcs.u64(),
        deposit: bcs.bool()
    } });
export const ObjectEvent = new MoveStruct({ name: `${$moduleName}::ObjectEvent`, fields: {
        agency_id: bcs.Address,
        object_id: bcs.Address,
        object_type: type_name.TypeName,
        deposit: bcs.bool()
    } });
export interface NewOptions {
    package?: string;
    arguments?: [
    ];
}
/**
 * Creates a new `Agency` and its matching `AgencyOwnerCap`.
 *
 * The `Agency` is returned unshared so the caller can compose with other
 * operations (e.g. initial deposits) in the same PTB. It must be shared via
 * `share` before the transaction ends, or the transaction aborts. The
 * `AgencyOwnerCap` is the sole authority over the agency and should be transferred
 * to the intended owner.
 */
export function _new(options: NewOptions = {}) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'agency',
        function: 'new',
    });
}
export interface NewAndShareOptions {
    package?: string;
    arguments?: [
    ];
}
/** Convenience wrapper around `new()` for creating an `Agency` with default state. */
export function newAndShare(options: NewAndShareOptions = {}) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'agency',
        function: 'new_and_share',
    });
}
export interface ShareArguments {
    agency: RawTransactionArgument<string>;
}
export interface ShareOptions {
    package?: string;
    arguments: ShareArguments | [
        agency: RawTransactionArgument<string>
    ];
}
/**
 * Shares a freshly-created `Agency`. Used by PTBs that want to compose `new()`
 * with other steps (e.g. initial deposits) before sharing.
 */
export function share(options: ShareOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null
    ] satisfies (string | null)[];
    const parameterNames = ["agency"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'agency',
        function: 'share',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface AgencyIdArguments {
    cap: RawTransactionArgument<string>;
}
export interface AgencyIdOptions {
    package?: string;
    arguments: AgencyIdArguments | [
        cap: RawTransactionArgument<string>
    ];
}
export function agencyId(options: AgencyIdOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null
    ] satisfies (string | null)[];
    const parameterNames = ["cap"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'agency',
        function: 'agency_id',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface AssertOwnerArguments {
    cap: RawTransactionArgument<string>;
    agency: RawTransactionArgument<string>;
}
export interface AssertOwnerOptions {
    package?: string;
    arguments: AssertOwnerArguments | [
        cap: RawTransactionArgument<string>,
        agency: RawTransactionArgument<string>
    ];
}
export function assertOwner(options: AssertOwnerOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        null
    ] satisfies (string | null)[];
    const parameterNames = ["cap", "agency"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'agency',
        function: 'assert_owner',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface DepositCoinArguments {
    agency: RawTransactionArgument<string>;
    coin: RawTransactionArgument<string>;
}
export interface DepositCoinOptions {
    package?: string;
    arguments: DepositCoinArguments | [
        agency: RawTransactionArgument<string>,
        coin: RawTransactionArgument<string>
    ];
    typeArguments: [
        string
    ];
}
/** Anyone can deposit a coin into the agency. */
export function depositCoin(options: DepositCoinOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        null
    ] satisfies (string | null)[];
    const parameterNames = ["agency", "coin"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'agency',
        function: 'deposit_coin',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
        typeArguments: options.typeArguments
    });
}
export interface DepositObjectArguments<T extends BcsType<any>> {
    agency: RawTransactionArgument<string>;
    obj: RawTransactionArgument<T>;
}
export interface DepositObjectOptions<T extends BcsType<any>> {
    package?: string;
    arguments: DepositObjectArguments<T> | [
        agency: RawTransactionArgument<string>,
        obj: RawTransactionArgument<T>
    ];
    typeArguments: [
        string
    ];
}
/** Anyone can deposit an object into the agency. */
export function depositObject<T extends BcsType<any>>(options: DepositObjectOptions<T>) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        `${options.typeArguments[0]}`
    ] satisfies (string | null)[];
    const parameterNames = ["agency", "obj"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'agency',
        function: 'deposit_object',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
        typeArguments: options.typeArguments
    });
}
export interface WithdrawCoinAsOwnerArguments {
    agency: RawTransactionArgument<string>;
    cap: RawTransactionArgument<string>;
    amount: RawTransactionArgument<number | bigint>;
}
export interface WithdrawCoinAsOwnerOptions {
    package?: string;
    arguments: WithdrawCoinAsOwnerArguments | [
        agency: RawTransactionArgument<string>,
        cap: RawTransactionArgument<string>,
        amount: RawTransactionArgument<number | bigint>
    ];
    typeArguments: [
        string
    ];
}
export function withdrawCoinAsOwner(options: WithdrawCoinAsOwnerOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        null,
        'u64'
    ] satisfies (string | null)[];
    const parameterNames = ["agency", "cap", "amount"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'agency',
        function: 'withdraw_coin_as_owner',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
        typeArguments: options.typeArguments
    });
}
export interface WithdrawObjectAsOwnerArguments {
    agency: RawTransactionArgument<string>;
    cap: RawTransactionArgument<string>;
    id: RawTransactionArgument<string>;
}
export interface WithdrawObjectAsOwnerOptions {
    package?: string;
    arguments: WithdrawObjectAsOwnerArguments | [
        agency: RawTransactionArgument<string>,
        cap: RawTransactionArgument<string>,
        id: RawTransactionArgument<string>
    ];
    typeArguments: [
        string
    ];
}
export function withdrawObjectAsOwner(options: WithdrawObjectAsOwnerOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        null,
        '0x2::object::ID'
    ] satisfies (string | null)[];
    const parameterNames = ["agency", "cap", "id"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'agency',
        function: 'withdraw_object_as_owner',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
        typeArguments: options.typeArguments
    });
}
export interface BalanceArguments {
    agency: RawTransactionArgument<string>;
}
export interface BalanceOptions {
    package?: string;
    arguments: BalanceArguments | [
        agency: RawTransactionArgument<string>
    ];
    typeArguments: [
        string
    ];
}
export function balance(options: BalanceOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null
    ] satisfies (string | null)[];
    const parameterNames = ["agency"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'agency',
        function: 'balance',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
        typeArguments: options.typeArguments
    });
}
export interface HasObjectArguments {
    agency: RawTransactionArgument<string>;
    id: RawTransactionArgument<string>;
}
export interface HasObjectOptions {
    package?: string;
    arguments: HasObjectArguments | [
        agency: RawTransactionArgument<string>,
        id: RawTransactionArgument<string>
    ];
}
export function hasObject(options: HasObjectOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        '0x2::object::ID'
    ] satisfies (string | null)[];
    const parameterNames = ["agency", "id"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'agency',
        function: 'has_object',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}