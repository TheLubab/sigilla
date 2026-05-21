import type { Transaction } from "@mysten/sui/transactions";
import type { SigilPackages } from "./config.js";
import { CLOCK_OBJECT_ID, objArg, type ObjLike } from "./util.js";
import { buildWindowVector, type WindowSpec } from "./windows.js";

export function makeDeepbookSwap(pkgs: SigilPackages) {
  return {
    register(
      tx: Transaction,
      args: {
        permit: ObjLike;
        ownerCap: ObjLike;
        maxDeepFeePerTx: bigint | number;
      },
    ) {
      tx.moveCall({
        target: `${pkgs.sigil}::deepbook_swap_adapter::register`,
        arguments: [
          objArg(tx, args.permit),
          objArg(tx, args.ownerCap),
          tx.pure.u64(args.maxDeepFeePerTx),
        ],
      });
    },

    setPoolPolicy(
      tx: Transaction,
      args: {
        permit: ObjLike;
        ownerCap: ObjLike;
        poolId: string;
        maxInPerTx: bigint | number;
      },
    ) {
      tx.moveCall({
        target: `${pkgs.sigil}::deepbook_swap_adapter::set_pool_policy`,
        arguments: [
          objArg(tx, args.permit),
          objArg(tx, args.ownerCap),
          tx.pure.id(args.poolId),
          tx.pure.u64(args.maxInPerTx),
        ],
      });
    },

    removePoolPolicy(
      tx: Transaction,
      args: { permit: ObjLike; ownerCap: ObjLike; poolId: string },
    ) {
      tx.moveCall({
        target: `${pkgs.sigil}::deepbook_swap_adapter::remove_pool_policy`,
        arguments: [
          objArg(tx, args.permit),
          objArg(tx, args.ownerCap),
          tx.pure.id(args.poolId),
        ],
      });
    },

    setCoinBudget(
      tx: Transaction,
      args: {
        permit: ObjLike;
        ownerCap: ObjLike;
        coinType: string;
        perTxMax: bigint | number;
        windows: WindowSpec[];
      },
    ) {
      const windowsArg = buildWindowVector(tx, pkgs, args.windows);
      tx.moveCall({
        target: `${pkgs.sigil}::deepbook_swap_adapter::set_coin_budget`,
        typeArguments: [args.coinType],
        arguments: [
          objArg(tx, args.permit),
          objArg(tx, args.ownerCap),
          tx.pure.u64(args.perTxMax),
          windowsArg,
        ],
      });
    },

    removeCoinBudget(
      tx: Transaction,
      args: { permit: ObjLike; ownerCap: ObjLike; coinType: string },
    ) {
      tx.moveCall({
        target: `${pkgs.sigil}::deepbook_swap_adapter::remove_coin_budget`,
        typeArguments: [args.coinType],
        arguments: [objArg(tx, args.permit), objArg(tx, args.ownerCap)],
      });
    },

    setMaxDeepFee(
      tx: Transaction,
      args: { permit: ObjLike; ownerCap: ObjLike; amount: bigint | number },
    ) {
      tx.moveCall({
        target: `${pkgs.sigil}::deepbook_swap_adapter::set_max_deep_fee`,
        arguments: [
          objArg(tx, args.permit),
          objArg(tx, args.ownerCap),
          tx.pure.u64(args.amount),
        ],
      });
    },

    /** Agent action: spend base for quote. Proceeds redeposit into agency. */
    swapBaseToQuote(
      tx: Transaction,
      args: {
        permit: ObjLike;
        agency: ObjLike;
        cap: ObjLike;
        pool: ObjLike;
        baseType: string;
        quoteType: string;
        amountIn: bigint | number;
        minQuoteOut: bigint | number;
        deepBudget: bigint | number;
      },
    ) {
      tx.moveCall({
        target: `${pkgs.sigil}::deepbook_swap_adapter::swap_base_to_quote`,
        typeArguments: [args.baseType, args.quoteType],
        arguments: [
          objArg(tx, args.permit),
          objArg(tx, args.agency),
          objArg(tx, args.cap),
          objArg(tx, args.pool),
          tx.pure.u64(args.amountIn),
          tx.pure.u64(args.minQuoteOut),
          tx.pure.u64(args.deepBudget),
          tx.object(CLOCK_OBJECT_ID),
        ],
      });
    },

    /** Agent action: spend quote for base. Proceeds redeposit into agency. */
    swapQuoteToBase(
      tx: Transaction,
      args: {
        permit: ObjLike;
        agency: ObjLike;
        cap: ObjLike;
        pool: ObjLike;
        baseType: string;
        quoteType: string;
        amountIn: bigint | number;
        minBaseOut: bigint | number;
        deepBudget: bigint | number;
      },
    ) {
      tx.moveCall({
        target: `${pkgs.sigil}::deepbook_swap_adapter::swap_quote_to_base`,
        typeArguments: [args.baseType, args.quoteType],
        arguments: [
          objArg(tx, args.permit),
          objArg(tx, args.agency),
          objArg(tx, args.cap),
          objArg(tx, args.pool),
          tx.pure.u64(args.amountIn),
          tx.pure.u64(args.minBaseOut),
          tx.pure.u64(args.deepBudget),
          tx.object(CLOCK_OBJECT_ID),
        ],
      });
    },
  };
}

export type DeepbookSwapApi = ReturnType<typeof makeDeepbookSwap>;
