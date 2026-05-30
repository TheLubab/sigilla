import { getNetworkConfig } from "@sigil/sdk";
import { env } from "./env";
import { createAppConfig } from "@sigil/config";

export const appConfig = createAppConfig(env.NETWORK);

export const { network, coins: COINS, networkConfig, grpcUrl: GRPC_URLS } = appConfig;

export const sdkConfig = getNetworkConfig(network);

export const SIGIL_PACKAGE_ID = sdkConfig.packages.sigil;


