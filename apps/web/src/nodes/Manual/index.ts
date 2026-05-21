import { CursorPointer01Icon } from "@hugeicons/core-free-icons";
import type { NodeModule, BaseNodeData } from "@/canvas/types";
import Node from "./ui/Node";
import { Inspector } from "./inspector/Inspector";

export interface ManualNodeData extends BaseNodeData {
	kind: "manual";
	state: "draft" | "deployed";
	lastFiredAt?: number;
}

const manualModule: NodeModule<ManualNodeData> = {
	kind: "manual",
	label: "Manual",
	blurb: "Fire on demand. Useful for one-shot or testing.",
	icon: CursorPointer01Icon,
	defaultData: () => ({
		kind: "manual",
		label: "Manual",
		state: "draft",
	}),
	Node,
	Inspector,
};

export default manualModule;
