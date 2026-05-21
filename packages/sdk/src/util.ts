import type { Transaction, TransactionArgument } from "@mysten/sui/transactions";

/** A move-call argument that's either an object ID string or a PTB result. */
export type ObjLike = string | TransactionArgument;

/** Normalize an ObjLike to a transaction argument. */
export function objArg(tx: Transaction, x: ObjLike): TransactionArgument {
  return typeof x === "string" ? tx.object(x) : x;
}

/** Convenience: `0x2::sui::SUI` for the SUI type. */
export const SUI_TYPE = "0x2::sui::SUI";

/** Convenience: `0x2::clock::Clock` shared object ID. */
export const CLOCK_OBJECT_ID = "0x6";
