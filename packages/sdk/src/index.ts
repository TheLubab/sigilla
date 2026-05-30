import type { ClientWithCoreApi } from "@mysten/sui/client";
import type { Signer } from "@mysten/sui/cryptography";
import type { Transaction } from "@mysten/sui/transactions";

import type { SigilPackages } from "./config.js";
import { bindPackage, type WithBoundPackage } from "./bind.js";
import { createEventMatchers, type SigilEvents } from "./events.js";
import { NETWORKS, type Network } from "./networks.js";

import * as sigilModules from "./sigil";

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
export * from "./events.js";
export { getNetworkConfig } from "./networks.js";

// Dynamic Calls Generation
export type SigilCalls = {
	[K in keyof typeof sigilModules]: WithBoundPackage<(typeof sigilModules)[K]>;
};

// Helper to filter out functions/variables and keep only PascalCase Structs
type ExtractStructs<T> = {
	[K in keyof T as K extends string ? (K extends Capitalize<K> ? K : never) : never]: T[K];
};

/**
 * BCS struct definitions for parsing on-chain object content.
 * Use `client.sigil.bcs.Agency.fromBase64(bcsBytes)` etc.
 */
export type SigilBcs = {
	[M in keyof typeof sigilModules]: ExtractStructs<(typeof sigilModules)[M]>;
};


export type SigilExtension = {
	network: Network;
	pkgs: SigilPackages;
	call: SigilCalls;
	bcs: SigilBcs;
	events: SigilEvents,
	signAndExecute(input: {
		transaction: Transaction;
		signer: Signer;
	}): Promise<Awaited<ReturnType<Signer["signAndExecuteTransaction"]>>>;
};

function resolveNetwork(clientNetwork: string): Network {
	if (clientNetwork in NETWORKS) return clientNetwork as Network;
	throw new Error(
		`@sigil/sdk: client network "${clientNetwork}" has no Sigil deployment. ` +
		`Pass pkgs explicitly via sigil({ pkgs }) or use a supported network: ` +
		`${Object.keys(NETWORKS).join(", ")}.`,
	);
}

/**
 * Sui client extension factory. Install via `client.$extend(sigil())` and
 * reach builders at `client.sigil.call.agency._new(...)`. Builders are
 * codegen-generated from the Move package and exposed with the package
 * address pre-bound; pass `pkgs` to override (custom deployments, localnet).
 *
 * ```ts
 * import { Transaction } from "@mysten/sui/transactions";
 * import { sigil } from "@sigil/sdk";
 *
 * const client = baseClient.$extend(sigil());
 * const tx = new Transaction();
 * const [agency, cap] = tx.add(client.sigil.call.agency._new());
 * ```
 */
export function sigil(options: { pkgs?: SigilPackages } = {}) {
	return {
		name: "sigil" as const,
		register: (client: ClientWithCoreApi): SigilExtension => {
			const network = options.pkgs
				? (client.network as Network)
				: resolveNetwork(client.network);
			const pkgs = options.pkgs ?? NETWORKS[network].packages;

			const boundCalls = Object.fromEntries(
				Object.entries(sigilModules).map(([key, mod]) => [
					key,
					bindPackage(mod, pkgs.sigil),
				])
			) as SigilCalls;

			const bcs = Object.fromEntries(
				Object.entries(sigilModules).map(([modName, mod]) => {
					const structs = Object.fromEntries(
						Object.entries(mod).filter(([key]) => key[0] === key[0]?.toUpperCase())
					);
					return [modName, structs];
				})
			) as SigilBcs;

			const events = createEventMatchers(pkgs);

			return {
				network,
				pkgs,
				call: boundCalls,
				bcs,
				events,
				signAndExecute: ({ transaction, signer }) =>
					signer.signAndExecuteTransaction({ transaction, client }),
			};
		},
	};
}
