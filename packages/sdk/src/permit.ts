import type { Transaction } from "@mysten/sui/transactions";
import type { SigilPackages } from "./config.js";
import { objArg, type ObjLike } from "./util.js";

export function makePermit(pkgs: SigilPackages) {
  return {
    /**
     * Create a new `Permit` bound to an agency. Returns the PTB result —
     * caller must share or transfer before tx end.
     */
    new(
      tx: Transaction,
      args: { agency: ObjLike; ownerCap: ObjLike; expiresAt: bigint | number },
    ) {
      return tx.moveCall({
        target: `${pkgs.sigil}::permit::new`,
        arguments: [
          objArg(tx, args.agency),
          objArg(tx, args.ownerCap),
          tx.pure.u64(args.expiresAt),
        ],
      });
    },

    /** Mint a `PermitCap`. Caller decides where it goes. */
    mintCap(tx: Transaction, args: { permit: ObjLike; ownerCap: ObjLike }) {
      return tx.moveCall({
        target: `${pkgs.sigil}::permit::mint_cap`,
        arguments: [objArg(tx, args.permit), objArg(tx, args.ownerCap)],
      });
    },

    /** Share a freshly-created Permit. Required after `new` within a PTB. */
    share(tx: Transaction, args: { permit: ObjLike }) {
      tx.moveCall({
        target: `${pkgs.sigil}::permit::share`,
        arguments: [objArg(tx, args.permit)],
      });
    },

    /** Revoke a `PermitCap` by ID. Idempotent. */
    revoke(
      tx: Transaction,
      args: { permit: ObjLike; ownerCap: ObjLike; permitCapId: string },
    ) {
      tx.moveCall({
        target: `${pkgs.sigil}::permit::revoke`,
        arguments: [
          objArg(tx, args.permit),
          objArg(tx, args.ownerCap),
          tx.pure.id(args.permitCapId),
        ],
      });
    },

    /** Update or disable (`0`) the expiry. */
    setExpiry(
      tx: Transaction,
      args: { permit: ObjLike; ownerCap: ObjLike; expiresAt: bigint | number },
    ) {
      tx.moveCall({
        target: `${pkgs.sigil}::permit::set_expiry`,
        arguments: [
          objArg(tx, args.permit),
          objArg(tx, args.ownerCap),
          tx.pure.u64(args.expiresAt),
        ],
      });
    },
  };
}

export type PermitApi = ReturnType<typeof makePermit>;
