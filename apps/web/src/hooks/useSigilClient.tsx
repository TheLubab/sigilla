import { useCurrentClient } from "@mysten/dapp-kit-react";
import { sigil } from "@sigil/sdk";

export function useSigilClient() {
	return useCurrentClient().$extend(sigil());
}
