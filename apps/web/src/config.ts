import { getNetworkConfig } from "@sigil/sdk";

export const network: "testnet" | "mainnet" = "testnet";

export const networkConfig = getNetworkConfig(network);
