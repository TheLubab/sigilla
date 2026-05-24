import type { CoinMetadata } from "@/lib/coins";

export function CoinIcon({ meta }: { meta: CoinMetadata }) {
	if (!meta.iconUrl) {
		return (
			<div className="flex h-5 w-5 items-center justify-center rounded-full bg-zinc-200 text-xxs font-semibold">
				{meta.symbol.slice(0, 1)}
			</div>
		);
	}
	return <img src={meta.iconUrl} alt={meta.symbol} className="h-5 w-5 rounded-full" />;
}
