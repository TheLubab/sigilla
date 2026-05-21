import { Link04Icon } from "@hugeicons/core-free-icons";
import type { NodeModule, BaseNodeData } from "@/canvas/types";
import Node from "./ui/Node";
import { Inspector } from "./inspector/Inspector";

export interface WebhookNodeData extends BaseNodeData {
	kind: "webhook";
	state: "draft" | "deployed";
	endpoint?: string;
	signingSecret?: string;
}

const webhookModule: NodeModule<WebhookNodeData> = {
	kind: "webhook",
	label: "Webhook",
	blurb: "Fire when an external system POSTs to a URL.",
	icon: Link04Icon,
	defaultData: () => ({
		kind: "webhook",
		label: "Webhook",
		state: "draft",
	}),
	Node,
	Inspector,
};

export default webhookModule;
