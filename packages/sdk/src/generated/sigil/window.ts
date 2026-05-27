/**************************************************************
 * THIS FILE IS GENERATED AND SHOULD NOT BE MANUALLY MODIFIED *
 **************************************************************/


/**
 * Reusable spending window. A `Window` caps how much may be `spent` over a rolling
 * `reset_ms` interval. A `reset_ms == 0` window is a lifetime cap that never
 * resets.
 * 
 * Adapters compose one or more windows on top of their own per-tx checks. The
 * typical use is:
 * 
 * ```
 * assert!(window::try_charge(w, amount, clock.timestamp_ms()), EOverWindow);
 * ```
 */

import { MoveStruct, normalizeMoveArguments, type RawTransactionArgument } from '../utils/index.js';
import { bcs } from '@mysten/sui/bcs';
import { type Transaction, type TransactionArgument } from '@mysten/sui/transactions';
const $moduleName = '@local-pkg/sigil::window';
export const Window = new MoveStruct({ name: `${$moduleName}::Window`, fields: {
        /** Maximum amount that may be spent within one window. */
        max: bcs.u64(),
        /** Amount spent in the current window. */
        spent: bcs.u64(),
        /** Window duration in ms. `0` means lifetime (never resets). */
        reset_ms: bcs.u64(),
        /** Start of the current window, in ms since epoch. */
        window_start_ms: bcs.u64()
    } });
export interface NewArguments {
    max: RawTransactionArgument<number | bigint>;
    resetMs: RawTransactionArgument<number | bigint>;
}
export interface NewOptions {
    package?: string;
    arguments: NewArguments | [
        max: RawTransactionArgument<number | bigint>,
        resetMs: RawTransactionArgument<number | bigint>
    ];
}
export function _new(options: NewOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        'u64',
        'u64'
    ] satisfies (string | null)[];
    const parameterNames = ["max", "resetMs"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'window',
        function: 'new',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface TryChargeArguments {
    w: TransactionArgument;
    amount: RawTransactionArgument<number | bigint>;
    now: RawTransactionArgument<number | bigint>;
}
export interface TryChargeOptions {
    package?: string;
    arguments: TryChargeArguments | [
        w: TransactionArgument,
        amount: RawTransactionArgument<number | bigint>,
        now: RawTransactionArgument<number | bigint>
    ];
}
/**
 * Roll forward if `reset_ms` has elapsed, then attempt to charge `amount`. Returns
 * `true` and adds to `spent` on success, `false` on cap exceeded (in which case
 * `spent` is unchanged but the window may have been rolled).
 */
export function tryCharge(options: TryChargeOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        'u64',
        'u64'
    ] satisfies (string | null)[];
    const parameterNames = ["w", "amount", "now"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'window',
        function: 'try_charge',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface MaxArguments {
    w: TransactionArgument;
}
export interface MaxOptions {
    package?: string;
    arguments: MaxArguments | [
        w: TransactionArgument
    ];
}
export function max(options: MaxOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null
    ] satisfies (string | null)[];
    const parameterNames = ["w"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'window',
        function: 'max',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface SpentArguments {
    w: TransactionArgument;
}
export interface SpentOptions {
    package?: string;
    arguments: SpentArguments | [
        w: TransactionArgument
    ];
}
export function spent(options: SpentOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null
    ] satisfies (string | null)[];
    const parameterNames = ["w"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'window',
        function: 'spent',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface ResetMsArguments {
    w: TransactionArgument;
}
export interface ResetMsOptions {
    package?: string;
    arguments: ResetMsArguments | [
        w: TransactionArgument
    ];
}
export function resetMs(options: ResetMsOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null
    ] satisfies (string | null)[];
    const parameterNames = ["w"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'window',
        function: 'reset_ms',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}