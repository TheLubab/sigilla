"use client";

import { useCallback } from "react";
import {
  useCurrentAccount,
  useSignTransaction,
  useSuiClient,
} from "@mysten/dapp-kit";
import type { SuiTransactionBlockResponse } from "@mysten/sui/client";
import type { Transaction } from "@mysten/sui/transactions";

/**
 * Sign a PTB with the connected wallet and execute it on the network, asking
 * the RPC for `objectChanges` + `effects` in the response so callers can
 * pull created-object IDs.
 */
export function useExecutePtb() {
  const client = useSuiClient();
  const account = useCurrentAccount();
  const { mutateAsync: signTransaction } = useSignTransaction();

  return useCallback(
    async (tx: Transaction): Promise<SuiTransactionBlockResponse> => {
      if (!account) throw new Error("no wallet connected");
      tx.setSender(account.address);
      const { bytes, signature } = await signTransaction({ transaction: tx });
      return client.executeTransactionBlock({
        transactionBlock: bytes,
        signature,
        options: {
          showEffects: true,
          showObjectChanges: true,
        },
      });
    },
    [client, account, signTransaction],
  );
}
