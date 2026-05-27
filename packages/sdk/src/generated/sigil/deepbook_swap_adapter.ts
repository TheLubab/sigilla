/**************************************************************
 * THIS FILE IS GENERATED AND SHOULD NOT BE MANUALLY MODIFIED *
 **************************************************************/


/**
 * `DeepbookSwapAdapter`: scoped permissionless Deepbook swaps from an `Agency`.
 * 
 * Wraps Deepbook v3's taker-only `swap_exact_*` entry points. Funds flow Agency →
 * Pool → Agency atomically. No `BalanceManager` is required.
 * 
 * ## Rules
 * 
 * - Only pools registered in `Config.pools` may be traded against.
 * - Per-pool: optional `max_in_per_tx` ceiling on input size.
 * - Per-input-coin: spending windows (independent budget from `coin_adapter`).
 * - DEEP for fees is pulled from the Agency, clamped by `max_deep_fee_per_tx` and
 *   available balance. Pools that don't require DEEP (whitelisted/stable) silently
 *   accept a zero `Coin<DEEP>`.
 * 
 * ## Example use cases
 * 
 * - Agent may swap up to 100 SUI per call on the SUI/USDC pool, up to 1000
 *   SUI/day, paying at most 1 DEEP per call.
 */

import { MoveStruct, normalizeMoveArguments, type RawTransactionArgument } from '../utils/index.js';
import { bcs } from '@mysten/sui/bcs';
import { type Transaction } from '@mysten/sui/transactions';
import * as window from './window.js';
import * as table from './deps/sui/table.js';
import * as type_name from './deps/std/type_name.js';
const $moduleName = '@local-pkg/sigil::deepbook_swap_adapter';
export const DeepbookSwapAdapter = new MoveStruct({ name: `${$moduleName}::DeepbookSwapAdapter`, fields: {
        dummy_field: bcs.bool()
    } });
export const PoolPolicy = new MoveStruct({ name: `${$moduleName}::PoolPolicy`, fields: {
        /** Cap on input size per swap on this pool. `0` = no per-pool cap. */
        max_in_per_tx: bcs.u64()
    } });
export const CoinBudget = new MoveStruct({ name: `${$moduleName}::CoinBudget`, fields: {
        per_tx_max: bcs.u64(),
        windows: bcs.vector(window.Window)
    } });
export const Config = new MoveStruct({ name: `${$moduleName}::Config`, fields: {
        pools: table.Table,
        coin_budgets: table.Table,
        /** Hard ceiling on `Coin<DEEP>` the adapter may pull per swap. */
        max_deep_fee_per_tx: bcs.u64()
    } });
export const AdapterRegistered = new MoveStruct({ name: `${$moduleName}::AdapterRegistered`, fields: {
        permit_id: bcs.Address
    } });
export const PoolPolicySet = new MoveStruct({ name: `${$moduleName}::PoolPolicySet`, fields: {
        permit_id: bcs.Address,
        pool_id: bcs.Address,
        max_in_per_tx: bcs.u64()
    } });
export const PoolPolicyRemoved = new MoveStruct({ name: `${$moduleName}::PoolPolicyRemoved`, fields: {
        permit_id: bcs.Address,
        pool_id: bcs.Address
    } });
export const CoinBudgetSet = new MoveStruct({ name: `${$moduleName}::CoinBudgetSet`, fields: {
        permit_id: bcs.Address,
        coin_type: type_name.TypeName,
        per_tx_max: bcs.u64(),
        windows_max: bcs.vector(bcs.u64()),
        windows_reset_ms: bcs.vector(bcs.u64())
    } });
export const CoinBudgetRemoved = new MoveStruct({ name: `${$moduleName}::CoinBudgetRemoved`, fields: {
        permit_id: bcs.Address,
        coin_type: type_name.TypeName
    } });
export const MaxDeepFeeSet = new MoveStruct({ name: `${$moduleName}::MaxDeepFeeSet`, fields: {
        permit_id: bcs.Address,
        max_deep_fee_per_tx: bcs.u64()
    } });
export const SwapExecuted = new MoveStruct({ name: `${$moduleName}::SwapExecuted`, fields: {
        permit_id: bcs.Address,
        permit_cap_id: bcs.Address,
        pool_id: bcs.Address,
        base_type: type_name.TypeName,
        quote_type: type_name.TypeName,
        is_base_to_quote: bcs.bool(),
        amount_in: bcs.u64(),
        amount_unfilled: bcs.u64(),
        amount_out: bcs.u64(),
        deep_paid: bcs.u64(),
        min_out: bcs.u64()
    } });
export interface RegisterArguments {
    permit: RawTransactionArgument<string>;
    cap: RawTransactionArgument<string>;
    maxDeepFeePerTx: RawTransactionArgument<number | bigint>;
}
export interface RegisterOptions {
    package?: string;
    arguments: RegisterArguments | [
        permit: RawTransactionArgument<string>,
        cap: RawTransactionArgument<string>,
        maxDeepFeePerTx: RawTransactionArgument<number | bigint>
    ];
}
export function register(options: RegisterOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        null,
        'u64'
    ] satisfies (string | null)[];
    const parameterNames = ["permit", "cap", "maxDeepFeePerTx"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'deepbook_swap_adapter',
        function: 'register',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface SetPoolPolicyArguments {
    permit: RawTransactionArgument<string>;
    cap: RawTransactionArgument<string>;
    poolId: RawTransactionArgument<string>;
    maxInPerTx: RawTransactionArgument<number | bigint>;
}
export interface SetPoolPolicyOptions {
    package?: string;
    arguments: SetPoolPolicyArguments | [
        permit: RawTransactionArgument<string>,
        cap: RawTransactionArgument<string>,
        poolId: RawTransactionArgument<string>,
        maxInPerTx: RawTransactionArgument<number | bigint>
    ];
}
export function setPoolPolicy(options: SetPoolPolicyOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        null,
        '0x2::object::ID',
        'u64'
    ] satisfies (string | null)[];
    const parameterNames = ["permit", "cap", "poolId", "maxInPerTx"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'deepbook_swap_adapter',
        function: 'set_pool_policy',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface RemovePoolPolicyArguments {
    permit: RawTransactionArgument<string>;
    cap: RawTransactionArgument<string>;
    poolId: RawTransactionArgument<string>;
}
export interface RemovePoolPolicyOptions {
    package?: string;
    arguments: RemovePoolPolicyArguments | [
        permit: RawTransactionArgument<string>,
        cap: RawTransactionArgument<string>,
        poolId: RawTransactionArgument<string>
    ];
}
export function removePoolPolicy(options: RemovePoolPolicyOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        null,
        '0x2::object::ID'
    ] satisfies (string | null)[];
    const parameterNames = ["permit", "cap", "poolId"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'deepbook_swap_adapter',
        function: 'remove_pool_policy',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface SetCoinBudgetArguments {
    permit: RawTransactionArgument<string>;
    cap: RawTransactionArgument<string>;
    perTxMax: RawTransactionArgument<number | bigint>;
    windowsMax: RawTransactionArgument<Array<number | bigint>>;
    windowsResetMs: RawTransactionArgument<Array<number | bigint>>;
}
export interface SetCoinBudgetOptions {
    package?: string;
    arguments: SetCoinBudgetArguments | [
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
 * Spending budget for one input coin type. `windows_max[i]` is the cap for window
 * `i`, `windows_reset_ms[i]` is its rolling duration (`0` for a lifetime cap). The
 * vectors must have equal length.
 */
export function setCoinBudget(options: SetCoinBudgetOptions) {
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
        module: 'deepbook_swap_adapter',
        function: 'set_coin_budget',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
        typeArguments: options.typeArguments
    });
}
export interface RemoveCoinBudgetArguments {
    permit: RawTransactionArgument<string>;
    cap: RawTransactionArgument<string>;
}
export interface RemoveCoinBudgetOptions {
    package?: string;
    arguments: RemoveCoinBudgetArguments | [
        permit: RawTransactionArgument<string>,
        cap: RawTransactionArgument<string>
    ];
    typeArguments: [
        string
    ];
}
export function removeCoinBudget(options: RemoveCoinBudgetOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        null
    ] satisfies (string | null)[];
    const parameterNames = ["permit", "cap"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'deepbook_swap_adapter',
        function: 'remove_coin_budget',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
        typeArguments: options.typeArguments
    });
}
export interface SetMaxDeepFeeArguments {
    permit: RawTransactionArgument<string>;
    cap: RawTransactionArgument<string>;
    amount: RawTransactionArgument<number | bigint>;
}
export interface SetMaxDeepFeeOptions {
    package?: string;
    arguments: SetMaxDeepFeeArguments | [
        permit: RawTransactionArgument<string>,
        cap: RawTransactionArgument<string>,
        amount: RawTransactionArgument<number | bigint>
    ];
}
export function setMaxDeepFee(options: SetMaxDeepFeeOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        null,
        'u64'
    ] satisfies (string | null)[];
    const parameterNames = ["permit", "cap", "amount"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'deepbook_swap_adapter',
        function: 'set_max_deep_fee',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface SwapBaseToQuoteArguments {
    permit: RawTransactionArgument<string>;
    agency: RawTransactionArgument<string>;
    cap: RawTransactionArgument<string>;
    pool: RawTransactionArgument<string>;
    amountIn: RawTransactionArgument<number | bigint>;
    minQuoteOut: RawTransactionArgument<number | bigint>;
    deepBudget: RawTransactionArgument<number | bigint>;
}
export interface SwapBaseToQuoteOptions {
    package?: string;
    arguments: SwapBaseToQuoteArguments | [
        permit: RawTransactionArgument<string>,
        agency: RawTransactionArgument<string>,
        cap: RawTransactionArgument<string>,
        pool: RawTransactionArgument<string>,
        amountIn: RawTransactionArgument<number | bigint>,
        minQuoteOut: RawTransactionArgument<number | bigint>,
        deepBudget: RawTransactionArgument<number | bigint>
    ];
    typeArguments: [
        string,
        string
    ];
}
/**
 * Spend `amount_in` of `Coin<Base>` to receive `Coin<Quote>` from `pool`. Proceeds
 * (received quote, unfilled base, leftover DEEP) are deposited back into the
 * agency.
 */
export function swapBaseToQuote(options: SwapBaseToQuoteOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        null,
        null,
        null,
        'u64',
        'u64',
        'u64',
        '0x2::clock::Clock'
    ] satisfies (string | null)[];
    const parameterNames = ["permit", "agency", "cap", "pool", "amountIn", "minQuoteOut", "deepBudget"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'deepbook_swap_adapter',
        function: 'swap_base_to_quote',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
        typeArguments: options.typeArguments
    });
}
export interface SwapQuoteToBaseArguments {
    permit: RawTransactionArgument<string>;
    agency: RawTransactionArgument<string>;
    cap: RawTransactionArgument<string>;
    pool: RawTransactionArgument<string>;
    amountIn: RawTransactionArgument<number | bigint>;
    minBaseOut: RawTransactionArgument<number | bigint>;
    deepBudget: RawTransactionArgument<number | bigint>;
}
export interface SwapQuoteToBaseOptions {
    package?: string;
    arguments: SwapQuoteToBaseArguments | [
        permit: RawTransactionArgument<string>,
        agency: RawTransactionArgument<string>,
        cap: RawTransactionArgument<string>,
        pool: RawTransactionArgument<string>,
        amountIn: RawTransactionArgument<number | bigint>,
        minBaseOut: RawTransactionArgument<number | bigint>,
        deepBudget: RawTransactionArgument<number | bigint>
    ];
    typeArguments: [
        string,
        string
    ];
}
/** Mirror of `swap_base_to_quote`: spend `Coin<Quote>` to receive `Coin<Base>`. */
export function swapQuoteToBase(options: SwapQuoteToBaseOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        null,
        null,
        null,
        'u64',
        'u64',
        'u64',
        '0x2::clock::Clock'
    ] satisfies (string | null)[];
    const parameterNames = ["permit", "agency", "cap", "pool", "amountIn", "minBaseOut", "deepBudget"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'deepbook_swap_adapter',
        function: 'swap_quote_to_base',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
        typeArguments: options.typeArguments
    });
}
export interface HasPoolPolicyArguments {
    permit: RawTransactionArgument<string>;
    poolId: RawTransactionArgument<string>;
}
export interface HasPoolPolicyOptions {
    package?: string;
    arguments: HasPoolPolicyArguments | [
        permit: RawTransactionArgument<string>,
        poolId: RawTransactionArgument<string>
    ];
}
export function hasPoolPolicy(options: HasPoolPolicyOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        '0x2::object::ID'
    ] satisfies (string | null)[];
    const parameterNames = ["permit", "poolId"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'deepbook_swap_adapter',
        function: 'has_pool_policy',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface PoolPolicyArguments {
    permit: RawTransactionArgument<string>;
    poolId: RawTransactionArgument<string>;
}
export interface PoolPolicyOptions {
    package?: string;
    arguments: PoolPolicyArguments | [
        permit: RawTransactionArgument<string>,
        poolId: RawTransactionArgument<string>
    ];
}
export function poolPolicy(options: PoolPolicyOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        '0x2::object::ID'
    ] satisfies (string | null)[];
    const parameterNames = ["permit", "poolId"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'deepbook_swap_adapter',
        function: 'pool_policy',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface HasCoinBudgetArguments {
    permit: RawTransactionArgument<string>;
}
export interface HasCoinBudgetOptions {
    package?: string;
    arguments: HasCoinBudgetArguments | [
        permit: RawTransactionArgument<string>
    ];
    typeArguments: [
        string
    ];
}
export function hasCoinBudget(options: HasCoinBudgetOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null
    ] satisfies (string | null)[];
    const parameterNames = ["permit"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'deepbook_swap_adapter',
        function: 'has_coin_budget',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
        typeArguments: options.typeArguments
    });
}
export interface CoinBudgetArguments {
    permit: RawTransactionArgument<string>;
}
export interface CoinBudgetOptions {
    package?: string;
    arguments: CoinBudgetArguments | [
        permit: RawTransactionArgument<string>
    ];
    typeArguments: [
        string
    ];
}
export function coinBudget(options: CoinBudgetOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null
    ] satisfies (string | null)[];
    const parameterNames = ["permit"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'deepbook_swap_adapter',
        function: 'coin_budget',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
        typeArguments: options.typeArguments
    });
}
export interface MaxDeepFeePerTxArguments {
    permit: RawTransactionArgument<string>;
}
export interface MaxDeepFeePerTxOptions {
    package?: string;
    arguments: MaxDeepFeePerTxArguments | [
        permit: RawTransactionArgument<string>
    ];
}
export function maxDeepFeePerTx(options: MaxDeepFeePerTxOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null
    ] satisfies (string | null)[];
    const parameterNames = ["permit"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'deepbook_swap_adapter',
        function: 'max_deep_fee_per_tx',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}