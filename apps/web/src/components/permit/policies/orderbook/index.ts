import type { PolicyKindModule } from "../types";
import { defaultOrderbookConfig, OrderbookForm } from "./form";
import { orderbookPolicy } from "./publish";

export const orderbookModule: PolicyKindModule<"orderbook"> = {
	kind: "orderbook",
	label: "Order Book",
	description: "Let the agent place limit orders on Deepbook through a Balance Manager you own.",
	defaultConfig: defaultOrderbookConfig,
	Form: OrderbookForm,
	publish: orderbookPolicy,
	// No hasDrift: orderbook adapter isn't parsed by parsePermitShape.
};
