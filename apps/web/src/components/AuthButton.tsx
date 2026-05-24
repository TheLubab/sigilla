"use client";

import { useState, useSyncExternalStore } from "react";
import { ConnectModal } from "@mysten/dapp-kit-react/ui";
import { useDAppKit } from "@mysten/dapp-kit-react";
import { useAuth, useSignIn, useSignOut } from "@/hooks/useAuth";

export function AuthButton() {
	const dAppKit = useDAppKit();
	const { data: user } = useAuth();
	const signIn = useSignIn();
	const { mutate: signOut } = useSignOut();
	const [modalOpen, setModalOpen] = useState(false);

	const connection = useSyncExternalStore(
		(cb) => dAppKit.stores.$connection.subscribe(cb),
		() => dAppKit.stores.$connection.get(),
		() => dAppKit.stores.$connection.get(),
	);

	if (user) return <span>
		Signed in: {user.displayName ?? user.suiAddress}
		<button className="ms-2" onClick={() => {
			signOut();
		}}>Signout</button>
	</span>;

	if (!connection.isConnected) {
		return (
			<>
				<button onClick={() => setModalOpen(true)}>Connect Wallet</button>
				<ConnectModal open={modalOpen} />
			</>
		);
	}

	return (
		<button onClick={() => signIn.mutate()} disabled={signIn.isPending}>
			{signIn.isPending ? "Check your wallet…" : "Sign in"}
			{signIn.isError && " — retry"}
		</button>
	);
}
