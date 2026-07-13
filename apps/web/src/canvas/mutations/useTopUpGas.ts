"use client";

import { useCallback } from "react";
import { Transaction } from "@mysten/sui/transactions";
import { useCurrentAccount } from "@mysten/dapp-kit-react";
import toast from "react-hot-toast";

import { dAppKit } from "@/dapp-kit";
import { useSigilClient } from "@/hooks/useSigilClient";

// 0.2 SUI (in MIST). At typical Sui testnet gas (~1m MIST/tx), this is
// roughly 200 agent ticks before the hot wallet runs dry. Tweaking this
// affects both the auto top-up at PermitCap-issue time and the manual
// "Top up gas" button.
export const GAS_TOPUP_MIST = 200_000_000n;

export interface TopUpGasArgs {
	hotWalletAddress: string;
}

export function useTopUpGas() {
	const account = useCurrentAccount();
	const client = useSigilClient();

	return useCallback(
		async (args: TopUpGasArgs) => {
			if (!account) {
				toast.error("Connect a wallet first");
				return;
			}

			const tx = new Transaction();
			const [gas] = tx.splitCoins(tx.gas, [GAS_TOPUP_MIST]);
			tx.transferObjects([gas], args.hotWalletAddress);

			try {
				const signed = await dAppKit.signTransaction({ transaction: tx });
				const bytesStr = (signed as any).bytes || (signed as any).transactionBlockBytes;
				const transactionBytes = Uint8Array.from(atob(bytesStr), (c) => c.charCodeAt(0));
				const result = await client.core.executeTransaction({
					transaction: transactionBytes,
					signatures: [signed.signature],
				});
				if (result.FailedTransaction) {
					throw new Error(
						result.FailedTransaction.status.error?.message ?? "Transaction failed",
					);
				}
				toast.success("Topped up agent wallet with 0.2 SUI");
			} catch (err) {
				toast.error(err instanceof Error ? err.message : String(err));
				throw err;
			}
		},
		[account, client],
	);
}
