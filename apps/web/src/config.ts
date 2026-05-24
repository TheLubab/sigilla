import { getNetworkConfig } from "@sigil/sdk";

export const network: "testnet" | "mainnet" = "testnet";

export const networkConfig = getNetworkConfig(network);

export const GRPC_URLS = {
	testnet: 'https://fullnode.testnet.sui.io:443',
	mainnet: 'https://fullnode.mainnet.sui.io:443',
} as const;

