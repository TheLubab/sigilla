import { Activity01Icon } from "@hugeicons/core-free-icons";
import type { NodeModule, BaseNodeData } from "@/canvas/types";
import Node from "./ui/Node";
import { Inspector } from "./inspector/Inspector";

export type Comparator = "above" | "below" | "crosses";

export const ORACLE_PAIRS = ["SUI/USD", "DEEP/USD", "BTC/USD", "ETH/USD"] as const;
export type OraclePair = (typeof ORACLE_PAIRS)[number];

export interface OracleNodeData extends BaseNodeData {
	kind: "oracle";
	state: "draft" | "deployed";
	pair: OraclePair;
	comparator: Comparator;
	threshold: number;
}

const oracleModule: NodeModule<OracleNodeData> = {
	kind: "oracle",
	label: "Price Oracle",
	blurb: "Fire when a price condition is met.",
	icon: Activity01Icon,
	defaultData: () => ({
		kind: "oracle",
		label: "Price Oracle",
		state: "draft",
		pair: "SUI/USD",
		comparator: "below",
		threshold: 1.5,
	}),
	Node,
	Inspector,
};

export default oracleModule;
