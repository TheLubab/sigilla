import { COINS, network } from "@/config";

export async function GET() {
	const withFeed = Object.entries(COINS).filter(([, c]) => !!c.feed);

	const params = withFeed.map(([, c]) => `ids[]=${c.feed}`).join("&");

	const server = network === "testnet" ? "hermes-beta.pyth.network" : "hermes.pyth.network";

	const res = await fetch(
		`https://${server}/v2/updates/price/latest?${params}&parsed=true&ignore_invalid_price_ids=true&encoding=hex`,
		{ next: { revalidate: 30 } },
	);

	const json = await res.json();

	const idToSymbol = Object.fromEntries(
		withFeed.map(([sym, c]) => [c.feed!.replace(/^0x/, ""), sym]),
	);
	const prices: Record<string, number> = {};
	for (const p of json.parsed) {
		const sym = idToSymbol[p.id];
		if (sym) prices[sym] = Number(p.price.price) * 10 ** p.price.expo;
	}

	return Response.json(prices);
}
