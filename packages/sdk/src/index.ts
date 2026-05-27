import type { ClientWithCoreApi } from "@mysten/sui/client";
import type { Signer } from "@mysten/sui/cryptography";
import type { Transaction } from "@mysten/sui/transactions";

import type { SigilPackages } from "./config.js";
import { bindPackage, type WithBoundPackage } from "./bind.js";
import * as agencyGen from "./generated/sigil/agency.js";
import * as permitGen from "./generated/sigil/permit.js";
import * as coinAdapterGen from "./generated/sigil/coin_adapter.js";
import * as deepbookSwapGen from "./generated/sigil/deepbook_swap_adapter.js";
import * as deepbookOrdersGen from "./generated/sigil/deepbook_orders_adapter.js";
import * as windowGen from "./generated/sigil/window.js";
import { eventKindMatchers } from "./events.js";
import { NETWORKS, type Network } from "./networks.js";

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

export type SigilCalls = {
	agency: WithBoundPackage<typeof agencyGen>;
	permit: WithBoundPackage<typeof permitGen>;
	coinAdapter: WithBoundPackage<typeof coinAdapterGen>;
	deepbookSwap: WithBoundPackage<typeof deepbookSwapGen>;
	deepbookOrders: WithBoundPackage<typeof deepbookOrdersGen>;
	window: WithBoundPackage<typeof windowGen>;
};

/**
 * BCS struct definitions for parsing on-chain object content.
 * Use `client.sigil.bcs.Agency.fromBase64(bcsBytes)` etc.
 */
export type SigilBcs = {
	Agency: typeof agencyGen.Agency;
	AgencyOwnerCap: typeof agencyGen.AgencyOwnerCap;
	Permit: typeof permitGen.Permit;
	PermitCap: typeof permitGen.PermitCap;
	CoinPolicy: typeof coinAdapterGen.CoinPolicy;
	Window: typeof windowGen.Window;
};

export type SigilExtension = {
	network: Network;
	pkgs: SigilPackages;
	call: SigilCalls;
	bcs: SigilBcs;
	events: ReturnType<typeof eventKindMatchers>;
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
			return {
				network,
				pkgs,
				call: {
					agency: bindPackage(agencyGen, pkgs.sigil),
					permit: bindPackage(permitGen, pkgs.sigil),
					coinAdapter: bindPackage(coinAdapterGen, pkgs.sigil),
					deepbookSwap: bindPackage(deepbookSwapGen, pkgs.sigil),
					deepbookOrders: bindPackage(deepbookOrdersGen, pkgs.sigil),
					window: bindPackage(windowGen, pkgs.sigil),
				},
				bcs: {
					Agency: agencyGen.Agency,
					AgencyOwnerCap: agencyGen.AgencyOwnerCap,
					Permit: permitGen.Permit,
					PermitCap: permitGen.PermitCap,
					CoinPolicy: coinAdapterGen.CoinPolicy,
					Window: windowGen.Window,
				},
				events: eventKindMatchers(pkgs),
				signAndExecute: ({ transaction, signer }) =>
					signer.signAndExecuteTransaction({ transaction, client }),
			};
		},
	};
}
