import { TESTNET_COINS, TESTNET_MARGIN_POOLS } from "./testnet";
import { MAINNET_COINS, MAINNET_MARGIN_POOLS } from "./mainnet";

export type { Coin, MarginPool } from "./types";

export const COINS = {
	testnet: TESTNET_COINS,
	mainnet: MAINNET_COINS,
} as const;

export const MARGIN_POOLS = {
	testnet: TESTNET_MARGIN_POOLS,
	mainnet: MAINNET_MARGIN_POOLS,
} as const;

export type CoinKey = keyof (typeof COINS.testnet) | keyof (typeof COINS.mainnet);
