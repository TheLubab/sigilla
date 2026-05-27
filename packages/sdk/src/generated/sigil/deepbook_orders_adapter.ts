/**************************************************************
 * THIS FILE IS GENERATED AND SHOULD NOT BE MANUALLY MODIFIED *
 **************************************************************/


/**
 * `DeepbookOrdersAdapter`: scoped Deepbook v3 order-book actions for an agent,
 * using a `BalanceManager` the owner already controls.
 * 
 * The owner mints a `TradeCap` from their `BalanceManager` and hands it to the
 * adapter on registration. The adapter mints a fresh `TradeProof` per agent call.
 * Funds flow Owner → BalanceManager (out of band). The agent never touches the
 * Agency for this adapter — settled funds and rebates land back in the
 * `BalanceManager`.
 * 
 * ## Rules
 * 
 * - Only the `BalanceManager` whose ID was bound at registration is accepted.
 * - Pools without a `PoolPolicy` cannot be traded against.
 * - Per pool: max order quantity, optional price band, allowed sides, optional
 *   POST_ONLY-only, optional `pay_with_deep=true` requirement.
 * - Optional global cap on concurrent open orders, tracked with a counter. The
 *   counter is naive: see `cancel_all_orders` and the lifecycle notes.
 * - Cancels and claims/settlements are always allowed (they only ever reduce risk
 *   or pull funds owed to the BM).
 * 
 * ## Out of scope
 * 
 * Staking, governance, flash loans, pool creation, referrals, BalanceManager
 * deposits/withdrawals. Those remain owner-direct on the BM.
 */

import { MoveStruct, normalizeMoveArguments, type RawTransactionArgument } from '../utils/index.js';
import { bcs } from '@mysten/sui/bcs';
import { type Transaction } from '@mysten/sui/transactions';
import * as balance_manager from './deps/deepbook/balance_manager.js';
import * as table from './deps/sui/table.js';
const $moduleName = '@local-pkg/sigil::deepbook_orders_adapter';
export const DeepbookOrdersAdapter = new MoveStruct({ name: `${$moduleName}::DeepbookOrdersAdapter`, fields: {
        dummy_field: bcs.bool()
    } });
export const PoolPolicy = new MoveStruct({ name: `${$moduleName}::PoolPolicy`, fields: {
        /** Max quantity per single order (base units, both bid and ask). */
        max_order_quantity: bcs.u64(),
        /** Inclusive price bound. `price_max == 0` means no bound. */
        price_min: bcs.u64(),
        price_max: bcs.u64(),
        /** 0 = both, 1 = bid only, 2 = ask only. */
        allowed_sides: bcs.u8(),
        /** If true, only POST_ONLY orders may be placed (no taker behavior). */
        require_post_only: bcs.bool(),
        /** If true, agent must pass `pay_with_deep = true`. */
        require_pay_with_deep: bcs.bool()
    } });
export const Config = new MoveStruct({ name: `${$moduleName}::Config`, fields: {
        balance_manager_id: bcs.Address,
        trade_cap: balance_manager.TradeCap,
        pools: table.Table,
        /** Global cap on concurrent open orders. `0` disables tracking. */
        max_open_orders: bcs.u64(),
        /** Live counter. See §9 of impl_deepbook_orders.md for staleness model. */
        open_orders: bcs.u64()
    } });
export const AdapterRegistered = new MoveStruct({ name: `${$moduleName}::AdapterRegistered`, fields: {
        permit_id: bcs.Address,
        balance_manager_id: bcs.Address
    } });
export const AdapterUnregistered = new MoveStruct({ name: `${$moduleName}::AdapterUnregistered`, fields: {
        permit_id: bcs.Address,
        balance_manager_id: bcs.Address
    } });
export const PoolPolicySet = new MoveStruct({ name: `${$moduleName}::PoolPolicySet`, fields: {
        permit_id: bcs.Address,
        pool_id: bcs.Address,
        max_order_quantity: bcs.u64(),
        price_min: bcs.u64(),
        price_max: bcs.u64(),
        allowed_sides: bcs.u8(),
        require_post_only: bcs.bool(),
        require_pay_with_deep: bcs.bool()
    } });
export const PoolPolicyRemoved = new MoveStruct({ name: `${$moduleName}::PoolPolicyRemoved`, fields: {
        permit_id: bcs.Address,
        pool_id: bcs.Address
    } });
export const MaxOpenOrdersSet = new MoveStruct({ name: `${$moduleName}::MaxOpenOrdersSet`, fields: {
        permit_id: bcs.Address,
        max_open_orders: bcs.u64()
    } });
export const OpenOrdersReset = new MoveStruct({ name: `${$moduleName}::OpenOrdersReset`, fields: {
        permit_id: bcs.Address,
        open_orders: bcs.u64()
    } });
export const LimitOrderPlaced = new MoveStruct({ name: `${$moduleName}::LimitOrderPlaced`, fields: {
        permit_id: bcs.Address,
        permit_cap_id: bcs.Address,
        pool_id: bcs.Address,
        order_id: bcs.u128(),
        client_order_id: bcs.u64(),
        is_bid: bcs.bool(),
        price: bcs.u64(),
        quantity: bcs.u64(),
        order_type: bcs.u8(),
        pay_with_deep: bcs.bool(),
        inserted: bcs.bool()
    } });
export const MarketOrderPlaced = new MoveStruct({ name: `${$moduleName}::MarketOrderPlaced`, fields: {
        permit_id: bcs.Address,
        permit_cap_id: bcs.Address,
        pool_id: bcs.Address,
        client_order_id: bcs.u64(),
        is_bid: bcs.bool(),
        quantity: bcs.u64(),
        pay_with_deep: bcs.bool()
    } });
export const OrderModified = new MoveStruct({ name: `${$moduleName}::OrderModified`, fields: {
        permit_id: bcs.Address,
        permit_cap_id: bcs.Address,
        pool_id: bcs.Address,
        order_id: bcs.u128(),
        new_quantity: bcs.u64()
    } });
export const OrderCanceled = new MoveStruct({ name: `${$moduleName}::OrderCanceled`, fields: {
        permit_id: bcs.Address,
        permit_cap_id: bcs.Address,
        pool_id: bcs.Address,
        order_id: bcs.u128()
    } });
export const OrdersCanceled = new MoveStruct({ name: `${$moduleName}::OrdersCanceled`, fields: {
        permit_id: bcs.Address,
        permit_cap_id: bcs.Address,
        pool_id: bcs.Address,
        count: bcs.u64()
    } });
export const AllOrdersCanceled = new MoveStruct({ name: `${$moduleName}::AllOrdersCanceled`, fields: {
        permit_id: bcs.Address,
        permit_cap_id: bcs.Address,
        pool_id: bcs.Address
    } });
export const SettledAmountsWithdrawn = new MoveStruct({ name: `${$moduleName}::SettledAmountsWithdrawn`, fields: {
        permit_id: bcs.Address,
        permit_cap_id: bcs.Address,
        pool_id: bcs.Address
    } });
export const RebatesClaimed = new MoveStruct({ name: `${$moduleName}::RebatesClaimed`, fields: {
        permit_id: bcs.Address,
        permit_cap_id: bcs.Address,
        pool_id: bcs.Address
    } });
export interface RegisterArguments {
    permit: RawTransactionArgument<string>;
    cap: RawTransactionArgument<string>;
    balanceManager: RawTransactionArgument<string>;
    tradeCap: RawTransactionArgument<string>;
    maxOpenOrders: RawTransactionArgument<number | bigint>;
}
export interface RegisterOptions {
    package?: string;
    arguments: RegisterArguments | [
        permit: RawTransactionArgument<string>,
        cap: RawTransactionArgument<string>,
        balanceManager: RawTransactionArgument<string>,
        tradeCap: RawTransactionArgument<string>,
        maxOpenOrders: RawTransactionArgument<number | bigint>
    ];
}
/**
 * Register the adapter against an existing `BalanceManager`, taking ownership of a
 * `TradeCap` minted from that manager.
 */
export function register(options: RegisterOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        null,
        null,
        null,
        'u64'
    ] satisfies (string | null)[];
    const parameterNames = ["permit", "cap", "balanceManager", "tradeCap", "maxOpenOrders"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'deepbook_orders_adapter',
        function: 'register',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface UnregisterArguments {
    permit: RawTransactionArgument<string>;
    cap: RawTransactionArgument<string>;
}
export interface UnregisterOptions {
    package?: string;
    arguments: UnregisterArguments | [
        permit: RawTransactionArgument<string>,
        cap: RawTransactionArgument<string>
    ];
}
/**
 * Unregister the adapter and return the `TradeCap` to the caller. All pool
 * policies must be removed first (the underlying `Table` requires emptiness).
 */
export function unregister(options: UnregisterOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        null
    ] satisfies (string | null)[];
    const parameterNames = ["permit", "cap"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'deepbook_orders_adapter',
        function: 'unregister',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface SetPoolPolicyArguments {
    permit: RawTransactionArgument<string>;
    cap: RawTransactionArgument<string>;
    poolId: RawTransactionArgument<string>;
    maxOrderQuantity: RawTransactionArgument<number | bigint>;
    priceMin: RawTransactionArgument<number | bigint>;
    priceMax: RawTransactionArgument<number | bigint>;
    allowedSides: RawTransactionArgument<number>;
    requirePostOnly: RawTransactionArgument<boolean>;
    requirePayWithDeep: RawTransactionArgument<boolean>;
}
export interface SetPoolPolicyOptions {
    package?: string;
    arguments: SetPoolPolicyArguments | [
        permit: RawTransactionArgument<string>,
        cap: RawTransactionArgument<string>,
        poolId: RawTransactionArgument<string>,
        maxOrderQuantity: RawTransactionArgument<number | bigint>,
        priceMin: RawTransactionArgument<number | bigint>,
        priceMax: RawTransactionArgument<number | bigint>,
        allowedSides: RawTransactionArgument<number>,
        requirePostOnly: RawTransactionArgument<boolean>,
        requirePayWithDeep: RawTransactionArgument<boolean>
    ];
}
export function setPoolPolicy(options: SetPoolPolicyOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        null,
        '0x2::object::ID',
        'u64',
        'u64',
        'u64',
        'u8',
        'bool',
        'bool'
    ] satisfies (string | null)[];
    const parameterNames = ["permit", "cap", "poolId", "maxOrderQuantity", "priceMin", "priceMax", "allowedSides", "requirePostOnly", "requirePayWithDeep"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'deepbook_orders_adapter',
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
        module: 'deepbook_orders_adapter',
        function: 'remove_pool_policy',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface SetMaxOpenOrdersArguments {
    permit: RawTransactionArgument<string>;
    cap: RawTransactionArgument<string>;
    n: RawTransactionArgument<number | bigint>;
}
export interface SetMaxOpenOrdersOptions {
    package?: string;
    arguments: SetMaxOpenOrdersArguments | [
        permit: RawTransactionArgument<string>,
        cap: RawTransactionArgument<string>,
        n: RawTransactionArgument<number | bigint>
    ];
}
export function setMaxOpenOrders(options: SetMaxOpenOrdersOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        null,
        'u64'
    ] satisfies (string | null)[];
    const parameterNames = ["permit", "cap", "n"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'deepbook_orders_adapter',
        function: 'set_max_open_orders',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface ResetOpenOrdersCountArguments {
    permit: RawTransactionArgument<string>;
    cap: RawTransactionArgument<string>;
    n: RawTransactionArgument<number | bigint>;
}
export interface ResetOpenOrdersCountOptions {
    package?: string;
    arguments: ResetOpenOrdersCountArguments | [
        permit: RawTransactionArgument<string>,
        cap: RawTransactionArgument<string>,
        n: RawTransactionArgument<number | bigint>
    ];
}
/**
 * Owner-only escape hatch: reset the open-order counter after it drifts due to
 * fills, expiries, or `cancel_all_orders`. Pass the corrected value (use 0 if all
 * orders are known to be flat).
 */
export function resetOpenOrdersCount(options: ResetOpenOrdersCountOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        null,
        'u64'
    ] satisfies (string | null)[];
    const parameterNames = ["permit", "cap", "n"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'deepbook_orders_adapter',
        function: 'reset_open_orders_count',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface PlaceLimitOrderArguments {
    permit: RawTransactionArgument<string>;
    cap: RawTransactionArgument<string>;
    pool: RawTransactionArgument<string>;
    balanceManager: RawTransactionArgument<string>;
    clientOrderId: RawTransactionArgument<number | bigint>;
    orderType: RawTransactionArgument<number>;
    selfMatchingOption: RawTransactionArgument<number>;
    price: RawTransactionArgument<number | bigint>;
    quantity: RawTransactionArgument<number | bigint>;
    isBid: RawTransactionArgument<boolean>;
    payWithDeep: RawTransactionArgument<boolean>;
    expireTimestamp: RawTransactionArgument<number | bigint>;
}
export interface PlaceLimitOrderOptions {
    package?: string;
    arguments: PlaceLimitOrderArguments | [
        permit: RawTransactionArgument<string>,
        cap: RawTransactionArgument<string>,
        pool: RawTransactionArgument<string>,
        balanceManager: RawTransactionArgument<string>,
        clientOrderId: RawTransactionArgument<number | bigint>,
        orderType: RawTransactionArgument<number>,
        selfMatchingOption: RawTransactionArgument<number>,
        price: RawTransactionArgument<number | bigint>,
        quantity: RawTransactionArgument<number | bigint>,
        isBid: RawTransactionArgument<boolean>,
        payWithDeep: RawTransactionArgument<boolean>,
        expireTimestamp: RawTransactionArgument<number | bigint>
    ];
    typeArguments: [
        string,
        string
    ];
}
export function placeLimitOrder(options: PlaceLimitOrderOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        null,
        null,
        null,
        'u64',
        'u8',
        'u8',
        'u64',
        'u64',
        'bool',
        'bool',
        'u64',
        '0x2::clock::Clock'
    ] satisfies (string | null)[];
    const parameterNames = ["permit", "cap", "pool", "balanceManager", "clientOrderId", "orderType", "selfMatchingOption", "price", "quantity", "isBid", "payWithDeep", "expireTimestamp"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'deepbook_orders_adapter',
        function: 'place_limit_order',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
        typeArguments: options.typeArguments
    });
}
export interface PlaceMarketOrderArguments {
    permit: RawTransactionArgument<string>;
    cap: RawTransactionArgument<string>;
    pool: RawTransactionArgument<string>;
    balanceManager: RawTransactionArgument<string>;
    clientOrderId: RawTransactionArgument<number | bigint>;
    selfMatchingOption: RawTransactionArgument<number>;
    quantity: RawTransactionArgument<number | bigint>;
    isBid: RawTransactionArgument<boolean>;
    payWithDeep: RawTransactionArgument<boolean>;
}
export interface PlaceMarketOrderOptions {
    package?: string;
    arguments: PlaceMarketOrderArguments | [
        permit: RawTransactionArgument<string>,
        cap: RawTransactionArgument<string>,
        pool: RawTransactionArgument<string>,
        balanceManager: RawTransactionArgument<string>,
        clientOrderId: RawTransactionArgument<number | bigint>,
        selfMatchingOption: RawTransactionArgument<number>,
        quantity: RawTransactionArgument<number | bigint>,
        isBid: RawTransactionArgument<boolean>,
        payWithDeep: RawTransactionArgument<boolean>
    ];
    typeArguments: [
        string,
        string
    ];
}
export function placeMarketOrder(options: PlaceMarketOrderOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        null,
        null,
        null,
        'u64',
        'u8',
        'u64',
        'bool',
        'bool',
        '0x2::clock::Clock'
    ] satisfies (string | null)[];
    const parameterNames = ["permit", "cap", "pool", "balanceManager", "clientOrderId", "selfMatchingOption", "quantity", "isBid", "payWithDeep"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'deepbook_orders_adapter',
        function: 'place_market_order',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
        typeArguments: options.typeArguments
    });
}
export interface ModifyOrderArguments {
    permit: RawTransactionArgument<string>;
    cap: RawTransactionArgument<string>;
    pool: RawTransactionArgument<string>;
    balanceManager: RawTransactionArgument<string>;
    orderId: RawTransactionArgument<number | bigint>;
    newQuantity: RawTransactionArgument<number | bigint>;
}
export interface ModifyOrderOptions {
    package?: string;
    arguments: ModifyOrderArguments | [
        permit: RawTransactionArgument<string>,
        cap: RawTransactionArgument<string>,
        pool: RawTransactionArgument<string>,
        balanceManager: RawTransactionArgument<string>,
        orderId: RawTransactionArgument<number | bigint>,
        newQuantity: RawTransactionArgument<number | bigint>
    ];
    typeArguments: [
        string,
        string
    ];
}
export function modifyOrder(options: ModifyOrderOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        null,
        null,
        null,
        'u128',
        'u64',
        '0x2::clock::Clock'
    ] satisfies (string | null)[];
    const parameterNames = ["permit", "cap", "pool", "balanceManager", "orderId", "newQuantity"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'deepbook_orders_adapter',
        function: 'modify_order',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
        typeArguments: options.typeArguments
    });
}
export interface CancelOrderArguments {
    permit: RawTransactionArgument<string>;
    cap: RawTransactionArgument<string>;
    pool: RawTransactionArgument<string>;
    balanceManager: RawTransactionArgument<string>;
    orderId: RawTransactionArgument<number | bigint>;
}
export interface CancelOrderOptions {
    package?: string;
    arguments: CancelOrderArguments | [
        permit: RawTransactionArgument<string>,
        cap: RawTransactionArgument<string>,
        pool: RawTransactionArgument<string>,
        balanceManager: RawTransactionArgument<string>,
        orderId: RawTransactionArgument<number | bigint>
    ];
    typeArguments: [
        string,
        string
    ];
}
export function cancelOrder(options: CancelOrderOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        null,
        null,
        null,
        'u128',
        '0x2::clock::Clock'
    ] satisfies (string | null)[];
    const parameterNames = ["permit", "cap", "pool", "balanceManager", "orderId"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'deepbook_orders_adapter',
        function: 'cancel_order',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
        typeArguments: options.typeArguments
    });
}
export interface CancelOrdersArguments {
    permit: RawTransactionArgument<string>;
    cap: RawTransactionArgument<string>;
    pool: RawTransactionArgument<string>;
    balanceManager: RawTransactionArgument<string>;
    orderIds: RawTransactionArgument<Array<number | bigint>>;
}
export interface CancelOrdersOptions {
    package?: string;
    arguments: CancelOrdersArguments | [
        permit: RawTransactionArgument<string>,
        cap: RawTransactionArgument<string>,
        pool: RawTransactionArgument<string>,
        balanceManager: RawTransactionArgument<string>,
        orderIds: RawTransactionArgument<Array<number | bigint>>
    ];
    typeArguments: [
        string,
        string
    ];
}
export function cancelOrders(options: CancelOrdersOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        null,
        null,
        null,
        'vector<u128>',
        '0x2::clock::Clock'
    ] satisfies (string | null)[];
    const parameterNames = ["permit", "cap", "pool", "balanceManager", "orderIds"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'deepbook_orders_adapter',
        function: 'cancel_orders',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
        typeArguments: options.typeArguments
    });
}
export interface CancelLiveOrderArguments {
    permit: RawTransactionArgument<string>;
    cap: RawTransactionArgument<string>;
    pool: RawTransactionArgument<string>;
    balanceManager: RawTransactionArgument<string>;
    orderId: RawTransactionArgument<number | bigint>;
}
export interface CancelLiveOrderOptions {
    package?: string;
    arguments: CancelLiveOrderArguments | [
        permit: RawTransactionArgument<string>,
        cap: RawTransactionArgument<string>,
        pool: RawTransactionArgument<string>,
        balanceManager: RawTransactionArgument<string>,
        orderId: RawTransactionArgument<number | bigint>
    ];
    typeArguments: [
        string,
        string
    ];
}
export function cancelLiveOrder(options: CancelLiveOrderOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        null,
        null,
        null,
        'u128',
        '0x2::clock::Clock'
    ] satisfies (string | null)[];
    const parameterNames = ["permit", "cap", "pool", "balanceManager", "orderId"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'deepbook_orders_adapter',
        function: 'cancel_live_order',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
        typeArguments: options.typeArguments
    });
}
export interface CancelLiveOrdersArguments {
    permit: RawTransactionArgument<string>;
    cap: RawTransactionArgument<string>;
    pool: RawTransactionArgument<string>;
    balanceManager: RawTransactionArgument<string>;
    orderIds: RawTransactionArgument<Array<number | bigint>>;
}
export interface CancelLiveOrdersOptions {
    package?: string;
    arguments: CancelLiveOrdersArguments | [
        permit: RawTransactionArgument<string>,
        cap: RawTransactionArgument<string>,
        pool: RawTransactionArgument<string>,
        balanceManager: RawTransactionArgument<string>,
        orderIds: RawTransactionArgument<Array<number | bigint>>
    ];
    typeArguments: [
        string,
        string
    ];
}
export function cancelLiveOrders(options: CancelLiveOrdersOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        null,
        null,
        null,
        'vector<u128>',
        '0x2::clock::Clock'
    ] satisfies (string | null)[];
    const parameterNames = ["permit", "cap", "pool", "balanceManager", "orderIds"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'deepbook_orders_adapter',
        function: 'cancel_live_orders',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
        typeArguments: options.typeArguments
    });
}
export interface CancelAllOrdersArguments {
    permit: RawTransactionArgument<string>;
    cap: RawTransactionArgument<string>;
    pool: RawTransactionArgument<string>;
    balanceManager: RawTransactionArgument<string>;
}
export interface CancelAllOrdersOptions {
    package?: string;
    arguments: CancelAllOrdersArguments | [
        permit: RawTransactionArgument<string>,
        cap: RawTransactionArgument<string>,
        pool: RawTransactionArgument<string>,
        balanceManager: RawTransactionArgument<string>
    ];
    typeArguments: [
        string,
        string
    ];
}
/**
 * Cancel every open order this BalanceManager has in the pool. The counter is left
 * untouched (we don't know how many were actually canceled vs. already
 * filled/expired); owner should follow up with `reset_open_orders_count`.
 */
export function cancelAllOrders(options: CancelAllOrdersOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        null,
        null,
        null,
        '0x2::clock::Clock'
    ] satisfies (string | null)[];
    const parameterNames = ["permit", "cap", "pool", "balanceManager"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'deepbook_orders_adapter',
        function: 'cancel_all_orders',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
        typeArguments: options.typeArguments
    });
}
export interface WithdrawSettledAmountsArguments {
    permit: RawTransactionArgument<string>;
    cap: RawTransactionArgument<string>;
    pool: RawTransactionArgument<string>;
    balanceManager: RawTransactionArgument<string>;
}
export interface WithdrawSettledAmountsOptions {
    package?: string;
    arguments: WithdrawSettledAmountsArguments | [
        permit: RawTransactionArgument<string>,
        cap: RawTransactionArgument<string>,
        pool: RawTransactionArgument<string>,
        balanceManager: RawTransactionArgument<string>
    ];
    typeArguments: [
        string,
        string
    ];
}
export function withdrawSettledAmounts(options: WithdrawSettledAmountsOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        null,
        null,
        null,
        '0x2::clock::Clock'
    ] satisfies (string | null)[];
    const parameterNames = ["permit", "cap", "pool", "balanceManager"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'deepbook_orders_adapter',
        function: 'withdraw_settled_amounts',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
        typeArguments: options.typeArguments
    });
}
export interface ClaimRebatesArguments {
    permit: RawTransactionArgument<string>;
    cap: RawTransactionArgument<string>;
    pool: RawTransactionArgument<string>;
    balanceManager: RawTransactionArgument<string>;
}
export interface ClaimRebatesOptions {
    package?: string;
    arguments: ClaimRebatesArguments | [
        permit: RawTransactionArgument<string>,
        cap: RawTransactionArgument<string>,
        pool: RawTransactionArgument<string>,
        balanceManager: RawTransactionArgument<string>
    ];
    typeArguments: [
        string,
        string
    ];
}
export function claimRebates(options: ClaimRebatesOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null,
        null,
        null,
        null,
        '0x2::clock::Clock'
    ] satisfies (string | null)[];
    const parameterNames = ["permit", "cap", "pool", "balanceManager"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'deepbook_orders_adapter',
        function: 'claim_rebates',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
        typeArguments: options.typeArguments
    });
}
export interface BalanceManagerIdArguments {
    permit: RawTransactionArgument<string>;
}
export interface BalanceManagerIdOptions {
    package?: string;
    arguments: BalanceManagerIdArguments | [
        permit: RawTransactionArgument<string>
    ];
}
export function balanceManagerId(options: BalanceManagerIdOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null
    ] satisfies (string | null)[];
    const parameterNames = ["permit"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'deepbook_orders_adapter',
        function: 'balance_manager_id',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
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
        module: 'deepbook_orders_adapter',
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
        module: 'deepbook_orders_adapter',
        function: 'pool_policy',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface MaxOpenOrdersArguments {
    permit: RawTransactionArgument<string>;
}
export interface MaxOpenOrdersOptions {
    package?: string;
    arguments: MaxOpenOrdersArguments | [
        permit: RawTransactionArgument<string>
    ];
}
export function maxOpenOrders(options: MaxOpenOrdersOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null
    ] satisfies (string | null)[];
    const parameterNames = ["permit"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'deepbook_orders_adapter',
        function: 'max_open_orders',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}
export interface OpenOrdersArguments {
    permit: RawTransactionArgument<string>;
}
export interface OpenOrdersOptions {
    package?: string;
    arguments: OpenOrdersArguments | [
        permit: RawTransactionArgument<string>
    ];
}
export function openOrders(options: OpenOrdersOptions) {
    const packageAddress = options.package ?? '@local-pkg/sigil';
    const argumentsTypes = [
        null
    ] satisfies (string | null)[];
    const parameterNames = ["permit"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'deepbook_orders_adapter',
        function: 'open_orders',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}