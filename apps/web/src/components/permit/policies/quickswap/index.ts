import type { PolicyKindModule } from "../types";
import { defaultSwapConfig, QuickswapForm } from "./form";
import { quickswapPolicy } from "./publish";

export const quickswapModule: PolicyKindModule<"quickswap"> = {
	kind: "quickswap",
	label: "Quick Swap",
	description: "Let the agent swap tokens on Deepbook within limits.",
	defaultConfig: defaultSwapConfig,
	Form: QuickswapForm,
	publish: quickswapPolicy,
};
