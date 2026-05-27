import { getNetworkConfig } from "@sigil/sdk";
import {
	COINS as COINS_BY_NETWORK,
} from "./lib/coins";

export type Network = "testnet" | "mainnet";

export const network = "testnet" as const satisfies Network;

export const networkConfig = getNetworkConfig(network);

export const COINS = COINS_BY_NETWORK[network];
export type CoinKey = keyof typeof COINS;

export const GRPC_URLS = {
	testnet: "https://fullnode.testnet.sui.io:443",
	mainnet: "https://fullnode.mainnet.sui.io:443",
} as const;
