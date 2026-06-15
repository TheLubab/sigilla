"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { ConnectModal } from "@mysten/dapp-kit-react/ui";
import { useDAppKit } from "@mysten/dapp-kit-react";
import { useAuth, useSignIn, useSignOut } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button"
import { AddressAvatar } from "@/components/AddressAvatar";
import {
	CircleNotchIcon,
	CheckIcon,
	CopyIcon,
	SignOutIcon,
} from "@phosphor-icons/react/dist/ssr";

function truncateAddress(addr: string) {
	return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

/** Signed-in identity: copy-on-click address pill + icon-only sign out. */
function AccountControls({
	user,
	onSignOut,
	signingOut,
}: {
	user: { suiAddress: string; displayName: string | null };
	onSignOut: () => void;
	signingOut: boolean;
}) {
	const [copied, setCopied] = useState(false);

	const copy = () => {
		navigator.clipboard.writeText(user.suiAddress).then(() => {
			setCopied(true);
			setTimeout(() => setCopied(false), 1500);
		});
	};

	return (
		<div className="flex items-center gap-1.5">
			<button
				type="button"
				onClick={copy}
				title={copied ? "Copied" : "Copy address"}
				className="group flex h-9 items-center gap-2 rounded-full border border-base-700 bg-base-800 pl-1.5 pr-3 text-sm font-medium transition-colors hover:border-base-600 hover:bg-base-700"
			>
				<AddressAvatar address={user.suiAddress} className="h-6 w-6 ring-1 ring-base-600" />
				<span className="font-mono tracking-tight tabular-nums">
					{user.displayName ?? truncateAddress(user.suiAddress)}
				</span>
				{copied ? (
					<CheckIcon className="size-4 text-primary-400" weight="bold" />
				) : (
					<CopyIcon
						className="size-4 text-base-400 transition-colors group-hover:text-base-200"
						weight="bold"
					/>
				)}
			</button>
			<button
				type="button"
				onClick={onSignOut}
				disabled={signingOut}
				title="Sign out"
				aria-label="Sign out"
				className="flex h-9 w-9 items-center justify-center rounded-full border border-base-700 bg-base-800 text-base-400 transition-colors hover:border-danger-500/60 hover:bg-danger-500/10 hover:text-danger-400 disabled:opacity-50"
			>
				{signingOut ? (
					<CircleNotchIcon className="size-4 animate-spin" weight="bold" />
				) : (
					<SignOutIcon className="size-4" weight="bold" />
				)}
			</button>
		</div>
	);
}

export function AuthButton() {
	const dAppKit = useDAppKit();
	const { data: user } = useAuth();
	const signIn = useSignIn();
	const { mutate: signOut, isPending: signingOut } = useSignOut();
	const [modalOpen, setModalOpen] = useState(false);
	// True only after a user-initiated connect, so we don't auto-prompt a
	// signature on passive wallet reconnects (e.g. on page load).
	const [autoSignIn, setAutoSignIn] = useState(false);

	const connection = useSyncExternalStore(
		(cb) => dAppKit.stores.$connection.subscribe(cb),
		() => dAppKit.stores.$connection.get(),
		() => dAppKit.stores.$connection.get(),
	);

	// Chain connect → sign in: the instant the wallet connects from a user
	// click, fire the signature step so it's one click instead of two.
	useEffect(() => {
		if (autoSignIn && connection.isConnected && !signIn.isPending) {
			setAutoSignIn(false);
			setModalOpen(false);
			signIn.mutate();
		}
	}, [autoSignIn, connection.isConnected, signIn]);

	if (user)
		return (
			<AccountControls
				user={user}
				onSignOut={() => signOut()}
				signingOut={signingOut}
			/>
		);

	if (!connection.isConnected) {
		const connecting = modalOpen || autoSignIn;
		return (
			<>
				<Button size="navbar" variant="navbar"
					onClick={() => { setAutoSignIn(true); setModalOpen(true); }}
					icon={connecting ? <CircleNotchIcon className="animate-spin size-5 relative z-20" weight="bold" /> : undefined}
					iconPosition="left"
				>
					Connect SUI Wallet
				</Button>
				<ConnectModal open={modalOpen} />
			</>
		);
	}

	const busy = signIn.isPending || autoSignIn;
	return (
		<Button
			size="navbar"
			variant="navbar"
			icon={busy ? <CircleNotchIcon className="animate-spin size-5 relative z-20" weight="bold" /> : undefined}
			iconPosition="left"
			onClick={() => signIn.mutate()} disabled={busy}
		>
			{busy ? "Check your wallet…" : "Sign in"}
			{signIn.isError && " — retry"}
		</Button>
	);
}
