"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useDAppKit } from "@mysten/dapp-kit-react";
import { AUTH_MESSAGE } from "@/config";

type User = { id: string; suiAddress: string; displayName: string | null };

const authKey = ["auth", "me"] as const;

/** Current backend session. user === null when signed out. */
export function useAuth() {
	return useQuery<User | null>({
		queryKey: authKey,
		queryFn: async () => {
			const res = await fetch("/api/auth/me");
			return res.ok ? (await res.json()).user : null;
		},
		staleTime: 5 * 60_000,
	});
}

/** Runs nonce -> sign -> verify, then refreshes the auth query. */
export function useSignIn() {
	const dAppKit = useDAppKit();
	const qc = useQueryClient();

	return useMutation({
		mutationFn: async () => {
			const conn = dAppKit.stores.$connection.get();
			if (!conn.isConnected) throw new Error("Wallet not connected");
			const suiAddress = conn.account.address;

			const { nonce } = await fetch("/api/auth/nonce", {
				method: "POST",
				body: JSON.stringify({ suiAddress }),
			}).then((r) => r.json());

			const message = new TextEncoder().encode(
				AUTH_MESSAGE(suiAddress, nonce),
			);
			const { signature } = await dAppKit.signPersonalMessage({ message });

			const res = await fetch("/api/auth/verify", {
				method: "POST",
				body: JSON.stringify({ suiAddress, signature }),
			});
			if (!res.ok) throw new Error("Verification failed");
			return (await res.json()).user as User;
		},
		onSuccess: (user) => qc.setQueryData(authKey, user),
	});
}

export function useSignOut() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: () => fetch("/api/auth/logout", { method: "POST" }),
		onSuccess: () => qc.setQueryData(authKey, null),
	});
}
