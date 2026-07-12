import { SuiGrpcClient } from "@mysten/sui/grpc";
import { sigil } from "@sigil/sdk";
import { env } from "./env";

const GRPC_URLS = {
	testnet: "https://fullnode.testnet.sui.io:443",
	mainnet: "https://fullnode.mainnet.sui.io:443",
} as const;

export const suiClient = new SuiGrpcClient({
	network: env.SUI_NETWORK,
	baseUrl: GRPC_URLS[env.SUI_NETWORK],
}).$extend(sigil());
