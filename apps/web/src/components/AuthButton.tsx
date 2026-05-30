"use client";

import { useState, useSyncExternalStore } from "react";
import { ConnectModal } from "@mysten/dapp-kit-react/ui";
import { useDAppKit } from "@mysten/dapp-kit-react";
import { useAuth, useSignIn, useSignOut } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button"
import { HugeiconsIcon } from "@hugeicons/react";
import { Loading02Icon } from "@hugeicons/core-free-icons";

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
				<Button size="navbar" variant="navbar" onClick={() => setModalOpen(true)}
					icon={modalOpen ? <HugeiconsIcon icon={Loading02Icon} className="animate-spin size-5 relative z-20" /> : undefined}
					iconPosition="left"
				>
					Connect SUI Wallet
				</Button>
				<ConnectModal open={modalOpen} />
			</>
		);
	}

	return (
		<Button
			size="navbar"
			variant="navbar"
			icon={signIn.isPending ? <HugeiconsIcon icon={Loading02Icon} className="animate-spin size-5 relative z-20" /> : undefined}
			iconPosition="left"
			onClick={() => signIn.mutate()} disabled={signIn.isPending}
		>
			{signIn.isPending ? "Check your wallet…" : "Sign in"}
			{signIn.isError && " — retry"}
		</Button>
	);
}
