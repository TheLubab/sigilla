/**
 * Pinned testnet deployment addresses.
 *
 * Sigil: see `contracts/sigil/Published.toml`.
 * Deepbook / token / pools / coins: sourced from `@mysten/deepbook-v3`
 * constants (Mysten's official deployment).
 */
import type { SigilPackages } from "./config.js";

export const TESTNET_PACKAGES: SigilPackages = {
  sigil: "0xf4f7d56c2873e834c56acae1b6c6804cc7b995f467a53150e2096426fc7a3092",
  deepbook:
    "0x22be4cade64bf2d02412c7e8d0e8beea2f78828b948118d46735315409371a3c",
  token:
    "0x36dbef866a1d62bf7328989a10fb2f07d769f4ee587c0de4a0a256e57e0a58a8",
};

/** Shared infra objects on Deepbook testnet. */
export const TESTNET_DEEPBOOK = {
  /** Deepbook v3 pool registry. */
  registryId:
    "0x7c256edbda983a2cd6f946655f4bf3f00a41043993781f8674a7046e8c0e11d1",
  /** Protected DEEP treasury (used by burn / governance flows). */
  deepTreasuryId:
    "0x69fffdae0075f8f71f4fa793549c11079266910e8905169845af1f5d00e09dcb",
} as const;

/** Coin types. Use as `typeArguments` and for matching. */
export const TESTNET_COIN_TYPES = {
  SUI: "0x0000000000000000000000000000000000000000000000000000000000000002::sui::SUI",
  DEEP: "0x36dbef866a1d62bf7328989a10fb2f07d769f4ee587c0de4a0a256e57e0a58a8::deep::DEEP",
  DBUSDC:
    "0xf7152c05930480cd740d7311b5b8b45c6f488e3a53a11c3f74a6fac36a52e0d7::DBUSDC::DBUSDC",
  DBTC: "0x6502dae813dbe5e42643c119a6450a518481f03063febc7e20238e43b6ea9e86::dbtc::DBTC",
  DBUSDT:
    "0xf7152c05930480cd740d7311b5b8b45c6f488e3a53a11c3f74a6fac36a52e0d7::DBUSDT::DBUSDT",
} as const;

/** Decimal scalars per coin (smallest-unit conversion). */
export const TESTNET_COIN_SCALARS = {
  SUI: 1_000_000_000,
  DEEP: 1_000_000,
  DBUSDC: 1_000_000,
  DBTC: 100_000_000,
  DBUSDT: 1_000_000,
} as const;

/** Notable Deepbook testnet pools. The market-maker demo targets SUI/DBUSDC. */
export const TESTNET_POOLS = {
  SUI_DBUSDC: {
    id: "0x1c19362ca52b8ffd7a33cee805a67d40f31e6ba303753fd3a4cfdfacea7163a5",
    base: TESTNET_COIN_TYPES.SUI,
    quote: TESTNET_COIN_TYPES.DBUSDC,
  },
  DEEP_SUI: {
    id: "0x48c95963e9eac37a316b7ae04a0deb761bcdcc2b67912374d6036e7f0e9bae9f",
    base: TESTNET_COIN_TYPES.DEEP,
    quote: TESTNET_COIN_TYPES.SUI,
  },
  DEEP_DBUSDC: {
    id: "0xe86b991f8632217505fd859445f9803967ac84a9d4a1219065bf191fcb74b622",
    base: TESTNET_COIN_TYPES.DEEP,
    quote: TESTNET_COIN_TYPES.DBUSDC,
  },
  DBUSDT_DBUSDC: {
    id: "0x83970bb02e3636efdff8c141ab06af5e3c9a22e2f74d7f02a9c3430d0d10c1ca",
    base: TESTNET_COIN_TYPES.DBUSDT,
    quote: TESTNET_COIN_TYPES.DBUSDC,
  },
  DBTC_DBUSDC: {
    id: "0x0dce0aa771074eb83d1f4a29d48be8248d4d2190976a5241f66b43ec18fa34de",
    base: TESTNET_COIN_TYPES.DBTC,
    quote: TESTNET_COIN_TYPES.DBUSDC,
  },
} as const;
