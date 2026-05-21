import type { SigilPackages } from "./config.js";
import { makeAgency } from "./agency.js";
import { makePermit } from "./permit.js";
import { makeCoinAdapter } from "./coinAdapter.js";
import { makeDeepbookSwap } from "./deepbookSwap.js";
import { makeDeepbookOrders } from "./deepbookOrders.js";

export type { SigilPackages } from "./config.js";
export { PLACEHOLDER_PACKAGES } from "./config.js";
export {
	TESTNET_PACKAGES,
	TESTNET_DEEPBOOK,
	TESTNET_COIN_TYPES,
	TESTNET_COIN_SCALARS,
	TESTNET_POOLS,
} from "./testnet.js";
export { CLOCK_OBJECT_ID, SUI_TYPE } from "./util.js";
export type { ObjLike } from "./util.js";
export type { WindowSpec } from "./windows.js";
export { ORDER_TYPE, SELF_MATCH, SIDE } from "./deepbookOrders.js";
export * from "./events.js";

import {
	getNetworkConfig
} from "./networks.js";
export {
	getNetworkConfig
};
/**
 * Build a Sigil SDK bound to a specific deployment. Each namespace exposes
 * PTB builders mirroring the Move entry points one-to-one.
 *
 * ```ts
 * import { Transaction } from "@mysten/sui/transactions";
 * const sdk = makeSigilSdk({ sigil, deepbook, token });
 * const tx = new Transaction();
 * sdk.agency.newAndShare(tx);
 * ```
 */
export function makeSigilSdk(pkgs: SigilPackages) {
	return {
		pkgs,
		agency: makeAgency(pkgs),
		permit: makePermit(pkgs),
		coinAdapter: makeCoinAdapter(pkgs),
		deepbookSwap: makeDeepbookSwap(pkgs),
		deepbookOrders: makeDeepbookOrders(pkgs),
	};
}

export type SigilSdk = ReturnType<typeof makeSigilSdk>;
