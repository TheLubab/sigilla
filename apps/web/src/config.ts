import { env } from "./env";
import { createAppConfig } from "@sigil/config";

export const appConfig = createAppConfig(env.NEXT_PUBLIC_NETWORK);

export const { network, coins: COINS, networkConfig, grpcUrl: GRPC_URLS, getCoinByType } = appConfig;
