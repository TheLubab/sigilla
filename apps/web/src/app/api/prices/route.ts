import { COINS, network } from "@/config";

export async function GET() {
	const ids = Object.values(COINS[network]).filter(({ feed }) => !!feed);

	const params = ids.map(({ feed }) => {
		if (!!feed) return `ids[]=${feed}`;
		return null;
	}).join("&");

	const server = network === "testnet" ? "hermes-beta.pyth.network" : "hermes.pyth.network";

	const res = await fetch(
		`https://${server}/v2/updates/price/latest?${params}&parsed=true&ignore_invalid_price_ids=true&encoding=hex`,
		{ next: { revalidate: 30 } },
	);

	const json = await res.json();

	// map symbol -> usd number
	const idToSymbol = Object.fromEntries(
		Object.entries(COINS[network])
			.filter(([_, { feed }]) => !!feed)
			.map(([sym, coin]) => [coin.feed!.replace(/^0x/, ""), sym]),
	);
	const prices: Record<string, number> = {};
	for (const p of json.parsed) {
		const sym = idToSymbol[p.id];
		if (sym) prices[sym] = Number(p.price.price) * 10 ** p.price.expo;
	}

	return Response.json(prices);
}
