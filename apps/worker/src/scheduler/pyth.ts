import type { OracleNodeConfig } from "@sigil/db";
import { env } from "../env";

export type OraclePair = OracleNodeConfig["pair"];

// Pyth price-feed IDs. These come from the Pyth feed registry and are served by
// Hermes for every network (the ids are network-agnostic). Verified against
// `${HERMES}/v2/price_feeds?query=…&asset_type=crypto`.
export const PYTH_FEED_IDS: Record<OraclePair, string> = {
	"SUI/USD": "0x23d7315113f5b1d3ba7a83604c44b94d79f4fd69af77f804fc7f920a6dc65744",
	"DEEP/USD": "0x29bdd5248234e33bd93d3b81100b5fa32eaa5997843847e2c2cb16d7c6d9f7ff",
	"BTC/USD": "0xe62df6c8b4a85fe1a67db44dc12de5db330f7ac66b72dc658afedf0f4a415b43",
	"ETH/USD": "0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace",
};

type HermesResponse = {
	parsed?: Array<{
		id: string;
		price: { price: string; expo: number; publish_time: number };
	}>;
};

function normalizeId(id: string): string {
	return id.replace(/^0x/, "").toLowerCase();
}

// Fetch the latest USD price for each requested pair from Hermes. Returns a map
// pair → price (a plain USD float, with Pyth's exponent already applied). Pairs
// whose feed didn't come back are simply absent — callers skip them.
export async function fetchPythPrices(
	pairs: OraclePair[],
): Promise<Map<OraclePair, number>> {
	const out = new Map<OraclePair, number>();
	if (pairs.length === 0) return out;

	const params = new URLSearchParams();
	for (const pair of pairs) params.append("ids[]", PYTH_FEED_IDS[pair]);
	params.set("parsed", "true");

	const res = await fetch(`${env.PYTH_HERMES_URL}/v2/updates/price/latest?${params}`);
	if (!res.ok) {
		throw new Error(`Hermes ${res.status} ${res.statusText}`);
	}
	const body = (await res.json()) as HermesResponse;

	// Hermes returns ids without the `0x` prefix — reverse-map back to pair.
	const idToPair = new Map<string, OraclePair>();
	for (const pair of pairs) idToPair.set(normalizeId(PYTH_FEED_IDS[pair]), pair);

	for (const entry of body.parsed ?? []) {
		const pair = idToPair.get(normalizeId(entry.id));
		if (!pair) continue;
		const price = Number(entry.price.price) * 10 ** entry.price.expo;
		if (Number.isFinite(price)) out.set(pair, price);
	}
	return out;
}
