import { LicenseIcon } from "@hugeicons/core-free-icons";
import type { NodeModule, BaseNodeData } from "@/canvas/types";
import type { PermitData, DraftPermitData } from "./types";
import type { CoinConfigForm } from "./policies/spending";
import type { SwapConfigForm } from "./policies/quickswap";
import type { OrderbookConfigForm } from "./policies/orderbook";
import Node from "./ui/Node";
import { Inspector } from "./inspector/Inspector";

export type PermitState = "new" | "deploying" | "deployed" | "revoked";

export type PolicyKind = "spending" | "quickswap" | "orderbook";

export type PolicyConfig =
	| { id: string; kind: "spending";  config: CoinConfigForm }
	| { id: string; kind: "quickswap"; config: SwapConfigForm }
	| { id: string; kind: "orderbook"; config: OrderbookConfigForm };

export interface PermitNodeData extends BaseNodeData {
	kind: "permit";
	state: PermitState;
	permit?: PermitData;
	draftPermit?: DraftPermitData;
	policies: PolicyConfig[];
}

const permitModule: NodeModule<PermitNodeData> = {
	kind: "permit",
	label: "Permit",
	blurb: "Policy container. Wires Agency funds to agents via scoped caps.",
	icon: LicenseIcon,
	defaultData: () => ({
		kind: "permit",
		label: "Permit",
		state: "new",
		draftPermit: { expiresAtMs: 0 },
		policies: [],
	}),
	Node,
	Inspector,
};

export default permitModule;
