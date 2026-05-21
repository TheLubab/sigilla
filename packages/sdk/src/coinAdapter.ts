import type { Transaction } from "@mysten/sui/transactions";
import type { SigilPackages } from "./config.js";
import { CLOCK_OBJECT_ID, objArg, type ObjLike } from "./util.js";
import { buildWindowVector, type WindowSpec } from "./windows.js";

export function makeCoinAdapter(pkgs: SigilPackages) {
  return {
    register(tx: Transaction, args: { permit: ObjLike; ownerCap: ObjLike }) {
      tx.moveCall({
        target: `${pkgs.sigil}::coin_adapter::register`,
        arguments: [objArg(tx, args.permit), objArg(tx, args.ownerCap)],
      });
    },

    setPolicy(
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
        target: `${pkgs.sigil}::coin_adapter::set_policy`,
        typeArguments: [args.coinType],
        arguments: [
          objArg(tx, args.permit),
          objArg(tx, args.ownerCap),
          tx.pure.u64(args.perTxMax),
          windowsArg,
        ],
      });
    },

    removePolicy(
      tx: Transaction,
      args: { permit: ObjLike; ownerCap: ObjLike; coinType: string },
    ) {
      tx.moveCall({
        target: `${pkgs.sigil}::coin_adapter::remove_policy`,
        typeArguments: [args.coinType],
        arguments: [objArg(tx, args.permit), objArg(tx, args.ownerCap)],
      });
    },

    /** Agent action. Returns a `Coin<T>` PTB result. */
    take(
      tx: Transaction,
      args: {
        permit: ObjLike;
        agency: ObjLike;
        cap: ObjLike;
        coinType: string;
        amount: bigint | number;
      },
    ) {
      return tx.moveCall({
        target: `${pkgs.sigil}::coin_adapter::take`,
        typeArguments: [args.coinType],
        arguments: [
          objArg(tx, args.permit),
          objArg(tx, args.agency),
          objArg(tx, args.cap),
          tx.pure.u64(args.amount),
          tx.object(CLOCK_OBJECT_ID),
        ],
      });
    },
  };
}

export type CoinAdapterApi = ReturnType<typeof makeCoinAdapter>;
