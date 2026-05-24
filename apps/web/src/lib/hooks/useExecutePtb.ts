"use client";

import { useCallback } from "react";
import {
	useCurrentAccount,
	useCurrentClient,
	useDAppKit
} from "@mysten/dapp-kit-react";
import type { Transaction } from "@mysten/sui/transactions";

/**
 * Sign a PTB with the connected wallet and execute it on the network, asking
 * the RPC for `objectChanges` + `effects` in the response so callers can
 * pull created-object IDs.
 */
export function useExecutePtb() {
	const dAppKit = useDAppKit();
	const client = useCurrentClient();
	const account = useCurrentAccount();

	return useCallback(
		async (tx: Transaction) => {
			if (!account) throw new Error("no wallet connected");
			tx.setSender(account.address);
			const bytes = await tx.build({ client });
			const { signature } = await dAppKit.signTransaction({ transaction: tx });
			return client.executeTransaction({
				transaction: bytes,
				signatures: [signature],
				include: {
					effects: true,
					objectTypes: true,
				},
			});
		},
		[client, account],
	);
}
