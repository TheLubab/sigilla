import { makeSigilSdk, TESTNET_PACKAGES } from "@sigil/sdk";

/**
 * Singleton Sigil SDK instance bound to testnet. PTB builders only —
 * does not hold any state or network client.
 */
export const sdk = makeSigilSdk(TESTNET_PACKAGES);
