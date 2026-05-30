import { COINS as COINS_BY_NETWORK } from "./coins";
import { getNetworkConfig } from "@sigil/sdk";

export type Network = "testnet" | "mainnet";

export const GRPC_URLS = {
	testnet: "https://fullnode.testnet.sui.io:443",
	mainnet: "https://fullnode.mainnet.sui.io:443",
} as const;

// Pass the validated network string into this function
export const createAppConfig = (network: Network) => {
	return {
		network,
		networkConfig: getNetworkConfig(network),
		coins: COINS_BY_NETWORK[network],
		grpcUrl: GRPC_URLS[network],
		getCoinByType: (ct: string) => {
			for (const [symbol, v] of Object.entries(COINS_BY_NETWORK[network])) {
				if (String(v.type).toLowerCase() === String(ct).toLowerCase()) {
					return [symbol, v];
				}
			}
			return [null, null];
		}
	};
};
