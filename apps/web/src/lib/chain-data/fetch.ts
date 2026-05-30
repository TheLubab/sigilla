import type { useSigilClient } from "@/hooks/useSigilClient";
import type { CoinKey } from "@sigil/config";
import { ResolvedCoin } from "../coins/helpers";

type SigilClient = ReturnType<typeof useSigilClient>;

export interface Deposit {
	coinKey: CoinKey;
	coin: ResolvedCoin;
	amountRaw: bigint;
}

export type Result<T> = { ok: true; data: T } | { ok: false; error: string };

/**
 * Lists the user's coin objects for each non-SUI coin type that appears
 * in `deposits`, so the PTB builder can pick a source to split from.
 * SUI is handled via `tx.gas` directly and doesn't appear in the map.
 */
export async function fetchOwnedCoins(
	client: SigilClient,
	owner: string,
	deposits: Deposit[],
): Promise<Result<Map<string, string[]>>> {
	const types = new Set(deposits.filter((d) => d.coinKey !== "SUI").map((d) => d.coin.type));
	const ownedByType = new Map<string, string[]>();

	for (const coinType of types) {
		const ids: string[] = [];
		let cursor: string | null = null;
		do {
			const page = await client.core.listCoins({ owner, coinType, cursor });
			ids.push(...page.objects.map((c) => c.objectId));
			cursor = page.hasNextPage ? page.cursor : null;
		} while (cursor);
		if (ids.length === 0) return { ok: false, error: `No ${coinType} coins in wallet` };
		ownedByType.set(coinType, ids);
	}

	return { ok: true, data: ownedByType };
}
