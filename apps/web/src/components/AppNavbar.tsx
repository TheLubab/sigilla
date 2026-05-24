import { DropletFreeIcons } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import dynamic from "next/dynamic";

const AuthButton = dynamic(
	() => import('./AuthButton').then((mod) => mod.AuthButton),
	{ ssr: false, loading: () => <button disabled>Loading...</button> },
);

export function AppNavbar() {
	return (
		<header className="z-10 bg-white flex items-center justify-between text-ink border-b border-line px-4 py-2">
			<div className="flex items-center gap-2">
				<div className="aspect-square w-9 h-9 rounded-xl flex justify-center items-center border border-ink bg-ink">
					<HugeiconsIcon icon={DropletFreeIcons} className="fill-bg" />
				</div>
				<div className="text-xl font-bold tracking-tight">Sigilla</div>
				<div className="text-xs text-ink bg-panel px-2 py-1 rounded-sm">testnet</div>
			</div>
			<div className="flex items-center gap-2">
				<AuthButton />
			</div>
		</header>
	);
}
