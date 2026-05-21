import { Analytics01Icon } from "@hugeicons/core-free-icons";
import type { NodeModule, BaseNodeData } from "@/canvas/types";
import Node from "./ui/Node";
import { Inspector } from "./inspector/Inspector";

export type StrategyKind = "dca" | "grid-maker" | "rebalance";

export const STRATEGIES: { key: StrategyKind; label: string; blurb: string }[] = [
	{
		key: "dca",
		label: "DCA",
		blurb: "Dollar-cost-average a target pair on a schedule.",
	},
	{
		key: "grid-maker",
		label: "Grid Maker",
		blurb: "Place a grid of bids and asks around a center price.",
	},
	{
		key: "rebalance",
		label: "Rebalance",
		blurb: "Hold a target portfolio mix; trade back to weights as drift exceeds threshold.",
	},
];

export interface DcaParams {
	pair: string;
	perTickAmount: number;
}

export interface GridParams {
	pair: string;
	gridCount: number;
	stepPercent: number;
}

export interface RebalanceParams {
	weights: { coin: string; pct: number }[];
	driftThresholdPct: number;
}

export interface StrategyAgentNodeData extends BaseNodeData {
	kind: "strategy-agent";
	state: "draft" | "deployed";
	strategy: StrategyKind;
	dca: DcaParams;
	grid: GridParams;
	rebalance: RebalanceParams;
}

const strategyAgentModule: NodeModule<StrategyAgentNodeData> = {
	kind: "strategy-agent",
	label: "Strategy Agent",
	blurb: "Pre-built on-chain strategy. No LLM.",
	icon: Analytics01Icon,
	defaultData: () => ({
		kind: "strategy-agent",
		label: "Strategy Agent",
		state: "draft",
		strategy: "dca",
		dca: { pair: "SUI/DBUSDC", perTickAmount: 10 },
		grid: { pair: "SUI/DBUSDC", gridCount: 8, stepPercent: 0.5 },
		rebalance: {
			weights: [
				{ coin: "SUI", pct: 60 },
				{ coin: "DBUSDC", pct: 40 },
			],
			driftThresholdPct: 5,
		},
	}),
	Node,
	Inspector,
};

export default strategyAgentModule;
