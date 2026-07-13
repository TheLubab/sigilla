import {
  testnetCoins,
  testnetPackageIds,
  testnetPools,
} from "@mysten/deepbook-v3";
import type { SigilPackages } from "./config.js";

export const TESTNET_PACKAGES: SigilPackages = {
  sigil: "0x2024e2c93a076c2dc27c9dedf5ce4913472e4e78615ab7f7a99138a7bf2a86f5",
  deepbook: testnetPackageIds.DEEPBOOK_PACKAGE_ID,
  token: testnetCoins.DEEP!.address,
};

/** Shared infra objects on Deepbook testnet. */
export const TESTNET_DEEPBOOK = {
  /** Deepbook v3 pool registry. */
  registryId: testnetPackageIds.REGISTRY_ID,
  /** Protected DEEP treasury (used by burn / governance flows). */
  deepTreasuryId: testnetPackageIds.DEEP_TREASURY_ID,
} as const;

/** Coin types. Use as `typeArguments` and for matching. */
export const TESTNET_COIN_TYPES = {
  SUI: testnetCoins.SUI!.type,
  DEEP: testnetCoins.DEEP!.type,
  DBUSDC: testnetCoins.DBUSDC!.type,
  DBTC: testnetCoins.DBTC!.type,
  DBUSDT: testnetCoins.DBUSDT!.type,
} as const;

/** Decimal scalars per coin (smallest-unit conversion). */
export const TESTNET_COIN_SCALARS = {
  SUI: testnetCoins.SUI!.scalar,
  DEEP: testnetCoins.DEEP!.scalar,
  DBUSDC: testnetCoins.DBUSDC!.scalar,
  DBTC: testnetCoins.DBTC!.scalar,
  DBUSDT: testnetCoins.DBUSDT!.scalar,
} as const;

/** Notable Deepbook testnet pools. The market-maker demo targets SUI/DBUSDC. */
export const TESTNET_POOLS = {
  SUI_DBUSDC: {
    id: testnetPools.SUI_DBUSDC!.address,
    base: TESTNET_COIN_TYPES.SUI,
    quote: TESTNET_COIN_TYPES.DBUSDC,
  },
  DEEP_SUI: {
    id: testnetPools.DEEP_SUI!.address,
    base: TESTNET_COIN_TYPES.DEEP,
    quote: TESTNET_COIN_TYPES.SUI,
  },
  DEEP_DBUSDC: {
    id: testnetPools.DEEP_DBUSDC!.address,
    base: TESTNET_COIN_TYPES.DEEP,
    quote: TESTNET_COIN_TYPES.DBUSDC,
  },
  DBUSDT_DBUSDC: {
    id: testnetPools.DBUSDT_DBUSDC!.address,
    base: TESTNET_COIN_TYPES.DBUSDT,
    quote: TESTNET_COIN_TYPES.DBUSDC,
  },
  DBTC_DBUSDC: {
    id: testnetPools.DBTC_DBUSDC!.address,
    base: TESTNET_COIN_TYPES.DBTC,
    quote: TESTNET_COIN_TYPES.DBUSDC,
  },
} as const;
