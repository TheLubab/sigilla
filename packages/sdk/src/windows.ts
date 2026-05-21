import type { Transaction, TransactionArgument } from "@mysten/sui/transactions";
import type { SigilPackages } from "./config.js";

export interface WindowSpec {
  /** Max amount spendable in one window. */
  max: bigint | number;
  /** Window duration in ms. `0` for a lifetime cap. */
  resetMs: bigint | number;
}

/**
 * Build a `vector<sigil::window::Window>` PTB argument from JS specs by
 * calling `sigil::coin_adapter::new_window` once per entry. (That function
 * re-exports `window::new`.)
 */
export function buildWindowVector(
  tx: Transaction,
  pkgs: SigilPackages,
  windows: WindowSpec[],
): TransactionArgument {
  const elements = windows.map((w) =>
    tx.moveCall({
      target: `${pkgs.sigil}::coin_adapter::new_window`,
      arguments: [tx.pure.u64(w.max), tx.pure.u64(w.resetMs)],
    }),
  );
  return tx.makeMoveVec({
    type: `${pkgs.sigil}::window::Window`,
    elements,
  });
}
