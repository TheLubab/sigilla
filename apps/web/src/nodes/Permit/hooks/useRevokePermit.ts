"use client";

import { useCallback } from "react";
import { useCurrentAccount } from "@mysten/dapp-kit-react";
import { Transaction } from "@mysten/sui/transactions";

import { useSigilClient } from "@/hooks/useSigilClient";
import { useCanvas } from "@/canvas/useCanvas";

interface Args {
	nodeId: string;
	permitId: string;
	ownerCapId: string;
	permitCapId: string;
}

export function useRevokePermit() {
	const patch = useCanvas((s) => s.patchNodeData);
	const account = useCurrentAccount();
	const executePtb = () => { };
	const client = useSigilClient();

	return useCallback(
		async ({ nodeId, permitId, ownerCapId, permitCapId }: Args) => {
			alert("useRevokePermit not implemented");
			return;
			if (!account) return;
			patch(nodeId, { errorMessage: undefined });
			try {
				const tx = new Transaction();
				tx.add(
					client.sigil.call.permit.revoke({
						arguments: {
							permit: permitId,
							cap: ownerCapId,
							permitCapId,
						},
					}),
				);
				await executePtb(tx);
				patch(nodeId, { state: "revoked" });
			} catch (err) {
				patch(nodeId, {
					errorMessage: err instanceof Error ? err.message : String(err),
				});
			}
		},
		[account, client, executePtb, patch],
	);
}
