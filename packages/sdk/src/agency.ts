import type { Transaction } from "@mysten/sui/transactions";
import type { SigilPackages } from "./config.js";
import { objArg, type ObjLike } from "./util.js";

export function makeAgency(pkgs: SigilPackages) {
  return {
    /** Entry helper: create an Agency, share it, send the cap to sender. */
    newAndShare(tx: Transaction) {
      tx.moveCall({
        target: `${pkgs.sigil}::agency::new_and_share`,
        arguments: [],
      });
    },

    /** Lower-level: returns `(Agency, AgencyOwnerCap)` PTB results. */
    new(tx: Transaction) {
      const result = tx.moveCall({
        target: `${pkgs.sigil}::agency::new`,
        arguments: [],
      });
      return { agency: result[0]!, cap: result[1]! };
    },

    /** Share a freshly-created Agency. Required after `new` within a PTB. */
    share(tx: Transaction, args: { agency: ObjLike }) {
      tx.moveCall({
        target: `${pkgs.sigil}::agency::share`,
        arguments: [objArg(tx, args.agency)],
      });
    },

    /** Permissionless: deposit a `Coin<T>` into an agency. */
    depositCoin(
      tx: Transaction,
      args: { agency: ObjLike; coin: ObjLike; coinType: string },
    ) {
      tx.moveCall({
        target: `${pkgs.sigil}::agency::deposit_coin`,
        typeArguments: [args.coinType],
        arguments: [objArg(tx, args.agency), objArg(tx, args.coin)],
      });
    },

    /** Owner-only withdrawal; returns a `Coin<T>` PTB result. */
    withdrawCoinAsOwner(
      tx: Transaction,
      args: {
        agency: ObjLike;
        ownerCap: ObjLike;
        amount: bigint | number;
        coinType: string;
      },
    ) {
      return tx.moveCall({
        target: `${pkgs.sigil}::agency::withdraw_coin_as_owner`,
        typeArguments: [args.coinType],
        arguments: [
          objArg(tx, args.agency),
          objArg(tx, args.ownerCap),
          tx.pure.u64(args.amount),
        ],
      });
    },
  };
}

export type AgencyApi = ReturnType<typeof makeAgency>;
