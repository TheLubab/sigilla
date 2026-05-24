"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useDAppKit, } from "@mysten/dapp-kit-react";

export type AuthUser = {
	id: string;
	suiAddress: string;
	displayName: string | null;
};

const authKey = ["auth", "me"] as const;

/** Current backend session. data === null when signed out. */
export function useAuth() {
	return useQuery<AuthUser | null>({
		queryKey: authKey,
		queryFn: async () => {
			const res = await fetch("/api/auth/me");
			return res.ok ? (await res.json()).user : null;
		},
		staleTime: 5 * 60_000,
	});
}

/** Runs nonce -> sign -> verify, then primes the auth cache. */
export function useSignIn() {
	const dAppKit = useDAppKit();
	const qc = useQueryClient();

	return useMutation({
		mutationFn: async () => {
			const conn = dAppKit.stores.$connection.get();
			if (!conn.isConnected) throw new Error("Wallet not connected");
			const suiAddress = conn.account.address;

			// 1. get the challenge string
			const { message } = await fetch("/api/auth/nonce", {
				method: "POST",
				body: JSON.stringify({ suiAddress }),
			}).then((r) => r.json());

			// 2. sign
			const { signature } = await dAppKit.signPersonalMessage({
				message: new TextEncoder().encode(message),
			});

			// 3. verify
			const res = await fetch("/api/auth/verify", {
				method: "POST",
				body: JSON.stringify({ suiAddress, signature }),
			});
			if (!res.ok) throw new Error("Verification failed");
			return (await res.json()).user as AuthUser;
		},
		onSuccess: (user) => qc.setQueryData(authKey, user),
	});
}

/** Clears the backend session. Also disconnect the wallet. */
export function useSignOut() {
	const dAppKit = useDAppKit();
	const qc = useQueryClient();
	return useMutation({
		mutationFn: () => {
			dAppKit.disconnectWallet();
			return fetch("/api/auth/logout", { method: "POST" })
		},
		onSuccess: () => qc.setQueryData(authKey, null),
	});
}
