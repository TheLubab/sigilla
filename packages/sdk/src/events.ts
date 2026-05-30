/**
 * Typed shapes of the on-chain events Sigil emits. Used by the indexer /
 * activity panel to interpret raw event JSON from the Sui RPC.
 *
 * Each `kind` is the fully qualified Move type minus the package prefix —
 * so `events.ts` consumers can pattern-match without hardcoding the
 * package ID. The matcher is provided by `eventKindMatchers(pkgs)`.
 */
import type { SigilPackages } from "./config.js";

import * as sigilModules from "./sigil";
/**
 * Strongly-typed matchers for fully qualified on-chain Move event type strings.
 *
 * @example
 * ```ts
 * switch (event.type) {
 * case client.sigil.events.swapExecuted:
 * // Safely matches: "0xYOUR_ACTIVE_PACKAGE_ID::deepbook_swap_adapter::SwapExecuted"
 * handleSwap(event.parsedJson);
 * break;
 * * case client.sigil.events.limitOrderPlaced:
 * handleLimitOrder(event.parsedJson);
 * break;
 * }
 * }
 * ```
 */
export type SigilEvents = {
	[M in keyof typeof sigilModules]: {
		[K in keyof typeof sigilModules[M]as K extends string
		? (K extends Capitalize<K> ? Uncapitalize<K> : never)
		: never
		]: string;
	};
};

export function createEventMatchers(pkgs: SigilPackages): SigilEvents {
	return Object.fromEntries(
		Object.entries(sigilModules).map(([modName, mod]) => {
			const modEvents = Object.fromEntries(
				Object.entries(mod)
					.filter(([key, val]) => key[0] === key[0]?.toUpperCase() && val && typeof val === "object" && "name" in val)
					.map(([key, val]) => [
						key.charAt(0).toLowerCase() + key.slice(1),
						(val.name as string).replace("@local-pkg/sigil", pkgs.sigil)
					])
			);
			return [modName, modEvents];
		})
	) as unknown as SigilEvents;
}
