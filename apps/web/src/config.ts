import { getNetworkConfig } from "@sigil/sdk";
import { mainnetCoins, mainnetMetadata, testnetCoins, testnetMetadata } from "./lib/coins";

export const network: "testnet" | "mainnet" = "testnet";

export const networkConfig = getNetworkConfig(network);

export const COINS = {
	testnet: testnetCoins,
	mainnet: mainnetCoins,
} as const;

export const COINS_METADATA = {
	testnet: testnetMetadata,
	mainnet: mainnetMetadata,
} as const;

export const GRPC_URLS = {
	testnet: 'https://fullnode.testnet.sui.io:443',
	mainnet: 'https://fullnode.mainnet.sui.io:443',
} as const;

