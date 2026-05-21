import { MoneySafeIcon } from "@hugeicons/core-free-icons";
import type { NodeModule, BaseNodeData } from "@/canvas/types";
import Node from "./ui/Node";
import { Inspector } from "./inspector/Inspector";

import type { AgencyData, DraftAgencyData } from "./types";

export interface AgencyNodeData extends BaseNodeData {
	kind: "agency";
	state: "new" | "deploying" | "deployed";
	agency?: AgencyData;
	draftAgency?: DraftAgencyData;
}

const agencyModule: NodeModule<AgencyNodeData> = {
	kind: "agency",
	label: "Agency",
	blurb: "Holds your funds. Delegate scoped access to agents.",
	icon: MoneySafeIcon,
	defaultData: () => ({
		kind: "agency",
		label: "Agency",
		state: "new",
	}),
	Node,
	Inspector,
};

export default agencyModule;
