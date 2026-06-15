"use client";

import { useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";

import { provisionAgentWallet } from "@/server/actions/provisionAgentWallet";

export interface ProvisionWalletArgs {
	agentNodeId: string;
	agencyId: string;
}

export function useProvisionWallet() {
	const queryClient = useQueryClient();

	return useCallback(
		async (args: ProvisionWalletArgs): Promise<string> => {
			try {
				const { suiAddress } = await provisionAgentWallet(args.agentNodeId);
				queryClient.invalidateQueries({ queryKey: ["agency-live", args.agencyId] });
				toast.success("Wallet provisioned");
				return suiAddress;
			} catch (err) {
				toast.error(err instanceof Error ? err.message : String(err));
				throw err;
			}
		},
		[queryClient],
	);
}
