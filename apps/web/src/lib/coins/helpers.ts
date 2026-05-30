import { isValidSuiAddress, parseToUnits } from "@mysten/sui/utils";
import { type CoinKey } from "@sigil/config";
import { COINS, getCoinByType } from "@/config";

export type ResolvedCoin = (typeof COINS)[keyof typeof COINS];

export function coinByType(type: string): ResolvedCoin | undefined {
	const [, coin] = getCoinByType(type);
	return (coin as ResolvedCoin | undefined) ?? undefined;
}

export function toRaw(value: number, decimals: number): bigint {
	if (!Number.isFinite(value) || value <= 0) return 0n;
	return parseToUnits(String(value), decimals);
}

export function makeCoinCache() {
	const coins = new Map<CoinKey, ResolvedCoin>();
	const useCoin = (key: CoinKey): ResolvedCoin => {
		const cached = coins.get(key);
		if (cached) return cached;
		if (!Object.hasOwn(COINS, key)) throw new Error(`${key} is not supported`);
		const coin = (COINS as unknown as Record<string, ResolvedCoin>)[key]!;
		if (!isValidSuiAddress(coin.address)) throw new Error(`${key} has an invalid address`);
		coins.set(key, coin);
		return coin;
	};
	return { coins, useCoin };
}

export function parseAmount(coinKey: CoinKey, coin: ResolvedCoin, amount: string | undefined): bigint {
	if (!amount?.trim()) throw new Error(`Enter an amount for ${coinKey}`);
	const raw = parseToUnits(amount.trim(), coin.decimals);
	if (raw <= 0n) throw new Error(`${coinKey} amount must be greater than 0`);
	return raw;
}
