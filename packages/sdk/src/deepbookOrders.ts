import type { Transaction } from "@mysten/sui/transactions";
import type { SigilPackages } from "./config.js";
import { CLOCK_OBJECT_ID, objArg, type ObjLike } from "./util.js";

/** Mirror of Deepbook's `constants::*` order-type codes. */
export const ORDER_TYPE = {
  NO_RESTRICTION: 0,
  IMMEDIATE_OR_CANCEL: 1,
  FILL_OR_KILL: 2,
  POST_ONLY: 3,
} as const;

/** Mirror of Deepbook's self-matching options. */
export const SELF_MATCH = {
  ALLOWED: 0,
  CANCEL_TAKER: 1,
  CANCEL_MAKER: 2,
} as const;

/** Side values understood by `set_pool_policy`. */
export const SIDE = {
  BOTH: 0,
  BID_ONLY: 1,
  ASK_ONLY: 2,
} as const;

export function makeDeepbookOrders(pkgs: SigilPackages) {
  return {
    register(
      tx: Transaction,
      args: {
        permit: ObjLike;
        ownerCap: ObjLike;
        balanceManager: ObjLike;
        tradeCap: ObjLike;
        maxOpenOrders: bigint | number;
      },
    ) {
      tx.moveCall({
        target: `${pkgs.sigil}::deepbook_orders_adapter::register`,
        arguments: [
          objArg(tx, args.permit),
          objArg(tx, args.ownerCap),
          objArg(tx, args.balanceManager),
          objArg(tx, args.tradeCap),
          tx.pure.u64(args.maxOpenOrders),
        ],
      });
    },

    /** Returns the `TradeCap` PTB result for the caller to capture. */
    unregister(tx: Transaction, args: { permit: ObjLike; ownerCap: ObjLike }) {
      return tx.moveCall({
        target: `${pkgs.sigil}::deepbook_orders_adapter::unregister`,
        arguments: [objArg(tx, args.permit), objArg(tx, args.ownerCap)],
      });
    },

    setPoolPolicy(
      tx: Transaction,
      args: {
        permit: ObjLike;
        ownerCap: ObjLike;
        poolId: string;
        maxOrderQuantity: bigint | number;
        priceMin: bigint | number;
        priceMax: bigint | number;
        allowedSides: number;
        requirePostOnly: boolean;
        requirePayWithDeep: boolean;
      },
    ) {
      tx.moveCall({
        target: `${pkgs.sigil}::deepbook_orders_adapter::set_pool_policy`,
        arguments: [
          objArg(tx, args.permit),
          objArg(tx, args.ownerCap),
          tx.pure.id(args.poolId),
          tx.pure.u64(args.maxOrderQuantity),
          tx.pure.u64(args.priceMin),
          tx.pure.u64(args.priceMax),
          tx.pure.u8(args.allowedSides),
          tx.pure.bool(args.requirePostOnly),
          tx.pure.bool(args.requirePayWithDeep),
        ],
      });
    },

    removePoolPolicy(
      tx: Transaction,
      args: { permit: ObjLike; ownerCap: ObjLike; poolId: string },
    ) {
      tx.moveCall({
        target: `${pkgs.sigil}::deepbook_orders_adapter::remove_pool_policy`,
        arguments: [
          objArg(tx, args.permit),
          objArg(tx, args.ownerCap),
          tx.pure.id(args.poolId),
        ],
      });
    },

    setMaxOpenOrders(
      tx: Transaction,
      args: { permit: ObjLike; ownerCap: ObjLike; n: bigint | number },
    ) {
      tx.moveCall({
        target: `${pkgs.sigil}::deepbook_orders_adapter::set_max_open_orders`,
        arguments: [
          objArg(tx, args.permit),
          objArg(tx, args.ownerCap),
          tx.pure.u64(args.n),
        ],
      });
    },

    resetOpenOrdersCount(
      tx: Transaction,
      args: { permit: ObjLike; ownerCap: ObjLike; n: bigint | number },
    ) {
      tx.moveCall({
        target: `${pkgs.sigil}::deepbook_orders_adapter::reset_open_orders_count`,
        arguments: [
          objArg(tx, args.permit),
          objArg(tx, args.ownerCap),
          tx.pure.u64(args.n),
        ],
      });
    },

    /** Agent action: place a resting limit order. */
    placeLimitOrder(
      tx: Transaction,
      args: {
        permit: ObjLike;
        cap: ObjLike;
        pool: ObjLike;
        balanceManager: ObjLike;
        baseType: string;
        quoteType: string;
        clientOrderId: bigint | number;
        orderType: number;
        selfMatchingOption: number;
        price: bigint | number;
        quantity: bigint | number;
        isBid: boolean;
        payWithDeep: boolean;
        expireTimestampMs: bigint | number;
      },
    ) {
      tx.moveCall({
        target: `${pkgs.sigil}::deepbook_orders_adapter::place_limit_order`,
        typeArguments: [args.baseType, args.quoteType],
        arguments: [
          objArg(tx, args.permit),
          objArg(tx, args.cap),
          objArg(tx, args.pool),
          objArg(tx, args.balanceManager),
          tx.pure.u64(args.clientOrderId),
          tx.pure.u8(args.orderType),
          tx.pure.u8(args.selfMatchingOption),
          tx.pure.u64(args.price),
          tx.pure.u64(args.quantity),
          tx.pure.bool(args.isBid),
          tx.pure.bool(args.payWithDeep),
          tx.pure.u64(args.expireTimestampMs),
          tx.object(CLOCK_OBJECT_ID),
        ],
      });
    },

    /** Agent action: place a market order (IOC). */
    placeMarketOrder(
      tx: Transaction,
      args: {
        permit: ObjLike;
        cap: ObjLike;
        pool: ObjLike;
        balanceManager: ObjLike;
        baseType: string;
        quoteType: string;
        clientOrderId: bigint | number;
        selfMatchingOption: number;
        quantity: bigint | number;
        isBid: boolean;
        payWithDeep: boolean;
      },
    ) {
      tx.moveCall({
        target: `${pkgs.sigil}::deepbook_orders_adapter::place_market_order`,
        typeArguments: [args.baseType, args.quoteType],
        arguments: [
          objArg(tx, args.permit),
          objArg(tx, args.cap),
          objArg(tx, args.pool),
          objArg(tx, args.balanceManager),
          tx.pure.u64(args.clientOrderId),
          tx.pure.u8(args.selfMatchingOption),
          tx.pure.u64(args.quantity),
          tx.pure.bool(args.isBid),
          tx.pure.bool(args.payWithDeep),
          tx.object(CLOCK_OBJECT_ID),
        ],
      });
    },

    cancelOrder(
      tx: Transaction,
      args: {
        permit: ObjLike;
        cap: ObjLike;
        pool: ObjLike;
        balanceManager: ObjLike;
        baseType: string;
        quoteType: string;
        orderId: bigint;
      },
    ) {
      tx.moveCall({
        target: `${pkgs.sigil}::deepbook_orders_adapter::cancel_order`,
        typeArguments: [args.baseType, args.quoteType],
        arguments: [
          objArg(tx, args.permit),
          objArg(tx, args.cap),
          objArg(tx, args.pool),
          objArg(tx, args.balanceManager),
          tx.pure.u128(args.orderId),
          tx.object(CLOCK_OBJECT_ID),
        ],
      });
    },

    cancelAllOrders(
      tx: Transaction,
      args: {
        permit: ObjLike;
        cap: ObjLike;
        pool: ObjLike;
        balanceManager: ObjLike;
        baseType: string;
        quoteType: string;
      },
    ) {
      tx.moveCall({
        target: `${pkgs.sigil}::deepbook_orders_adapter::cancel_all_orders`,
        typeArguments: [args.baseType, args.quoteType],
        arguments: [
          objArg(tx, args.permit),
          objArg(tx, args.cap),
          objArg(tx, args.pool),
          objArg(tx, args.balanceManager),
          tx.object(CLOCK_OBJECT_ID),
        ],
      });
    },

    withdrawSettledAmounts(
      tx: Transaction,
      args: {
        permit: ObjLike;
        cap: ObjLike;
        pool: ObjLike;
        balanceManager: ObjLike;
        baseType: string;
        quoteType: string;
      },
    ) {
      tx.moveCall({
        target: `${pkgs.sigil}::deepbook_orders_adapter::withdraw_settled_amounts`,
        typeArguments: [args.baseType, args.quoteType],
        arguments: [
          objArg(tx, args.permit),
          objArg(tx, args.cap),
          objArg(tx, args.pool),
          objArg(tx, args.balanceManager),
          tx.object(CLOCK_OBJECT_ID),
        ],
      });
    },

    claimRebates(
      tx: Transaction,
      args: {
        permit: ObjLike;
        cap: ObjLike;
        pool: ObjLike;
        balanceManager: ObjLike;
        baseType: string;
        quoteType: string;
      },
    ) {
      tx.moveCall({
        target: `${pkgs.sigil}::deepbook_orders_adapter::claim_rebates`,
        typeArguments: [args.baseType, args.quoteType],
        arguments: [
          objArg(tx, args.permit),
          objArg(tx, args.cap),
          objArg(tx, args.pool),
          objArg(tx, args.balanceManager),
          tx.object(CLOCK_OBJECT_ID),
        ],
      });
    },
  };
}

export type DeepbookOrdersApi = ReturnType<typeof makeDeepbookOrders>;
