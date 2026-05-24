"use client";

import { useCallback } from "react";
import { useCurrentAccount } from "@mysten/dapp-kit-react";
import { Transaction } from "@mysten/sui/transactions";

import { sdk } from "@/lib/sdk";
import { useExecutePtb } from "@/lib/hooks/useExecutePtb";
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
	const executePtb = useExecutePtb();

	return useCallback(
		async ({ nodeId, permitId, ownerCapId, permitCapId }: Args) => {
			if (!account) return;
			patch(nodeId, { errorMessage: undefined });
			try {
				const tx = new Transaction();
				sdk.permit.revoke(tx, {
					permit: permitId,
					ownerCap: ownerCapId,
					permitCapId,
				});
				await executePtb(tx);
				patch(nodeId, { state: "revoked" });
			} catch (err) {
				patch(nodeId, {
					errorMessage: err instanceof Error ? err.message : String(err),
				});
			}
		},
		[account, executePtb, patch],
	);
}
