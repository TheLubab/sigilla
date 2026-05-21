
import {
	TESTNET_PACKAGES,
	TESTNET_DEEPBOOK,
	TESTNET_COIN_TYPES,
	TESTNET_COIN_SCALARS,
	TESTNET_POOLS,
} from "./testnet.js";


export type Network = "testnet" | "mainnet";

export const NETWORKS = {
	testnet: {
		packages: TESTNET_PACKAGES,
		deepbook: TESTNET_DEEPBOOK,
		coinTypes: TESTNET_COIN_TYPES,
		coinScalars: TESTNET_COIN_SCALARS,
		pools: TESTNET_POOLS,
	},
	// FIX: after deploy to mainnet
	mainnet: {
		packages: TESTNET_PACKAGES,
		deepbook: TESTNET_DEEPBOOK,
		coinTypes: TESTNET_COIN_TYPES,
		coinScalars: TESTNET_COIN_SCALARS,
		pools: TESTNET_POOLS,
	},
} as const;

export function getNetworkConfig(network: Network) {
	return NETWORKS[network];
}
