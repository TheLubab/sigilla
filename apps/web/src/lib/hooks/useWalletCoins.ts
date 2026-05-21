"use client";

import { useCurrentAccount, useSuiClient } from "@mysten/dapp-kit";
import { useQuery } from "@tanstack/react-query";
import { normalizeStructTag } from "@mysten/sui/utils";
import {
	TESTNET_COIN_SCALARS,
	TESTNET_COIN_TYPES,
} from "@sigil/sdk";

export type CoinKey = keyof typeof TESTNET_COIN_TYPES;

export interface WalletCoin {
	key: CoinKey;
	symbol: string;
	type: string;
	totalBalance: bigint;
	scalar: number;
}

/**
 * Fetches the connected wallet's balances and returns one entry per
 * coin in our known testnet roster (zero-balance entries included so the
 * picker is stable in UI).
 */
export function useWalletCoins() {
	const client = useSuiClient();
	const account = useCurrentAccount();
	return useQuery<WalletCoin[]>({
		queryKey: ["walletCoins", account?.address],
		enabled: !!account,
		refetchOnWindowFocus: false,
		queryFn: async () => {
			const balances = await client.getAllBalances({
				owner: account!.address,
			});
			const byType = new Map<string, bigint>();
			for (const b of balances) {
				byType.set(normalizeStructTag(b.coinType), BigInt(b.totalBalance));
			}
			return (Object.keys(TESTNET_COIN_TYPES) as CoinKey[]).map((key) => {
				const type = TESTNET_COIN_TYPES[key];
				const norm = normalizeStructTag(type);
				return {
					key,
					symbol: key,
					type,
					totalBalance: byType.get(norm) ?? 0n,
					scalar: TESTNET_COIN_SCALARS[key],
				};
			});
		},
	});
}

/** Format a smallest-unit bigint into a human-readable decimal string. */
export function formatCoin(amount: bigint, scalar: number, digits = 4): string {
	const sign = amount < 0n ? "-" : "";
	const abs = amount < 0n ? -amount : amount;
	const whole = abs / BigInt(scalar);
	const frac = abs % BigInt(scalar);
	const fracStr = frac
		.toString()
		.padStart(String(scalar).length - 1, "0")
		.slice(0, digits)
		.replace(/0+$/, "");
	return fracStr ? `${sign}${whole}.${fracStr}` : `${sign}${whole}`;
}

/** Parse a user-typed decimal into smallest units (`bigint`), or throw. */
export function parseCoin(input: string, scalar: number): bigint {
	const trimmed = input.trim();
	if (!trimmed) throw new Error("amount required");
	if (!/^\d*\.?\d*$/.test(trimmed)) throw new Error("invalid number");
	const [whole = "0", frac = ""] = trimmed.split(".");
	const scalarStr = String(scalar);
	const fracDigits = scalarStr.length - 1;
	const fracPadded = (frac + "0".repeat(fracDigits)).slice(0, fracDigits);
	return BigInt(whole) * BigInt(scalar) + BigInt(fracPadded || "0");
}
