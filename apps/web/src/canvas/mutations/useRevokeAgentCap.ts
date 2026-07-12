"use client";

import { useCallback } from "react";
import { Transaction } from "@mysten/sui/transactions";
import { useCurrentAccount } from "@mysten/dapp-kit-react";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";

import { useSigilClient } from "@/hooks/useSigilClient";
import { dAppKit } from "@/dapp-kit";
import { deactivateAgentNode } from "@/server/actions/agencyNodes";

export interface RevokeAgentCapArgs {
	agentNodeId: string;
	agencyId: string;
	permitId: string;
	ownerCapId: string;
	permitCapId: string;
}

/**
 * Owner-only kill switch for a single agent. Adds the agent's PermitCap id to
 * the permit's revoked set on-chain (idempotent), then tears down the off-chain
 * side via `deactivateAgentNode` — deleting the triggers that fire it and
 * marking the node inactive so the worker stops doing useless work.
 */
export function useRevokeAgentCap() {
	const client = useSigilClient();
	const account = useCurrentAccount();
	const queryClient = useQueryClient();

	return useCallback(
		async (args: RevokeAgentCapArgs) => {
			if (!account) {
				toast.error("Connect a wallet first");
				return;
			}

			const tx = new Transaction();
			tx.add(
				client.sigil.call.permit.revoke({
					arguments: {
						permit: args.permitId,
						cap: args.ownerCapId,
						permitCapId: args.permitCapId,
					},
				}),
			);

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
				const digest = result.Transaction.digest;
				await client.core.waitForTransaction({ digest });
				await client.core.getTransaction({ digest, include: { effects: true } });

				await deactivateAgentNode(args.agentNodeId);

				queryClient.invalidateQueries({ queryKey: ["agency-live", args.agencyId] });
				toast.success("PermitCap revoked — agent deactivated");
			} catch (err) {
				toast.error(err instanceof Error ? err.message : String(err));
				throw err;
			}
		},
		[account, client, queryClient],
	);
}
