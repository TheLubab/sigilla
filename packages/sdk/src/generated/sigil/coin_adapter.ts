/**************************************************************
 * THIS FILE IS GENERATED AND SHOULD NOT BE MANUALLY MODIFIED *
 **************************************************************/


/**
 * `CoinAdapter`: scoped coin withdrawals from an `Agency`.
 * 
 * Lets an `AgencyOwnerCap` holder grant a permit holder the ability to withdraw
 * coins from an `Agency`, bounded by per-coin policies. The withdrawn `Coin<T>` is
 * returned to the caller so it can be composed with other PTB steps (swaps,
 * transfers, deposits into other protocols).
 * 
 * ## Rules
 * 
 * - Per-coin policy: each allowed coin type has a per-transaction max plus zero or
 *   more spending windows. A window is a `max` amount over a `reset_ms` interval
 *   (use `0` for a lifetime cap). Withdrawals must satisfy the per-tx max AND
 *   every window.
 * - Coin types without a policy cannot be withdrawn.
 * 
 * ## Example use cases
 * 
 * - Agent withdraws up to 100 USDC, resets every 24h.
 * - Tiered: 50 USDC/tx, 100/day, 500/week, 2000/month.
 * - SUI lifetime budget, no reset.
 */

import { MoveStruct, normalizeMoveArguments, type RawTransactionArgument } from '../utils/index.js';
import { bcs } from '@mysten/sui/bcs';
import { type Transaction } from '@mysten/sui/transactions';
import * as window from './window.js';
import * as table from './deps/sui/table.js';
import * as type_name from './deps/std/type_name.js';
const $moduleName = '@local-pkg/sigil::coin_adapter';
export const CoinAdapter = new MoveStruct({ name: `${$moduleName}::CoinAdapter`, fields: {
        dummy_field: bcs.bool()
    } });
export const CoinPolicy = new MoveStruct({ name: `${$moduleName}::CoinPolicy`, fields: {
        /** Maximum per single withdrawal. */
        per_tx_max: bcs.u64(),
        /** Stacked spending windows. All must be satisfied. */
        windows: bcs.vector(window.Window)
    } });
export const Config = new MoveStruct({ name: `${$moduleName}::Config`, fields: {
        /** Per-coin policies. Coin types without an entry cannot be withdrawn. */
        coins: table.Table
    } });
export const AdapterRegistered = new MoveStruct({ name: `${$moduleName}::AdapterRegistered`, fields: {
        permit_id: bcs.Address
    } });
export const PolicySet = new MoveStruct({ name: `${$moduleName}::PolicySet`, fields: {
        permit_id: bcs.Address,
        coin_type: type_name.TypeName,
        per_tx_max: bcs.u64(),
        windows_reset_ms: bcs.vector(bcs.u64()),
        windows_max: bcs.vector(bcs.u64())
    } });
export const PolicyRemoved = new MoveStruct({ name: `${$moduleName}::PolicyRemoved`, fields: {
        permit_id: bcs.Address,
        coin_type: type_name.TypeName
    } });
export const CoinTaken = new MoveStruct({ name: `${$moduleName}::CoinTaken`, fields: {
        permit_id: bcs.Address,
        permit_cap_id: bcs.Address,
        adapter: type_name.TypeName,
        coin_type: type_name.TypeName,
        amount: bcs.u64()
    } });
export interface RegisterArguments {
    permit: RawTransactionArgument<string>;
    cap: RawTransactionArgument<string>;
}
export interface RegisterOptions {
    package?: string;
    arguments: RegisterArguments | [
        permit: RawTransactionArgument<string>,
        cap: RawTransactionArgument<string>
    ];
}
/** Registers the adapter on a `Permit`. Owner-only. */
export function register(options: RegisterOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        null
    ] satisfies (string | null)[];
    const parameterNames = ["permit", "cap"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'coin_adapter',
        function: 'register',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface SetPolicyArguments {
    permit: RawTransactionArgument<string>;
    cap: RawTransactionArgument<string>;
    perTxMax: RawTransactionArgument<number | bigint>;
    windowsMax: RawTransactionArgument<Array<number | bigint>>;
    windowsResetMs: RawTransactionArgument<Array<number | bigint>>;
}
export interface SetPolicyOptions {
    package?: string;
    arguments: SetPolicyArguments | [
        permit: RawTransactionArgument<string>,
        cap: RawTransactionArgument<string>,
        perTxMax: RawTransactionArgument<number | bigint>,
        windowsMax: RawTransactionArgument<Array<number | bigint>>,
        windowsResetMs: RawTransactionArgument<Array<number | bigint>>
    ];
    typeArguments: [
        string
    ];
}
/**
 * Sets or replaces the policy for a coin type. Owner-only.
 *
 * Spending windows are described by two parallel vectors: `windows_max[i]` is the
 * cap for window `i`, `windows_reset_ms[i]` is its rolling duration (`0` for a
 * lifetime cap). The vectors must have equal length.
 */
export function setPolicy(options: SetPolicyOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        null,
        'u64',
        'vector<u64>',
        'vector<u64>'
    ] satisfies (string | null)[];
    const parameterNames = ["permit", "cap", "perTxMax", "windowsMax", "windowsResetMs"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'coin_adapter',
        function: 'set_policy',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
        typeArguments: options.typeArguments
    });
}
export interface RemovePolicyArguments {
    permit: RawTransactionArgument<string>;
    cap: RawTransactionArgument<string>;
}
export interface RemovePolicyOptions {
    package?: string;
    arguments: RemovePolicyArguments | [
        permit: RawTransactionArgument<string>,
        cap: RawTransactionArgument<string>
    ];
    typeArguments: [
        string
    ];
}
/**
 * Removes the policy for a coin type, disallowing further withdrawals of it.
 * Owner-only.
 */
export function removePolicy(options: RemovePolicyOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        null
    ] satisfies (string | null)[];
    const parameterNames = ["permit", "cap"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'coin_adapter',
        function: 'remove_policy',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
        typeArguments: options.typeArguments
    });
}
export interface TakeArguments {
    permit: RawTransactionArgument<string>;
    agency: RawTransactionArgument<string>;
    cap: RawTransactionArgument<string>;
    amount: RawTransactionArgument<number | bigint>;
}
export interface TakeOptions {
    package?: string;
    arguments: TakeArguments | [
        permit: RawTransactionArgument<string>,
        agency: RawTransactionArgument<string>,
        cap: RawTransactionArgument<string>,
        amount: RawTransactionArgument<number | bigint>
    ];
    typeArguments: [
        string
    ];
}
/**
 * Withdraws `amount` of `Coin<T>` from `agency` and returns it to the caller,
 * charging the permit's coin policy. The returned coin can be used freely in the
 * same PTB (e.g. funding a swap, splitting, transferring).
 *
 * Aborts if any of the following fail:
 *
 * - Permit is bound to the cap and to the agency.
 * - Permit is not revoked or expired.
 * - A policy exists for `T`.
 * - `amount` does not exceed the per-tx max.
 * - `amount` does not exceed any window's remaining capacity.
 */
export function take(options: TakeOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        null,
        null,
        'u64',
        '0x2::clock::Clock'
    ] satisfies (string | null)[];
    const parameterNames = ["permit", "agency", "cap", "amount"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'coin_adapter',
        function: 'take',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
        typeArguments: options.typeArguments
    });
}
export interface HasPolicyArguments {
    permit: RawTransactionArgument<string>;
}
export interface HasPolicyOptions {
    package?: string;
    arguments: HasPolicyArguments | [
        permit: RawTransactionArgument<string>
    ];
    typeArguments: [
        string
    ];
}
/** Check if a coin have policy set */
export function hasPolicy(options: HasPolicyOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null
    ] satisfies (string | null)[];
    const parameterNames = ["permit"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'coin_adapter',
        function: 'has_policy',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
        typeArguments: options.typeArguments
    });
}
export interface PolicyArguments {
    permit: RawTransactionArgument<string>;
}
export interface PolicyOptions {
    package?: string;
    arguments: PolicyArguments | [
        permit: RawTransactionArgument<string>
    ];
    typeArguments: [
        string
    ];
}
/** Gets policy for coin type */
export function policy(options: PolicyOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null
    ] satisfies (string | null)[];
    const parameterNames = ["permit"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'coin_adapter',
        function: 'policy',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
        typeArguments: options.typeArguments
    });
}