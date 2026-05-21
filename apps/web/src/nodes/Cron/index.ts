import { Clock01Icon } from "@hugeicons/core-free-icons";
import type { NodeModule, BaseNodeData } from "@/canvas/types";
import Node from "./ui/Node";
import { Inspector } from "./inspector/Inspector";

export type CronUnit = "minute" | "hour" | "day";

export interface CronNodeData extends BaseNodeData {
	kind: "cron";
	state: "draft" | "deployed";
	every: number;
	unit: CronUnit;
}

const cronModule: NodeModule<CronNodeData> = {
	kind: "cron",
	label: "Cron",
	blurb: "Fire the principal on a schedule.",
	icon: Clock01Icon,
	defaultData: () => ({
		kind: "cron",
		label: "Cron",
		state: "draft",
		every: 1,
		unit: "hour",
	}),
	Node,
	Inspector,
};

export default cronModule;
